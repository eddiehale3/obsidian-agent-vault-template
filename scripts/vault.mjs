#!/usr/bin/env node
// Vault tooling for humans and agents. Zero dependencies, Node >= 20.
//   node scripts/vault.mjs orient [--brief]
//   node scripts/vault.mjs new <type> "<title>" [--author A] [--status S] [--set k=v]... [--dry-run]
//   node scripts/vault.mjs next-id <type>
//   node scripts/vault.mjs budget [--json]   (proposal budget; exit 3 when full)
//   node scripts/vault.mjs lint [paths...] [--all|--changed] [--strict]
//   node scripts/vault.mjs guard        (Claude Code PreToolUse hook; reads JSON on stdin)
//   node scripts/vault.mjs lint --hook  (Claude Code PostToolUse hook; reads JSON on stdin)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';

const SCRIPT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ROOT_IGNORE = new Set(['.obsidian', '.claude', '.github', 'scripts', 'docs']);
const ANY_IGNORE = new Set(['.git', 'node_modules', '.trash']);
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const DATETIME_RE = /^\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2}(:\d{2})?(Z|[+-]\d{2}:?\d{2})?)?$/;
const DATE_KEYS = ['decided', 'last_verified', 'due', 'start', 'end', 'target_date', 'released', 'publish_date', 'next_step_date', 'last_tested', 'last_reviewed', 'clipped', 'date', 'detected', 'mitigated', 'resolved', 'started', 'ended', 'decision_by', 'renewal'];

// ───────────────────────── frontmatter (flat YAML subset) ─────────────────────────
export function splitFrontmatter(text) {
  const m = text.match(/^---\r?\n(?:([\s\S]*?)\r?\n)?---[ \t]*(?:\r?\n|$)/);
  if (!m) return { raw: null, body: text };
  return { raw: m[1] ?? '', body: text.slice(m[0].length) };
}

function stripComment(s) {
  let q = null;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) { if (c === q) q = null; }
    else if (c === '"' || c === "'") q = c;
    else if (c === '#' && (i === 0 || /\s/.test(s[i - 1]))) return s.slice(0, i).trimEnd();
  }
  return s;
}
function unquote(s) {
  const inner = s.slice(1, -1);
  return s[0] === '"' ? inner.replace(/\\"/g, '"').replace(/\\\\/g, '\\') : inner.replace(/''/g, "'");
}
function splitInline(s) {
  const out = []; let cur = ''; let q = null; let depth = 0;
  for (const c of s) {
    if (q) { cur += c; if (c === q) q = null; continue; }
    if (c === '"' || c === "'") { q = c; cur += c; continue; }
    if (c === '[') depth++;
    if (c === ']') depth--;
    if (c === ',' && depth === 0) { out.push(cur); cur = ''; continue; }
    cur += c;
  }
  if (cur.trim() !== '') out.push(cur);
  return out.map((x) => x.trim());
}
function parseScalar(tok, errors) {
  const v = stripComment(tok).trim();
  if (v === '') return '';
  // Real YAML parsers (Obsidian, Bases) reject an unquoted scalar containing ": " or starting with an indicator.
  if (!/^["'[]/.test(v) && (/:(\s|$)/.test(v) || /^[{}*&!|>%@`,?-](\s|$)|^[{}*&!%@`]/.test(v)) && !/^(\||>)[+-]?$/.test(v)) {
    errors.push(`unquoted value "${v.slice(0, 40)}" contains ": " or starts with a YAML indicator: wrap it in quotes`);
    return v;
  }
  if ((v[0] === '"' && v.length > 1 && v.at(-1) === '"') || (v[0] === "'" && v.length > 1 && v.at(-1) === "'")) return unquote(v);
  if (v[0] === '[') {
    if (/^\[\[[^\]]*\]\]$/.test(v)) { errors.push(`unquoted wikilink ${v}: wrap it in quotes`); return v; }
    if (v.at(-1) === ']') return splitInline(v.slice(1, -1)).map((x) => parseScalar(x, errors));
    errors.push(`unterminated inline list: ${v}`); return v;
  }
  if (v === '|' || v === '>' || v === '|-' || v === '>-') { errors.push('multiline scalars are not supported'); return v; }
  if (v === 'true') return true;
  if (v === 'false') return false;
  if (v === 'null' || v === '~') return '';
  return v;
}
export function parseFrontmatter(raw) {
  const fm = {}; const errors = [];
  const lines = raw.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/^\s*(#.*)?$/.test(line)) continue;
    const m = line.match(/^([A-Za-z_][\w.-]*):(?:[ \t]+(.*))?$/);
    if (!m) { errors.push(`line ${i + 1}: unsupported YAML (only flat "key: value" and lists are allowed): ${line.trim()}`); continue; }
    const [, key, rest = ''] = m;
    if (key in fm) errors.push(`duplicate key "${key}"`);
    if (stripComment(rest).trim() === '') {
      const items = []; let j = i + 1;
      while (j < lines.length && /^\s+-(\s|$)/.test(lines[j])) { items.push(parseScalar(lines[j].replace(/^\s+-\s*/, ''), errors)); j++; }
      if (items.length) { fm[key] = items; i = j - 1; } else fm[key] = '';
      continue;
    }
    fm[key] = parseScalar(rest, errors);
  }
  return { fm, errors };
}
const isEmpty = (v) => v === undefined || v === null || v === '' || (Array.isArray(v) && v.length === 0);

// ───────────────────────── globs ─────────────────────────
export function globToRegExp(glob) {
  let re = '';
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i];
    if (c === '*') {
      if (glob[i + 1] === '*') { i++; if (glob[i + 1] === '/') { i++; re += '(?:.*/)?'; } else re += '.*'; }
      else re += '[^/]*';
    } else if ('.+^${}()|[]\\'.includes(c)) re += '\\' + c;
    else re += c;
  }
  return new RegExp(`^${re}$`);
}
const matchesAny = (rel, globs) => globs.some((g) => globToRegExp(g).test(rel));

// ───────────────────────── helpers ─────────────────────────
const pad = (n, w = 2) => String(n).padStart(w, '0');
export const isoDate = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export function isoWeek(d = new Date()) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const y = t.getUTCFullYear();
  const wk = Math.ceil(((t - Date.UTC(y, 0, 1)) / 86400000 + 1) / 7);
  return `${y}-W${pad(wk)}`;
}
function stripCode(text) {
  return text
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/^(```|~~~)[^\n]*\n[\s\S]*?^\1[ \t]*$/gm, '')
    .replace(/`[^`\n]*`/g, '');
}
function fmtValue(v, like) {
  if (typeof v === 'boolean') return String(v);
  if (Array.isArray(v)) return v.length ? `[${v.map((x) => fmtValue(x)).join(', ')}]` : '[]';
  const s = String(v);
  if (s === '') return '""';
  if (/^[\w./@:-]+(?: [\w./@:-]+)*$/.test(s) && !/:(\s|$)/.test(s) && !/^(true|false|null|~)$/i.test(s)) return s;
  return JSON.stringify(s);
}
function sanitizeTitle(t) { return t.replace(/[\\/:*?"<>|#^[\]]/g, '-').replace(/\s+/g, ' ').trim().slice(0, 100); }

// ───────────────────────── vault model ─────────────────────────
export class Vault {
  constructor(root = SCRIPT_ROOT) {
    this.root = root;
    this.config = JSON.parse(fs.readFileSync(path.join(root, '_System/schemas/vault.config.json'), 'utf8'));
    this.load();
  }
  rel(abs) { return path.relative(this.root, path.resolve(abs)).split(path.sep).join('/'); }
  abs(rel) { return path.join(this.root, ...rel.split('/')); }
  load() {
    this.files = []; this.notes = new Map();
    const walk = (dir) => {
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, e.name);
        if (e.isDirectory()) {
          if (ANY_IGNORE.has(e.name) || (dir === this.root && ROOT_IGNORE.has(e.name))) continue;
          walk(full);
        } else this.files.push(this.rel(full));
      }
    };
    walk(this.root);
    this.byBase = new Map(); this.byName = new Map(); this.byPath = new Set(this.files.map((f) => f.toLowerCase()));
    const push = (map, k, v) => map.set(k, [...(map.get(k) || []), v]);
    for (const rel of this.files) {
      const name = path.posix.basename(rel).toLowerCase();
      push(this.byName, name, rel);
      if (rel.endsWith('.md')) {
        push(this.byBase, name.slice(0, -3), rel);
        const text = fs.readFileSync(this.abs(rel), 'utf8');
        const { raw, body } = splitFrontmatter(text);
        const parsed = raw === null ? { fm: null, errors: [] } : parseFrontmatter(raw);
        this.notes.set(rel, { rel, text, body, fm: parsed.fm, parseErrors: parsed.errors });
      }
    }
    this.prefixes = Object.fromEntries(Object.entries(this.config.types).filter(([, t]) => t.prefix).map(([n, t]) => [t.prefix, n]));
    this.ids = new Map();
    for (const rel of this.notes.keys()) {
      const m = path.posix.basename(rel).match(/^([A-Z]+-\d{4})(?= )/);
      if (m) this.ids.set(m[1], [...(this.ids.get(m[1]) || []), rel]);
    }
  }
  resolveLink(target) {
    const t = target.trim().replace(/\\/g, '/');
    if (!t) return [];
    if (t.includes('/')) {
      const hit = [t, `${t}.md`].find((c) => this.byPath.has(c.toLowerCase()));
      return hit ? [hit] : [];
    }
    const lower = t.toLowerCase();
    return [...new Set([...(this.byBase.get(lower) || []), ...(this.byName.get(lower) || [])])];
  }
  nextId(type) {
    const t = this.config.types[type];
    if (!t) throw new Error(`unknown type "${type}". Known: ${Object.keys(this.config.types).join(', ')}`);
    if (!t.prefix) return null;
    let max = 0;
    for (const id of this.ids.keys()) { const [p, n] = id.split('-'); if (p === t.prefix) max = Math.max(max, Number(n)); }
    return `${t.prefix}-${pad(max + 1, t.idWidth)}`;
  }

  // ───────── lint ─────────
  lintNote(rel) {
    const issues = []; const add = (level, msg) => issues.push({ level, msg });
    const n = this.notes.get(rel);
    if (!n || rel.startsWith('_System/Templates/')) return issues;
    const cfg = this.config; const base = path.posix.basename(rel);
    const skipFm = cfg.skipFiles.includes(base);
    const relaxed = cfg.relaxedFolders.some((f) => rel.startsWith(`${f}/`));
    const archived = rel.startsWith(`${cfg.archiveFolder}/`);

    // links (every note, including READMEs)
    for (const m of stripCode(n.text).matchAll(/!?\[\[([^\]\n]+)\]\]/g)) {
      const target = m[1].split('|')[0].split('#')[0].split('^')[0];
      if (!target.trim()) continue;
      const hits = this.resolveLink(target);
      if (hits.length === 0) add('error', `broken link [[${target}]]`);
      else if (hits.length > 1 && !target.includes('/')) add('warn', `ambiguous link [[${target}]] matches ${hits.length} files; use a path`);
    }
    if (skipFm) return issues;

    const fm = n.fm;
    if (fm === null) {
      if (!relaxed && !archived) add('error', 'missing frontmatter (need type, status, created, updated, author, reviewed)');
      return issues;
    }
    for (const e of n.parseErrors) add('error', `frontmatter: ${e}`);
    const type = fm.type;
    if (isEmpty(type)) { if (!relaxed && !archived) add('error', 'missing required property "type"'); return issues; }
    const t = cfg.types[type];
    if (!t) { add('error', `unknown type "${type}". Known: ${Object.keys(cfg.types).join(', ')}`); return issues; }

    if (!relaxed && !archived && !t.folders.includes('*') && !t.folders.some((f) => rel.startsWith(`${f}/`))) {
      add('error', `type "${type}" belongs in ${t.folders.join(' or ')}, not here`);
    }
    if (!relaxed) for (const k of cfg.common.required) if (isEmpty(fm[k])) add('error', `missing required property "${k}"`);
    if (t.statuses) {
      if (isEmpty(fm.status)) { if (!relaxed) add('error', `missing "status" (one of: ${t.statuses.join(', ')})`); }
      else if (!t.statuses.includes(fm.status)) add('error', `status "${fm.status}" is invalid for ${type} (one of: ${t.statuses.join(', ')})`);
    }
    for (const k of ['created', 'updated']) if (!isEmpty(fm[k]) && !DATE_RE.test(String(fm[k]))) add('error', `${k} must be YYYY-MM-DD, got "${fm[k]}"`);
    if (DATE_RE.test(String(fm.created)) && DATE_RE.test(String(fm.updated)) && fm.updated < fm.created) add('error', 'updated is earlier than created');
    for (const k of DATE_KEYS) if (!isEmpty(fm[k]) && !DATETIME_RE.test(String(fm[k]))) add('error', `${k} must be a date (YYYY-MM-DD), got "${fm[k]}"`);
    if (!isEmpty(fm.author) && !new RegExp(cfg.common.authorPattern).test(String(fm.author))) add('error', `author must be "human" or "agent:<role>", got "${fm.author}"`);
    const byAgent = String(fm.author || '').startsWith('agent:');
    if (byAgent) {
      if (typeof fm.reviewed !== 'boolean') add('error', 'agent-authored notes need "reviewed: false" (boolean)');
      else if (fm.reviewed === true && isEmpty(fm.reviewed_by)) add('error', 'reviewed: true requires reviewed_by (who reviewed it)');
    }
    if (!relaxed) for (const k of t.required) if (isEmpty(fm[k])) add('error', `missing required property "${k}" for type ${type}`);
    for (const k of Object.keys(fm)) if (typeof fm[k] === 'string' && /<%|{{/.test(fm[k])) add('error', `unresolved template placeholder in "${k}"`);

    // filename / ID
    if (t.prefix) {
      const m = base.match(new RegExp(`^(${t.prefix}-\\d{${t.idWidth}}) .+\\.md$`));
      if (!m) add('error', `filename must look like "${t.prefix}-${pad(1, t.idWidth)} Title.md"`);
      else if ((this.ids.get(m[1]) || []).length > 1) add('error', `duplicate ID ${m[1]} also used by ${this.ids.get(m[1]).filter((r) => r !== rel).join(', ')}`);
    } else {
      const m = base.match(/^([A-Z]+)-\d{4} /);
      if (m && this.prefixes[m[1]] && this.prefixes[m[1]] !== type) add('error', `filename prefix ${m[1]} belongs to type "${this.prefixes[m[1]]}", not "${type}"`);
    }

    // type-specific rules
    if (type === 'work-item') {
      if (!/^p[0-3]$/.test(String(fm.priority))) add('error', `priority must be p0-p3, got "${fm.priority}"`);
      if (!/^(unassigned|human|agent:[a-z0-9-]+)$/.test(String(fm.assignee))) add('error', `assignee must be unassigned, human or agent:<role>, got "${fm.assignee}"`);
      if (['in-progress', 'in-review'].includes(fm.status) && (isEmpty(fm.assignee) || fm.assignee === 'unassigned')) add('error', `a ${fm.status} work item needs an assignee`);
      if (fm.status === 'blocked' && isEmpty(fm.blocked_by)) add('warn', 'blocked work item should list blocked_by');
    }
    if (type === 'incident' && !/^sev[1-4]$/.test(String(fm.severity))) add('error', `severity must be sev1-sev4, got "${fm.severity}"`);
    if (type === 'adr' || type === 'decision') {
      if (fm.status === 'accepted' && isEmpty(fm.decided)) add('warn', 'accepted decision should set decided: <date>');
      if (fm.status === 'superseded' && isEmpty(fm.superseded_by)) add('warn', 'superseded decision should set superseded_by');
    }
    if (type === 'domain-note') {
      if (!['low', 'medium', 'high'].includes(String(fm.confidence))) add('error', `confidence must be low|medium|high, got "${fm.confidence}"`);
      if (fm.status === 'verified') {
        for (const k of ['last_verified', 'verified_by']) if (isEmpty(fm[k])) add('error', `verified domain notes need ${k}`);
        if (byAgent && fm.reviewed !== true) add('error', 'agents cannot self-verify domain notes: a human must set reviewed: true and reviewed_by');
      }
    }
    if (type === 'agent' && !isEmpty(fm.role) && base !== `${fm.role}.md`) add('warn', `charter filename should be "${fm.role}.md"`);
    if (type === 'session-log' && byAgent && !isEmpty(fm.agent) && fm.author !== `agent:${fm.agent}`) add('warn', 'session-log agent does not match author');
    if (/<%|{{/.test(stripCode(n.body))) add('error', 'unresolved template placeholder (<% or {{) in body');

    for (const h of t.sections) if (!new RegExp(`^#{1,4}\\s+${h.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`, 'mi').test(n.body)) add('warn', `missing section "## ${h}"`);
    return issues;
  }

  // ───────── guard ─────────
  roleConfig(role) {
    const roles = this.config.roles;
    if (roles[role]) return roles[role];
    for (const [k, v] of Object.entries(roles)) if (k !== '*' && k.includes('*') && globToRegExp(k).test(role)) return v;
    return roles['*'];
  }
  guard(filePath, role, { allowOutside = false } = {}) {
    const rel = this.rel(filePath);
    // allowOutside: the session started in a code repo with these hooks added via --settings; code paths follow that repo's own rules.
    if (rel.startsWith('..')) return allowOutside ? { allow: true } : { allow: false, reason: `path is outside the vault: ${filePath}` };
    if (matchesAny(rel, this.config.protected) && !matchesAny(rel, this.config.protectedExceptions || [])) {
      return { allow: false, reason: `${rel} is protected (human-only). Propose the change in 00-Inbox/ or a handoff note in 08-Agents/Handoffs/.` };
    }
    if (role) {
      if (!/^[a-z0-9-]+$/.test(role)) return { allow: false, reason: `VAULT_AGENT_ROLE "${role}" is invalid (lowercase letters, digits, hyphens)` };
      const rc = this.roleConfig(role);
      if (!matchesAny(rel, rc.writable)) return { allow: false, reason: `role "${role}" may not write ${rel}. Allowed: ${rc.writable.join(', ')}. Write a handoff to 08-Agents/Handoffs/ instead.` };
    }
    return { allow: true };
  }

  // ───────── proposals ─────────
  // A proposal is a handoff to the human with `kind: proposal`: one decision, options, a recommendation.
  // The cap protects the owner's attention: at most `proposals.dailyCap` new proposals a day and as many unanswered.
  // `urgency: high` proposals are outside the cap.
  proposalBudget(now = new Date()) {
    const cap = this.config.proposals?.dailyCap ?? null;
    const today = isoDate(now);
    const props = [...this.notes.values()].filter((n) => n.fm && n.fm.type === 'handoff' && String(n.fm.to_role || '').trim() === 'human' && n.fm.kind === 'proposal' && n.fm.urgency !== 'high');
    const pending = props.filter((n) => ['open', 'accepted'].includes(n.fm.status)).length;
    const createdToday = props.filter((n) => String(n.fm.created) === today).length;
    return { cap, pending, createdToday, full: cap !== null && (pending >= cap || createdToday >= cap) };
  }

  // ───────── new ─────────
  newNote(type, title, opts = {}) {
    const t = this.config.types[type];
    if (!t) throw new Error(`unknown type "${type}". Known: ${Object.keys(this.config.types).join(', ')}`);
    const tplRel = `_System/Templates/tpl-${type}.md`;
    if (!fs.existsSync(this.abs(tplRel))) throw new Error(`missing template ${tplRel}`);
    const now = opts.now || new Date();
    const role = opts.role || process.env.VAULT_AGENT_ROLE || '';
    const author = opts.author || (role ? `agent:${role}` : 'human');
    if (!new RegExp(this.config.common.authorPattern).test(author)) throw new Error(`invalid author "${author}"`);
    const cleanTitle = sanitizeTitle(title || '');
    if (!cleanTitle) throw new Error('a title is required');
    const id = this.nextId(type);

    let text = fs.readFileSync(this.abs(tplRel), 'utf8').replace(/\r\n/g, '\n');
    text = text.replace(/<%\s*tp\.date\.now\("([^"]+)"\)\s*%>/g, (_, f) => {
      if (f !== 'YYYY-MM-DD') throw new Error(`unsupported date format in template: ${f}`);
      return isoDate(now);
    });
    if (/<%/.test(text)) throw new Error(`template ${tplRel} uses unsupported Templater tags`);
    const sets = { author, reviewed: author === 'human', ...(opts.status ? { status: opts.status } : {}) };
    if (type === 'session-log' && role) sets.agent = role;
    if (type === 'handoff' && role) sets.from_role = role;
    if (type === 'weekly') sets.week = isoWeek(now);
    if (type === 'daily' || type === 'meeting') { if (type === 'meeting') sets.date = isoDate(now); }
    for (const [k, v] of Object.entries(opts.set || {})) sets[k] = v;
    if (type === 'handoff' && sets.kind === 'proposal' && String(sets.to_role || '').trim() === 'human' && sets.urgency !== 'high') {
      const b = this.proposalBudget(now);
      if (b.full) throw new Error(`proposal budget full (pending ${b.pending}/${b.cap}, created today ${b.createdToday}/${b.cap}). Hold this finding for the next day, fold it into a pending proposal, or set urgency=high if it truly cannot wait.`);
    }
    for (const [k, v] of Object.entries(sets)) text = this.setFm(text, k, v);

    const tokens = { id, title: cleanTitle, date: isoDate(now), role: role || 'human', isoweek: isoWeek(now), yyyy: String(now.getFullYear()), 'yyyy-mm': `${now.getFullYear()}-${pad(now.getMonth() + 1)}` };
    const fill = (pattern) => pattern.replace(/\{([\w-]+)\}/g, (_, k) => tokens[k] ?? '');
    const fileName = `${fill(t.filename).replace(/\s+/g, ' ').trim()}.md`;
    const folder = t.folders[0] === '*' ? '00-Inbox' : t.folders[0];
    const rel = [folder, t.subdir ? fill(t.subdir) : null, opts.subdir || null, fileName].filter(Boolean).join('/');
    if (fs.existsSync(this.abs(rel))) throw new Error(`already exists: ${rel}`);
    if (!opts.dryRun) {
      fs.mkdirSync(path.dirname(this.abs(rel)), { recursive: true });
      fs.writeFileSync(this.abs(rel), text);
    }
    return { rel, id, text };
  }
  setFm(text, key, value) {
    const m = text.match(/^---\n([\s\S]*?)\n---/);
    if (!m) throw new Error('template has no frontmatter');
    const lines = m[1].split('\n');
    const idx = lines.findIndex((l) => l.startsWith(`${key}:`));
    let v = value;
    if (idx >= 0 && /^[^:]+:\s*\[/.test(lines[idx]) && typeof value === 'string') v = value.split(',').map((x) => x.trim()).filter(Boolean);
    const line = `${key}: ${fmtValue(v)}`;
    if (idx >= 0) lines[idx] = line; else lines.push(line);
    return `---\n${lines.join('\n')}\n---${text.slice(m[0].length)}`;
  }

  // ───────── orient ─────────
  orient({ brief = false, role = process.env.VAULT_AGENT_ROLE || '' } = {}) {
    const typed = [...this.notes.values()].filter((n) => n.fm && !n.rel.startsWith('_System/') && !n.rel.startsWith(`${this.config.archiveFolder}/`));
    const counts = {};
    for (const n of typed) counts[n.fm.type || 'untyped'] = (counts[n.fm.type || 'untyped'] || 0) + 1;
    const nm = (n) => path.posix.basename(n.rel, '.md');
    const of = (type, pred = () => true) => typed.filter((n) => n.fm.type === type && pred(n.fm));
    const out = [];
    out.push(`${this.config.vaultName} | role: ${role || 'general (no VAULT_AGENT_ROLE)'} | ${typed.length} notes`);
    out.push(`types: ${Object.entries(counts).sort().map(([k, v]) => `${k} ${v}`).join(', ') || 'none yet'}`);
    const limit = brief ? 6 : 15;
    const section = (title, items, fmt) => {
      out.push(`\n${title} (${items.length})`);
      for (const n of items.slice(0, limit)) out.push(`  - ${fmt(n)}`);
      if (items.length > limit) out.push(`  ... ${items.length - limit} more`);
    };
    const inProg = of('work-item', (f) => f.status === 'in-progress');
    section('In progress', inProg, (n) => `${nm(n)} [${n.fm.assignee}, ${n.fm.priority}]`);
    const blocked = of('work-item', (f) => f.status === 'blocked');
    if (blocked.length) section('Blocked', blocked, (n) => `${nm(n)} [${n.fm.assignee}]`);
    const ready = of('work-item', (f) => f.status === 'ready');
    section('Ready to claim', ready, (n) => `${nm(n)} [${n.fm.priority}, area: ${n.fm.area || '-'}]`);
    const openInc = of('incident', (f) => f.status !== 'postmortem-done' && f.status !== 'resolved');
    if (openInc.length) section('Open incidents', openInc, (n) => `${nm(n)} [${n.fm.severity}, ${n.fm.status}]`);
    const forHuman = (f) => String(f.to_role || '').trim() === 'human';
    const openHand = of('handoff', (f) => f.status === 'open' && !forHuman(f));
    if (openHand.length) section('Open handoffs', openHand, (n) => `${nm(n)} [${n.fm.from_role} -> ${n.fm.to_role}]`);
    // Owner decision queue: handoffs addressed to the human, then human work items that can start now.
    const decisions = of('handoff', (f) => ['open', 'accepted'].includes(f.status) && forHuman(f));
    const blocks = (n) => of('work-item', (f) => !['done', 'cancelled'].includes(f.status) && [].concat(f.blocked_by || []).some((b) => String(b).includes(nm(n).split(' ')[0]))).length;
    const humanOpen = of('work-item', (f) => f.assignee === 'human' && !['done', 'cancelled'].includes(f.status))
      .map((n) => ({ ...n, blocks: blocks(n) }))
      .sort((a, b) => b.blocks - a.blocks || String(a.fm.priority).localeCompare(String(b.fm.priority)));
    if (decisions.length || humanOpen.length || !role) {
      section('Waiting on you: decisions', decisions, (n) => `${nm(n)} [${n.fm.kind === 'proposal' ? 'proposal' : 'question'}, from ${n.fm.from_role}, ${n.fm.urgency || 'normal'}]`);
      const pb = this.proposalBudget();
      if (pb.cap !== null) out.push(`  proposal budget: pending ${pb.pending}/${pb.cap}, new today ${pb.createdToday}/${pb.cap} -> ${pb.full ? 'FULL (no new proposals unless urgency=high)' : 'open'}`);
      section('Waiting on you: your work items', humanOpen, (n) => `${nm(n)} [${n.fm.priority}, ${n.fm.status}${n.blocks ? `, blocks ${n.blocks}` : ''}]`);
    }
    // Review gates only the types listed in config.reviewTypes (decisions, specs, plans, safety notes, charters); logs and work items don't wait on a human.
    const gated = this.config.reviewTypes;
    const review = typed.filter((n) => String(n.fm.author || '').startsWith('agent:') && n.fm.reviewed === false && (gated ? gated.includes(n.fm.type) : !['session-log', 'handoff'].includes(n.fm.type)));
    section('Agent notes awaiting human review', review, (n) => n.rel);
    const inbox = this.files.filter((f) => f.startsWith('00-Inbox/') && f.endsWith('.md') && !f.endsWith('_README.md'));
    out.push(`\nInbox: ${inbox.length} item(s)`);
    if (!brief) {
      const recent = this.files.filter((f) => f.endsWith('.md') && !f.startsWith('_System/')).map((f) => [f, fs.statSync(this.abs(f)).mtimeMs]).sort((a, b) => b[1] - a[1]).slice(0, 8);
      out.push('\nRecently modified');
      for (const [f] of recent) out.push(`  - ${f}`);
    }
    out.push('\nNext: read AGENTS.md rules; claim a work item before building; create notes with `node scripts/vault.mjs new <type> "Title"`; finish with `lint --changed` and a session log.');
    return out.join('\n');
  }
}

// ───────────────────────── CLI ─────────────────────────
function readStdinJson() {
  try { return JSON.parse(fs.readFileSync(0, 'utf8') || '{}'); } catch { return {}; }
}
function parseArgs(argv) {
  const o = { _: [], set: {} };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--set') { const kv = argv[++i] || ''; const eq = kv.indexOf('='); if (eq < 1) throw new Error(`--set needs key=value, got "${kv}"`); o.set[kv.slice(0, eq)] = kv.slice(eq + 1); }
    else if (a.startsWith('--')) { const k = a.slice(2); const next = argv[i + 1]; if (next === undefined || next.startsWith('--')) o[k] = true; else { o[k] = next; i++; } }
    else o._.push(a);
  }
  return o;
}
function changedMarkdown(v) {
  try {
    // -z: NUL-separated, never quoted, so spaces and non-ASCII names are safe. A rename adds the old path as an extra entry.
    const out = execFileSync('git', ['status', '--porcelain', '-z', '-uall'], { cwd: v.root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    const parts = out.split('\0').filter(Boolean);
    const files = [];
    for (let i = 0; i < parts.length; i++) {
      const status = parts[i].slice(0, 2);
      files.push(parts[i].slice(3));
      if (/[RC]/.test(status)) i++;
    }
    return files.filter((f) => f.endsWith('.md') && fs.existsSync(v.abs(f)));
  } catch { return null; }
}

export function main(argv = process.argv.slice(2)) {
  const [cmd, ...rest] = argv;
  const args = parseArgs(rest);
  const v = new Vault();
  switch (cmd) {
    case 'orient': console.log(v.orient({ brief: !!args.brief })); return 0;
    case 'budget': {
      const b = v.proposalBudget();
      if (args.json) console.log(JSON.stringify(b)); else console.log(b.cap === null ? 'proposals: no cap configured' : `proposals: pending ${b.pending}/${b.cap}, new today ${b.createdToday}/${b.cap} -> ${b.full ? 'FULL' : 'open'}`);
      return b.full ? 3 : 0;
    }
    case 'next-id': { const id = v.nextId(args._[0]); console.log(id ?? '(this type has no ID prefix)'); return 0; }
    case 'new': {
      const [type, ...titleParts] = args._;
      const r = v.newNote(type, titleParts.join(' '), { author: typeof args.author === 'string' ? args.author : undefined, status: typeof args.status === 'string' ? args.status : undefined, set: args.set, subdir: typeof args.subdir === 'string' ? args.subdir : undefined, dryRun: !!args['dry-run'] });
      console.log(args['dry-run'] ? `would create ${r.rel}` : `created ${r.rel}`);
      const fmNow = parseFrontmatter(splitFrontmatter(r.text).raw).fm;
      const todo = v.config.types[type].required.filter((k) => isEmpty(fmNow[k]));
      if (todo.length) console.log(`fill these required properties before you finish: ${todo.join(', ')}`);
      return 0;
    }
    case 'guard': {
      const input = readStdinJson();
      const fp = input.tool_input?.file_path || input.tool_input?.notebook_path;
      if (!fp) return 0;
      const d = v.guard(path.resolve(input.cwd || v.root, fp), process.env.VAULT_AGENT_ROLE || '', { allowOutside: !!args['allow-outside'] });
      if (!d.allow) { console.error(`Vault guard: ${d.reason}`); return 2; }
      return 0;
    }
    case 'lint': {
      const hook = !!args.hook;
      let targets;
      if (hook) {
        const fp = readStdinJson().tool_input?.file_path;
        if (!fp) return 0;
        const rel = v.rel(path.resolve(v.root, fp));
        if (rel.startsWith('..') || !v.notes.has(rel)) return 0;
        targets = [rel];
      } else if (args._.length) targets = args._.map((p) => v.rel(path.resolve(p)));
      else if (args.changed) targets = changedMarkdown(v) ?? [...v.notes.keys()];
      else targets = [...v.notes.keys()];
      let errors = 0; let warns = 0; const lines = [];
      for (const rel of targets.sort()) {
        const issues = v.lintNote(rel).filter((i) => !(hook && i.level === 'warn'));
        if (!issues.length) continue;
        lines.push(rel);
        for (const i of issues) {
          lines.push(`  ${i.level}: ${i.msg}`);
          if (i.level === 'error') errors++; else warns++;
          if (process.env.GITHUB_ACTIONS) console.log(`::${i.level === 'error' ? 'error' : 'warning'} file=${rel}::${i.msg}`);
        }
      }
      if (hook) { if (errors) { console.error(`Vault lint found ${errors} problem(s) — fix before continuing:\n${lines.join('\n')}`); return 2; } return 0; }
      if (lines.length) console.log(lines.join('\n'));
      console.log(`\n${targets.length} file(s) checked: ${errors} error(s), ${warns} warning(s)`);
      return errors || (args.strict && warns) ? 1 : 0;
    }
    default:
      console.log('usage: node scripts/vault.mjs <orient|new|next-id|budget|lint|guard> [...]\n  orient [--brief]\n  new <type> "<title>" [--author A] [--status S] [--set k=v]... [--subdir D] [--dry-run]\n  next-id <type>\n  budget [--json]   (proposal budget; exit 3 when full)\n  lint [paths...] [--changed] [--strict]\n  guard [--allow-outside]   (PreToolUse hook; reads the tool call on stdin)');
      return cmd ? 1 : 0;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { process.exitCode = main(); } catch (e) { console.error(`error: ${e.message}`); process.exitCode = 1; }
}
