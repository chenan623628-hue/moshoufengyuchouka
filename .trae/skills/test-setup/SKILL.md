---
name: test-setup
description: "为项目的引擎搭建测试框架和 CI/CD 管道。创建 tests/ 目录结构、引擎特定的测试运行器配置和 GitHub Actions 工作流。在第一个冲刺开始前的技术设置阶段运行一次。"
---

## 测试框架搭建工作流

**参数格式**: `[force]`

**支持的工具**: Read, Glob, Grep, RunCommand, Write

---

## 说明

此技能为项目搭建自动化测试基础设施。它检测配置的引擎，生成适当的测试运行器配置，创建标准目录布局，并连接 CI/CD 以便每次推送时都运行测试。

**输出**: `tests/` 目录结构 + `.github/workflows/tests.yml`

---

## 阶段 1: 检测引擎和现有状态

1. **读取引擎配置**:
   - 读取项目配置并提取引擎值
   - 如果引擎未配置，停止：
     "引擎未配置。首先运行 `/setup-engine`，然后重新运行 `/test-setup`。"

2. **检查现有测试基础设施**:
   - Glob `tests/` — 目录存在吗？
   - Glob `tests/unit/` 和 `tests/integration/` — 子目录存在吗？
   - Glob `.github/workflows/` — CI 工作流文件存在吗？

3. **报告发现**:
   - "引擎：[engine]。测试目录：[找到 / 未找到]。CI 工作流：[找到 / 未找到]。"
   - 如果一切已存在且未传递 `force` 参数：
     "测试基础设施似乎已就位。使用 `/test-setup force` 重新运行。继续操作不会覆盖现有的测试文件。"

---

## 阶段 2: 呈现计划

基于检测到的引擎和现有状态，呈现计划：

```
## 测试设置计划 — [Engine]

我将创建以下内容（跳过任何已存在的）:

tests/
  unit/           — 公式、状态和逻辑的隔离单元测试
  integration/    — 跨系统测试和保存/加载往返
  smoke/          — 关键路径测试列表（15 分钟手动关口）
  evidence/       — 截图和手动测试签署记录
  README.md       — 测试框架文档

[引擎特定文件]

.github/workflows/tests.yml  — CI: 每次推送到 main 时运行测试

预计时间：约 5 分钟创建所有文件。
```

询问："我可以创建这些文件吗？我不会覆盖任何已存在于这些路径的测试文件。"

---

## 阶段 3: 创建目录结构

批准后，创建以下文件：

### `tests/README.md`

```markdown
# 测试基础设施

**引擎**: [引擎名称 + 版本]
**测试框架**: [GdUnit4 | Unity Test Framework | UE Automation]
**CI**: `.github/workflows/tests.yml`
**设置日期**: [日期]

## 目录布局

```
tests/
  unit/           # 隔离单元测试（公式、状态机、逻辑）
  integration/    # 跨系统和保存/加载测试
  smoke/          # /smoke-check 关口的关键路径测试列表
  evidence/       # 截图日志和手动测试签署记录
```

## 运行测试

[引擎特定命令]

## 测试命名

- **文件**: `[system]_[feature]_test.[ext]`
- **函数**: `test_[scenario]_[expected]`

## 故事类型 → 测试证据

| 故事类型 | 必需证据 | 位置 |
|---|---|---|
| 逻辑 | 自动化单元测试 — 必须通过 | `tests/unit/[system]/` |
| 集成 | 集成测试 或 游戏测试文档 | `tests/integration/[system]/` |
| 视觉/感觉 | 截图 + 主管签署 | `tests/evidence/` |
| UI | 手动演练 或 交互测试 | `tests/evidence/` |
| 配置/数据 | 冒烟检查通过 | `production/qa/smoke-*.md` |
```

### 引擎特定文件

#### Godot 4 (`Engine: Godot`)

创建 `tests/gdunit4_runner.gd`:

```gdscript
# GdUnit4 测试运行器 — 由 CI 和 /smoke-check 调用
# 用法: godot --headless --script tests/gdunit4_runner.gd
extends SceneTree

func _init() -> void:
    var runner := load("res://addons/gdunit4/GdUnitRunner.gd")
    if runner == null:
        push_error("GdUnit4 未找到。通过 AssetLib 或 addons/ 安装。")
        quit(1)
        return
    var instance = runner.new()
    instance.run_tests()
    quit(0)
```

**安装 GdUnit4**:
```
1. 打开 Godot → AssetLib → 搜索 "GdUnit4" → 下载并安装
2. 启用插件：项目 → 项目设置 → 插件 → GdUnit4 ✓
3. 重启编辑器
4. 验证：res://addons/gdunit4/ 存在
```

---

## 阶段 4: 创建 CI/CD 工作流

### Godot 4

创建 `.github/workflows/tests.yml`:

```yaml
name: 自动化测试

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  test:
    name: 运行 GdUnit4 测试
    runs-on: ubuntu-latest

    steps:
      - name: Checkout
        uses: actions/checkout@v4
        with:
          lfs: true

      - name: 运行 GdUnit4 测试
        uses: MikeSchulze/gdUnit4-action@v1
        with:
          godot-version: '[VERSION]'
          paths: |
            tests/unit
            tests/integration
          report-name: test-results

      - name: 上传测试结果
        if: always()
        uses: actions/upload-artifact@v4
        with:
          name: test-results
          path: reports/
```

---

## 阶段 5: 创建冒烟测试种子

创建 `tests/smoke/critical-paths.md`:

```markdown
# 冒烟测试：关键路径

**目的**: 在任何 QA 交接前，在 15 分钟内运行这 10-15 项检查。
**运行方式**: `/smoke-check`（读取此文件）
**更新**: 当新核心系统实现时添加新条目。

## 核心稳定性（始终运行）

1. 游戏启动到主菜单不崩溃
2. 可以从主菜单开始新游戏/会话
3. 主菜单响应所有输入不冻结

## 核心机制（每个冲刺更新）

4. [主要机制 — 当第一个核心系统实现时更新]

## 数据完整性

5. 保存游戏完成无误（一旦实现保存系统）
6. 加载游戏恢复正确状态（一旦实现加载系统）

## 性能

7. 目标硬件上无可见帧率下降（目标 60fps）
8. 游戏 5 分钟后无内存增长（一旦实现核心循环）
```

---

## 协作协议

- **永远不要覆盖现有的测试文件** — 只创建缺失的文件
- **创建文件前始终询问** — 阶段 2 需要明确批准
- **引擎检测是不可协商的** — 如果引擎未配置，停止并重定向到 `/setup-engine`
- **`force` 标志跳过"已存在"提前退出但从不覆盖**
