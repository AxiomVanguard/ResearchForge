'use strict';
const assert = require('assert'), path = require('path'), cp = require('child_process');
const script = path.join(__dirname, '..', 'skills', 'research-write', 'scripts', 'prose-check.js');
function run(text, expected) {
  const r = cp.spawnSync(process.execPath, [script], {input: text, encoding:'utf8'});
  assert.strictEqual(r.status, expected, r.stderr + r.stdout);
  return expected === 2 ? null : JSON.parse(r.stdout);
}
const good = '在 20 ℃ 下进行试验。两组差异无统计学意义（P＝0.21）。';
assert.deepStrictEqual(run(good, 0).findings, []);
const bad = '两组差异未达到统计显著水平（P＝0.21）。\n结论的适用范围限于该温度。';
const issues = run(bad, 1).findings;
assert(issues.some(x => x.rule === 'statistical-terminology' && x.line === 1));
assert(issues.some(x => x.rule === 'possible-defensive-note' && x.line === 2));
assert(run('由于材料与温度同时变化，无法区分两者的独立影响。', 1).findings.some(x => x.rule === 'possible-defensive-note'));
assert(run('样品均仅检出组分 X。上述结果为后续研究提供了数据参考。', 1).findings.some(x => x.rule === 'generic-ending'));
assert(run('两组差异无统计学意义，本研究未获得支持处理有效的统计学证据。', 1).findings.some(x => x.rule === 'possible-defensive-note'));
run('', 2);
console.log('PASS 6 prose hint cases (including genuine limitations requiring judgment).');
