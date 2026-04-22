---
name: perf-profile
description: "Structured performance profiling workflow. Identifies bottlenecks, measures against budgets, and generates optimization recommendations with priority rankings."
---

## 参考元数据 (来自原 Claude Code 技能)
<!--
argument-hint: "[system-name or 'full']"
user-invocable: true
agent: performance-analyst
allowed-tools: Read, Glob, Grep, Bash
-->

## 核心流程

### Phase 1: 确定范围

读取参数：

- 系统名称 → 专注于该特定系统的性能分析
- `full` → 在所有系统上运行全面分析

### Phase 2: 加载性能预算

检查设计文档或 CLAUDE.md 中是否存在现有的性能目标：

- 目标 FPS (如 60fps = 16.67ms 帧预算)
- 内存预算 (总计和每系统)
- 加载时间目标
- Draw call 预算
- 网络带宽限制 (如果多人游戏)

### Phase 3: 分析代码库

**CPU 性能分析目标：**
- `_process()` / `Update()` / `Tick()` 函数 — 列出所有并估计成本
- 大集合上的嵌套循环
- 热路径中的字符串操作
- 每帧代码中的分配模式
- 游戏实体上的未优化搜索/排序
- 每帧的昂贵物理查询 (射线投射、重叠)

**内存性能分析目标：**
- 大型数据结构及其增长模式
- 纹理/资产内存占用估计
- 对象池 vs 实例化/销毁模式
- 泄漏的引用 (应该释放但未释放的对象)
- 缓存大小和淘汰策略

**渲染目标 (如果适用)：**
- Draw call 估计
- 重叠透明对象导致的过度绘制
- 着色器复杂度
- 未优化的粒子系统
- 缺少 LOD 或遮挡剔除

**I/O 目标：**
- 保存/加载性能
- 资产加载模式 (同步 vs 异步)
- 网络消息频率和大小

### Phase 4: 生成性能分析报告

```markdown
## Performance Profile: [System or Full]
Generated: [Date]

### Performance Budgets
| Metric | Budget | Estimated Current | Status |
|--------|--------|-------------------|--------|
| Frame time | [16.67ms] | [estimate] | [OK/WARNING/OVER] |
| Memory | [target] | [estimate] | [OK/WARNING/OVER] |
| Load time | [target] | [estimate] | [OK/WARNING/OVER] |
| Draw calls | [target] | [estimate] | [OK/WARNING/OVER] |

### Hotspots Identified
| # | Location | Issue | Estimated Impact | Fix Effort |
|---|----------|-------|------------------|------------|

### Optimization Recommendations (Priority Order)
1. **[Title]** — [Description]
   - Location: [file:line]
   - Expected gain: [estimate]
   - Risk: [Low/Med/High]
   - Approach: [How to implement]

### Quick Wins (< 1 hour each)
- [Simple optimization 1]

### Requires Investigation
- [Area that needs actual runtime profiling to confirm impact]
```

输出报告摘要：前 3 个热点、与预算相比的估计余量，以及推荐的下一步操作。

### Phase 5: 范围和时间线决策

仅当任何热点的 Fix Effort 评分为 M 或 L 时激活此阶段。

呈现重大工作量项目并要求用户为每个项目选择：

- **A) Implement the optimization** (现在继续修复或安排它)
- **B) Reduce feature scope** (运行 `/scope-check [feature]` 分析权衡)
- **C) Accept the performance hit and defer to Polish phase** (记录为已知问题)
- **D) Escalate to technical-director for an architectural decision** (运行 `/architecture-decision`)

如果多个项目推迟到 Polish (选项 C)，在 `### Deferred to Polish` 下记录它们。

此技能是只读的 — 不写入任何文件。**COMPLETE** — 性能分析报告已生成。

## 下一步

- 如果瓶颈需要架构变更：运行 `/architecture-decision`。
- 如果需要范围缩减：运行 `/scope-check [feature]`。
- 要安排优化：运行 `/sprint-plan update`。
