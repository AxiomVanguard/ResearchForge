# ResearchForge｜科研工具箱

**从研究问题到可复现结果。** 一套面向 Codex 的本地优先科研工具箱，包含十个可独立调用的 Skill 和对应的可执行工具，不局限于某个学科，也不要求每次加载全部技能。

[English](README.md) · [完整案例](examples/toolbox/README.md) · [测试说明](tests/README.md)

| 模块 | 技能 | 实际用途 |
|---|---|---|
| 科研管理 | research-context | 接续研究进度，识别失效方案和文件变化 |
| 科研管理 | research-filter | 按证据、可行性、验证条件筛选研究方向 |
| 文献证据 | research-literature | 检索已导出的文献库，查重、核对 DOI 和引用键 |
| 文献证据 | evidence-trace | 追溯参数、公式和观点依据，核验实际原文 |
| 数据分析 | research-data | 校验实验/模拟数据类型、缺失、区间和样本键，生成独立清洗结果 |
| 数据分析 | research-analysis | 分组统计、单因素敏感性分析、带单位的 SVG 散点图 |
| 写作质控 | research-check | 对比论文、图表、程序的数值和单位 |
| 写作质控 | research-review | 审查研究问题、方法、证据、验证和结论的逻辑关系 |
| 写作质控 | research-revision | 按反馈修改并检查保护项，支持可选 Word 内容快照 |
| 结果复现 | research-reproduce | 记录输入、配置、代码和输出哈希，检查文件漂移 |

## 先体验，不必安装 Skill

下载或 clone 仓库，电脑需要 Node.js 14+。本地工具无需安装第三方依赖，不需要 API 密钥。

```sh
node toolbox.js help
node toolbox.js demo
node toolbox.js demo demo-output
```

最后一个命令会生成一个新的 `demo-output` 目录，里面有 JSON 检查报告、统计结果、SVG 科研图和复现清单。通过一个合成研究案例，贯穿十项工具，演示如何发现缺失引用、重复样本、异常数据、论文数据过期、验证不足和输出变化。

## 安装进 Codex

首次安装时 Windows PowerShell 运行 `.\install.ps1`；Mac/Linux 运行 `sh install.sh`。可传入实际 skills 目录。脚本不覆盖已有技能。

已安装旧版六项技能的用户，只需安装四项新增技能：

```powershell
.\install.ps1 -Destination 'D:\my-codex-home\skills' -Skills research-literature,research-data,research-analysis,research-reproduce
```

```sh
sh install.sh /path/to/codex/skills research-literature research-data research-analysis research-reproduce
```

自然语言可尝试自动触发，显式输入 `$research-data` 等名称更可靠。其他兼容客户端按其官方技能目录安装。

## 使用场景

- 文献：“核验正文引用是否能在我的文献库找到，标记重复 DOI 和缺失原文。”
- 数据：“检查这份试验或模拟结果的单位、缺失值和样本编号，不改原数据。”
- 分析：“按工况分组统计，对比参数变化，并生成标注单位的图。”
- 写作：“按最新结果核对报告和图表，检查修改有没有误伤正确内容。”
- 复现：“保存这次运行的输入与结果清单，下次计算先检查版本有没有变化。”

[Evidence Loop](https://github.com/AxiomVanguard/evidence-loop-for-codex) 作为配套执行与验证流程，可与工具箱协作，不是强制依赖。

## 验证与边界

运行 `npm test`，包括原有 19 组测试、工具箱新增测试和 18 步综合案例。Windows 另有可选 DOCX 快照测试。文献工具检索本地文献库，不直接联网抓取全文；Skill 可根据客户端能力调用外部学术检索。数值描述、单因素敏感性和文件哈希不能替代科学判断、完整统计推断或实际复现实验。尚未完成真实任务的 AI 效率对照，不承诺固定百分比提升。

本项目遵循 MIT 授权。示例均为合成数据，原始输入文件不被修改，不收集凭据、不上传真实研究资料。
