import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Vault, parseFrontmatter, splitFrontmatter, globToRegExp, isoWeek, isoDate } from './vault.mjs';

const REAL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function tmpVault() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'vault-'));
  fs.cpSync(path.join(REAL, '_System'), path.join(root, '_System'), { recursive: true });
  return root;
}
function put(root, rel, text) {
  const p = path.join(root, rel);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, text);
}
const fm = (o) => `---\n${Object.entries(o).map(([k, v]) => `${k}: ${Array.isArray(v) ? `[${v.join(', ')}]` : v}`).join('\n')}\n---\n`;
const adr = (extra = {}) => ({ type: 'adr', status: 'proposed', created: '2026-11-01', updated: '2026-11-01', author: 'human', area: 'backend', ...extra });
const errs = (v, rel) => v.lintNote(rel).filter((i) => i.level === 'error').map((i) => i.msg);

test('frontmatter parser handles scalars, lists, quotes and booleans', () => {
  const { raw } = splitFrontmatter('---\ntype: adr\nreviewed: false\ntags: [a, b]\nrelated:\n  - "[[X Y]]"\n  - "[[Z]]"\nnote: "has: colon"\nempty:\nq: ""\n---\nbody');
  const { fm: f, errors } = parseFrontmatter(raw);
  assert.deepEqual(errors, []);
  assert.equal(f.type, 'adr'); assert.equal(f.reviewed, false);
  assert.deepEqual(f.tags, ['a', 'b']);
  assert.deepEqual(f.related, ['[[X Y]]', '[[Z]]']);
  assert.equal(f.note, 'has: colon'); assert.equal(f.empty, ''); assert.equal(f.q, '');
});
test('frontmatter parser rejects nested maps and unquoted wikilinks', () => {
  assert.ok(parseFrontmatter('a:\n  b: 1').errors.length > 0);
  assert.ok(parseFrontmatter('related: [[Note]]').errors.some((e) => e.includes('unquoted wikilink')));
});
test('frontmatter parser flags unquoted ": " values that real YAML rejects', () => {
  assert.ok(parseFrontmatter('description: Triage the inbox: file each item').errors.some((e) => e.includes('wrap it in quotes')));
  assert.deepEqual(parseFrontmatter('description: "Triage the inbox: file each item"\nrepo: my-app:packages/backend\nauthor: agent:eng-frontend\nt: 12:30').errors, []);
});
test('skill and subagent frontmatter in .claude is valid flat YAML', () => {
  const files = [];
  for (const d of fs.readdirSync(path.join(REAL, '.claude/skills'))) files.push(path.join(REAL, '.claude/skills', d, 'SKILL.md'));
  for (const f of fs.readdirSync(path.join(REAL, '.claude/agents'))) files.push(path.join(REAL, '.claude/agents', f));
  assert.ok(files.length >= 9);
  for (const f of files) {
    const { raw } = splitFrontmatter(fs.readFileSync(f, 'utf8'));
    assert.ok(raw !== null, `${f} has no frontmatter`);
    const { fm: parsed, errors } = parseFrontmatter(raw);
    assert.deepEqual(errors, [], f);
    assert.ok(parsed.name && parsed.description, `${f} needs name and description`);
  }
});
test('globs', () => {
  assert.ok(globToRegExp('02-Engineering/**').test('02-Engineering/ADRs/x.md'));
  assert.ok(!globToRegExp('02-Engineering/**').test('03-Operations/x.md'));
  assert.ok(globToRegExp('AGENTS.md').test('AGENTS.md'));
  assert.ok(globToRegExp('**').test('a/b/c.md'));
});
test('iso week', () => { assert.equal(isoWeek(new Date(2026, 10, 15)), '2026-W46'); });

test('lint accepts a valid ADR and reports precise errors', () => {
  const root = tmpVault();
  put(root, '02-Engineering/ADRs/ADR-0001 Good.md', fm(adr()) + '\n## Context\n## Decision\n## Options considered\n## Consequences\n## Revisit when\n');
  put(root, '02-Engineering/ADRs/ADR-0002 Bad status.md', fm(adr({ status: 'maybe' })));
  put(root, '02-Engineering/ADRs/ADR-0003 Agent.md', fm(adr({ author: 'agent:eng-frontend' })));
  put(root, '02-Engineering/ADRs/ADR-0004 Dup.md', fm(adr()));
  put(root, '02-Engineering/ADRs/ADR-0004 Dup two.md', fm(adr()));
  put(root, '02-Engineering/RFCs/Wrong folder.md', fm(adr()));
  put(root, '02-Engineering/ADRs/ADR-0005 Link.md', fm(adr()) + '\nsee [[Nope]] and [[ADR-0001 Good]] and `[[in code]]`\n');
  const v = new Vault(root);
  assert.deepEqual(errs(v, '02-Engineering/ADRs/ADR-0001 Good.md'), []);
  assert.ok(errs(v, '02-Engineering/ADRs/ADR-0002 Bad status.md').some((m) => m.includes('status "maybe"')));
  assert.ok(errs(v, '02-Engineering/ADRs/ADR-0003 Agent.md').some((m) => m.includes('reviewed')));
  assert.ok(errs(v, '02-Engineering/ADRs/ADR-0004 Dup.md').some((m) => m.includes('duplicate ID ADR-0004')));
  assert.ok(errs(v, '02-Engineering/RFCs/Wrong folder.md').some((m) => m.includes('belongs in')));
  const link = errs(v, '02-Engineering/ADRs/ADR-0005 Link.md');
  assert.deepEqual(link, ['broken link [[Nope]]']);
});
test('lint enforces work-item and domain-note rules', () => {
  const root = tmpVault();
  const wi = { type: 'work-item', status: 'in-progress', created: '2026-11-01', updated: '2026-11-01', author: 'human', priority: 'p2', assignee: 'unassigned' };
  put(root, '07-Planning/Work-Items/WI-0001 Unassigned.md', fm(wi));
  const dn = { type: 'domain-note', status: 'verified', created: '2026-11-01', updated: '2026-11-01', author: 'agent:eng-data', reviewed: false, confidence: 'high', sources: ['ISO 8601-1:2019'] };
  put(root, '04-Domain/Regulatory/Self verified.md', fm(dn));
  const v = new Vault(root);
  assert.ok(errs(v, '07-Planning/Work-Items/WI-0001 Unassigned.md').some((m) => m.includes('needs an assignee')));
  const d = errs(v, '04-Domain/Regulatory/Self verified.md');
  assert.ok(d.some((m) => m.includes('cannot self-verify')) && d.some((m) => m.includes('last_verified')));
});
test('relaxed and archive folders do not require frontmatter', () => {
  const root = tmpVault();
  put(root, '00-Inbox/scratch.md', 'just text');
  put(root, '99-Archive/old.md', 'old');
  put(root, '02-Engineering/Guides/no-fm.md', 'oops');
  const v = new Vault(root);
  assert.deepEqual(errs(v, '00-Inbox/scratch.md'), []);
  assert.deepEqual(errs(v, '99-Archive/old.md'), []);
  assert.ok(errs(v, '02-Engineering/Guides/no-fm.md')[0].includes('missing frontmatter'));
});

test('new allocates sequential IDs, renders templates and passes lint', () => {
  const root = tmpVault();
  put(root, '00-Inbox/Other.md', 'link target');
  const v = new Vault(root);
  const a = v.newNote('adr', 'Use Kafka: for events', { author: 'agent:eng-backend', set: { area: 'platform', related: '[[Other]]' }, now: new Date(2026, 10, 15) });
  assert.equal(a.rel, '02-Engineering/ADRs/ADR-0001 Use Kafka- for events.md');
  assert.match(a.text, /author: agent:eng-backend/);
  assert.match(a.text, /reviewed: false/);
  assert.match(a.text, /created: 2026-11-15/);
  assert.match(a.text, /related: \["\[\[Other\]\]"\]/);
  const b = new Vault(root).newNote('adr', 'Second', { set: { area: 'platform' }, now: new Date(2026, 10, 15) });
  assert.ok(b.rel.includes('ADR-0002'));
  const w = new Vault(root).newNote('work-item', 'Do thing', { now: new Date(2026, 10, 15) });
  assert.match(w.text, /tags: \[task\]/);
  const s = new Vault(root).newNote('session-log', 'bootstrap', { role: 'librarian', now: new Date(2026, 10, 15) });
  assert.equal(s.rel, '08-Agents/Session-Logs/2026-11/2026-11-15 librarian - bootstrap.md');
  const v2 = new Vault(root);
  for (const rel of [a.rel, b.rel, w.rel, s.rel]) assert.deepEqual(errs(v2, rel), [], rel);
  assert.throws(() => v2.newNote('adr', ''), /title is required/);
  assert.throws(() => v2.newNote('nope', 'x'), /unknown type/);
});

test('guard blocks protected paths and out-of-scope writes', () => {
  const v = new Vault(tmpVault());
  const at = (rel, role) => v.guard(path.join(v.root, rel), role).allow;
  assert.equal(at('scripts/vault.mjs', ''), false);
  assert.equal(at('AGENTS.md', ''), false);
  assert.equal(at('06-Business/Legal/contract.md', ''), false);
  assert.equal(at('_System/Attachments/x.png', ''), true);
  assert.equal(at('02-Engineering/ADRs/x.md', ''), true);
  assert.equal(at('05-Go-To-Market/Content/x.md', 'eng-frontend'), false);
  assert.equal(at('02-Engineering/ADRs/x.md', 'eng-frontend'), true);
  assert.equal(at('01-Product/Specs/x.md', 'product-pm'), true);
  assert.equal(at('docs/getting-started.md', ''), false);
  assert.equal(at('08-Agents/Session-Logs/x.md', 'some-new-role'), true);
  assert.equal(at('02-Engineering/ADRs/x.md', 'some-new-role'), false);
  assert.equal(at('../outside.md', ''), false);
  assert.equal(at('99-Archive/x.md', 'Bad Role'), false);
});

test('guard lets code-repo sessions write outside the vault only with allowOutside', () => {
  const v = new Vault(tmpVault());
  const code = path.join(path.dirname(v.root), 'some-code-repo', 'src', 'x.ts');
  assert.equal(v.guard(code, 'eng-frontend').allow, false);
  assert.equal(v.guard(code, 'eng-frontend', { allowOutside: true }).allow, true);
  assert.equal(v.guard(path.join(v.root, 'AGENTS.md'), 'eng-frontend', { allowOutside: true }).allow, false);
  assert.equal(v.guard(path.join(v.root, '05-Go-To-Market/x.md'), 'eng-frontend', { allowOutside: true }).allow, false);
});

test('dispatcher may update work items and handoffs but not decisions', () => {
  const v = new Vault(tmpVault());
  const at = (rel) => v.guard(path.join(v.root, rel), 'dispatcher').allow;
  assert.equal(at('07-Planning/Work-Items/WI-0001 x.md'), true);
  assert.equal(at('08-Agents/Handoffs/x.md'), true);
  assert.equal(at('02-Engineering/ADRs/x.md'), false);
  assert.equal(at('07-Planning/Plans/x.md'), false);
});

test('orient lists human decisions separately and gates review by type', () => {
  const root = tmpVault();
  const base = { created: '2026-11-01', updated: '2026-11-01', reviewed: false, reviewed_by: '""', tags: '[]', related: '[]' };
  put(root, '08-Agents/Handoffs/2026-11-01 Pick an email provider.md', fm({ ...base, type: 'handoff', status: 'open', author: 'agent:product-pm', from_role: 'product-pm', to_role: 'human', urgency: 'high' }));
  put(root, '08-Agents/Handoffs/2026-11-01 API change for UI.md', fm({ ...base, type: 'handoff', status: 'open', author: 'agent:eng-backend', from_role: 'eng-backend', to_role: 'eng-frontend' }));
  put(root, '02-Engineering/ADRs/ADR-0001 Use x.md', fm({ ...adr({ author: 'agent:eng-backend' }), ...base }));
  put(root, '07-Planning/Work-Items/WI-0001 Do x.md', fm({ ...base, type: 'work-item', status: 'backlog', author: 'agent:product-pm', priority: 'p1', assignee: 'human', area: 'backend' }));
  put(root, '07-Planning/Work-Items/WI-0002 Needs x.md', fm({ ...base, type: 'work-item', status: 'blocked', author: 'agent:product-pm', priority: 'p1', assignee: 'unassigned', area: 'backend', blocked_by: '["[[WI-0001 Do x]]"]' }));
  const out = new Vault(root).orient({ role: '' });
  const block = (title) => out.split(`\n${title}`)[1].split('\n\n')[0];
  assert.match(block('Waiting on you: decisions'), /Pick an email provider \[question, from product-pm, high\]/);
  assert.match(block('Waiting on you: your work items'), /WI-0001 Do x \[p1, backlog, blocks 1\]/);
  assert.doesNotMatch(block('Open handoffs'), /Pick an email provider/);
  const review = block('Agent notes awaiting human review');
  assert.match(review, /ADR-0001/);
  assert.doesNotMatch(review, /WI-0001/);
});

test('Needs Review dashboard filters the same types as config.reviewTypes', () => {
  const v = new Vault(REAL);
  const base = fs.readFileSync(path.join(REAL, '_System/Dashboards/Needs Review.base'), 'utf8');
  const inBase = [...base.matchAll(/type == "([a-z-]+)"/g)].map((m) => m[1]).sort();
  assert.deepEqual(inBase, [...v.config.reviewTypes].sort());
});

const proposal = (extra = {}) => ({ type: 'handoff', status: 'open', created: isoDate(), updated: isoDate(), author: 'agent:product-pm', reviewed: false, reviewed_by: '""', tags: '[]', related: '[]', from_role: 'product-pm', to_role: 'human', kind: 'proposal', urgency: 'normal', ...extra });

test('proposal budget caps new and pending proposals; urgent ones and questions are outside it', () => {
  const root = tmpVault();
  const cap = new Vault(root).config.proposals.dailyCap;
  assert.ok(cap >= 1);
  assert.equal(new Vault(root).proposalBudget().full, false);
  for (let i = 0; i < cap; i++) put(root, `08-Agents/Handoffs/${isoDate()} Proposal ${i}.md`, fm(proposal()));
  const v = new Vault(root);
  const b = v.proposalBudget();
  assert.deepEqual([b.pending, b.createdToday, b.full], [cap, cap, true]);
  assert.throws(() => v.newNote('handoff', 'One more', { role: 'product-pm', set: { kind: 'proposal', to_role: 'human' }, dryRun: true }), /proposal budget full/);
  assert.doesNotThrow(() => v.newNote('handoff', 'Urgent one', { role: 'product-pm', set: { kind: 'proposal', to_role: 'human', urgency: 'high' }, dryRun: true }));
  assert.doesNotThrow(() => v.newNote('handoff', 'Blocking question', { role: 'eng-backend', set: { kind: 'question', to_role: 'human' }, dryRun: true }));
  assert.doesNotThrow(() => v.newNote('handoff', 'For an agent', { role: 'product-pm', set: { kind: 'proposal', to_role: 'eng-backend' }, dryRun: true }));
  assert.match(v.orient({ role: '' }), new RegExp(`proposal budget: pending ${cap}/${cap}, new today ${cap}/${cap} -> FULL`));
});

test('answered proposals from earlier days stop counting; unanswered ones keep counting', () => {
  const root = tmpVault();
  const cap = new Vault(root).config.proposals.dailyCap;
  for (let i = 0; i < cap; i++) put(root, `08-Agents/Handoffs/2020-01-01 Old ${i}.md`, fm(proposal({ created: '2020-01-01', status: 'done' })));
  assert.equal(new Vault(root).proposalBudget().full, false);
  for (let i = 0; i < cap; i++) put(root, `08-Agents/Handoffs/2020-01-02 Waiting ${i}.md`, fm(proposal({ created: '2020-01-02' })));
  const b = new Vault(root).proposalBudget();
  assert.deepEqual([b.pending, b.createdToday, b.full], [cap, 0, true]);
});

test('researcher and reviewer roles can only write notes in their lanes', () => {
  const v = new Vault(tmpVault());
  const at = (role, rel) => v.guard(path.join(v.root, rel), role).allow;
  assert.equal(at('researcher', '01-Product/Research/R.md'), true);
  assert.equal(at('researcher', '00-Inbox/x.md'), true);
  assert.equal(at('researcher', '02-Engineering/ADRs/x.md'), false);
  assert.equal(at('researcher', '07-Planning/Work-Items/WI-0001 x.md'), false);
  assert.equal(at('researcher', '01-Product/Specs/x.md'), false);
  assert.equal(at('researcher', '_System/Research Scope.md'), false);
  assert.equal(at('reviewer', '08-Agents/Handoffs/x.md'), true);
  assert.equal(at('reviewer', '01-Product/Research/R.md'), false);
  assert.equal(at('reviewer', '07-Planning/Work-Items/WI-0001 x.md'), false);
});

test('every template matches the config (keys, status default, sections)', () => {
  const v = new Vault(REAL);
  for (const [name, t] of Object.entries(v.config.types)) {
    const rel = `_System/Templates/tpl-${name}.md`;
    assert.ok(v.notes.has(rel), `missing ${rel}`);
    const n = v.notes.get(rel);
    const { fm: f } = parseFrontmatter(splitFrontmatter(n.text.replace(/<%[^%]*%>/g, '2026-01-01')).raw);
    assert.equal(f.type, name, `${rel} type`);
    for (const k of ['created', 'updated', 'author', 'reviewed', 'reviewed_by', 'tags', 'related', ...t.props]) assert.ok(k in f, `${rel} missing key ${k}`);
    if (t.statuses) assert.ok(t.statuses.includes(f.status) && f.status === t.defaultStatus, `${rel} status`);
    for (const k of t.required) assert.ok(k in f, `${rel} required ${k} absent`);
    for (const h of t.sections) assert.ok(new RegExp(`^## ${h}$`, 'm').test(n.text), `${rel} section ${h}`);
  }
});

test('the real vault lints clean (no errors)', () => {
  const v = new Vault(REAL);
  const all = [...v.notes.keys()].flatMap((rel) => v.lintNote(rel).filter((i) => i.level === 'error').map((i) => `${rel}: ${i.msg}`));
  assert.deepEqual(all, []);
});
