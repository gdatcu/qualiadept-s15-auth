// Rezumatul rularii, scris ca adnotari (citite de Quick prin API).
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
const enc = (s) => s.replace(/%/g, '%25').replace(/\r/g, '').replace(/\n/g, '%0A');
const note = (title, body) => console.log(`::notice title=${title}::${enc(body.slice(0, 7000))}`);
const read = (f) => (existsSync(f) ? readFileSync(f, 'utf8') : `(lipseste ${f})`);
const tail = (s, n) => s.split('\n').slice(-n).join('\n');
const head = (s, n) => s.split('\n').slice(0, n).join('\n');
note('diag', read('diag.txt').slice(0, 6900));
note('versions', read('versions.txt') + '\n--- install (tail)\n' + tail(read('install.txt'), 8));
note('hygiene', tail(read('hygiene.txt'), 60));
note('typecheck', head(read('typecheck.txt'), 80));
const list = read('list.txt');
const perProject = {};
for (const m of list.matchAll(/^\s*\[([^\]]+)\]/gm)) perProject[m[1]] = (perProject[m[1]] || 0) + 1;
note('list', JSON.stringify(perProject) + '\n' + tail(list, 3) + '\n' + read('list-extra.txt').slice(0, 4000));
const fails = [];
for (const [tag, file, txt] of [['live', 'results.json', 'tests.txt'], ['global', 'results-global.json', 'tests-global.txt'], ['local', 'results-local.json', 'tests-local.txt']]) {
  if (!existsSync(file)) { note('tests-' + tag, file + ' lipseste\n' + tail(read(txt), 60)); continue; }
  const r = JSON.parse(readFileSync(file, 'utf8'));
  const byProject = {};
  const walk = (suite, f) => {
    for (const spec of suite.specs || []) {
      for (const t of spec.tests || []) {
        const p = t.projectName; byProject[p] = byProject[p] || { ok: 0, bad: 0, flaky: 0, skip: 0 };
        const k = t.status === 'expected' ? 'ok' : t.status === 'unexpected' ? 'bad' : t.status === 'flaky' ? 'flaky' : 'skip';
        byProject[p][k]++;
        if (t.status === 'unexpected' || t.status === 'flaky') {
          const res = t.results[t.results.length - 1] || {};
          const err = (res.error && (res.error.message || '')) || (res.errors && res.errors[0] && res.errors[0].message) || '';
          fails.push(`(${tag}) [${p}] ${spec.file || f}:${spec.line} › ${spec.title} (${t.status})\n  ${err.replace(/\u001b\[[0-9;]*m/g, '').split('\n').slice(0, 6).join('\n  ')}`);
        }
      }
    }
    for (const s of suite.suites || []) walk(s, suite.file || f);
  };
  for (const s of r.suites || []) walk(s, s.file);
  note('tests-' + tag, JSON.stringify(r.stats) + '\n' + JSON.stringify(byProject) + '\nerrors: ' + (r.errors || []).map((e) => (e.message || '').slice(0, 400)).join(' | '));
}
const ctx = []; const walkDir = (d) => { if (!existsSync(d)) return; for (const f of readdirSync(d)) { const p = d + '/' + f; if (statSync(p).isDirectory()) walkDir(p); else if (f === 'error-context.md') ctx.push(p); } };
walkDir('test-results');
ctx.slice(0, 3).forEach((p, i) => note('ctx-' + (i + 1), p + '\n' + read(p).slice(0, 5000)));
const chunks = []; let cur = '';
for (const f of fails) { if ((cur + f).length > 6500) { chunks.push(cur); cur = ''; } cur += f + '\n\n'; }
if (cur) chunks.push(cur);
chunks.slice(0, 8).forEach((c, i) => note(`fail-${i + 1}`, c));
if (chunks.length > 8) note('fail-more', `${fails.length} esecuri in total, afisate primele ~8 blocuri`);
