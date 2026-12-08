---
name: biz-ontology-extractor
description: >
  从企业数字资产（源码、示例数据库、操作手册、蓝图文档）中抽取业务本体并生成双层输出：L1 形式化本体（OWL/RDF/图）+ L2 AI 能力说明书（Markdown 蒸馏文档）。集成 Judge-LLM 质量验证、Schema Drift 本体保鲜、Grill-Me 人机协作裁决、Application Preset 场景预设。面向 AI 问数 Agent 和数字员工，将 ERP/MOM/CRM 等系统的异构资产转化为机器可读语义层和 AI 可直接加载的领域能力中心。当用户需要以下场景时触发：(1) 在现有业务系统之上构建语义层 + 能力说明书，(2) 从代码+数据库+文档混合资产中抽取领域本体并生成 AI 可读的蒸馏文档，(3) 将遗留系统资产转化为结构化知识供 LLM Agent 使用，(4) 从经验证据与文档声明中构建业务实体/概念/关系模型并输出双层产物，(5) 生成 OWL/RDF/MD/图 + distilled/ 目录的能力说明书，(6) 对业务系统进行逆向工程并蒸馏为独立的 Skills 能力包，(7) 需要本体质量验证、Schema Drift 检测或场景化预设的业务知识工程任务。
---

# 业务本体抽取器

将异构企业资产转化为统一、可版本管理的双层知识产物：L1 形式化语义层 + L2 AI 能力层。

## 核心原则

### 1. 实证优先的多源三角验证

信任层级（从高到低）：
1. **运行中的数据库 schema + 实例数据**（地面真相）
2. **源码中的 ORM/实体/枚举**（当前实现真相）
3. **接口契约**（OpenAPI/Swagger/实际 API 行为）
4. **操作手册**（设计意图，需与 1-3 交叉验证）
5. **蓝图/设计文档**（历史意图，仅用于 gap 分析）

文档和代码永不平权投票。代码和数据库描述的是现实；手册和蓝图描述的是意图。意图不能覆盖现实。

### 2. API 优先原则

AI 数字员工**不直接访问数据库**，只通过受控 API 操作业务。数据库 schema 和源码仅用于理解业务语义和排错，不作为 AI 的数据访问通道。所有写操作必须经过接口层的校验、权限和审计。

### 3. 双层输出原则

- **L1 形式化本体**（OWL/RDF/Graph）：面向机器，用于语义路由、冲突检测、知识图谱构建
- **L2 能力说明书**（distilled/ Markdown）：面向 AI Agent，用于提示工程、接口调用、业务推理

L1 是 L2 的生成源；L2 是 L1 的工程落地形态。两者必须同步产出、版本对齐。

### 4. 不猜测原则（Grill-Me 机制）

**Agent 在遇到二义性超过阈值、信息缺口影响后续分析质量、或无法自动裁决的冲突时，必须停下来向用户发起结构化追问，而非静默猜测。**

追问是**诊断式引导**：分析现状 → 识别缺口/矛盾 → 给出带推荐的选项 → 请求用户拍板。每个阶段末尾设有 Grill-Me 检查点，通过则进入下一阶段，不通过则进入追问模式。详见 `references/grill-me.md`。

### 5. 场景预设原则（Application Preset）

不同应用场景对本体抽取的侧重点不同。在资产清点阶段必须选择预设，后续各阶段的优先级和输出模板随之调整：

| 预设 | 侧重点 | 影响 |
|------|--------|------|
| `chatbi` | 指标语义层、维度层级、查询路径优化 | Phase 2 优先提取事实表/维度表；Phase 5 强化指标定义和星型模型 |
| `digital-employee` | 状态机、写权限、API 编排、副作用追踪 | Phase 2 优先提取状态枚举和校验规则；Phase 4 强化规则执行方标注；Phase 5 突出写操作权限分级 |
| `compliance` | 数据血缘、权限矩阵、变更追溯、审计日志 | Phase 2 优先提取审计字段和操作日志；Phase 4 强化敏感数据标记；Phase 5 输出血缘图和权限矩阵 |
| `general` | 均衡抽取，不偏向特定场景 | 默认预设 |

Preset 选择会影响 Grill-Me 的触发阈值（如 `compliance` 对敏感字段的阈值更低）和 Checkpoint 的检查重点。

## 工作流程概览

抽取分为七个阶段，每阶段末尾设有 **Grill-Me 检查点**（人机协作裁决）：

1. **资产清点与分级** → **Checkpoint 1.1** 资产完整性确认
2. **物理本体抽取** → **Checkpoint 2.1** 结构解读确认
3. **语义本体抽取** → **Checkpoint 3.1** 概念映射确认
4. **冲突裁决与融合** → **Checkpoint 4.x** 实时裁决追问（最密集）
5. **本体质量验证（Judge-LLM）** → **Checkpoint 5.1** 质量达标确认
6. **双层输出生成** → **Checkpoint 6.1** 关键决策确认
7. **动态验证 + Schema Drift 检测** → **Checkpoint 7.1** 验证与保鲜确认

**通过检查点**：进入下一阶段。
**未通过检查点**：触发 Grill-Me 追问模式，输出结构化问题 + 影响说明 + 建议选项（带推荐标记）+ 等待用户决策。详见 `references/grill-me.md`。

## 阶段 1：资产清点

### 1.1 选择 Application Preset

在清点资产前，先与用户确认应用场景预设：

```
🔍 Grill-Me 检查点 [P1-PRESET]  触发类型: T5 决策缺口
涉及业务域: 全局
阻塞级别: 阻塞（必须选择）

问题描述：
不同应用场景对本体抽取的侧重点不同。请确认你的主要使用场景：

建议选项：
A. [推荐] chatbi — 面向 AI 问数/ChatBI，侧重指标语义层、维度层级、查询路径
B. digital-employee — 面向数字员工/智能体，侧重状态机、写权限、API 编排、副作用
C. compliance — 面向合规审计，侧重数据血缘、权限矩阵、变更追溯、审计日志
D. general — 通用场景，均衡抽取

你的选择：
```

Preset 一旦选定，后续各阶段的策略和输出模板自动调整。

### 1.2 资产清点

对每份输入资产记录：
- **类型**：`database-schema`、`database-instance`、`source-code`、`api-contract`、`operation-manual`、`blueprint`
- **信任层级**：`empirical`（schema/实例/代码） / `contractual`（API 契约） / `declarative`（手册） / `historical`（蓝图）
- **新鲜度**：`current` / `recent` / `stale` / `unknown`
- **覆盖域**：覆盖哪些业务领域
- **关联 Preset**：该资产对哪个 preset 的核心域有贡献

若资产标记为 `stale` 或 `unknown`，其抽取的所有概念标记为 `confidence: low`，并加入待人工复核清单。

### Checkpoint 1.1：资产完整性确认（Grill-Me）

通过条件：
- [ ] 每个声称的业务域至少有一个 Tier 1 或 Tier 2 来源
- [ ] 没有"格式无法解析"的红色项
- [ ] 核心对象（用户明确要求的）的 DB 表、代码实体、API 接口至少有一个覆盖

**未通过 → 触发 Grill-Me T1/T2**：向用户报告资产覆盖缺口或格式问题，提供补全策略选项（补充缺失资产 / 以现有资产降级处理 / 跳过该业务域）。不解决阻塞项不得进入 Phase 2。

## 阶段 2：物理本体抽取

### 从数据库抽取

执行步骤：
1. 解析 DDL（CREATE TABLE、ALTER、CONSTRAINT、INDEX、COMMENT）
2. 提取映射：表 → 类；列 → 属性；主外键 → 对象属性；CHECK/UNIQUE → 公理
3. 采样实例数据推断：类枚举列、值域范围、基数（通过空值率）
4. SQL 类型映射为 OWL/XSD 数据类型

关键启发式规则：
- 以 `_history` / `_log` / `_audit` 为后缀的表 → `Event` 或 `AuditRecord` 的子类
- 联结表（仅两个外键、无实质列）→ 映射为对象属性，不生成独立类
- 名为 `status` / `state` / `type` 且取值 < 20 种的列 → 用 `owl:oneOf` 枚举
- `created_at` / `updated_at` 等 TIMESTAMP 列 → 注解属性，非领域属性

### 从源码抽取

1. 定位 ORM 实体 / DTO / POJO / ActiveRecord 模型。跳过 UI/控制器/工具类。
2. 提取：类名 → 类；字段 → 属性；注解 → 与数据库的映射关系
3. 提取枚举和常量类 → `owl:oneOf` 个体
4. 提取 Service/Repository 方法名 → 候选对象属性 / 业务动作
5. 与数据库 schema 交叉校验：ORM 字段若映射到 DB 列则合并；若仅为 ORM 层（transient/computed）则标记为 `derived property`

各语言入口点：
- **Java**：`@Entity`、`@Table`、`enum`、JPA/Hibernate 注解；Spoon 或 tree-sitter
- **C#**：EF Core `DbContext`、`EntityTypeConfiguration`、`enum`
- **Python**：SQLAlchemy `declarative_base()`、Django `models.Model`、Pydantic `BaseModel`
- **JavaScript/TypeScript**：Prisma schema、TypeORM `@Entity`、Sequelize `define()`

### 从 API 契约抽取（如有）

若提供 OpenAPI/Swagger/实际接口文档：
1. 提取路径 → 候选用例（api/ 目录的骨架）
2. 提取请求/响应 schema → 与数据库 schema 对齐，识别服务端维护字段
3. 提取错误码 → reference/error-codes.md 的素材
4. 提取鉴权方式 → 00-overview.md 中"给 AI 的关键约定"

### Checkpoint 2.1：结构解读确认（Grill-Me）

通过条件：
- [ ] 核心表的数量级和命名没有明显异常
- [ ] 联结表识别正确（没有误将业务实体判为联结表）
- [ ] 枚举推断合理（没有将自由文本列误判为枚举）
- [ ] 用户确认物理本体的核心类清单（Top 5-10 个业务对象）

**未通过 → 触发 Grill-Me T3/T5**：向用户展示初步识别的核心对象清单和关键关系，请求确认或纠正。警告级可继续，阻塞级必须解决。

## 阶段 3：语义本体抽取

仅在物理本体建立后处理手册和蓝图。

步骤：
1. 按业务域/章节切分文档
2. 对每段文本，让 LLM 抽取：
   - 业务实体（可映射到物理类或纯概念的名词）
   - 业务关系（动词/动作）
   - 业务规则/约束（if-then、必须、仅当）
   - 别名/同义词（用户实际怎么称呼）
3. 每条抽取结果必须 grounding 回源文本的原文位置。无 grounding 的结果直接丢弃。
4. 为每个概念打标签：`source_doc`、`confidence`（high/medium/low）、`trust_tier`
5. 尝试与物理本体对齐：精确匹配 / 同义词匹配 / 无匹配。未匹配的概念归入 `candidate extensions`。

Prompt 护栏：
- 明确指令 LLM："仅从提供的文本中抽取概念，禁止编造。"
- 要求每条抽取提供原文中的逐字引用片段（至少 3 个词）。
- 若手册描述了状态机，输出为 SHACL/OWL 属性链或 `owl:hasValue` 限制，而非自由文本。

### Checkpoint 3.1：概念映射确认（Grill-Me）

通过条件：
- [ ] 手册中的核心术语至少 80% 已映射到物理本体或明确标记为未匹配
- [ ] 无 grounding 的抽取结果已过滤，没有混入
- [ ] 状态机抽取有文本证据支撑

**未通过 → 触发 Grill-Me T3/T5**：向用户展示术语映射表（手册术语 → 物理实体 → 置信度），请求确认模糊映射或补充缺失定义。

## 阶段 4：冲突裁决与融合

详细规则引擎见 `references/conflict-resolution.md`。核心规则摘要：

| 冲突类型 | 裁决规则 |
|---------|---------|
| 命名冲突 | 优先 DB 表/注释名；保留变体为 `skos:altLabel` |
| 类层级冲突 | 优先代码 ORM 继承 > DB 外键模式 > 手册描述 |
| 属性值域冲突 | 优先 DB 列类型 + 实例采样 > 代码字段类型 > 手册 |
| 基数冲突 | 优先 DB NOT NULL + UNIQUE > 代码校验 > 手册 |
| 关系方向冲突 | 优先 DB 外键方向；模糊则双向 + `owl:inverseOf` |
| 手册/蓝图声称存在但代码/DB 无证据 | 标记为 `deprecated`/`planned`；不纳入活跃本体 |

**新增：规则执行方标注**。除判断"谁对谁错"外，为每条规则标注：
- 【服务端强制】→ `enforcedBy: server`
- 【服务端维护】→ `maintainedBy: server`
- 【调用方需预判】→ `enforcedBy: client`
- 【副作用】→ `sideEffectOf: <action>`

若代码未实现某条规则但本体声明了，标注为【调用方需预判】并记入冲突清单。

### Checkpoint 4.x：实时裁决追问（Grill-Me，最密集）

Phase 4 的冲突处理分两档：

**自动裁决（无需追问）**：
- 命名冲突（A 类）、类型映射冲突、单个 Tier 1 vs Tier 3/4 → 按规则自动处理

**必须 Grill-Me（触发追问）**：
- B 类结构冲突涉及核心业务对象
- C 类语义冲突涉及状态机或关键业务规则
- D 类约束冲突中规则执行方无法判定
- 两个 Tier 1 来源直接矛盾
- 同名实体可能是不同概念

**批量聚合策略**：同一业务域的多个冲突合并为一条追问，避免逐条轰炸用户。

通过条件：
- [ ] 所有阻塞级冲突已裁决或有用户决策记录
- [ ] 核心业务规则的执行方已明确标注
- [ ] 用户已确认关键分歧的处理策略

**未通过 → 触发 Grill-Me T4/T5**：展示冲突摘要表（冲突 ID / 类型 / 涉及来源 / 建议裁决），提供批量选项。阻塞级必须解决。

## 阶段 5：本体质量验证（Judge-LLM）

Phase 4 产出的是"候选本体"，尚未经过独立质量审查。本阶段引入独立的 Judge-LLM（或规则引擎）对本体进行六维质量验证，确保进入输出阶段的本体是可靠的。

验证维度（参照 RIGOR 框架）：

| 维度 | 检查内容 | 通过阈值 |
|------|---------|---------|
| **Accuracy** | 概念和关系是否正确反映领域事实 | 无 Tier 1 来源矛盾 |
| **Completeness** | 是否覆盖 schema 的所有重要元素（主数据表、核心状态机、关键外键） | 核心业务对象覆盖率 >= 90% |
| **Conciseness** | 是否存在冗余概念或重复类 | 无两个类可被 `owl:equivalentClass` 合并 |
| **Adaptability** | 是否易于扩展和修改 | 类层级深度 <= 5；无循环继承 |
| **Clarity** | 命名和定义是否清晰自明 | 所有类有 `rdfs:label` 和 `rdfs:comment` |
| **Consistency** | 逻辑一致，无矛盾 | OWL 2 DL profile 合规；无 modeling pitfalls |

### 验证机制

**5.1 OWL Profile 合规检查**
- 检查是否包含不可判定构造（如传递属性上的无限制基数）
- 检查 `owl:inverseOf` 配对是否正确
- 检查 `rdfs:domain`/`rdfs:range` 一致性

**5.2 Modeling Pitfalls 检测（OOPS! 等效规则）**
- P02：创建同义词类（如 `Customer` 和 `Client` 无实质区别）
- P04：创建未连接的本体元素（孤立类/属性）
- P05：定义过多类且实例不足（过度抽象）
- P08：缺少注解（无 `rdfs:label`/`rdfs:comment`）
- P11：缺少逆向属性
- P19：把实例误作类（如把具体产品型号建模为类而非个体）
- P22：使用不同命名约定
- P24：使用递归定义

**5.3 Competency Questions 生成与验证**
- 基于本体自动生成 10-20 个 CQ（如"查询所有处于审批状态的工单"）
- 将 CQ 转化为 SPARQL/伪查询，验证本体 schema 是否支持回答
- 无法回答的 CQ 标记为 `coverage gap`，触发 Grill-Me

**5.4 外部本体对齐（可选）**
- 根据业务域自动匹配行业标准本体（如 Schema.org、FOAF、Dublin Core、行业特定本体）
- 生成对齐映射表：内部概念 ↔ 外部标准概念
- 在 OWL 中使用 `owl:equivalentClass` 或 `rdfs:subClassOf` 声明对齐

### Checkpoint 5.1：质量达标确认（Grill-Me）

通过条件：
- [ ] 六维评分均 >= 3/5（良好）
- [ ] 无 P0-P1 级 modeling pitfalls（如把实例误作类、循环继承）
- [ ] CQ 覆盖率 >= 80%（生成的 CQ 中至少 80% 可被本体回答）
- [ ] 核心概念的 `rdfs:label` 和 `rdfs:comment` 完整

**未通过 → 触发 Grill-Me T3/T5**：展示质量报告（六维雷达图/分数 + pitfalls 清单 + 未覆盖 CQ），提供修复策略选项（自动修复 / 补充资产 / 人工干预 / 降级接受）。

产出：
- `quality-report.json`：六维评分 + pitfalls 清单 + CQ 覆盖率
- `alignment-mapping.json`（可选）：内部概念 ↔ 外部标准概念
- `cq-validation.md`：生成的 CQ + 验证结果

## 阶段 6：双层输出生成

### L1 形式化本体输出

1. **OWL**（`ontology.owl`）：形式化本体，含类、属性、限制、枚举个体。使用 Turtle 或 RDF/XML。
2. **RDF**（`ontology.ttl`）：与本体类对齐的实例数据。少用空白节点；使用 URN 命名实例。
3. **Graph**（`ontology.graph.json`）：属性图，供 Neo4j/Gephi 可视化。
4. **Provenance**（`provenance.json`）：每个元素的来源、置信度、信任层级、规则执行方。

### L2 能力说明书输出（distilled/）

基于 L1 自动生成 `distilled/` 目录，按 `references/distillation-templates.md` 中的模板填充：

- `README.md`：入口导航
- `00-overview.md`：系统全景 + 给 AI 的关键约定
- `01-glossary.md`：业务术语表（从 L1 的 `skos:altLabel` + 来源别名生成）
- `domain/`：每个 L1 Class 生成一个 `<对象>.md`（状态机、规则、关系）
- `api/`：每个对象行为 + API 契约生成用例级接口文件
- `reference/schema/`：每个 DB 表生成字段级 Schema 文件
- `reference/enums.md`：所有 `owl:oneOf` 枚举 + 代码实际使用标记
- `reference/error-codes.md`：从 API 契约和代码中提取
- `reference/model-code-conflicts.md`：Phase 4 的所有冲突 + 规则执行方标注
- `requirements/_index.md`：原始需求保留可追溯

生成逻辑：
- L1 `owl:Class` → `domain/<类名>.md` 的"一句话定义" + "关键属性"
- L1 `owl:ObjectProperty` + 方法名 → `api/<域>/<用例>.md` 的接口骨架
- L1 `owl:oneOf` + 实例采样 → `reference/enums.md` 的枚举表
- L1 冲突日志 → `reference/model-code-conflicts.md`
- L1 `provenance` 元数据 → 各文件中的来源标注和 ⚠️ 标记

### 输出目录结构

```
output/
├── L1-formal/
│   ├── ontology.owl              # OWL 2 形式化 schema
│   ├── ontology.ttl              # RDF/Turtle（schema + 实例）
│   ├── ontology.graph.json       # 属性图（节点/边）
│   ├── provenance.json           # 来源、置信度、规则执行方
│   ├── quality-report.json       # Judge-LLM 六维质量评分
│   ├── alignment-mapping.json    # 内部概念 ↔ 外部标准本体对齐（可选）
│   └── cq-validation.md          # Competency Questions 验证结果
├── L2-distilled/
│   ├── README.md
│   ├── 00-overview.md
│   ├── 01-glossary.md
│   ├── domain/
│   ├── api/
│   ├── reference/
│   └── requirements/
├── conflicts.log                 # 自动裁决的冲突记录
├── grill-me-log.json            # Grill-Me 追问交互记录
├── schema-drift-report.json     # Schema 漂移检测报告（持续更新）
├── CHANGELOG.md                 # 本体版本变更日志
└── validation-report.md         # 动态验证报告
```

### Checkpoint 5.1：关键决策确认（Grill-Me）

生成前的最终确认。

通过条件：
- [ ] 核心概念（Top 5-10）的置信度 >= 0.8
- [ ] 所有阻塞级冲突已解决或已标记用户决策
- [ ] 规则执行方标注已覆盖所有核心业务规则
- [ ] 用户已确认是否包含蓝图-only 的历史概念
- [ ] L2 的 `00-overview.md` 中的写权限策略已获确认

**未通过 → 触发 Grill-Me T5/T3**：向用户展示产出预览（核心对象清单、待决策项、预估产出质量），请求最终确认或调整策略。

## 阶段 7：动态验证 + Schema Drift 检测

### 7.1 动态验证

生成测试集并实跑验证。详见 `references/distillation-templates.md` 中的"动态验证测试集"。

覆盖四类：
- **读/查询**：验证名称→ID 解析、查询参数
- **写/录入**：验证 ID 解析、必填、用例编排、服务端维护字段不被覆盖
- **统计**：验证统计接口口径理解
- **规则反例**：故意违反规则，验证 AI 是否能按冲突清单正确解释

产出 `validation-report.md`：通过率、失败项、需回灌到本体的修正建议。

### 7.2 Schema Drift 检测（本体保鲜机制）

业务系统的 schema 会随时间演化，产出的本体必须能感知并响应这些变化。引入三工作流：

**Workflow 1：Metadata Reconciliation（映射对齐）**
- 定期扫描 `INFORMATION_SCHEMA` 或 DDL 变更日志
- 对比当前 DB schema 与上一次抽取的 schema snapshot
- 生成 schema diff：新增表/列、删除表/列、修改类型/约束

**Workflow 2：Drift Detection（漂移检测）**
- 对每条 diff 评估影响等级：
  - `breaking`：删除表/列、修改主键、删除外键 → 可能破坏现有本体
  - `non-breaking`：新增 nullable 列、扩展枚举值、新增索引 → 本体可兼容扩展
  - `semantic`：列重命名、类型变更、约束变更 → 需要语义判断
- 对 `breaking` 和 `semantic` 变更，自动触发 Grill-Me，询问用户如何处理

**Workflow 3：Correction（本体热修复）**
- 对 `non-breaking` 变更：自动更新本体（新增属性、扩展枚举）
- 对 `breaking` 变更：按用户决策执行（版本升级 / 标记 deprecated / 删除）
- 对 `semantic` 变更：生成修正建议（如"列 `status` 从 INT 改为 VARCHAR，可能需要重新推断枚举"）
- 更新 `CHANGELOG.md` 记录变更

Schema Drift 检测周期：
- **开发环境**：每次部署后自动扫描
- **生产环境**：每日/每周定时扫描
- **重大变更**：人工触发全量重新抽取

产出：
- `schema-drift-report.json`：变更列表 + 影响等级 + 建议处理策略
- `CHANGELOG.md`：版本变更日志（含 what/why/who/when/affected-consumers）
- 更新后的 `ontology.owl` / `ontology.ttl` / `distilled/`（若自动修复）

### Checkpoint 7.1：验证与保鲜确认（Grill-Me）

通过条件：
- [ ] 动态验证通过率 >= 80%
- [ ] 无 P0 级漂移（删除核心业务表/列）未处理
- [ ] 用户已确认 Schema Drift 的处理策略（自动修复 / 人工审批 / 仅告警）

**未通过 → 触发 Grill-Me T4/T5**：展示验证失败项 + 漂移变更清单 + 建议修正策略。

## 何时读取参考文件

- **详细方法论与三角验证原则**：`references/methodology.md`
- **按资产类型的抽取战术**：`references/extraction-guide.md`
- **冲突裁决规则引擎 + 规则执行方标注**：`references/conflict-resolution.md`
- **L1 输出格式模板**：`references/output-templates.md`
- **L2 能力说明书完整模板体系**：`references/distillation-templates.md`
- **Grill-Me 追问模式规范（触发器、格式、检查点）**：`references/grill-me.md`
- **业界对标与查漏补缺分析**：`references/gap-analysis.md`

## 约束与护栏

- 禁止在输出中暴露原始数据库凭据或完整实例转储。
- 每表采样 ≤ 1000 行用于类型推断；禁止将整表数据转存为 RDF。
- 手册/蓝图抽取必须 grounding 到原文位置；无 grounding 的结果直接丢弃。
- 代码与 DB 矛盾时，结构事实优先 DB，行为事实优先代码，接口契约优先两者之上的 API 行为描述。
- 冲突应被标记而非静默解决；记录到 `conflicts.log` 供人工复核。
- OWL 输出必须符合 OWL 2 DL 或 OWL 2 QL 配置文件；避免不可判定构造。
- **L2 中的所有接口描述必须以 API 为入口**，不得出现直接 SQL/DB 操作指引。
- 写操作必须标注权限分级（只读/受控写/禁用），并在 `00-overview.md` 中声明阶段策略。
