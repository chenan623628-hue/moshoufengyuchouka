---
name: "gate-check"
description: "Validate readiness to advance between development phases. Produces a PASS/CONCERNS/FAIL verdict with specific blockers and required artifacts."
---

<!-- 原 Claude Code 元数据（参考）
argument-hint: "[target-phase: systems-design | technical-setup | pre-production | production | polish | release] [--review full|lean|solo]"
allowed-tools: Read, Glob, Grep, Bash, Write, Task, AskUserQuestion
model: opus
-->

# 阶段门禁验证

验证项目是否准备好推进到下一个开发阶段。检查所需的工件、质量标准和阻塞项。

## 与 `/project-stage-detect` 的区别
- **project-stage-detect**: 诊断（"我们在哪里？"）
- **此技能**: 规范性（"我们准备好推进了吗？"带有正式结论）

## 生产阶段（7个）
项目按以下阶段推进：
1. **Concept** — 头脑风暴，游戏概念文档
2. **Systems Design** — 系统映射，编写 GDD
3. **Technical Setup** — 引擎配置，架构决策
4. **Pre-Production** — 原型制作，垂直切片验证
5. **Production** — 功能开发（Epic/Feature/Task 跟踪活跃）
6. **Polish** — 性能，游戏测试，错误修复
7. **Release** — 发布准备，认证

**当门禁通过时**，将新阶段名称写入 `production/stage.txt`（单行）。

## 参数模式
- **带参数**: `/gate-check production` — 验证该特定阶段的准备情况
- **无参数**: 使用与 `/project-stage-detect` 相同的启发式方法自动检测当前阶段，然后在运行前**询问用户确认**

## 执行阶段

### Phase 1: 解析参数
1. 解析目标阶段
2. 解析审查模式：`--review [full|lean|solo]`，否则读取 `production/review-mode.txt`，默认 `lean`

### Phase 2: 阶段门禁定义

#### 门禁: Concept → Systems Design
**必需工件：**
- [ ] `design/gdd/game-concept.md` 存在且有内容
- [ ] 定义了游戏支柱
- [ ] 视觉标识锚点部分存在

**质量检查：**
- [ ] 游戏概念已审查
- [ ] 核心循环已描述且理解
- [ ] 目标受众已识别

#### 门禁: Systems Design → Technical Setup
**必需工件：**
- [ ] 系统索引存在于 `design/gdd/systems-index.md`
- [ ] 所有 MVP 层 GDD 存在且单独通过 `/design-review`
- [ ] 跨 GDD 审查报告存在

**质量检查：**
- [ ] 所有 MVP GDD 通过单独的设计审查
- [ ] `/review-all-gdds` 结论不是 FAIL
- [ ] 所有跨 GDD 一致性问题已解决或明确接受
- [ ] 系统依赖关系在系统索引中映射且双向一致

#### 门禁: Technical Setup → Pre-Production
**必需工件：**
- [ ] 引擎已选择
- [ ] 技术偏好已配置
- [ ] 美术圣经存在
- [ ] 至少 3 个架构决策记录
- [ ] 引擎参考文档存在
- [ ] 测试框架已初始化
- [ ] 主架构文档存在
- [ ] 架构可追溯性索引存在
- [ ] `/architecture-review` 已运行

**质量检查：**
- [ ] 架构决策覆盖核心系统
- [ ] 技术偏好设置了命名约定和性能预算
- [ ] 所有 ADR 都有**引擎兼容性部分**
- [ ] 架构可追溯性矩阵有**零个基础层差距**
- [ ] 没有 ADR 循环依赖

#### 门禁: Pre-Production → Production
**必需工件：**
- [ ] 至少 1 个原型带 README
- [ ] 第一个冲刺计划存在
- [ ] 美术圣经完整
- [ ] 所有 MVP 层 GDD 完整
- [ ] 主架构文档存在
- [ ] 控制清单存在
- [ ] Epics 已定义
- [ ] 垂直切片构建存在且可玩
- [ ] 垂直切片已通过至少 3 次游戏测试
- [ ] 关键屏幕 UX 规范存在

**质量检查：**
- [ ] **核心循环乐趣已验证** — 游戏测试数据确认
- [ ] **垂直切片已完整**，不只是范围定义
- [ ] **核心幻想已交付** — 至少一个游戏测试者独立描述了与核心系统 GDD 的玩家幻想部分匹配的体验

> **注意**：如果任何垂直切片验证项为 FAIL，结论自动为 FAIL，无论其他检查如何。在没有经过验证的垂直切片的情况下推进是游戏开发中生产失败的首要原因（根据 GDC 来自 155 个项目的事后分析数据）。

#### 门禁: Production → Polish
**必需工件：**
- [ ] `src/` 有活跃代码组织成子系统
- [ ] 所有核心机制已实现
- [ ] 主要游戏玩法路径可从头到尾玩
- [ ] 测试文件存在
- [ ] 烟雾检查已运行
- [ ] QA 计划存在
- [ ] QA 签署报告存在
- [ ] 至少 3 次不同的游戏测试会话

**质量检查：**
- [ ] 测试通过
- [ ] 没有关键/阻塞性 bug
- [ ] 核心循环按设计运行
- [ ] 性能在预算内

#### 门禁: Polish → Release
**必需工件：**
- [ ] 所有功能已实现
- [ ] 内容完整
- [ ] 本地化字符串已外部化
- [ ] QA 测试计划存在
- [ ] QA 签署报告存在
- [ ] 烟雾检查干净通过
- [ ] 没有测试回归
- [ ] 平衡数据已审查
- [ ] 发布清单已完成

### Phase 3: 运行门禁检查
运行目标门禁中每个项目的检查：

#### 工件检查
- 使用 `Glob` 和 `Read` 验证文件存在且有意义的内容
- 不只是检查存在 — 验证文件有真实内容（不只是模板头）

#### 质量检查
- 对于测试检查：如果配置了测试运行器，通过 `Bash` 运行测试套件
- 对于设计审查检查：`Read` GDD 并检查 8 个必需部分
- 对于性能检查：`Read` technical-preferences.md 并与任何分析数据比较

### Phase 4: 总监面板评估
在生成最终结论之前，将所有四位总监作为**并行子代理**生成：

1. **`creative-director`** — 门禁 **CD-PHASE-GATE**
2. **`technical-director`** — 门禁 **TD-PHASE-GATE**
3. **`producer`** — 门禁 **PR-PHASE-GATE**
4. **`art-director`** — 门禁 **AD-PHASE-GATE**

同时发出所有四个 Task 调用。收集所有四个响应后，显示总监面板摘要。

### Phase 5: 输出结论
```markdown
## Gate Check: [Current Phase] → [Target Phase]

**Date**: [date]

### Required Artifacts: [X/Y present]
### Quality Checks: [X/Y passing]

### Blockers
1. **[blocker description]** — 如何修复

### Recommendations
[优先操作]

### Verdict: [PASS / CONCERNS / FAIL]
- **PASS**: 所有必需工件存在，所有质量检查通过
- **CONCERNS**: 存在小差距但可在下一阶段解决
- **FAIL**: 必须解决关键阻塞项才能推进
```

### Phase 6: 验证链
在 Phase 5 中起草结论后，在最终确定之前挑战它：

1. 生成 5 个挑战问题，旨在否定结论
2. 独立回答每个问题
3. 如果任何答案揭示遗漏的阻塞项，升级结论
4. 在最终报告输出中记录验证

### Phase 7: PASS 时更新阶段
当结论为 **PASS** 且用户确认要推进时：
1. 将新阶段名称写入 `production/stage.txt`
2. 这会立即更新所有未来会话的状态行

**总是在写入前询问**："门禁通过。我可以更新 `production/stage.txt` 为 'Production' 吗？"

## 协作协议
1. **先扫描**: 检查所有工件和质量门禁
2. **询问未知项**: 不要对无法验证的事物假设 PASS
3. **展示发现**: 显示带状态的完整清单
4. **用户决定**: 结论是建议 — 用户做出最终决定
5. **获得批准**: "我可以将此门禁检查报告写入 `production/gate-checks/` 吗？"

**永远不要**阻止用户推进 — 结论是建议性的。记录风险并让用户决定是否尽管有顾虑也要继续。
