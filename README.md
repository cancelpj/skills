# Skills

WorkBuddy 技能包集合，面向企业信息化场景的 AI 能力建设。

## 技能列表

| 技能 | 说明 |
| --- | --- |
| [`biz-ontology-extractor`](biz-ontology-extractor/) | 业务本体抽取器：从源码、数据库、文档等异构企业资产中抽取业务本体，产出 L1 形式化本体（OWL/RDF/图）与 L2 AI 能力说明书（Markdown 蒸馏文档）。内置 Judge-LLM 质量验证、Schema Drift 本体保鲜、Grill-Me 人机协作裁决。 |
| [`biz-system-distillation`](biz-system-distillation/) | 业务系统蒸馏：把已有 IT 业务系统逆向蒸馏成分层 Markdown 文档（`distilled/`），让 AI 仅凭文档 + 现有 API 即可理解业务语义、用自然语言完成录单/查单/统计。 |

## 目录结构

```
skills/
├── biz-ontology-extractor/
│   ├── SKILL.md
│   └── references/
└── biz-system-distillation/
    ├── SKILL.md
    ├── references/
    └── scripts/
```

## 使用方式

将需要的技能包目录放入 WorkBuddy 的 skills 目录即可加载：

- 用户级：`~/.workbuddy/skills/`
- 项目级：`{workspace}/.workbuddy/skills/`

## 许可证

[Apache License 2.0](LICENSE) — 可自由使用、修改、分发，包括商业用途；需保留署名与许可声明，含明确专利授权。
