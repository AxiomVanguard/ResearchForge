'use strict';
// Local, read-only style hints. Findings prompt human/model review; they are not automatic edits
// and do not determine scientific validity or whether an actual limitation is relevant.
const fs = require('fs');
const rules = [
  ['statistical-terminology', /统计显著水平|统计学意义不显著/g, 'Review the reported statistical conclusion and use established terminology; preserve the stated alpha and P value.'],
  ['compressed-wording', /均仅检出|均只检出/g, 'Check whether complete words and a clear verb/condition relationship would read more naturally; keep valid technical terms.'],
  ['generic-ending', /(?:为[^。！？；\n]{0,30}(?:奠定[^。！？；\n]{0,8}基础|提供[^。！？；\n]{0,12}(?:理论支撑|理论依据|数据参考|重要参考)))/g, 'If this is only a generic closing claim, delete it; keep a concrete, evidenced research implication.'],
  ['possible-defensive-note', /不能(?:证明|保证|推断|判断|估算)|无法(?:据此|确定|识别|区分|评价)|不宜(?:据此|预测|估算)|尚(?:需|待)[^。！？；\n]{0,20}(?:验证|试验|研究)|(?:适用范围|结论|趋势)[^。！？；\n]{0,20}(?:仅限于|限于|仍需)|(?:未|没有)获得[^。！？；\n]{0,35}(?:证据|支持)|未(?:开展|考察|研究|报告|详述)[^。！？；\n]{0,30}/g, 'Compare with the actual paragraph purpose. Remove redundant/unrelated warnings entirely; keep necessary scientific limits or genuine negative findings.']
];
function review(text) {
  if (typeof text !== 'string' || !text.trim() || Buffer.byteLength(text, 'utf8') > 1024 * 1024) throw new Error('Expected nonempty UTF-8 prose of at most 1 MiB.');
  const findings = [];
  for (const [id, regex, advice] of rules) {
    for (const match of text.matchAll(regex)) {
      const preceding = text.slice(0, match.index);
      findings.push({rule: id, line: preceding.split('\n').length, column: Array.from(preceding.slice(preceding.lastIndexOf('\n') + 1)).length + 1, text: match[0], advice});
    }
  }
  return {status: findings.length ? 'review-needed' : 'no-patterns-found', findings, scope: 'Pattern-based wording hints only; review facts, paragraph logic, terminology and material limits independently.'};
}
if (require.main === module) {
  try {
    const args = process.argv.slice(2);
    const text = args.length === 2 && args[0] === '--text' ? args[1] : args.length === 0 ? fs.readFileSync(0, 'utf8') : null;
    const result = review(text);
    process.stdout.write(JSON.stringify(result, null, 2) + '\n');
    process.exitCode = result.findings.length ? 1 : 0;
  } catch (e) { process.stderr.write(e.message + '\n'); process.exitCode = 2; }
}
module.exports = {review};
