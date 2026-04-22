# Trae IDE 游戏开发技能集

> 来源: Claude Code Game Studios (重构为 Trae IDE 兼容格式)
> 版本: 1.0
> 日期: 2026-04-22

---

## 目录结构

```
trae-skills/
├── README.md                           # 本文件
│
├── core/                               # 核心技能
│   └── godot-setup/
│       └── SKILL.md                    # Godot 引擎配置技能
│
├── references/                         # 参考文档（原 Agents 内容）
│   └── godot/
│       └── specialist.md               # Godot 专家指南
│
└── .claude/                            # 原始 Claude Code 格式（保留参考）
    ├── skills/                         # 72 个原始技能
    ├── agents/                         # 49 个原始代理
    ├── docs/                           # 文档模板
    └── rules/                          # 代码规则
```

---

## 已转换技能

### 核心技能

| 技能名 | 描述 | 原来源 |
|--------|------|--------|
| `godot-setup` | 配置 Godot 引擎版本、语言选择、技术偏好 | `setup-engine` skill |

### 参考文档

| 文档名 | 描述 | 原来源 |
|--------|------|--------|
| `godot/specialist.md` | Godot 专家指南（架构、最佳实践、性能优化） | `godot-specialist` agent |

---

## 技能使用方法

在 Trae IDE 中，通过 `Skill` 工具调用技能：

```
Skill(name="godot-setup")
```

---

## 与原始 Claude Code 格式的差异

### 主要变更

| 特性 | Claude Code | Trae IDE |
|------|-------------|----------|
| YAML frontmatter | 包含多个字段 | 仅 `name`, `description` |
| Agent 系统 | 独立 Agent 文件 | 整合为参考文档 |
| Task 工具 | 支持子 Agent 调用 | 需要内联逻辑 |
| 目录结构 | `.claude/skills/<name>/SKILL.md` | `trae-skills/<category>/<name>/SKILL.md` |

### 元数据字段处理

**已移除的字段**（Trae 不支持）：
- `argument-hint`
- `user-invocable`
- `allowed-tools`
- `agent`
- `isolation`
- `model`
- `maxTurns`

**保留为注释**（供参考）：
- 原 `argument-hint` 和 `allowed-tools` 字段以 HTML 注释形式保留在文件顶部

---

## 待转换技能清单

### 高优先级技能

| 原技能名 | 描述 | 优先级 |
|----------|------|--------|
| prototype | 快速原型开发 | P0 |
| architecture-review | 架构审查 | P0 |
| code-review | 代码审查 | P0 |
| design-system | 设计系统 | P0 |
| create-architecture | 创建架构 | P0 |

### Godot Agents 待转换

| 原 Agent 名 | 描述 |
|-------------|------|
| godot-gdscript-specialist | GDScript 代码质量专家 |
| godot-csharp-specialist | C# 代码质量专家 |
| godot-shader-specialist | 着色器专家 |
| godot-gdextension-specialist | GDExtension 专家 |

### 实用技能（P1）

| 技能名 | 描述 |
|--------|------|
| brainstorm | 头脑风暴游戏概念 |
| estimate | 工作量估算 |
| tech-debt | 技术债务管理 |
| perf-profile | 性能分析 |
| security-audit | 安全审计 |
| changelog | 变更日志管理 |
| retrospective | 回顾会议 |
| sprint-plan | 冲刺计划 |

---

## 转换指南

### 如何转换新技能

1. **复制原技能** 从 `.claude/skills/<name>/SKILL.md`

2. **简化 YAML frontmatter**:
   ```yaml
   ---
   name: skill-name
   description: "技能描述"
   ---
   ```

3. **添加参考注释**（可选）:
   ```markdown
   <!-- 原 Claude Code 元数据（参考）
   argument-hint: "..."
   allowed-tools: Read, Glob, Grep, Write, Edit
   -->
   ```

4. **处理 Task 调用**:
   - Claude Code 使用 `Task` 工具调用子 Agent
   - Trae 需要将子 Agent 逻辑内联或创建独立技能

5. **更新引用链接**:
   - 将 `@` 引用更新为新的相对路径

### 如何转换 Agents

1. **判断处理方式**:
   - **方式 A**: 整合到相关技能（紧密关联的内容）
   - **方式 B**: 创建参考文档（独立专家知识）
   - **方式 C**: 创建独立技能（可独立调用）

2. **方式 B 示例**（参考文档）:
   - 保留原始内容
   - 添加来源说明
   - 放在 `references/<category>/` 目录

---

## 原始资源位置

### 原始 Claude Code 文件

所有原始文件保留在 `D:\youxikaifa\.claude\` 目录：

| 目录 | 内容 | 数量 |
|------|------|------|
| `skills/` | 原始技能 | 72 个 |
| `agents/` | 原始代理 | 49 个 |
| `docs/` | 文档模板和规则 | - |
| `rules/` | 代码规则 | - |
| `hooks/` | Shell 钩子脚本 | - |

### 文档模板位置

原始文档模板在 `D:\youxikaifa\.claude\docs\templates\`:

- `game-design-document.md`
- `technical-design-document.md`
- `architecture-decision-record.md`
- `sprint-plan.md`
- 等等...

---

## 后续计划

### 阶段 1: 核心技能转换（已完成部分）

- [x] 创建目录结构
- [x] 转换 `godot-setup` 技能
- [x] 转换 `godot-specialist` 参考文档
- [ ] 转换 `prototype` 技能
- [ ] 转换 `architecture-review` 技能
- [ ] 转换 `code-review` 技能

### 阶段 2: Godot 专家文档

- [ ] 转换 `godot-gdscript-specialist`
- [ ] 转换 `godot-csharp-specialist`
- [ ] 转换 `godot-shader-specialist`
- [ ] 转换 `godot-gdextension-specialist`

### 阶段 3: 实用技能（可选）

- [ ] 转换 `brainstorm` 技能
- [ ] 转换 `estimate` 技能
- [ ] 转换 `tech-debt` 技能
- [ ] 转换其他高价值技能

---

## 注意事项

1. **原始文件保留**: 所有 Claude Code 原始文件保留在 `D:\youxikaifa\.claude\`，可随时参考
2. **渐进转换**: 不追求一次性转换所有技能，按需转换
3. **格式简化**: Trae 技能格式更简单，仅保留 `name` 和 `description` 元数据
4. **Task 调用**: 原技能中的 `Task` 工具调用需要特殊处理，可能需要内联逻辑

---

## 参考

- **原始仓库**: https://github.com/donchitos/claude-code-game-studios
- **重构方案**: `REFACTOR_PLAN.md`
- **Godot 迁移方案**: `GODOT4_MIGRATION_PLAN.md`
