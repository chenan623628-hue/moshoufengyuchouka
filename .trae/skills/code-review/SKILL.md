---
name: "code-review"
description: "Performs an architectural and quality code review on a specified file or set of files. Checks for coding standard compliance, architectural pattern adherence, SOLID principles, testability, and performance concerns."
---

<!-- 原 Claude Code 元数据（参考）
argument-hint: "[path-to-file-or-directory]"
allowed-tools: Read, Glob, Grep, Bash, Task
agent: lead-programmer
-->

# 代码审查技能

对指定文件或文件集执行架构和质量代码审查。检查编码标准合规性、架构模式遵循、SOLID 原则、可测试性和性能问题。

## 执行阶段

### Phase 1: 加载目标文件
1. 完整读取目标文件
2. 读取项目编码标准配置（如存在）

### Phase 2: 识别引擎专家
读取技术偏好文档中的引擎专家配置：
- **Primary** 专家：用于架构和广泛引擎问题
- **Language/Code** 专家：用于审查项目主要语言文件
- **Shader** 专家：用于审查着色器文件
- **UI** 专家：用于审查 UI 代码

### Phase 3: ADR 合规性检查
1. 在故事文件、提交消息和头注释中搜索 ADR 引用
2. 查找 `ADR-NNN` 或 `docs/architecture/ADR-` 模式
3. 对每个引用的 ADR：
   - 读取文件，提取 **Decision** 和 **Consequences** 部分
   - 分类偏差：
     - **ARCHITECTURAL VIOLATION (BLOCKING)**: 使用了 ADR 明确拒绝的模式
     - **ADR DRIFT (WARNING)**: 有意义地偏离所选方法但未使用禁止模式
     - **MINOR DEVIATION (INFO)**: 与 ADR 指导有小差异但不影响整体架构

### Phase 4: 标准合规性
按系统类别评估：

| 检查项 | 说明 |
|--------|------|
| 公共方法和类有文档注释 | API 文档 |
| 圈复杂度低于 10 每个方法 | 可维护性 |
| 方法不超过 40 行（不包括数据声明） | 可读性 |
| 依赖注入（游戏状态不使用静态单例） | 可测试性 |
| 配置值从数据文件加载 | 数据驱动 |
| 系统暴露接口（而非具体类依赖） | 依赖倒置 |

### Phase 5: 架构和 SOLID 检查

**架构检查：**
- [ ] 正确的依赖方向（引擎 <- 游戏逻辑，非反向）
- [ ] 模块间无循环依赖
- [ ] 正确的层分离（UI 不拥有游戏状态）
- [ ] 事件/信号用于跨系统通信
- [ ] 与代码库中已建立的模式一致

**SOLID 原则：**
- [ ] **单一职责**: 每个类只有一个变更理由
- [ ] **开闭**: 可扩展而无需修改
- [ ] **里氏替换**: 子类型可替换基类型
- [ ] **接口隔离**: 没有胖接口
- [ ] **依赖倒置**: 依赖抽象而非具体实现

### Phase 6: 游戏特定问题
- [ ] 帧率独立性（使用 delta time）
- [ ] 热点路径无内存分配（更新循环）
- [ ] 正确的空/空状态处理
- [ ] 必要时的线程安全
- [ ] 资源清理（无泄漏）

### Phase 7: 审查输出格式

```markdown
## Code Review: [文件/系统名称]

### Engine Specialist Findings: [N/A / CLEAN / ISSUES FOUND]

### Testability: [N/A / TESTABLE / GAPS / BLOCKING]

### ADR Compliance: [NO ADRS FOUND / COMPLIANT / DRIFT / VIOLATION]

### Standards Compliance: [X/6 passing]

### Architecture: [CLEAN / MINOR ISSUES / VIOLATIONS FOUND]

### SOLID: [COMPLIANT / ISSUES FOUND]

### Game-Specific Concerns
[列出游戏开发特定问题]

### Positive Observations
[做得好的地方]

### Required Changes
[必须修复的项目]

### Suggestions
[建议的改进]

### Verdict: [APPROVED / APPROVED WITH SUGGESTIONS / CHANGES REQUIRED]
```

## 下一步
- 如果 **APPROVED**: 运行 `/story-done [story-path]` 关闭故事
- 如果 **CHANGES REQUIRED**: 修复问题后重新运行 `/code-review`
- 如果发现 **ARCHITECTURAL VIOLATION**: 运行 `/architecture-decision` 记录正确方法
