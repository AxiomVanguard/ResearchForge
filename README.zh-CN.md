# ResearchForge｜科研工具箱

[![Release](https://img.shields.io/github/v/release/AxiomVanguard/ResearchForge?color=176B87&label=release)](https://github.com/AxiomVanguard/ResearchForge/releases/latest) [![CI](https://github.com/AxiomVanguard/ResearchForge/actions/workflows/validate.yml/badge.svg?branch=main)](https://github.com/AxiomVanguard/ResearchForge/actions/workflows/validate.yml) [![Skills](https://img.shields.io/badge/skills-13-237f7c)](skills/) [![Playbooks](https://img.shields.io/badge/playbooks-12-375e97)](skills/research-mode/references/routing.md) [![Node](https://img.shields.io/badge/Node.js-14%2B-397a3b)](package.json) [![License](https://img.shields.io/badge/license-MIT-7f64a5)](LICENSE)

![科研总控架构：五大模块](docs/assets/researchforge.svg)

**从研究问题到可复现结果。** 一套面向 Codex 的本地优先科研工具箱，包含十三个可独立调用的 Skill 和对应的可执行工具，不局限于某个学科，也不要求每次加载全部技能。

[English](README.md) · [完整案例](examples/toolbox/README.md) · [测试说明](tests/README.md) · [版本记录](CHANGELOG.md)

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
| 写作质控 | research-revision | 按反馈修改并检查保护项，支持可选 Word 内容快照 |
| 结果复现 | research-reproduce | 记录输入、配置、代码和输出哈希，检查文件漂移 |

## 科研质检台 Research Doctor：五分钟上手

![同一虚构案例的健康版与错误版](docs/assets/doctor.svg)

    node toolbox.js doctor-demo doctor-demo-output

解压项目后，使用 Node.js 14+ 运行命令并打开新目录中的 clean-report.html 和 faulty-report.html。无需 AI 模型、API 密钥或安装 npm 依赖。健康版十项核查通过，错误版故意写入四类问题，报告逐项定位。也可以用 doctor list、doctor run ROOT doctor.json 和 doctor-eval 运行固定的核查助手与独立合成测试。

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

## 先体验，不必安装 Skill

下载或 clone 仓库，电脑需要 Node.js 14+。本地工具无需安装第三方依赖，不需要 API 密钥。

```sh
node toolbox.js help
node toolbox.js demo
node toolbox.js demo demo-output
```

最后一个命令会生成一个新的 `demo-output` 目录，里面有 JSON 检查报告、统计结果、SVG 科研图和复现清单。通过一个合成研究案例，贯穿十项工具，演示如何发现缺失引用、重复样本、异常数据、论文数据过期、验证不足和输出变化。

## 核对关联文档和试验记录（v0.4.0）

~~~sh
node toolbox.js demo-audit
node toolbox.js audit find examples/audit search.json
node toolbox.js audit run examples/audit plan.json
~~~

[虚构的信号灯案例](examples/audit/plan.json)用五条源记录核对三份文档中的六处数值。其中四次读数来自两个样品，按样品和阶段划分后有三组，一组进行了重复测量。演示程序会把一条模拟结果写成实测，再检查能否发现错误。随后它在临时副本中修改一条源记录，列出需要复查的两份文档。独立的预测文件不受影响。

`find` 只在明确列出的本地 UTF-8 文件中查找原词，给出行号。`run` 检查 JSON 记录，以及 Markdown 和 TXT 中明确标记的记录。它先核对版本、工况、测点、参照点和来源，再比较数值。把上次的报告文件名加在方案文件名后面，就能查看文件变化和影响范围。详见[输入格式与限制](skills/research-check/references/audit.md)。

PDF、DOCX 和 PPTX 会列为未支持的格式。正文语义、图片、来源真实性和样品独立性仍需人工核实。只选择已经确认可以读取的文件。

## 跨格式提取与科研核查（v0.5.0）

新增可选 Python 3.10+ 辅助脚本：从明确选定的 Word、PPT、Excel、PDF 文本层、HTML、CSV 和文本文件提取候选内容与定位，支持科学计数法、千分位；PDF 需要本地 pypdf 或 pdfplumber，不识别扫描图片，也不计算公式。通过 RESEARCHFORGE_PYTHON 指定已有解释器。原有 Node.js 审计功能继续可用。

    node toolbox.js extract scan ROOT "pulse|duration" note.docx report.pptx
    node toolbox.js doc-snapshot before.pptx

同时增强按工况核查、数据来源标记、试件与阶段统计、引用影响范围和限定修改对象。提取结果仍需确认原文语义；文件位置不是完整引用验证，样品编号数量不证明试件独立性，文档快照不替代版式检查。见[提取规则](skills/research-check/references/documents.md)与[保护修改](skills/research-revision/references/documents.md)。

## 安装进 Codex

新版功能放在 `research-check` 中，仍然是 13 项技能。可在新的目录试装这一项。Windows 用 `./install.ps1 -Destination ./preview-skills -Skills research-check`，其他平台用 `sh install.sh ./preview-skills research-check`。已经安装旧版的用户可以先比较两份目录，保留自己的修改。直接运行工具箱无需安装。


首次安装时 Windows PowerShell 运行 `.\install.ps1`；Mac/Linux 运行 `sh install.sh`。可传入实际 skills 目录。脚本不覆盖已有技能。

已安装旧版六项技能的用户，只需安装四项新增技能：

```powershell
.\install.ps1 -Destination 'D:\my-codex-home\skills' -Skills research-literature,research-data,research-analysis,research-reproduce
```

```sh
sh install.sh /path/to/codex/skills research-literature research-data research-analysis research-reproduce
```

已安装 v0.2 的用户，只需添加新增的三项技能：

~~~powershell
.\install.ps1 -Destination 'D:\my-codex-home\skills' -Skills research-mode,research-design,research-write
~~~

~~~sh
sh install.sh /path/to/codex/skills research-mode research-design research-write
~~~

自然语言可尝试自动触发，显式输入 `$research-data` 等名称更可靠。其他兼容客户端按其官方技能目录安装。

## 使用场景

- 文献：“核验正文引用是否能在我的文献库找到，标记重复 DOI 和缺失原文。”
- 数据：“检查这份试验或模拟结果的单位、缺失值和样本编号，不改原数据。”
- 分析：“按工况分组统计，对比参数变化，并生成标注单位的图。”
- 写作：“按最新结果核对报告和图表，检查修改有没有误伤正确内容。”
- 复现：“保存这次运行的输入与结果清单，下次计算先检查版本有没有变化。”

[Evidence Loop](https://github.com/AxiomVanguard/evidence-loop-for-codex) 作为配套执行与验证流程，可与工具箱协作，不是强制依赖。

## 验证与边界

运行 `npm test`，包括原有 34 组测试、17 组 Research Mode 测试、15 组关联文档核查测试、18 步工具箱案例和 13 步中断恢复案例。Windows 另有可选 DOCX 快照测试。文献工具检索本地文献库，不直接联网抓取全文；Skill 可根据客户端能力调用外部学术检索。数值描述、单因素敏感性和文件哈希不能替代科学判断、完整统计推断或实际复现实验。尚未完成真实任务的 AI 效率对照，不承诺固定百分比提升。

本项目遵循 MIT 授权。示例均为合成数据，原始输入文件不被修改，不收集凭据、不上传真实研究资料。
