---
name: balance-check
description: "Analyzes game balance data files, formulas, and configuration to identify outliers, broken progressions, degenerate strategies, and economy imbalances. Use after modifying any balance-related data or design."
---

## 参考元数据 (来自原 Claude Code 技能)
<!--
argument-hint: "[system-name|path-to-data-file]"
user-invocable: true
allowed-tools: Read, Glob, Grep
agent: economy-designer
-->

## 核心流程

### Phase 1: 识别平衡域

从参数确定平衡域：
- **Combat** → 武器/能力 DPS、击杀时间、伤害类型交互
- **Economy** → 资源来源/消耗、获取速率、物品定价
- **Progression** → XP/能力曲线、死区、能力峰值
- **Loot** → 稀有度分布、怜悯计时器、库存压力
- **提供文件路径** → 直接加载该文件并从内容推断域

如果没有参数，询问用户要检查哪个系统。

### Phase 2: 读取数据文件

从 `assets/data/` 和 `design/balance/` 读取相关文件，用于识别的域。

### Phase 3: 读取设计文档

从 `design/gdd/` 读取系统的 GDD，以了解预期的设计目标、调整旋钮和预期值范围。这是"正确"行为的基线。

### Phase 4: 执行分析

#### 战斗平衡：
- 计算每个能力层级的所有武器/能力的 DPS
- 检查每个层级的击杀时间
- 识别主导所有其他选项的选项 (严格更优)
- 检查防御选项是否能创建不死状态
- 验证伤害类型/抗性交互是否平衡

#### 经济平衡：
- 映射所有资源来源和消耗与流速
- 预测随时间的资源累积
- 检查无限资源循环
- 验证金币消耗与金币生成成比例
- 检查是否有任何物品永远不值得购买

#### 进度平衡：
- 绘制 XP 曲线和能力曲线
- 检查死区 (太长时间没有有意义的进度)
- 检查能力峰值 (能力突然跳跃)
- 验证内容门与预期玩家能力对齐
- 检查跳过/刷怪策略是否破坏预期节奏

#### 掉落平衡：
- 计算获取每个稀有度层级的预期时间
- 检查怜悯计时器数学
- 验证没有掉落物在任何阶段都完全没用
- 检查库存压力与获取速率

### Phase 5: 输出分析

```markdown
## Balance Check: [System Name]

### Data Sources Analyzed
- [List of files read]

### Health Summary: [HEALTHY / CONCERNS / CRITICAL ISSUES]

### Outliers Detected
| Item/Value | Expected Range | Actual | Issue |
|-----------|---------------|--------|-------|

### Degenerate Strategies Found
- [Strategy description and why it is problematic]

### Progression Analysis
[Graph description or table showing progression curve health]

### Recommendations
| Priority | Issue | Suggested Fix | Impact |
|----------|-------|--------------|--------|

### Values That Need Attention
[Specific values with suggested adjustments and rationale]
```

### Phase 6: 修复和验证循环

呈现报告后，询问：
> "Would you like to fix any of these balance issues now?"

如果是：
- 询问首先解决哪个问题 (按优先级行引用推荐表)
- 引导用户更新 `assets/data/` 中的相关数据文件或 `design/balance/` 中的公式
- 每次修复后，提供重新运行相关平衡检查以验证没有引入新的异常值
- 如果修复更改了 GDD 中定义的或 ADR 引用的调整旋钮，提醒用户：
  > "This value is defined in a design document. Run `/propagate-design-change [path]` on the affected GDD to find downstream impacts before committing."

如果否：
- 总结未解决的问题并建议将报告保存到 `design/balance/balance-check-[system]-[date].md` 供以后使用

## 下一步

- 修复后重新运行 `/balance-check` 验证
- 如果修复影响设计文档，运行 `/propagate-design-change`
