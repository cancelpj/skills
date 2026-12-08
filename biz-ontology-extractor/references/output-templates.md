# 输出格式模板

## 目录
- [双层输出架构](#双层输出架构)
- [OWL 模板](#owl-模板)
- [RDF/Turtle 模板](#rdfturtle-模板)
- [L1 Markdown 目录模板](#l1-markdown-目录模板)
- [属性图 JSON 模板](#属性图-json-模板)
- [L2 能力说明书模板](#l2-能力说明书模板)

## 双层输出架构

本 skill 产出双层产物：
- **L1 形式化本体**：OWL/RDF/Graph，机器可读，用于语义路由与冲突检测
- **L2 能力说明书**：distilled/ Markdown 目录，AI 可直接加载，用于提示工程

L2 的完整模板体系见 `references/distillation-templates.md`。本节仅列出 L1 模板。

## OWL 模板

使用 OWL 2 DL 配置文件以获得最大工具兼容性。前缀声明：

```turtle
@prefix : <http://example.org/ontology#> .
@prefix owl: <http://www.w3.org/2002/07/owl#> .
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#> .
@prefix xml: <http://www.w3.org/XML/1998/namespace> .
@prefix xsd: <http://www.w3.org/2001/XMLSchema#> .
@prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#> .
@prefix skos: <http://www.w3.org/2004/02/skos/core#> .
@prefix prov: <http://www.w3.org/ns/prov#> .
@base <http://example.org/ontology> .
```

类定义模式：
```turtle
:WorkOrder rdf:type owl:Class ;
           rdfs:label "Work Order"@en, "工单"@zh ;
           rdfs:comment "下达给生产线的生产工单。"@zh ;
           rdfs:subClassOf :BusinessEntity ,
                           [ rdf:type owl:Restriction ;
                             owl:onProperty :hasWorkOrderNumber ;
                             owl:minCardinality "1"^^xsd:nonNegativeInteger
                           ] ,
                           [ rdf:type owl:Restriction ;
                             owl:onProperty :hasStatus ;
                             owl:allValuesFrom :WorkOrderStatus
                           ] ;
           :provenance [ :source :db_table_work_order ;
                        :source :code_class_WorkOrder ;
                        :confidence "0.95"^^xsd:decimal ;
                        :trustTier "empirical"
                      ] .
```

对象属性模式：
```turtle
:hasProduct rdf:type owl:ObjectProperty ;
            rdfs:label "has product"@en, "包含产品"@zh ;
            rdfs:domain :WorkOrder ;
            rdfs:range :Product ;
            owl:inverseOf :isProductOf ;
            :provenance [ :source :db_fk_work_order_product_id ;
                         :confidence "1.0"^^xsd:decimal
                       ] .
```

数据属性模式：
```turtle
:hasWorkOrderNumber rdf:type owl:DatatypeProperty ;
                    rdfs:label "work order number"@en, "工单号"@zh ;
                    rdfs:domain :WorkOrder ;
                    rdfs:range xsd:string ;
                    :provenance [ :source :db_column_work_order_wo_number ;
                                 :confidence "1.0"^^xsd:decimal
                               ] .
```

枚举模式：
```turtle
:WorkOrderStatus rdf:type owl:Class ;
                 owl:oneOf ( :Draft :Approved :InProgress :Completed :Cancelled ) .

:Draft rdf:type :WorkOrderStatus ;
       rdfs:label "Draft"@en, "草稿"@zh .
```

## RDF/Turtle 模板

与本体类对齐的实例数据：

```turtle
@prefix : <http://example.org/ontology#> .
@prefix inst: <http://example.org/instances/> .

inst:wo_10001 rdf:type :WorkOrder ;
              :hasWorkOrderNumber "WO-2025-10001" ;
              :hasStatus :Approved ;
              :hasProduct inst:prod_42 ;
              :plannedStartDate "2025-11-01"^^xsd:date ;
              :plannedQuantity "100"^^xsd:integer .

inst:prod_42 rdf:type :Product ;
             :hasProductCode "SKU-A7B3" ;
             :hasProductName "组件装配" .
```

实例 URI 使用 URN 格式：`urn:instance:<表名>:<主键>` 或 `http://example.org/instances/<实体>/<ID>`。

## Markdown 目录模板

人读友好的本体文档：

```markdown
# 业务本体目录

**版本**：1.0.0
**生成日期**：2025-10-28
**来源**：ERP 数据库（schema v2025.3）、MOM 代码库（commit abc123）、操作手册 v2.1

## 实体索引

| 类 | 描述 | 来源 | 置信度 |
|----|------|------|--------|
| WorkOrder | 生产工单 | DB, Code | 0.95 |
| Product | 制造产品 | DB, Code | 0.95 |
| WorkCenter | 生产资源 | DB, Manual | 0.75 |

## 类：WorkOrder

**标签**：Work Order, 工单
**父类**：BusinessEntity

### 属性

| 属性 | 类型 | 值域 | 基数 | 来源 | 置信度 |
|------|------|------|------|------|--------|
| hasWorkOrderNumber | 数据属性 | xsd:string | 1 | DB, Code | 1.0 |
| hasStatus | 对象属性 | WorkOrderStatus | 1 | DB, Code | 1.0 |
| hasProduct | 对象属性 | Product | 1 | DB, Code | 1.0 |
| plannedStartDate | 数据属性 | xsd:date | 0..1 | DB | 0.9 |
| actualStartDate | 数据属性 | xsd:date | 0..1 | Code | 0.8 |

### 状态机

```mermaid
stateDiagram-v2
    [*] --> Draft
    Draft --> Approved
    Approved --> InProgress
    InProgress --> Completed
    InProgress --> Cancelled
```

## 类：Product

...

## 别名与同义词

| 规范名 | 别名 | 来源 |
|--------|------|------|
| Product | 物料 | Manual |
| Product | SKU | Code |
| WorkOrder | 生产工单 | Manual |

## 未解决冲突

| ID | 冲突 | 建议操作 |
|----|------|---------|
| C-001 | customer.is_active 语义不一致 | 与销售运营复核 |
```

## 属性图 JSON 模板

供 Neo4j/Gephi 导入：

```json
{
  "nodes": [
    {
      "id": "WorkOrder",
      "label": "Class",
      "name": "WorkOrder",
      "displayName": "工单",
      "confidence": 0.95,
      "sources": ["db_table_work_order", "code_class_WorkOrder"],
      "trustTier": "empirical"
    },
    {
      "id": "WorkOrderStatus",
      "label": "Class",
      "name": "WorkOrderStatus",
      "displayName": "工单状态",
      "confidence": 1.0,
      "sources": ["db_enum_work_order_status", "code_enum_WoStatus"],
      "trustTier": "empirical"
    }
  ],
  "edges": [
    {
      "source": "WorkOrder",
      "target": "BusinessEntity",
      "label": "subClassOf",
      "type": "hierarchy"
    },
    {
      "source": "WorkOrder",
      "target": "Product",
      "label": "hasProduct",
      "type": "objectProperty",
      "cardinality": "1",
      "inverse": "isProductOf"
    },
    {
      "source": "WorkOrder",
      "target": "WorkOrderStatus",
      "label": "hasStatus",
      "type": "objectProperty",
      "cardinality": "1"
    }
  ]
}
```

### 图可视化约定

- **类节点**：圆形，大小与属性数量成正比
- **个体节点**：方形，大小与实例数量成正比（若已采样）
- **subClassOf 边**：实线灰色，带三角箭头
- **对象属性边**：实线彩色，标注属性名
- **数据属性边**：虚线连接文字节点（或省略以简化，在 tooltip 中显示）
- **置信度 < 0.8**：节点/边以虚线边框或较低不透明度渲染
- **仅手册来源的节点**：虚线边框，黄色色调
- **仅蓝图来源的节点**：虚线边框，紫色色调（若已纳入）

## L1 质量报告模板

### quality-report.json

```json
{
  "version": "1.0.0",
  "generatedAt": "2025-10-28T10:00:00Z",
  "judgeModel": "claude-sonnet-4.6",
  "dimensions": {
    "accuracy": { "score": 4.2, "max": 5, "issues": ["工单状态机与 API 文档存在 1 处未解释差异"] },
    "completeness": { "score": 3.8, "max": 5, "issues": ["供应商评估模块无 Tier 1 来源覆盖", "设备维护记录未抽取"] },
    "conciseness": { "score": 4.5, "max": 5, "issues": [] },
    "adaptability": { "score": 4.0, "max": 5, "issues": ["类层级深度 6 层，超出建议阈值"] },
    "clarity": { "score": 4.7, "max": 5, "issues": ["3 个类缺少中文 rdfs:label"] },
    "consistency": { "score": 4.3, "max": 5, "issues": ["1 处 owl:inverseOf 配对不完整"] }
  },
  "overallScore": 4.25,
  "grade": "良好",
  "pitfalls": [
    { "id": "P08", "severity": "low", "description": "WorkCenter 缺少 rdfs:comment", "affectedElements": [":WorkCenter"] },
    { "id": "P19", "severity": "high", "description": "iPhone16 被建模为 owl:Class 而非个体", "affectedElements": [":iPhone16"] }
  ],
  "cqCoverage": {
    "totalGenerated": 15,
    "answerable": 12,
    "coverageRate": 0.80,
    "unanswerable": [
      { "question": "查询所有超过计划工期 30% 的工单", "reason": "缺少 plannedDuration 与实际工期的比较属性" }
    ]
  },
  "alignment": {
    "externalOntologies": ["schema.org", "foaf"],
    "mappings": [
      { "internal": ":Customer", "external": "schema:Organization", "relation": "owl:equivalentClass" }
    ]
  }
}
```

### cq-validation.md

```markdown
# Competency Questions 验证报告

## 可回答的 CQ（12/15）

| ID | 问题 | 对应 SPARQL/查询路径 | 验证结果 |
|----|------|---------------------|---------|
| CQ-01 | 查询所有状态为"已审批"的工单 | `?wo :hasStatus :Approved` | ✅ 通过 |
| CQ-05 | 查询某产品在所有工单中的累计计划产量 | `?wo :hasProduct :X ; :plannedQuantity ?q` → SUM | ✅ 通过 |

## 不可回答的 CQ（3/15）

| ID | 问题 | 缺失元素 | 建议 |
|----|------|---------|------|
| CQ-12 | 查询所有超过计划工期 30% 的工单 | 缺少 `actualDuration` 属性或工期偏差计算 | 补充抽取工单执行记录表 |

## 覆盖率
**80%**（12/15）。达到通过阈值。
```

## L2 能力说明书模板

L2（distilled/ 目录）的完整模板体系——包括 README.md、00-overview.md、01-glossary.md、domain/、api/、reference/ 等全部文件模板，以及规则执行方标注、交叉引用约定、动态验证测试集、CHANGELOG.md——见 `references/distillation-templates.md`。

L1 到 L2 的生成映射关系：

| L1 元素 | L2 目标文件 | 生成逻辑 |
|---------|------------|---------|
| `owl:Class` + `rdfs:label` | `domain/<类名>.md` | 一句话定义 + 关键属性表 |
| `owl:ObjectProperty` + 行为规则 | `api/<域>/<用例>.md` | 接口骨架 + 能力边界 |
| `owl:oneOf` + 实例采样 | `reference/enums.md` | 枚举表 + ✅/⚠️ 标记 |
| `owl:Restriction` (状态机) | `domain/<类名>.md` | Mermaid 状态图 + 状态说明 |
| 冲突日志 | `reference/model-code-conflicts.md` | 差异条目 + AI 影响说明 |
| `skos:altLabel` + 来源别名 | `01-glossary.md` | 术语对齐表 |
| API 契约提取结果 | `api/_index.md` + `00-overview.md` | 能力清单 + 关键约定 |
