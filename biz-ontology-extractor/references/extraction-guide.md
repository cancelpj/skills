# 按资产类型抽取指南

## 目录
- [数据库 Schema 抽取](#数据库-schema-抽取)
- [数据库实例采样](#数据库实例采样)
- [源码抽取](#源码抽取)
- [文档抽取](#文档抽取)

## 数据库 Schema 抽取

### 输入
DDL 脚本、`INFORMATION_SCHEMA` 转储或 ER 图。

### 抽取规则

| SQL 构造 | OWL 映射 |
|---------|---------|
| `CREATE TABLE` | `owl:Class` |
| `PRIMARY KEY` | `owl:hasKey` 或注解 |
| `FOREIGN KEY` | 带 domain/range 的 `owl:ObjectProperty` |
| `UNIQUE` | `owl:FunctionalProperty` 或 cardinality=1 |
| `NOT NULL` | 属性上的 `owl:minCardinality 1` |
| `CHECK (col IN (...))` | `owl:oneOf` 限制 |
| `CHECK (expr)` | 带数据类型约束的 `owl:Restriction` |
| `COMMENT ON` | `rdfs:label` 或 `rdfs:comment` |
| `DEFAULT` | 注解属性 `hasDefaultValue` |

### 表分类启发式

- **主数据表**：行数少（< 1 万），大量外键指向它（如 `customers`、`products`、`materials`）
- **事务表**：行数大，有时态列，外键指向主数据表（如 `orders`、`work_orders`、`inventory_transactions`）
- **联结/中间表**：仅两个外键、无实质列、行数约为父表乘积的小比例 → 映射为对象属性，不生成独立类
- **审计/历史表**：后缀 `_history`、`_log`、`_audit`，有时戳列，引用主表 → `AuditRecord` 或 `TemporalEntity` 的子类
- **配置/码表**：小、静态、常在应用启动时加载为枚举 → `owl:oneOf` 个体

### 类型映射

| SQL 类型 | OWL/XSD 映射 |
|---------|-------------|
| `INT`、`BIGINT`、`SMALLINT` | `xsd:integer` |
| `DECIMAL(p,s)`、`NUMERIC` | `xsd:decimal` |
| `FLOAT`、`DOUBLE`、`REAL` | `xsd:double` |
| `VARCHAR(n)`、`TEXT`、`CHAR` | `xsd:string` |
| `BOOLEAN`、`BIT` | `xsd:boolean` |
| `DATE` | `xsd:date` |
| `TIMESTAMP`、`DATETIME` | `xsd:dateTime` |
| `JSON`、`JSONB` | `rdf:JSON` 或自定义数据类型 |
| `BLOB`、`BYTEA` | 仅注解（二进制数据不参与推理） |

## 数据库实例采样

### 采样策略

目的：在不暴露完整数据集的前提下，推断枚举域、基数和数据分布。

1. **去重值采样**：对去重值 < 100 的列执行 `SELECT DISTINCT col FROM table LIMIT 100` → 候选 `owl:oneOf`
2. **空值率**：`SELECT COUNT(*) FILTER (WHERE col IS NULL) / COUNT(*) FROM table` → 基数约束
3. **最小/最大/日期范围**：`SELECT MIN(col), MAX(col) FROM table` → `xsd:min/maxInclusive` 提示
4. **外键完整性抽查**：随机采样 100 个父键，验证所有子外键均可解析 → 关系存在性的置信度

禁止导出完整表转储。所有采样必须是聚合或受限的。

## 源码抽取

### 各语言模式

#### Java

入口点：
- JPA：`@Entity`、`@Table`、`@Column`、`@OneToMany`、`@ManyToOne`、`@Enumerated`
- MyBatis：含 `resultMap`、`association`、`collection` 的 XML mapper
- Spring Data：继承 `JpaRepository` 的 repository 接口

提取示例：
```java
@Entity
@Table(name = "work_order")
public class WorkOrder {
    @Id @GeneratedValue private Long id;
    @Column(nullable = false) private String woNumber;
    @Enumerated(EnumType.STRING) private WoStatus status;
    @ManyToOne private Product product;
    // ...
}
```

→ 类 `WorkOrder`，属性 `woNumber`（minCard 1），属性 `status`（枚举 `WoStatus`），对象属性 `hasProduct`（domain `WorkOrder`，range `Product`）。

#### C# / .NET

入口点：
- EF Core：`DbContext`、`EntityTypeConfiguration<T>`、`HasOne`、`HasMany`、`Property`
- Dapper：带 `[Table]`、`[Column]` 的类模型
- Record 和 enum

提取示例：
```csharp
public class WorkOrder {
    public long Id { get; set; }
    [Required] public string WoNumber { get; set; }
    public WorkOrderStatus Status { get; set; }
    public Product Product { get; set; }
}
```

→ 与 Java 相同映射。`[Required]` → `minCardinality 1`。

#### Python

入口点：
- SQLAlchemy：`declarative_base()`、`Column`、`relationship`、`ForeignKey`
- Django ORM：`models.Model`、`models.CharField`、`models.ForeignKey`
- Pydantic：`BaseModel`、`Field()`、`Literal[...]` 作枚举

提取示例：
```python
class WorkOrder(Base):
    __tablename__ = 'work_order'
    id = Column(Integer, primary_key=True)
    wo_number = Column(String(50), nullable=False)
    status = Column(Enum(WoStatus))
    product_id = Column(Integer, ForeignKey('product.id'))
    product = relationship("Product")
```

→ 相同映射。`nullable=False` → `minCardinality 1`。

#### TypeScript / JavaScript

入口点：
- Prisma：`schema.prisma`（`model`、`enum`、`@relation`）
- TypeORM：`@Entity`、`@Column`、`@ManyToOne`
- Sequelize：`sequelize.define()` 或类模型

Prisma schema 特别有价值，因为它是声明式、单一来源的模型定义，常同时桥接 DB 和应用层。

### 代码与 DB 交叉校验

抽取两者后，构建映射表：

| 代码类 | DB 表 | 匹配状态 | 备注 |
|--------|------|---------|------|
| `WorkOrder` | `work_order` | 精确匹配 | - |
| `Customer` | `crm_customer` | 不匹配 | 代码抽象 vs DB 命名 |
| `OrderItem` | `order_item` | DB 中缺失 | 视图/计算字段；检查视图定义 |

在 `conflicts.log` 中标记不匹配项。

## 文档抽取

### 切分策略

在 LLM 抽取前先按业务域切分文档，以提高精度：

- **按章节/节**：大多数手册已如此结构化
- **按界面/表单**：截图和表单描述映射到 UI 实体
- **按工作流**：端到端流程（如"创建工单 → 审批 → 排程 → 执行 → 关闭"）

### LLM 抽取 Prompt 模板

每段文本使用以下结构化 prompt：

```
你是一个本体抽取引擎。从提供的文本段中抽取业务概念。

规则：
1. 仅从文本中显式出现的概念。禁止编造。
2. 每个概念必须提供原文中的精确引用片段（至少 3 个词）。
3. 将每个概念分类为：实体、关系、属性、规则、别名。
4. 若概念与已知物理实体匹配 [来自阶段 2 的列表]，请映射。
5. 声明置信度：高（明确定义）、中（隐含）、低（推断）。

每个概念的输出格式：
- 名称：<概念名>
- 类型：实体|关系|属性|规则|别名
- 原文引用："<逐字文本>"
- 映射到物理实体：<物理类名或无>
- 置信度：高|中|低
- 业务描述：<一句话>

若描述状态机（如"订单从草稿变为已审批再变为已发货"）：
- 抽取为规则并枚举所有状态。
```

### 蓝图文档特殊处理

蓝图常包含"设计时"状态，代码/DB 中可能并不存在：

- 所有概念以 `trust_tier: historical` 抽取
- 不自动合并到核心本体
- 改为产出独立的 `design-intent-gap-analysis.md`，对比蓝图声明与实证证据
- 仅当用户明确要求追溯到原始设计时，才将蓝图独有概念提升到核心本体

### Grounding 验证

LLM 抽取后验证：
- 每个概念必须有非空 `原文引用`。
- 原文引用必须实际存在于输入文档中（字符串匹配）。
- 无 grounding 的概念直接丢弃，不降级使用。
