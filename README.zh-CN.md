# ResearchForge｜科研工具箱

![ResearchForge｜基于证据的科研工作流](docs/assets/researchforge-banner.png)

[![Release](https://img.shields.io/github/v/release/AxiomVanguard/ResearchForge?color=176B87&label=release)](https://github.com/AxiomVanguard/ResearchForge/releases/latest) [![CI](https://github.com/AxiomVanguard/ResearchForge/actions/workflows/validate.yml/badge.svg?branch=main)](https://github.com/AxiomVanguard/ResearchForge/actions/workflows/validate.yml) [![Skills](https://img.shields.io/badge/skills-13-237f7c)](skills/) [![Playbooks](https://img.shields.io/badge/playbooks-12-375e97)](skills/research-mode/references/routing.md) [![Node](https://img.shields.io/badge/Node.js-14%2B-397a3b)](package.json) [![License](https://img.shields.io/badge/license-MIT-7f64a5)](LICENSE) [![Local-first](https://img.shields.io/badge/local--first-no%20API%20key-157a76)](skills/research-mode/references/doctor.md)

**让 AI 辅助科研有依据、能核查、可复现。** 从确定研究问题到最终报告，ResearchForge 将独立科研 Skill、可续接的工作流程和可执行的质检工具组合在一起，不局限于单一学科。

[快速体验](#快速体验) · [科研质检台](#科研质检台-research-doctor) · [技能总览](#13-项科研技能) · [安装](#安装进-codex) · [测试说明](tests/README.md) · [版本记录](CHANGELOG.md) · [English](README.md)

**64 秒产品宣传片：** [观看 / 下载 MP4](https://github.com/AxiomVanguard/ResearchForge/releases/download/v0.6.0/ResearchForge_v0.6_Product_Film_CN.mp4)。动效介绍 13 项技能和科研质检台，图形均为示意。

## 为什么使用 ResearchForge？

| 有依据地规划 | 发现科研错误 | 保留进度与复现记录 |
|---|---|---|
| 将目标拆解成可检查的科研步骤，明确证据与完成标准。 | 核对文档数据、引用、样本编号及修改内容，定位差异来源。 | 保存已验证的检查点，发现输入变更，只复查受影响的工作。 |

使用时分为两层：Skill 指导 Codex 如何完成科研任务，本地程序负责验证可明确检查的材料。Research Doctor 将 11 类检查工具组合在一份明确的质检计划中。

## 快速体验

多份报告核对同一结果，直接用 `research-check`。只改一页讲稿备注，用 `research-revision` 核对最新手改稿，再到演示者视图查看成品。设计对照试验并根据结果写报告时，各阶段相互依赖，可以用 `research-mode` 先说明比较基准、每组数据的用途和停止条件。

v0.7.0 在设计试验时比较新增工况的研究价值、经费和工时。写作沿用作者文风，保留专业术语和影响结论的不确定性。v0.7.2 将写作和局部改稿组织为事实筛选、段落重组及事实与语言验收，并提供可选的本地中文措辞提示工具。跨端接续先核对当前原件，重复归档时内容没有变化就不改写记录。详见[虚构用例与人工检查方法](tests/README.md#scoped-workflows-v070)。

不必先安装 Skill。下载[最新版](https://github.com/AxiomVanguard/ResearchForge/releases/latest)并解压，使用 Node.js 14+ 运行：

```sh
node toolbox.js doctor-demo doctor-demo-output
```

打开生成的两份 HTML 报告对比结果。这个合成案例无需 AI 模型、API 密钥和 npm 依赖。

[安装技能](#安装进-codex)后，也可以直接对 Codex 说：

> 使用 $research-mode 组织这项科研任务，核实证据、保存检查点。定稿前使用 Research Doctor 核查已经确认的文件。

## 科研质检台 Research Doctor

![同一虚构案例的健康版与错误版](docs/assets/doctor.svg)

打开新目录中的 **clean-report.html** 和 **faulty-report.html**。健康版十项核查通过，错误版故意写入四类问题，报告逐项定位。也可以用 doctor list、doctor run ROOT doctor.json 和 doctor-eval 运行固定的核查助手与独立合成测试。

质检台将数值与文档核对、数据、来源、文献、逻辑、改稿、文件哈希、设计、写作和可选提取能力统一在同一个明确计划中。缺失或未核实的关键证据会阻塞相关下游，其他独立检查仍可执行。只读取用户确认的文件，不执行计划中的任意指令、不上传资料、不改原文件。12 个独立植入错误案例用于验证对应检查，不代表 AI 效率或真实课题准确率。详见[输入与输出约定](skills/research-mode/references/doctor.md)。

## Research Mode｜科研总控模式

不用自己挑十几个技能。对较复杂的任务，向 Codex 输入 `$research-mode` 和你的具体目标，模式会选择最合适的流程，按需要组合已有技能。当前包含 **12 套科研流程、60 个具体步骤、12 条科研原则**，覆盖研究选题、文献综述、参数溯源、实验设计、数据校验、分析与图表、模型验证、论文撰写、批注修订、结果审计、断点恢复和复现记录。

每个步骤有输入、依赖、预期产物和可检查的完成条件。换对话时可读取保存的计划与检查点；若上游输入变化，只重新检查受影响的工作。没有安装某专用技能时采用等价的手动或专业工具，不跳过必须的检查。

~~~sh
node toolbox.js mode list
node examples/mode/demo.js mode-output
~~~

![合成案例实际执行结果](docs/assets/mode-demo.svg)

[断点恢复合成案例](examples/mode/README.md)：用最新导出修正旧报告中的一个值，保留未核实的单位换算说明和原始文件；同时演示缺少实验工况和写作证据的检查。该流程模拟不代表 AI 实际节省时间的效果。运行案例后可直接打开 dashboard-before.html 和 dashboard-after.html，查看本地交互式检查报告。自己的计划和检查点也可用 mode report 生成 HTML；包含真实科研信息的报告只保留在本地，不自动上传。

![ResearchForge 模块架构](docs/assets/researchforge.svg)

## 独立运行工具

下载或 clone 仓库，电脑需要 Node.js 14+。本地工具无需安装第三方依赖，不需要 API 密钥。

```sh
node toolbox.js help
node toolbox.js demo
node toolbox.js demo demo-output
```

最后一个命令会生成一个新的 `demo-output` 目录，里面有 JSON 检查报告、统计结果、SVG 科研图和复现清单。通过一个合成研究案例，贯穿十项工具，演示如何发现缺失引用、重复样本、异常数据、论文数据过期、验证不足和输出变化。

## 核对关联文档和试验记录

~~~sh
node toolbox.js demo-audit
node toolbox.js audit find examples/audit search.json
node toolbox.js audit run examples/audit plan.json
~~~

[虚构的信号灯案例](examples/audit/plan.json)用五条源记录核对三份文档中的六处数值。其中四次读数来自两个样品，按样品和阶段划分后有三组，一组进行了重复测量。演示程序会把一条模拟结果写成实测，再检查能否发现错误。随后它在临时副本中修改一条源记录，列出需要复查的两份文档。独立的预测文件不受影响。

`find` 只在明确列出的本地 UTF-8 文件中查找原词，给出行号。`run` 检查 JSON 记录，以及 Markdown 和 TXT 中明确标记的记录。它先核对版本、工况、测点、参照点和来源，再比较数值。把上次的报告文件名加在方案文件名后面，就能查看文件变化和影响范围。详见[输入格式与限制](skills/research-check/references/audit.md)。

PDF、DOCX 和 PPTX 会列为未支持的格式。正文语义、图片、来源真实性和样品独立性仍需人工核实。只选择已经确认可以读取的文件。

## 跨格式提取与科研核查

新增可选 Python 3.10+ 辅助脚本：从明确选定的 Word、PPT、Excel、PDF 文本层、HTML、CSV 和文本文件提取候选内容与定位，支持科学计数法、千分位；PDF 需要本地 pypdf 或 pdfplumber，不识别扫描图片，也不计算公式。通过 RESEARCHFORGE_PYTHON 指定已有解释器。原有 Node.js 审计功能继续可用。

    node toolbox.js extract scan ROOT "pulse|duration" note.docx report.pptx
    node toolbox.js doc-snapshot before.pptx

同时增强按工况核查、数据来源标记、试件与阶段统计、引用影响范围和限定修改对象。提取结果仍需确认原文语义；文件位置不是完整引用验证，样品编号数量不证明试件独立性，文档快照不替代版式检查。见[提取规则](skills/research-check/references/documents.md)与[保护修改](skills/research-revision/references/documents.md)。

## 13 项科研技能

| 模块 | 技能 | 实际用途 |
|---|---|---|
| 总控协调 | research-mode | 根据目标路由任务、组织流程、保存验证状态并断点续接 |
| 科研管理 | research-design | 生成实验设计条件矩阵，检查计划与实际工况覆盖 |
| 写作质控 | research-write | 按证据组织写作结构，标记无依据和有条件的主张 |
| 科研管理 | research-context | 接续研究进度，识别失效方案和文件变化 |
| 科研管理 | research-filter | 按证据、可行性、验证条件筛选研究方向 |
| 文献证据 | research-literature | 检索已导出的文献库，查重、核对 DOI 和引用键 |
| 文献证据 | evidence-trace | 追溯参数、公式和观点依据，核验实际原文 |
| 数据分析 | research-data | 校验实验/模拟数据类型、缺失、区间和样本键，生成独立清洗结果 |
| 数据分析 | research-analysis | 分组统计、单因素敏感性分析、带单位的 SVG 散点图 |
| 写作质控 | research-check | 用 `check` 核对数值和单位，用 `audit` 查来源、重复读数和受影响的文档 |
| 写作质控 | research-review | 审查研究问题、方法、证据、验证和结论的逻辑关系 |
| 写作质控 | research-revision | 按反馈修改并检查保护项，支持可选 Word/PPT 内容快照 |
| 结果复现 | research-reproduce | 记录输入、配置、代码和输出哈希，检查文件漂移 |

## 安装进 Codex

将 `skills/` 下完整技能目录复制到实际 Codex skills 目录（`$CODEX_HOME/skills` 或 `~/.codex/skills`）。安装脚本会提前检查目标，不覆盖已有技能。

| 平台 | 首次安装 |
|---|---|
| Windows PowerShell | `.\install.ps1` |
| macOS/Linux | `sh install.sh` |

只想体验科研总控，可先安装至一个**新的**预览目录：

```powershell
.\install.ps1 -Destination ./preview-skills -Skills research-mode
```

```sh
sh install.sh ./preview-skills research-mode
```

已经安装旧版的用户，请比较新旧技能目录并保留原有修改，再选择需要更新的技能。可以为安装脚本传入实际目标目录及技能名称。其他兼容客户端按其文档指定的技能目录安装。自然语言可以尝试触发，显式输入 `$research-mode` 等名称更可靠。

## 使用场景

- 文献：“核验正文引用是否能在我的文献库找到，标记重复 DOI 和缺失原文。”
- 数据：“检查这份试验或模拟结果的单位、缺失值和样本编号，不改原数据。”
- 分析：“按工况分组统计，对比参数变化，并生成标注单位的图。”
- 写作：“按最新结果核对报告和图表，检查修改有没有误伤正确内容。”
- 复现：“保存这次运行的输入与结果清单，下次计算先检查版本有没有变化。”

[Evidence Loop](https://github.com/AxiomVanguard/evidence-loop-for-codex) 作为配套执行与验证流程，可与工具箱协作，不是强制依赖。

## 验证与边界

v0.7.2 包含 **82 组 Node.js 回归测试、6 个措辞检查用例、7 组可选 Python 文档测试**和 12 个分别植入的错误案例。运行 `npm test` 可复现 Node.js 测试，也包括 18 步工具箱案例与 13 步中断恢复案例。这些均为确定性的合成测试，不是 AI 性能或科研正确率的评测。Windows 另有可选 DOCX 快照测试。文献工具检索本地文献库，不直接联网抓取全文；Skill 可根据客户端能力调用外部学术检索。数值描述、单因素敏感性和文件哈希不能替代科学判断、完整统计推断或实际复现实验。尚未完成真实任务的 AI 效率对照，不承诺固定百分比提升。

本项目遵循 MIT 授权。示例均为合成数据，原始输入文件不被修改，不收集凭据、不上传真实研究资料。
