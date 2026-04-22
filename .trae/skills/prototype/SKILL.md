---
name: "prototype"
description: "Rapid prototyping workflow. Skips normal standards to quickly validate a game concept or mechanic. Produces throwaway code and a structured prototype report."
---

<!-- 原 Claude Code 元数据（参考）
argument-hint: "[concept-description] [--review full|lean|solo]"
allowed-tools: Read, Glob, Grep, Write, Edit, Bash, Task
agent: prototyper
isolation: worktree
-->

# 快速原型开发工作流

此技能用于快速验证游戏概念或机制，跳过常规标准以节省时间。原型代码仅供验证，不应直接用于生产。

## 执行阶段

### Phase 1: 定义问题
1. 解析原型概念描述
2. 明确原型需要回答的核心问题
3. 如果概念模糊，先向用户确认问题

### Phase 2: 加载项目上下文
1. 读取项目配置（如存在）
2. 了解当前使用的引擎和技术栈
3. 确保原型与项目技术兼容

### Phase 3: 规划原型
定义最小可行原型（3-5 点）：
- 核心问题是什么？
- 回答问题需要的绝对最小代码是什么？
- 哪些可以跳过（错误处理、优化、架构）？

向用户展示计划并确认范围。

### Phase 4: 实现原型
1. 创建 `prototypes/[concept-name]/` 目录
2. 每个文件开头添加原型标记：
   ```
   // PROTOTYPE - NOT FOR PRODUCTION
   // Question: [核心问题]
   // Date: [当前日期]
   ```
3. 故意放松标准：
   - 自由硬编码值
   - 使用占位资源
   - 跳过错误处理
   - 用最简单的方法实现
   - 复制代码而非从生产导入

### Phase 5: 生成原型报告
报告格式：
```markdown
## Prototype Report: [概念名称]

### Hypothesis
[我们期望验证的假设]

### Approach
[构建了什么，花了多久，做了什么捷径]

### Result
[实际发生的结果 - 具体观察]

### Metrics
- Frame time: [如相关]
- Feel assessment: [主观但具体]
- Player action counts: [如相关]
- Iteration count: [迭代次数]

### Recommendation: [PROCEED / PIVOT / KILL]

[一段解释建议的理由]

### Lessons Learned
[影响其他系统或未来工作的发现]
```

### Phase 6: 总结与下一步
输出摘要：核心问题、结果、建议。

**下一步建议：**
- **PROCEED**: 运行 `/design-system` 开始生产 GDD，或 `/architecture-decision` 记录技术决策
- **PIVOT/KILL**: 原型报告即为交付物

## 重要约束
- 原型代码 **永远不要** 从生产源文件导入
- 生产代码 **永远不要** 从原型目录导入
- 如果建议 PROCEED，生产实现必须从头重写
- 原型总工作量应限制在 1-3 天
- 如果原型范围开始扩大，停止并重新评估问题是否可以简化
