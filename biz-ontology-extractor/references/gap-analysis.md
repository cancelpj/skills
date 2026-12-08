# 业界对标与查漏补缺分析

## 目录
- [核心对标项](#核心对标项)
- [逐项差距分析](#逐项差距分析)
- [升级优先级](#升级优先级)

## 核心对标项

| 对标项 | 来源 | 核心机制 | 与当前 Skill 的关系 |
|--------|------|---------|-------------------|
| **RIGOR** | Nayyeri et al., 2025 (arXiv S级) | 迭代RAG + Gen-LLM + Judge-LLM + Provenance-tagged delta ontology | 最直接的技术对标；当前 Skill 缺少 Judge-LLM 验证层和外部本体对齐 |
| **Schema Drift 三工作流** | Hackernoon, 2026 | Mapping → Detection (sqldrift) → Correction (prompt-driven diff) | 当前 Skill 提到"每月重新扫描"，但无具体 drift detection 机制 |
| **OntoScope** | 2026 (Semantic Web Journal) | Divergent-convergent 交互框架；结构化对话 scope 本体 | 与 Grill-Me 互补；当前只有 convergent（追问确认），缺少 divergent（发散探索） |
| **COLLEAGUE.SKILL** | alphaxiv, 2026 | Trace Intake + Preset Router + Source Boundaries Tracking | 当前 Skill 无场景预设（Preset）机制；source boundaries 与 provenance 模型一致 |
| **GraphRAG-SDK (FalkorDB)** | 2026 | `GraphSchema.from_sources` → 用户编辑 → 重用；iterative refinement | 当前 Skill 的迭代模型与其高度一致，但缺少 schema-as-config 的显式保存/加载机制 |
| **Ontology Versioning 最佳实践** | Taskmonk / ConnectedLayer, 2026 | Changelog-driven governance; SchemaVersionGraph + InstanceVersionGraph | 当前 Skill 只提到语义化版本号，无具体变更类型、迁移规则、changelog 格式 |
| **NVIDIA Auto Ontology** | GitHub S级, 2026 | Ingest → Semantic Compile → Benchmark 生命周期 | 当前 Skill 的 Phase 5-6 与其一致，但缺少独立的 SQL judge/re-scorer |

## 逐项差距分析

### G1. 缺少 Judge-LLM 验证层（高优先级）

**RIGOR 的做法：**
- 每个 delta ontology fragment 生成后，由独立的 Judge-LLM 验证六维质量：accuracy, completeness, conciseness, adaptability, clarity, consistency
- Judge-LLM 检查 OWL 2 DL profile 合规性、quantifier 正确性、domain/range 一致性
- 检测 modeling pitfalls（如 P19: 把实例误作类）
- 高影响片段可触发 human-in-the-loop

**当前 Skill 的缺失：**
- 只有冲突裁决（谁对谁错），没有独立的质量验证
- 没有检测 OWL modeling pitfalls 的机制
- 没有生成 Competency Questions 来验证本体可用性

**建议增补：**
- Phase 4 后增加 **Phase 4.5：本体质量验证**
- 引入 Judge-LLM 对生成的 ontology fragment 进行六维评分
- 集成 OOPS! pitfall 检测或等效规则
- 生成 CQ（Competency Questions）并评估本体能否回答

### G2. 缺少外部本体对齐（高优先级）

**RIGOR 的做法：**
- 从 BioPortal 等外部本体库检索相关概念（1000+ 本体，1500万+ 类）
- 将外部本体概念与 delta ontology 对齐，确保语义互操作性
- 例如： medical domain 自动对齐到 SNOMED CT, LOINC 等

**当前 Skill 的缺失：**
- 只处理用户提供的内部资产（DB + code + docs）
- 没有与行业标准本体（Schema.org, FOAF, Dublin Core, 行业本体）对齐
- 导致产出是"孤立本体"，难以与外部系统互操作

**建议增补：**
- Phase 2 中增加外部本体检索：根据业务域自动匹配行业标准本体
- 增加对齐映射表：内部概念 ↔ 外部标准概念
- 在 OWL 输出中使用 `owl:equivalentClass` 或 `rdfs:subClassOf` 声明对齐关系

### G3. 缺少 Schema Drift 检测机制（高优先级）

**Hackernoon / Snowflake Cortex 的做法：**
- **Workflow 1**: Metadata Reconciliation Worker — 异步心跳扫描 DDL 日志
- **Workflow 2**: Real-Time Drift Detection (sqldrift) — 查询执行前预检 schema
- **Workflow 3**: Prompt-Driven Correction — 检测到漂移后自动热修复 agent prompt

**当前 Skill 的缺失：**
- 迭代模型提到"每月重新扫描"，但无具体机制
- 没有检测 DB schema 变更（加表、改列、删字段）并自动 diff 当前本体
- 没有 schema 变更后的自动映射更新策略

**建议增补：**
- 增加 **Schema Drift Detection Layer**：定期扫描 DDL 日志或 `INFORMATION_SCHEMA`
- 生成 schema diff 报告：新增/删除/修改的表和列
- 自动评估变更影响：哪些本体元素受影响、是否需要触发 Grill-Me
- 提供变更传播策略：向后兼容 / 需要版本升级 / 破坏性变更

### G4. 缺少 Divergent 探索阶段（中优先级）

**OntoScope 的做法：**
- **Divergent 阶段**：LLM 提出多种建模假设（"这个实体可以建模为类，也可以建模为属性"）
- **Convergent 阶段**：用户通过结构化对话选择或合并假设
- 避免 LLM 在信息不足时直接给出一个"最可能"的答案

**当前 Skill 的缺失：**
- Grill-Me 只有 convergent（发现问题 → 追问确认）
- 没有让 LLM 主动提出多种建模可能性的环节
- 导致用户可能错过更好的建模方案

**建议增补：**
- Phase 3 前增加 **Divergent Exploration**：对核心业务对象，LLM 提出 2-3 种建模假设
- 每种假设附 Pros/Cons 和业务影响
- 用户选择或自定义后，再进入 convergent 的精细化抽取

### G5. 缺少 Application Preset / 场景预设（中优先级）

**COLLEAGUE.SKILL 的做法：**
- Preset Router 根据 skill 用途应用不同的 application preset
- "Colleague" preset 优先技术决策启发式
- "Celebrity" preset 聚焦公开访谈，避免私人推断

**当前 Skill 的缺失：**
- 没有区分不同应用场景的抽取策略
- 问数场景（关注指标、维度、查询路径）vs 数字员工场景（关注状态机、写权限、API 编排）vs 合规审计场景（关注血缘、权限、变更追溯）需要不同的侧重点

**建议增补：**
- 在资产清点阶段增加 **Preset 选择**：
  - `preset: chatbi` — 侧重指标语义层、维度层级、查询优化
  - `preset: digital-employee` — 侧重状态机、写权限、API 编排、副作用
  - `preset: compliance` — 侧重血缘、权限矩阵、变更追溯、审计日志
- 不同 preset 影响 Phase 2-5 的优先级和输出模板

### G6. 缺少本体质量评估维度（中优先级）

**RIGOR 的六维评估：**
1. Accuracy — 概念和关系正确反映领域
2. Completeness — 覆盖 schema 的所有重要元素
3. Conciseness — 无冗余概念
4. Adaptability — 易于扩展和修改
5. Clarity — 命名和定义清晰自明
6. Consistency — 逻辑一致，无矛盾

**当前 Skill 的缺失：**
- 只有单一的"置信度"分数
- 没有系统性的质量维度评估
- 无法回答"这个本体在哪些方面做得好/差"

**建议增补：**
- 在 Phase 5 输出中增加 `quality-report.json`
- 按六维评分，每维 0-5 分
- 低分维度触发 Grill-Me，询问是否需要补充资产或人工干预

### G7. 版本控制实践不够具体（中优先级）

**Ontology Versioning 最佳实践：**
- 变更类型分类：add, split, merge, deprecate, rename
- Forward/backward mapping rules
- SchemaVersionGraph + InstanceVersionGraph 双图记录
- Changelog 五要素：what, why, who, when, affected consumers
- SHACL shapes 验证变更是否破坏已有实例

**当前 Skill 的缺失：**
- 只提到"语义化版本号 MAJOR.MINOR.PATCH"
- 没有具体的变更类型定义
- 没有迁移规则或兼容性评估
- 没有 changelog 格式模板

**建议增补：**
- 在 `references/output-templates.md` 中增加 `CHANGELOG.md` 模板
- 定义五种变更类型及对应的版本号升级规则
- 增加兼容性评估：向后兼容 / 非破坏性修改 / 破坏性变更

### G8. 实例级信号利用不足（低优先级）

**RIGOR 的启示：**
- "当文档不可用时，实例级信号（基数、值分布、隐式键发现）可帮助消除歧义"
- 例如：某列名为 `type` 且只有 4 个值 → 枚举；有 10000 个不同值 → 自由文本

**当前 Skill 的做法：**
- 有实例采样（去重值、空值率、min/max）
- 但没有系统性地利用这些信号进行消歧或发现隐式约束

**建议增补：**
- 增加隐式键发现：采样发现某列组合具有唯一性，但无 UNIQUE 约束
- 增加隐式枚举发现：数值列只有少量重复值，可能是状态码
- 增加隐式外键发现：两列值域高度重叠，可能是缺失的 FK

## 升级优先级与实施状态

| 优先级 | 差距项 | 升级工作量 | 业务价值 | 状态 |
|--------|--------|-----------|---------|------|
| **P0** | G1 Judge-LLM 验证层 | 中 | 极高 — 直接提升本体质量，减少人工review | ✅ 已实施（Phase 5） |
| **P0** | G3 Schema Drift 检测 | 中 | 极高 — 解决本体与实际系统脱节的核心痛点 | ✅ 已实施（Phase 7.2） |
| **P1** | G5 Application Preset | 低 | 高 — 低投入高回报，直接改善用户体验 | ✅ 已实施（Phase 1.1） |
| **P1** | G2 外部本体对齐 | 高 | 高 — 提升互操作性，但依赖外部资源 | 🔄 部分实施（Phase 5.4，可选） |
| **P2** | G4 Divergent 探索 | 中 | 中 — 改善建模质量，但增加交互复杂度 | ⏳ 待实施 |
| **P2** | G6 质量评估维度 | 低 | 中 — 增加透明度，帮助用户理解产出质量 | ✅ 已实施（quality-report.json） |
| **P2** | G7 版本控制实践 | 低 | 中 — 规范化，但不影响核心功能 | ✅ 已实施（CHANGELOG.md 模板） |
| **P3** | G8 实例级信号 | 中 | 低 — 锦上添花，非核心需求 | ⏳ 待实施 |

### 已实施项说明

**G1 Judge-LLM 验证层**：在 Phase 4 冲突裁决后新增 Phase 5 本体质量验证，包含六维评分（Accuracy/Completeness/Conciseness/Adaptability/Clarity/Consistency）、OOPS! pitfalls 检测、CQ 生成与验证。产出 `quality-report.json` 和 `cq-validation.md`。

**G3 Schema Drift 检测**：在 Phase 7 中引入三工作流（Reconciliation → Detection → Correction），支持定期扫描 DB schema 变更、自动评估影响等级（breaking/non-breaking/semantic）、自动修复或触发 Grill-Me。产出 `schema-drift-report.json` 和 `CHANGELOG.md`。

**G5 Application Preset**：在 Phase 1.1 增加预设选择（chatbi / digital-employee / compliance / general），影响后续各阶段的策略和输出模板。

**G2 外部本体对齐**：在 Phase 5.4 中作为可选步骤实施，根据业务域自动匹配 Schema.org / FOAF / Dublin Core 等标准本体，生成 `alignment-mapping.json`。

**G6 质量评估维度**：通过 `quality-report.json` 的六维评分卡实现。

**G7 版本控制实践**：通过 `CHANGELOG.md` 模板和语义化版本规则实现。

### 待实施项（未来迭代）

**G4 Divergent 探索**：当前 Grill-Me 只有 convergent（追问确认）。未来可在 Phase 3 前增加发散阶段，让 LLM 对核心业务对象提出 2-3 种建模假设，用户选择后再进入精细化抽取。

**G8 实例级信号**：当前仅采样去重值和空值率。未来可增加隐式键发现（唯一性组合）、隐式枚举发现（数值列少量重复值）、隐式外键发现（两列值域高度重叠）。
