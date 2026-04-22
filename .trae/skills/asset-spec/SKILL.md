---
name: asset-spec
description: "Generate per-asset visual specifications and AI generation prompts from GDDs, level docs, or character profiles. Produces structured spec files and updates the master asset manifest."
---

## 参考元数据 (来自原 Claude Code 技能)
<!--
argument-hint: "[system:<name> | level:<name> | character:<name>] [--review full|lean|solo]"
user-invocable: true
allowed-tools: Read, Glob, Grep, Write, Edit, Task, AskUserQuestion
-->

## 核心流程

### Phase 0: 解析参数

提取：
- **目标类型**：`system`, `level`, 或 `character`
- **目标名称**：冒号后的名称 (规范化为 kebab-case)
- **审查模式**：`--review [full|lean|solo]` (如果存在)

模式行为：
- `full` (默认)：并行生成 `art-director` 和 `technical-artist`
- `lean`：仅生成 `art-director` — 更快，跳过技术约束检查
- `solo`：不生成代理 — 主会话仅从艺术圣经规则编写规格

### Phase 1: 收集上下文

#### 必需读取：
- **艺术圣经**：`design/art/art-bible.md` — 缺失则失败
  - 提取：Visual Identity Statement, Color System, Shape Language, Asset Standards (Section 8)
- **技术偏好**：`.claude/docs/technical-preferences.md` — 提取性能预算和命名约定

#### 源文档读取 (按目标类型)：
- **system**：读取 `design/gdd/[target-name].md`，提取 **Visual/Audio Requirements** 部分
- **level**：读取 `design/levels/[target-name].md`，提取艺术要求、资产列表、VFX 需求
- **character**：读取 `design/narrative/characters/[target-name].md`，提取视觉描述、角色

#### 可选读取：
- **现有清单**：`design/assets/asset-manifest.md` (如果存在)
- **相关规格**：Glob `design/assets/specs/*.md`

### Phase 2: 资产识别

从源文档中提取每个提到的资产类型：

**Systems**：查找 VFX 事件、精灵引用、UI 元素、音频触发器、粒子效果、图标需求

**Levels**：查找独特环境道具、大气 VFX、照明设置、环境音频、天空盒/背景

**Characters**：查找精灵表 (idle, walk, attack, death)、肖像/头像、附加到能力的 VFX、UI 表示

按类别分组：
- **Sprite / 2D Art** — 角色精灵、UI 图标、瓦片表
- **VFX / Particles** — 命中效果、环境粒子、屏幕效果
- **Environment** — 道具、瓦片、背景、天空盒
- **UI** — HUD 元素、菜单艺术、字体
- **Audio** — SFX、音轨、环境循环
- **3D Assets** — 网格、材质

### Phase 3: 规格生成

根据审查模式生成专家代理：

#### Full 模式 — 并行生成：

**`art-director`**：
- 提供：完整资产列表、艺术圣经 Visual Identity Statement、Color System、Shape Language
- 要求：(1) 2-3 句视觉描述；(2) AI 图像工具生成提示；(3) 直接管辖此资产的艺术圣经规则 (按部分引用)

**`technical-artist`**：
- 提供：完整资产列表、艺术圣经 Asset Standards (Section 8)、性能预算、引擎名称和版本
- 要求：(1) 精确尺寸或多边形数量；(2) 文件格式和导出设置；(3) 命名约定；(4) 任何引擎特定约束；(5) LOD 要求 (如果适用)

#### Lean 模式 — 仅生成 art-director。

#### Solo 模式 — 跳过两者。仅从艺术圣经规则派生规格。

### Phase 4: 编译和审查

将代理输出组合成每个资产的草稿规格。使用以下格式呈现所有规格：

```
## ASSET-[NNN] — [Asset Name]

| Field | Value |
|-------|-------|
| Category | [Sprite / VFX / Environment / UI / Audio / 3D] |
| Dimensions | [e.g. 256×256px, 4-frame sprite sheet] |
| Format | [PNG / SVG / WAV / etc.] |
| Naming | [e.g. vfx_frost_hit_01.png] |
| Polycount | [if 3D — e.g. <800 tris] |
| Texture Res | [e.g. 512px — matches Art Bible §8 Tier 2] |

**Visual Description:**
[2–3 sentences. Specific enough for two artists to produce consistent results.]

**Art Bible Anchors:**
- §3 Shape Language: [relevant rule applied]
- §4 Color System: [color role — e.g. "uses Threat Blue per semantic color rules"]

**Generation Prompt:**
[Ready-to-use prompt. Include: style keywords, composition notes, color palette anchors, lighting direction, negative prompts.]

**Status:** Needed
```

### Phase 5: 写入规格文件

批准后，写入：
- `design/assets/specs/[target-name]-assets.md`
- 更新 `design/assets/asset-manifest.md` (如果不存在则创建)

### Phase 6: 关闭

提供下一步选项：
- 规格另一个系统
- 规格一个关卡
- 规格一个角色
- 运行 `/asset-audit` 验证交付的资产
- 停止

## 资产 ID 分配

资产 ID 在整个项目中按顺序分配 — 不是按上下文。在分配 ID 之前读取清单以找到当前最高编号：

```
Grep pattern="ASSET-" path="design/assets/asset-manifest.md"
```

从 `ASSET-[highest + 1]` 开始新资产。

## 共享资产协议

在规格资产之前，检查等价物是否已存在于另一个上下文的规格中：
- 常见 UI 元素 (健康条、分数显示) 通常在系统间共享
- 通用环境道具可能出现在多个关卡中
- 角色 VFX (命中火花、死亡效果) 可能使用带有颜色变体的基础规格

如果找到匹配项：引用现有的 ASSET-ID 而不是创建重复项。

## 下一步

- 运行 `/asset-spec [next-context]` 继续规格剩余的系统、关卡或角色
- 运行 `/asset-audit` 验证交付的资产与书面规格
