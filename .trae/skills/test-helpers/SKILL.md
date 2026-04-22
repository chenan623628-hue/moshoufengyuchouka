---
name: test-helpers
description: "为项目的测试套件生成引擎特定的测试助手库。读取现有测试模式并生成包含断言工具、工厂函数和模拟对象的 tests/helpers/，这些工具针对项目的系统量身定制。减少新测试文件中的样板代码。"
---

## 测试助手生成工作流

**参数格式**: `[system-name | all | scaffold]`

**支持的工具**: Read, Glob, Grep, Write

---

## 说明

当常见的设置、拆卸和断言模式被抽象为助手时，编写测试用例会更快、更一致。

**输出**: `tests/helpers/` 目录，包含引擎特定的助手文件

---

## 阶段 1: 解析参数

**模式**:
- `/test-helpers [system-name]` — 为特定系统生成助手（例如 `/test-helpers combat`）
- `/test-helpers all` — 为所有有测试文件的系统生成助手
- `/test-helpers scaffold` — 仅生成基础助手库（无系统特定助手）；首次运行时使用
- 无参数 — 如果不存在助手则运行 `scaffold`，否则运行 `all`

---

## 阶段 2: 检测引擎和语言

读取项目配置并提取：
- 引擎值
- 语言值
- 测试框架

如果引擎未配置："引擎未配置。首先运行 `/setup-engine`。"

---

## 阶段 3: 加载现有测试模式

扫描测试目录以查找已使用的模式：

```
Glob pattern="tests/**/*_test.*" (所有测试文件)
```

对于代表性样本（最多 5 个文件），读取测试文件并提取：
- 设置模式（`before_each` / `setUp` / fixtures 如何编写）
- 常见断言模式（最常断言的内容）
- 对象创建模式（游戏对象或场景如何在测试中实例化）
- 模拟/存根模式（依赖如何被替换）

还要读取：
- `design/gdd/systems-index.md` — 了解存在哪些系统
- 范围内的 GDD — 了解需要测试哪些数据类型和值

---

## 阶段 4: 生成引擎特定的助手

### Godot 4（GDUnit4 / GDScript）

**基础助手** (`tests/helpers/game_assertions.gd`):

```gdscript
class_name GameAssertions
extends RefCounted

static func assert_in_range(value: float, min_val: float, max_val: float, label: String = "value") -> void:
    assert(value >= min_val and value <= max_val, 
        "%s %.2f is outside expected range [%.2f, %.2f]" % [label, value, min_val, max_val])

static func assert_signal_emitted(obj: Object, signal_name: String, action: Callable) -> void:
    var emitted := false
    obj.connect(signal_name, func(_args): emitted = true)
    action.call()
    assert(emitted, "Expected signal '%s' to be emitted, but it was not." % signal_name)

static func assert_node_exists(parent: Node, path: NodePath) -> void:
    assert(parent.has_node(path), "Expected node at path '%s' to exist." % str(path))
```

**工厂助手** (`tests/helpers/game_factory.gd`):

```gdscript
class_name GameFactory
extends RefCounted

static func make_player(health: int = 100) -> Node:
    var player = Node.new()
    player.set_meta("health", health)
    player.set_meta("max_health", health)
    return player
```

---

## 阶段 5: 生成系统特定的助手

对于 `[system-name]` 或 `all` 模式，每个系统生成一个助手：

读取系统的 GDD 以提取：
- 数据类型（实体类型、组件名称）
- 公式变量及其边界
- 边界情况中提到的常见测试场景

生成 `tests/helpers/[system]_factory.[ext]`，包含特定于该系统对象的工厂函数。

---

## 阶段 6: 写入输出

呈现将要创建的内容摘要：

```
## 要创建的测试助手

基础助手（引擎：[engine]）:
- tests/helpers/game_assertions.[ext]
- tests/helpers/game_factory.[ext]

系统助手 ([mode]):
- tests/helpers/[system]_factory.[ext]  ← 来自 [system] GDD
```

询问："我可以将这些助手文件写入 `tests/helpers/` 吗？"

**永远不要覆盖现有文件。** 如果文件已存在，报告："跳过 `[path]` — 已存在。如果你想重新生成它，请手动移除该文件。"

---

## 协作协议

- **永远不要覆盖现有的助手** — 它们可能包含手写的自定义
- **生成的代码是起点** — 生成的工厂函数使用元数据模式以简化；代码存在后适应实际的类结构
- **助手应反映 GDD** — 助手中的边界和常量应追溯到 GDD 公式部分，而非虚构值
- **写入前询问** — 在 `tests/` 中创建文件前始终确认
