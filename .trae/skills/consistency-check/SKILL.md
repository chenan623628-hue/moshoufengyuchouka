---
name: consistency-check
description: "Scan all GDDs against the entity registry to detect cross-document inconsistencies: same entity with different stats, same item with different values, same formula with different variables."
---

## 参考元数据 (来自原 Claude Code 技能)
<!--
argument-hint: "[full | since-last-review | entity:<name> | item:<name>]"
user-invocable: true
allowed-tools: Read, Glob, Grep, Write, Edit
-->

## 核心流程

### Phase 1: 解析参数和加载注册表

**模式：**
- 无参数 / `full` — 检查所有已注册条目与所有 GDD
- `since-last-review` — 仅检查自上次审查报告以来修改的 GDD
- `entity:<name>` — 跨所有 GDD 检查一个特定实体
- `item:<name>` — 跨所有 GDD 检查一个特定项目

**加载注册表：**

读取 `design/registry/entities.yaml`。

如果文件不存在或没有条目：
> "Entity registry is empty. Run `/design-system` to write GDDs — the registry is populated automatically after each GDD is completed. Nothing to check yet."

停止并退出。

从注册表构建四个查找表：
- **entity_map**: `{ name → { source, attributes, referenced_by } }`
- **item_map**: `{ name → { source, value_gold, weight, ... } }`
- **formula_map**: `{ name → { source, variables, output_range } }`
- **constant_map**: `{ name → { source, value, unit } }`

计数总注册条目。报告：
```
Registry loaded: [N] entities, [N] items, [N] formulas, [N] constants
Scope: [full | since-last-review | entity:name]
```

### Phase 2: 定位范围内的 GDD

Glob 模式：`design/gdd/*.md`

排除：`game-concept.md`、`systems-index.md`、`game-pillars.md` — 这些不是系统 GDD。

对于 `since-last-review` 模式，限制范围为自最近的 `design/gdd/gdd-cross-review-*.md` 文件创建日期以来修改的 GDD。

在扫描之前报告范围内的 GDD 列表。

### Phase 3: Grep 优先的冲突扫描

对于每个已注册的条目，在每个范围内的 GDD 中 grep 条目的名称。不要进行完整读取 — 仅提取匹配的行及其立即上下文 (-C 3 行)。

#### 3a: 实体扫描

对于 entity_map 中的每个实体，在所有 GDD 中 grep 实体名称。提取在实体名称附近提到的值：
- 任何数值属性 (计数、成本、持续时间、范围、速率)
- 任何分类属性 (类型、层级、类别)
- 任何派生值 (总计、输出、结果)
- entity_map 中注册的任何其他属性

将提取的值与注册表条目进行比较。

**冲突检测：**
- 注册表说 `[entity_name].[attribute] = [value_A]`。GDD 说 `[entity_name] has [value_B]`。 → **CONFLICT**
- 注册表说 `[item_name].[attribute] = [value_A]`。GDD 说 `[item_name] is [value_B]`。 → **CONFLICT**
- GDD 提到 `[entity_name]` 但未指定属性。 → **NOTE** (无冲突，仅无法验证)

#### 3b: 项目扫描

对于 item_map 中的每个项目，在所有 GDD 中 grep 项目名称。提取：
- 售价 / 价值 / 金币价值
- 重量
- 堆叠规则 (可堆叠 / 不可堆叠)
- 类别

与注册表条目值进行比较。

#### 3c: 公式扫描

对于 formula_map 中的每个公式，在所有 GDD 中 grep 公式名称。提取：
- 公式附近提到的变量名称
- 提到的输出范围或上限值

与注册表条目进行比较：
- 不同的变量名称 → **CONFLICT**
- 输出范围陈述不同 → **CONFLICT**

#### 3d: 常量扫描

对于 constant_map 中的每个常量，在所有 GDD 中 grep 常量名称。提取：
- 常量名称附近提到的任何数值

与注册表值进行比较：
- 不同的数字 → **CONFLICT**

### Phase 4: 深度调查 (仅限冲突)

对于 Phase 3 中发现的每个冲突，对冲突的 GDD 进行有针对性的完整部分读取以获取精确上下文。

在完整上下文下确认冲突。确定：
1. **哪个 GDD 正确？** 检查注册表中的 `source:` 字段 — 源 GDD 是权威所有者。任何与之矛盾的其他 GDD 都是需要更新的那个。
2. **注册表本身是否过时？** 如果源 GDD 在注册表条目写入后更新 (检查 git log)，注册表可能已过期。
3. **这是否是真正的设计变更？** 如果冲突代表有意的设计决策，解决方案是：更新源 GDD、更新注册表，然后修复所有其他 GDD。

对于每个冲突，分类：
- **🔴 CONFLICT** — 同一命名实体/项目/公式/常量在不同 GDD 中具有不同值。必须在架构开始前解决。
- **⚠️ STALE REGISTRY** — 源 GDD 值已更改但注册表未更新。注册表需要更新；其他 GDD 可能已正确。
- **ℹ️ UNVERIFIABLE** — 提到实体但未声明可比较的属性。不是冲突；仅记录引用。

### Phase 5: 输出报告

```
## Consistency Check Report
Date: [date]
Registry entries checked: [N entities, N items, N formulas, N constants]
GDDs scanned: [N] ([list names])

---

### Conflicts Found (must resolve before architecture)

🔴 [Entity/Item/Formula/Constant Name]
   Registry (source: [gdd]): [attribute] = [value]
   Conflict in [other_gdd].md: [attribute] = [different_value]
   → Resolution needed: [which doc to change and to what]

---

### Stale Registry Entries (registry behind the GDD)

⚠️ [Entry Name]
   Registry says: [value] (written [date])
   Source GDD now says: [new value]
   → Update registry entry to match source GDD, then check referenced_by docs.

---

### Unverifiable References (no conflict, informational)

ℹ️ [gdd].md mentions [entity_name] but states no comparable attributes.
   No conflict detected. No action required.

---

### Clean Entries (no issues found)

✅ [N] registry entries verified across all GDDs with no conflicts.

---

Verdict: PASS | CONFLICTS FOUND
```

**Verdict:**
- **PASS** — 无冲突。注册表和 GDD 在所有检查的值上一致。
- **CONFLICTS FOUND** — 检测到一个或多个冲突。列出解决步骤。

### Phase 6: 注册表更正

如果发现过时的注册表条目，询问：
> "May I update `design/registry/entities.yaml` to fix the [N] stale entries?"

对于每个过时的条目：
- 更新 `value` / 属性字段
- 将 `revised:` 设置为今天的日期
- 添加 YAML 注释，包含旧值：`# was: [old_value] before [date]`

如果在 GDD 中发现尚未在注册表中的新条目，询问：
> "Found [N] entities/items mentioned in GDDs that aren't in the registry yet. May I add them to `design/registry/entities.yaml`?"

仅添加出现在多个 GDD 中的条目 (真正的跨系统事实)。

**切勿删除注册表条目。** 如果条目已从所有 GDD 中移除，设置 `status: deprecated`。

写入后：**COMPLETE** — 一致性检查完成。
如果冲突仍未解决：**BLOCKED** — [N] 个冲突需要在架构开始前手动解决。

#### 6b: 追加到反射日志

如果发现任何 🔴 CONFLICT 条目 (无论是否已解决)，为每个冲突追加一个条目到 `docs/consistency-failures.md`：

```markdown
### [YYYY-MM-DD] — /consistency-check — 🔴 CONFLICT
**Domain**: [system domain(s) involved]
**Documents involved**: [source GDD] vs [conflicting GDD]
**What happened**: [specific conflict — entity name, attribute, differing values]
**Resolution**: [how it was fixed, or "Unresolved — manual action needed"]
**Pattern**: [generalised lesson, e.g. "Item values defined in combat GDD were not referenced in economy GDD before authoring — always check entities.yaml first"]
```

仅在 `docs/consistency-failures.md` 存在时追加。如果文件缺失，静默跳过此步骤 — 不要从此技能创建文件。

## 下一步

- **如果 PASS**：运行 `/review-all-gdds` 进行整体设计理论审查，或如果所有 MVP GDD 完成则运行 `/create-architecture`。
- **如果 CONFLICTS FOUND**：修复标记的 GDD，然后重新运行 `/consistency-check` 确认解决。
- **如果 STALE REGISTRY**：更新注册表 (Phase 6)，然后重新运行验证。
