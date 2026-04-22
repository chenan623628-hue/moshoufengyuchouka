---
name: asset-audit
description: "Audits game assets for compliance with naming conventions, file size budgets, format standards, and pipeline requirements. Identifies orphaned assets, missing references, and standard violations."
---

## 参考元数据 (来自原 Claude Code 技能)
<!--
argument-hint: "[category|all]"
user-invocable: true
allowed-tools: Read, Glob, Grep
-->

## 核心流程

### Phase 1: 读取标准

从相关设计文档和命名约定读取艺术圣经或资产标准：
- 艺术圣经：`design/art/art-bible.md`
- 技术偏好：`.claude/docs/technical-preferences.md`

### Phase 2: 扫描资产目录

扫描目标资产目录：
- `assets/art/**/*` — 艺术资产
- `assets/audio/**/*` — 音频资产
- `assets/vfx/**/*` — VFX 资产
- `assets/shaders/**/*` — 着色器
- `assets/data/**/*` — 数据文件

### Phase 3: 执行合规性检查

#### 命名约定检查：
- 艺术：`[category]_[name]_[variant]_[size].[ext]`
- 音频：`[category]_[context]_[name]_[variant].[ext]`
- 所有文件必须小写，使用下划线

#### 文件标准检查：
- 纹理：2的幂次方尺寸，正确格式 (PNG for UI, 压缩 for 3D)，在大小预算内
- 音频：正确采样率，格式 (OGG for SFX, OGG/MP3 for 音乐)，在时长限制内
- 数据：有效的 JSON/YAML，符合 schema

#### 孤立资产检查：
在代码中搜索每个资产文件的引用，标记无引用的文件。

#### 缺失资产检查：
在代码中搜索资产引用并验证文件是否存在。

### Phase 4: 输出审计报告

```markdown
# Asset Audit Report -- [Category] -- [Date]

## Summary
- **Total assets scanned**: [N]
- **Naming violations**: [N]
- **Size violations**: [N]
- **Format violations**: [N]
- **Orphaned assets**: [N]
- **Missing assets**: [N]
- **Overall health**: [CLEAN / MINOR ISSUES / NEEDS ATTENTION]

## Naming Violations
| File | Expected Pattern | Issue |
|------|-----------------|-------|

## Size Violations
| File | Budget | Actual | Overage |
|------|--------|--------|---------|

## Format Violations
| File | Expected Format | Actual Format |
|------|----------------|---------------|

## Orphaned Assets (no code references found)
| File | Last Modified | Size | Recommendation |
|------|-------------|------|---------------|

## Missing Assets (referenced but not found)
| Reference Location | Expected Path |
|-------------------|---------------|

## Recommendations
[Prioritized list of fixes]

## Verdict: [COMPLIANT / WARNINGS / NON-COMPLIANT]
```

## 下一步

- 使用 CLAUDE.md 中定义的模式修复命名违规
- 手动审查后删除确认的孤立资产
- 运行 `/content-audit` 交叉检查资产数量与 GDD 指定的要求
