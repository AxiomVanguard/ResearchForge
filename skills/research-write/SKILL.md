---
name: research-write
description: Draft or restructure research manuscripts, reports, abstracts and responses around a contribution-led argument using verified claim packets, source locators and warranted qualifiers; separate observations, derivations, literature and assumptions. Use for writing from available evidence or targeted feedback, not inventing findings. Chinese triggers include 论文写作、文献综述、文字润色、论点、章节组织。
---
# Research Write

1. Establish the reader, purpose, intended scope and current source artifacts. Separate observed data, simulations, literature, derivations and assumptions. For a proposal, write proposed work as proposed.

2. **Write from the research, not the source sentences.** For ordinary polishing, silently work through the following three passes before returning the complete paragraph. Preserve the original meaning, not its syntax or sentence boundaries.
   - **Understand:** Put the substantive facts into plain, complete statements as if explaining the study to a colleague. Identify the actual research object, what the researchers did and in what order, which conditions belong to which group, what they measured, and what they found. Before writing, put each statement in one of three internal lists: **keep** the research facts, actual actions, data, references and genuine negative findings; **qualify** only a limit that changes interpretation of an actual claim; **omit** unrelated statements about missing work, hypothetical inferences the paragraph never makes, and generic significance/future-work endings. “Preserve the original meaning” means preserve the substantive research content, not every original sentence. Exclude the entire omitted statement from the material used to compose, including both the missing-method premise and any conclusion about an unasserted inference. Do not paraphrase it into a positive-sounding caution or scope sentence. Once the actual conditions convey a necessary scope, do not repeat that scope as a warning. Retain the limitation when the paragraph specifically evaluates evidence or makes the relevant inference.
   - **Compose:** Set the original phrasing aside. Use the factual statements to write a new passage that is easy to follow on first reading. Plan the main assertion of each sentence before drafting, in the order the reader needs it. In a complex selection-and-comparison passage, make the screening result a complete assertion first: state the population, the count and the eligibility finding (with the condition attached to the correct verb). In the next sentence, refer to that subset and state the grouping or comparison. Then describe the measurements and findings. Group related results naturally. Other purposes may call for a different order, such as a research question followed by evidence and interpretation. Use the author's voice and established terminology, with complete subjects and verbs, natural transitions, and a mixture of sentence lengths. Express necessary scope through actual conditions and measurements when possible. End when the intended information is conveyed.
   - **Review and revise:** Treat the first draft as provisional. Read it against these four questions and revise the wording until the answers are satisfactory:
     1. Are all actual facts and relationships preserved (numbers, units, timing, eligibility, group assignments, inference, citations and necessary qualifications)?
     2. Does every sentence belong to the paragraph's actual purpose? Check against the keep/qualify lists. Remove entire omitted statements, including reworded audit notes, redundant scope warnings and generic claims of future value. If the study design and measurement conditions already communicate the necessary scope, stop after reporting them and the findings. In a descriptive results paragraph, an explicitly reported nonsignificant comparison already conveys the statistical result; do not repeat it as “不能证明有效” or “未获得支持有效的统计学证据” unless the paragraph specifically discusses effectiveness or evidence strength. Retain genuine negative findings and material limitations.
     3. Can a reader understand the paragraph without rearranging facts? For complex screening and comparison, state the screening result as a full sentence before introducing the groups. A result phrased as a long modifier or as “selected N, which met the condition” may still obscure the eligibility relationship. State the criterion directly, then refer to that subset in the group comparison.
     4. Does it sound like clear prose written by a researcher? Use complete subjects, verbs and objects; prefer familiar academic collocations and explicit relations over compressed noun strings. In Chinese, for example, write “在指定位置检测到变化” rather than the compressed “检出指定位置变化” where the former expresses the same fact more naturally. Keep longer sentences whose logic is clear.
     Recompose a failed sentence together with its neighbors, then recheck any affected facts. For Chinese prose, when Node.js is available, run the local read-only script scripts/prose-check.js on the actual proposed final text (UTF-8 stdin or --text followed by the draft). Inspect each reported phrase and revise inappropriate wording; deliberately retain necessary scientific limits. A clean pattern scan is not enough to establish quality. Recheck the revised draft as needed. Return the revised passage, not the preliminary draft.

3. For substantial writing, build a [claim packet](references/packet.md) when several claims require evidence tracking. Inspect actual passages, calculations and figures, verify material claims, numbers and citations against the source artifacts and bibliography, and reuse verified records. Add specialist checks only for relevant unresolved evidence. Do not invent claims, causation, novelty, citations or results.

4. Use natural, discipline-appropriate academic language. In Chinese prose, write complete words and verbs (e.g. “已经”, “只检测到”, “每隔 30 天”), using recognized technical terms, symbols and journal conventions when appropriate. A reported nonsignificant difference may be expressed as “差异无统计学意义（P＝0.28）”; “显著性水平” is the decision threshold alpha, rather than the observed P value. Preserve the statistical conclusion and do not equate nonsignificance with equivalence. In a review, explain the findings that address the research question; in a discussion, explain implications and meaningful limits. Neither needs a routine significance statement or defensive ending.

5. Deliver the requested text; for a short polish return just the revised paragraph unless asked to explain. For scoped documents, apply the content and language review to all revised titles, paragraphs, tables, captions and notes, and preserve unaffected content using research-revision when available. Report material evidence gaps once, separately where appropriate.

## 中文写作示范（虚构）

**原文**

从 40 份候选薄膜中选取 8 份仅检出组分 X 的试样，与 12 份参照试样比较。20 ℃ 下每隔 10 天测定一次透过率，30 天内处理组各次平均透过率均显著较高。第 30 天时，两组厚度差异未达到统计显著水平（P＝0.28），处理组平均透过率高 3.5 个百分点（P＝0.02）。原文未详述长期老化测试方法，因而不能预测全年性能。

**理解后再写（内部事实）**

研究对象为 40 份候选薄膜；其中 8 份只检测到组分 X。以这 8 份为处理组，另有 12 份参照试样。测量条件为 20 ℃，每隔 10 天测一次透过率，共 30 天。每次测量时处理组平均透过率显著较高。第 30 天的透过率差值为 3.5 个百分点（P＝0.02）；厚度差异无统计学意义（P＝0.28）。本段报告 30 天内的结果，没有讨论全年预测。

**改稿**

研究人员对 40 份候选薄膜进行了筛选，其中 8 份试样只检测到组分 X。研究人员将这 8 份试样作为处理组，与另外 12 份参照试样进行比较。试验在 20 ℃ 下进行，每隔 10 天测定一次透过率，结果显示，30 天内处理组在各测定时点的平均透过率均显著高于参照组。第 30 天时，处理组的平均透过率比参照组高 3.5 个百分点（P＝0.02），而两组厚度的差异无统计学意义（P＝0.28）。

写作时先确定句子要表达的主要事实，再组织文字：第一句说明筛选结果（40 份候选薄膜中，8 份只检测到组分 X），第二句说明这 8 份如何参与比较，后两句描述测量和结果。若改稿仍将“仅检出组分 X”作为长定语塞进“选取……与……比较”的句式，就把前两句重新构思，直到筛选结果本身成为完整陈述。其他段落按其目的安排，各句有清楚的主线即可，不按固定字数拆句。假设统计检验的显著性水平为 0.05，数值及原报告结论保持不变。

## Other examples (fictional)

- “At 25 °C, the simulated response was 14 ms.” The simulation label and condition convey the scope of this result. A physical-performance disclaimer is unnecessary unless actual performance is being discussed. Similarly, a descriptive passage saying “在 20 ℃ 下进行试验，平均响应时间为 14 ms。未考察其他温度，不能判断其他温度的响应。” should simply say “在 20 ℃ 下进行试验，平均响应时间为 14 ms。” Do not turn the deleted sentence into “结论的适用范围限于该温度” or “其他温度尚需进一步验证”; the stated test condition already gives the scope.
- “The test compared two material–curing-temperature combinations: material X at 15 °C and material Y at 30 °C. After 14 days, their compressive strengths were 21 and 27 MPa, respectively.” If the paragraph specifically interprets an independent material effect, explain that this design does not isolate it.
- “在试件尺寸、加载速率及养护温度相同的条件下，A 组和 B 组的峰值荷载分别为 4.2 kN 和 4.8 kN。” A longer sentence is appropriate when it is already clear.
