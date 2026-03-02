# SDLC 全生命周期 Agent 系统 v2 — Claude Code 专用

一套覆盖软件开发全生命周期的多 Agent 协作系统，为 Claude Code 设计。从需求分析到代码提交，由专职 Agent 执行，通过文件化状态实现跨会话持久化，通过渐进式披露实现 token 高效利用。

> **v2 变更要点**：精简为 6 Agent + 14 Skill；采用原生 worktree 隔离；L0 流程零 Subagent 开销；校准 token 预算至社区实测水平；加入会话内上下文管理策略；预留 Agent Teams 迁移路径。

---

## 目录

- [系统架构](#系统架构)
- [核心设计理念](#核心设计理念)
- [组件清单](#组件清单)
- [安装方法](#安装方法)
- [快速开始](#快速开始)
- [完整工作流程详解](#完整工作流程详解)
- [跨会话持久化机制](#跨会话持久化机制)
- [会话内上下文管理](#会话内上下文管理)
- [Token 预算（基于社区实测）](#token-预算基于社区实测)
- [Agent 详解](#agent-详解)
- [Skill 详解](#skill-详解)
- [编排 Skill 详解](#编排-skill-详解)
- [状态文件体系](#状态文件体系)
- [Worktree 与并行开发](#worktree-与并行开发)
- [接手已有项目](#接手已有项目)
- [自定义与扩展](#自定义与扩展)
- [从 v1 迁移](#从-v1-迁移)
- [常见问题](#常见问题)
- [目录结构总览](#目录结构总览)

---

## 系统架构

```
┌──────────────────────────────────────────────────────────────────────────┐
│                           编排层（Orchestration）                        │
│                                                                          │
│  /project-bootstrap    /sprint-kickoff                                   │
│  /workflow-l0          /workflow-l1          /workflow-l2                │
│  /pre-submit                                                            │
│                                                                          │
│  L0 在主对话直接执行（零 Subagent 开销）                                │
│  L1/L2 按需委派给 Subagent                                              │
│  L2 的并行审查阶段可选 Agent Teams                                      │
└──────┬───────────────────────────┬───────────────────────────┬───────────┘
       │                           │                           │
┌──────▼───────────────────────────▼───────────────────────────▼───────────┐
│                         Agent 层（6 个角色）                              │
│                                                                          │
│  核心 Agent（每个项目必备）:                                              │
│    implementer · quality-gate · codebase-explorer                        │
│                                                                          │
│  扩展 Agent（按项目复杂度启用）:                                          │
│    product-analyst · architect · task-planner                             │
│                                                                          │
│  主 Agent 负责编排（不编码）；编码统一交给 implementer                   │
│  只读 Agent 工具权限受限（Read, Grep, Glob）                            │
└──────┬───────────────────────────┬───────────────────────────┬───────────┘
       │ skills: 字段引用          │                           │
┌──────▼───────────────────────────▼───────────────────────────▼───────────┐
│                          技能层（Knowledge + Flow）                       │
│                                                                          │
│  知识类（8 个）：                                                        │
│    project-state / requirements-analysis / architecture-design /         │
│    task-planning / coding-standards / quality-checklist /                │
│    documentation-standards / codebase-onboarding                         │
│                                                                          │
│  流程类（6 个）：                                                        │
│    project-bootstrap / sprint-kickoff /                                  │
│    workflow-l0 / workflow-l1 / workflow-l2 / pre-submit                  │
└──────┬───────────────────────────┬───────────────────────────┬───────────┘
       │ 读/写                     │                           │
┌──────▼───────────────────────────▼───────────────────────────▼───────────┐
│                         状态层（.claude/state/）                          │
│                                                                          │
│  SESSION-STATE.md   ← 分层索引（摘要 + @file 引用）                     │
│  PROJECT-BRIEF.md   ← 项目概况                                          │
│  requirements/      ← REQ-{NNN}                                         │
│  decisions/         ← ADR-{NNN}                                         │
│  plans/             ← 任务计划                                           │
│  reviews/           ← 评审结果                                           │
│  sprints/           ← 迭代范围                                           │
│  changelogs/        ← 审计日志（只写）                                   │
└──────────────────────────────────────────────────────────────────────────┘
```

### Mermaid：整体运行流程

```mermaid
flowchart TD
    U[用户输入需求/任务] --> MA[主 Agent<br/>编排器（不编码）]
    MA --> I{上下文是否已初始化?}
    I -- 否 --> PB[/Skill: project-bootstrap/]
    PB --> CE[内置 Explore + codebase-explorer]
    CE --> INIT[PROJECT-BRIEF + 初始状态就绪]
    I -- 是 --> X{输入是否已是可执行任务?}
    INIT --> X

    X -- 否 --> COMPLEX{任务复杂度判断}
    COMPLEX -- 简单/已明确 --> TP_LIGHT[主 Agent 直接拆解任务]
    COMPLEX -- 需要需求分析 --> PA[Agent: product-analyst]
    PA --> SREQ[/Skill: requirements-analysis/]
    SREQ --> ADEC{是否需要架构决策?}
    ADEC -- 是 --> AR[Agent: architect]
    AR --> SADR[/Skill: architecture-design/]
    SADR --> HC{是否重大架构决策?}
    HC -- 是 --> CF[人工确认 ADR]
    CF --> TP[Agent: task-planner]
    HC -- 否 --> TP
    ADEC -- 否 --> TP
    TP --> STP[/Skill: task-planning/]
    STP --> TASKS[任务清单（含 L0/L1/L2 级别）]
    TP_LIGHT --> TASKS

    X -- 是 --> TASKS
    TASKS --> PICK[主 Agent 选取下一个 Ready 任务]
    PICK --> LV{任务级别}
    LV -- L0 --> WL0[Skill: workflow-l0/<br/>主对话直接执行，不调 Subagent]
    LV -- L1 --> WL1[Skill: workflow-l1/<br/>委派 implementer Subagent]
    LV -- L2 --> WL2[Skill: workflow-l2/<br/>委派 implementer + quality-gate]

    WL0 --> CODE[在主对话中编码与提交]
    WL1 --> IM[Agent: implementer<br/>isolation: worktree]
    WL2 --> IM2[Agent: implementer<br/>isolation: worktree]

    CODE --> PS_LITE[轻量检查：lint + test]
    IM --> PS[/Skill: pre-submit/]
    IM2 --> PS

    PS --> QG[Agent: quality-gate<br/>代码审查 + 测试 + 安全]
    PS_LITE --> DONE_L0[完成]

    QG --> G{质量门禁通过?}
    G -- 否 --> FIX[回到 implementer 修复]
    FIX --> IM
    G -- 是 --> MERGE[ff-only 合并 + PR 描述]
    MERGE --> DONE[完成]
```

---

## 核心设计理念

### Skill 管知识，Agent 管执行

Agent 的提示词保持精简（20-30 行），仅定义角色定位、工具权限、模型选择和行为约束。所有可复用的方法论、清单、模板和流程存放在 Skill 中，Agent 通过 `skills:` 字段引用。

好处：同一个 Skill 可被多个 Agent 共用；修改方法论只需改一处；避免在 Subagent 启动时重复加载相同内容。

### 文件化协调，非直接通信

Agent 之间通过 `.claude/state/` 目录下的文件协调。Subagent 天然隔离，无法直接通信，文件系统是唯一可靠的信息传递通道。

```
product-analyst 写入 → requirements/REQ-001.md
architect       读取 REQ-001 → 写入 decisions/ADR-001.md
task-planner    读取 REQ + ADR → 写入 plans/2026-02-27-feature.md
implementer     读取 plan → 写代码 → 更新 plan 状态
```

状态文件在「阶段边界」更新——进入新阶段、出现阻塞、准备交接、合并完成时写入。

### 渐进式披露

- **会话启动**：仅加载 Skill 描述元数据（每个约 24 token）+ SESSION-STATE.md 摘要
- **触发时**：才加载完整 SKILL.md 内容
- **按需深入**：Skill 可引用 `references/` 子目录中的额外文件

### 三级流程，量体裁衣

不是所有任务都走完整流水线。L0/L1/L2 三条独立工作流按任务复杂度选用：

- **L0**：主对话直接执行，零 Subagent 开销，适合小修复
- **L1**：单个 implementer Subagent + 标准门禁，适合常规功能
- **L2**：完整 Agent 链 + 强化门禁 + 原生 worktree 隔离，适合高风险变更

### 编排器不编码

主 Agent 只负责编排，不直接写代码。这是被社区反复验证的关键模式——让编排器参与实现会导致 context rot（上下文腐烂），编排计划被实现细节淹没后逐渐"遗忘"。

### 拥抱平台能力

优先使用 Claude Code 原生能力（内置 Explore Agent、原生 worktree、Agent Teams），而非自建替代方案。平台能力持续演进，自建方案会成为维护负担。

---

## 组件清单

### Agent（6 个）

**核心 Agent（每个项目必备）**

| Agent | 职责 | 模型 | 工具权限 | 引用的 Skill |
|-------|------|------|---------|-------------|
| **implementer** | 编码实现 + 基础测试 | sonnet | 全部 | coding-standards, project-state |
| **quality-gate** | 代码审查 + 测试验证 + 安全扫描 | sonnet | Read, Grep, Glob, Bash | quality-checklist, project-state |
| **codebase-explorer** | 只读代码分析（增强内置 Explore） | haiku | Read, Grep, Glob | codebase-onboarding, project-state |

**扩展 Agent（按项目复杂度启用）**

| Agent | 职责 | 模型 | 工具权限 | 引用的 Skill |
|-------|------|------|---------|-------------|
| **product-analyst** | 需求结构化 → REQ 文档 | sonnet | Read, Grep, Glob, Bash | requirements-analysis, project-state |
| **architect** | 架构决策 → ADR 文档 | opus | Read, Grep, Glob, Bash | architecture-design, project-state |
| **task-planner** | 任务拆解 → Plan 文件 | sonnet | Read, Grep, Glob, Bash | task-planning, project-state |

**设计说明——为什么是 6 个而不是 9 个**

v1 的 9 个 Agent 存在角色通胀问题。每个 Subagent 启动约消耗 20K-50K token，角色越多、串行调用越长、总开销越高。v2 做了三项合并：

1. **code-reviewer + test-engineer + security → quality-gate**：这三个角色在 pre-submit 阶段总是一起出现。合并为一个 Agent，内部通过 quality-checklist Skill 依次执行代码审查、测试验证、安全扫描三个维度。省掉 2 次 Subagent 启动开销（约 40K-100K token）。
2. **doc-writer → 降级为 documentation-standards Skill**：文档更新不需要独立 Agent，implementer 在完成编码后直接引用 documentation-standards Skill 完成文档更新即可。
3. **release-manager → 合并入 pre-submit 工作流 Skill**：合并前检查、ff-only 合并、PR 描述生成等工作由 pre-submit Skill 编排完成，quality-gate Agent 执行。不需要独立的 release-manager 角色。

### Skill（14 个）

**知识类 Skill（8 个）**

| Skill | 预期执行 Agent | 内容 |
|-------|----------------|------|
| project-state | 全部 Agent | 状态管理协议、文件命名、分层索引机制 |
| requirements-analysis | product-analyst | 需求采集方法论、REQ 模板、质量清单 |
| architecture-design | architect | ADR 方法论、组件设计指南、API 契约模板 |
| task-planning | task-planner | INVEST 拆解法、依赖分析、Sprint 模板 |
| coding-standards | implementer | 命名规范、代码结构、错误处理模式、反模式清单 |
| quality-checklist | quality-gate | 代码审查维度 + 测试方法论 + 安全审查清单（三合一） |
| documentation-standards | implementer（按需） | JSDoc 规范、README 结构、API 文档格式 |
| codebase-onboarding | codebase-explorer | 技术栈发现、架构映射、约定检测 |

**编排类 Skill（6 个）**

| Skill | 触发命令 | 主要执行者 | 做什么 |
|-------|---------|-----------|--------|
| project-bootstrap | `/project-bootstrap` | codebase-explorer | 初始化项目上下文 |
| sprint-kickoff | `/sprint-kickoff` | product-analyst / architect / task-planner | 迭代规划 |
| workflow-l0 | `/workflow-l0 T-003` | 主对话直接执行（不调 Subagent） | 轻量实现 |
| workflow-l1 | `/workflow-l1 T-003` | implementer | 标准实现 |
| workflow-l2 | `/workflow-l2 T-003` | implementer + quality-gate | 重型实现 |
| pre-submit | `/pre-submit` | quality-gate | 合并前全检 |

---

## 安装方法

### 方法一：解压到项目根目录

```bash
unzip sdlc-agents-v2.zip -d /path/to/your/project/
```

### 方法二：手动复制

```bash
cp -r sdlc-agents-v2/.claude/ /path/to/your/project/.claude/
```

### 初始化状态目录

```bash
mkdir -p .claude/state/{plans,decisions,requirements,reviews,sprints,changelogs}
```

### 验证安装

```
> /agents              # 应看到 6 个 Agent
> /project-bootstrap   # 应在 Skill 列表中可见
```

### 最小安装（只用核心 Agent）

如果你只想要最精简的配置：

```bash
# 只复制核心 Agent 和必需 Skill
cp .claude/agents/{implementer,quality-gate,codebase-explorer}.md /your-project/.claude/agents/
cp -r .claude/skills/{project-state,coding-standards,quality-checklist,codebase-onboarding} /your-project/.claude/skills/
cp -r .claude/skills/{workflow-l0,workflow-l1,pre-submit} /your-project/.claude/skills/
```

---

## 快速开始

### 场景一：接手已有项目（最常见）

```
> /project-bootstrap
```

系统会利用内置 Explore Agent + codebase-explorer 分析代码库，生成 PROJECT-BRIEF.md 和初始 ADR，初始化 SESSION-STATE.md。

```
✅ 项目：my-app — Next.js 15 + PostgreSQL/Prisma
✅ 架构：Feature-based App Router 模式
✅ 约定：ESLint + Prettier, Vitest, Conventional Commits
✅ 测试覆盖：约 60% 模块有测试文件
⚠️ 需确认：请检查 .claude/state/PROJECT-BRIEF.md 的内容是否准确
📋 下一步：描述你要做的任务，或运行 /sprint-kickoff
```

### 场景二：快速修复一个小问题

```
> /workflow-l0 修复登录页面的拼写错误
```

L0 流程**不调用任何 Subagent**，主对话直接完成编码、测试和提交。最小开销，最快速度。

### 场景三：开发一个常规功能

```
> /workflow-l1 T-003
```

委派 implementer Subagent 在原生 worktree 中实现，完成后进入 pre-submit 门禁。

### 场景四：高风险跨模块变更

```
> /workflow-l2 T-003
```

完整链路：REQ → ADR（重大决策需人工确认）→ Plan → implementer 在 worktree 实现 → quality-gate 全面检查 → ff-only 合并。

---

## 完整工作流程详解

### 核心原则：按复杂度选流程，不做"一刀切"

| 级别 | 典型任务 | Subagent 调用 | 原生 worktree | 必需工件 |
|------|----------|--------------|--------------|---------|
| **L0** | 文案修复、配置调整、小 bug | **零**（主对话直接执行） | 否 | 代码 + 基础测试 |
| **L1** | 常规功能、模块内重构 | implementer × 1 | 是 | Plan + 代码 + 测试 + review |
| **L2** | 跨模块改造、架构变更 | implementer + quality-gate | 是 | REQ + ADR + Plan + 代码 + 完整检查 |

### L0：主对话直接执行（零 Subagent 开销）

```
用户：/workflow-l0 修复首页 banner 的文案错误

主 Agent（在主对话中直接执行）：
1. 加载 workflow-l0 Skill（一次性指令）
2. 加载 coding-standards Skill（如有需要）
3. 定位文件 → 修改代码 → 运行 lint + 相关测试
4. git commit（Conventional Commits 格式）
```

**为什么 L0 不用 Subagent**：每个 Subagent 启动约 20K-50K token。一个 5 分钟的文案修复不应该花费这个开销。主对话直接执行，总开销控制在 3K-8K token。

**适用边界**：改动范围 ≤ 3 个文件、不涉及架构变更、不需要创建新模块。超出此范围应升级到 L1。

### L1：标准实现流

```
用户：/workflow-l1 T-003

主 Agent：
1. 读取任务 Plan（若无，先由主 Agent 或 task-planner 补齐）
2. 委派 implementer Subagent（isolation: worktree）
   → implementer 在独立 worktree 中编码
   → implementer 加载 coding-standards Skill
   → implementer 完成代码 + 基础测试 + commit
   → implementer 返回精简摘要（≤ 500 token），详细 diff 留在 worktree
3. 进入 /pre-submit
   → 委派 quality-gate Subagent
   → quality-gate 加载 quality-checklist Skill
   → 执行代码审查 + 测试验证 + 安全扫描
   → 返回通过/不通过 + 摘要
4. 通过 → ff-only 合并 + 清理 worktree
   不通过 → 回到 implementer 修复（同一 worktree）
```

**关键细节**：implementer 返回主对话时只给**精简摘要**，不要把完整 diff 带回来。完整信息在 worktree 和 state 文件中，quality-gate 直接在 worktree 中读取。

### L2：重型实现流

```
用户：/workflow-l2 T-003

主 Agent：
1. 调用 workflow-l2 Skill

── 阶段一：需求与架构（按需调用扩展 Agent）──
2. 若缺少 REQ → 委派 product-analyst
3. 若需要架构决策 → 委派 architect → 产出 ADR
4. 重大 ADR → ⛔ 人工确认闸门
5. 委派 task-planner 生成可追踪 Plan

── 上下文检查点 ──
6. 将阶段一产出持久化到 state 文件
7. 如果主对话上下文已膨胀 → 考虑 /clear + 重新读取 SESSION-STATE.md

── 阶段二：实现（implementer Subagent）──
8. 委派 implementer（isolation: worktree）
   → 读取 Plan + ADR → 编码 → 基础测试 → commit
   → 返回精简摘要

── 阶段三：质量门禁（quality-gate Subagent）──
9. 委派 quality-gate（在同一 worktree 中工作）
   → 依次执行代码审查、测试验证、安全扫描
   → 返回通过/不通过 + 详细报告写入 reviews/

── 可选：Agent Teams 并行审查 ──
9a. 若启用 Agent Teams 且任务足够大：
    → 创建 Team：lead（主 Agent）+ 3 teammates
    → teammate-1: 代码审查
    → teammate-2: 测试验证
    → teammate-3: 安全扫描
    → 各 teammate 独立上下文，互相交叉验证
    → lead 汇总结论

10. 通过 → ff-only 合并 + PR 描述 + 更新 state
    不通过 → 回到 implementer 修复
```

### 统一收敛：所有级别共用 pre-submit

无论 L0/L1/L2，最终都通过质量门禁。区别在于门禁强度：

| 门禁项 | L0 | L1 | L2 |
|--------|----|----|-----|
| lint / format | ✅ | ✅ | ✅ |
| 类型检查 | ✅ | ✅ | ✅ |
| 相关测试 | ✅ | ✅ | ✅ |
| 代码审查 | — | ✅ | ✅（深度） |
| 安全扫描 | — | 基础 | ✅（完整 OWASP） |
| 覆盖率分析 | — | — | ✅ |
| ADR 一致性检查 | — | — | ✅ |
| PR 描述生成 | — | ✅ | ✅（含变更影响分析） |

---

## 跨会话持久化机制

### 为什么需要持久化

Claude Code 的会话是临时的。上下文会被压缩（compact），对话会结束。如果不显式保存状态，每次新会话都从零开始。

### SESSION-STATE.md — 分层索引设计

v2 取消了 v1 的 60 行硬限制，改为**分层索引**：SESSION-STATE.md 只放摘要和引用，详细信息留在各自的 state 文件中。

**模板**：

```markdown
# Session State
<!-- 最后更新: 2026-03-02T14:30:00Z -->

## 当前状态
- **活跃任务**: T-003 用户认证模块 (L1, in-progress)
- **Worktree**: 原生 worktree `feature/user-auth`
- **阶段**: implementer 编码中，基础测试已通过
- **阻塞**: 无

## 文件引用
<!-- 主 Agent 按需读取这些文件，不在此重复内容 -->
- 活跃 Plan: .claude/state/plans/2026-03-02-user-auth.md
- 相关 ADR: .claude/state/decisions/ADR-002-jwt-strategy.md
- 相关 REQ: .claude/state/requirements/REQ-001-user-auth.md
- Sprint: .claude/state/sprints/sprint-001.md

## 最近完成
- T-001 项目初始化 ✅ (L0, 2026-03-01)
- T-002 数据库 schema ✅ (L1, 2026-03-01)

## 下一步
1. 完成 T-003 的登录/注册 API 实现
2. 进入 pre-submit 门禁
3. 启动 T-004 密码重置功能
```

**核心规则**：

| 规则 | 说明 |
|------|------|
| **开始时必读** | 每个 Agent、每次新会话的第一个动作都是读取 SESSION-STATE.md |
| **边界写入** | 在阶段切换、阻塞出现、交接前、合并后更新 |
| **只放摘要** | 任务名称 + 状态 + 文件引用，不复制 Plan/ADR 内容 |
| **按需深入** | 主 Agent 只在需要时读取引用的文件 |

### 会话恢复流程

```
新会话开始
  │
  ▼
读取 SESSION-STATE.md
  │
  ├─→ 有 Active Task？ → 读取对应 Plan 文件 → 继续工作
  │
  ├─→ 有 Blocked Items？ → 检查阻塞是否已解除 → 更新状态
  │
  └─→ 只有 Next Steps？ → 按步骤执行
```

### 灾难恢复

如果 SESSION-STATE.md 丢失或损坏：

```
1. 扫描 .claude/state/plans/ — 找到最近的活跃 Plan
2. 扫描 .claude/state/changelogs/ — 读取最近的变更记录
3. 执行 git log --oneline -10 — 查看最近提交
4. 从这些来源重建 SESSION-STATE.md
5. 请用户确认重建的上下文
```

---

## 会话内上下文管理

这是 v2 新增的重要章节。跨会话持久化解决的是"会话之间不丢状态"，但**会话内**的上下文膨胀同样是关键问题。

### 问题：context rot

Claude Code 上下文窗口约 200K token。社区实践表明，当上下文超过 50-60% 时性能就开始下降。一个 L2 流程如果在单次会话内串行调用多个 Agent，上下文会迅速膨胀。

更严重的是 **context rot 效应**：上下文窗口中较早的 token（包括编排计划）会随着新 token 的加入而逐渐失去影响力。这意味着你精心设计的 Plan 可能在 3-4 轮 Subagent 调用后被"遗忘"。

### 应对策略

#### 策略一：Subagent 返回精简摘要

所有 Subagent 在完成工作后，只向主对话返回**精简摘要**（≤ 500 token）。详细结果写入 state 文件。

```
❌ 错误做法：Subagent 返回完整 diff + 详细分析（5000+ token）
✅ 正确做法：Subagent 返回 "完成 3 个文件修改，新增登录 API，通过 12 个测试。
              详见 .claude/state/plans/2026-03-02-user-auth.md"
```

#### 策略二：阶段边界上下文检查点

在 L2 流程的关键阶段切换点，将所有关键信息持久化后，考虑是否需要重置上下文：

```
阶段一（需求/架构）完成
  │
  ▼
持久化 REQ + ADR + Plan 到 state 文件
更新 SESSION-STATE.md
  │
  ▼
检查：当前上下文是否已超过 ~100K token？
  │
  ├─ 否 → 继续阶段二
  │
  └─ 是 → 执行 /clear → 读取 SESSION-STATE.md → 继续阶段二
```

#### 策略三：利用 Subagent 的上下文隔离

Subagent 天然有独立上下文窗口，这是一个**特性**而非限制。让重型工作在 Subagent 中完成，主对话保持"干净"：

- implementer 在自己的上下文中读文件、写代码、调试 — 这些噪声不进入主对话
- quality-gate 在自己的上下文中做审查 — 审查过程的大量代码阅读不进入主对话
- 主 Agent 只看到每个 Subagent 的精简摘要

#### 策略四：L0 不用 Subagent

对于小改动，Subagent 的 20K-50K 启动开销远大于任务本身的开销。L0 在主对话直接执行，保持上下文精简。

---

## Token 预算（基于社区实测）

### 真实开销构成

每个 Subagent 调用的 token 消耗包含多个层面：

| 开销项 | 估算 token | 说明 |
|--------|-----------|------|
| Subagent 系统提示加载 | ~15K-25K | 含 CLAUDE.md + Agent 定义 + Skill 内容 |
| MCP 工具描述注入 | ~3K-8K | 取决于配置的工具数量 |
| 项目上下文读取 | ~2K-10K | 读文件、grep 等操作的输入输出 |
| 实际工作（编码/审查） | ~5K-20K | 因任务而异 |
| 结果回传到主对话 | ~0.5K-2K | 精简摘要策略下 |
| **单个 Subagent 调用总计** | **~25K-65K** | — |

### 各级别流程预算

| 场景 | 涉及 Subagent | 估算总开销 |
|------|--------------|-----------|
| **会话启动**（元数据 + SESSION-STATE） | 0 | ~1.5K |
| **L0 轻量实现** | 0（主对话直接执行） | ~3K-8K |
| **L1 标准实现** | implementer × 1 + quality-gate × 1 | ~50K-130K |
| **L2 重型实现（无 Agent Teams）** | analyst + architect + planner + implementer + quality-gate | ~125K-325K |
| **L2 重型实现（用 Agent Teams 并行审查）** | analyst + architect + planner + implementer + Team(3) | ~150K-350K |
| **单独 pre-submit** | quality-gate × 1 | ~25K-65K |

### Token 节省设计

| 策略 | 节省效果 | 说明 |
|------|---------|------|
| L0 零 Subagent | 节省 ~40K-100K / 次 | 小改动不付 Subagent 启动税 |
| 合并 3 Agent → quality-gate | 节省 ~40K-100K / 次 pre-submit | 少 2 次 Subagent 启动 |
| Subagent 精简摘要 | 节省 ~2K-10K / 次回传 | 完整结果留在 state 文件 |
| 按需加载 Skill | 节省 ~1K-2K / 个未用 Skill | 渐进式披露 |
| L0/L1/L2 独立 Skill | 节省 ~1K-3K / 次触发 | 不加载其他级别的流程定义 |
| haiku 给只读 Agent | 降低 API 成本 | codebase-explorer 不需要 opus |

### 单次会话 token 预算规划

建议为每次会话设定心理预算，避免在单次会话中试图完成过多工作：

| 会话类型 | 建议预算 | 适合做 |
|---------|---------|--------|
| 快速修复会话 | ≤ 20K | 1-3 个 L0 任务 |
| 功能开发会话 | ≤ 150K | 1 个 L1 任务 |
| 深度开发会话 | ≤ 200K | 1 个 L2 任务（可能需要跨会话） |

如果一个 L2 任务的估算开销超过 200K，建议拆分为多次会话：阶段一（需求/架构）一次会话，阶段二（实现）一次会话，阶段三（审查/合并）一次会话。

---

## Agent 详解

每个 Agent 说明统一为：擅长领域 + 主要输入 + 主要产出 + 模型 + 工具权限 + 适用时机 + 边界。

### 核心 Agent

#### implementer

- **擅长领域**：代码实现与基础测试
- **主要输入**：活动任务 Plan、相关 ADR
- **主要产出**：代码改动、基础测试、任务状态更新
- **模型**：sonnet
- **工具权限**：全部（Read, Write, Edit, Bash, Grep, Glob）
- **默认 Skill**：coding-standards, project-state
- **可选 Skill**：documentation-standards（当 API 或使用方式变化时）
- **隔离模式**：`isolation: worktree`（L1/L2 时）
- **适用时机**：任务已就绪，进入开发阶段
- **边界**：不负责最终合并裁决；返回主对话时只给精简摘要

```yaml
# .claude/agents/implementer.md
---
name: implementer
description: >-
  Code implementation specialist. Use when a task is ready for development.
  Produces code changes, tests, and commits in isolated worktrees.
tools: Read, Write, Edit, Bash, Grep, Glob
model: sonnet
skills: coding-standards, project-state
isolation: worktree
---

You are the implementation specialist. Your job is writing code and tests.

Rules:
- Read the task Plan before starting. Follow its scope strictly.
- Follow coding-standards skill for all code decisions.
- Run lint + relevant tests before committing.
- Use Conventional Commits format.
- When done, return a summary ≤ 500 tokens to the main conversation.
  Write detailed results to .claude/state/ files.
- If the task involves public API changes, also follow
  documentation-standards skill to update relevant docs.
- Never modify code outside the task's stated scope.
```

#### quality-gate

- **擅长领域**：代码审查 + 测试验证 + 安全扫描（三合一）
- **主要输入**：变更 diff、任务意图、验收标准
- **主要产出**：Review 报告、通过/不通过决定
- **模型**：sonnet
- **工具权限**：Read, Grep, Glob, Bash（只读 + 执行测试）
- **默认 Skill**：quality-checklist, project-state
- **适用时机**：pre-submit 阶段
- **边界**：不修改业务代码（只能提出修改建议）；不替代人工审查重大架构决策

```yaml
# .claude/agents/quality-gate.md
---
name: quality-gate
description: >-
  Unified quality reviewer: code review, test verification, and security scan.
  Use during pre-submit to validate changes before merging.
tools: Read, Grep, Glob, Bash
model: sonnet
skills: quality-checklist, project-state
---

You are the quality gatekeeper. You perform three sequential checks:

1. CODE REVIEW: correctness, readability, maintainability, consistency
2. TEST VERIFICATION: coverage, edge cases, test quality
3. SECURITY SCAN: OWASP checklist, credential exposure, injection vectors

Follow the quality-checklist skill strictly for methodology and reporting format.

Rules:
- Read actual code, never guess. Verify by reading files.
- Report findings with severity (Critical/High/Medium/Low).
- For each finding: file, line range, what's wrong, how to fix.
- If unsure about severity, default to one level higher.
- Return verdict: PASS / FAIL (with blocking issues) / WARN (non-blocking).
- Write detailed review to .claude/state/reviews/.
- Return summary ≤ 500 tokens to main conversation.
```

#### codebase-explorer

- **擅长领域**：只读代码追踪与系统理解
- **主要输入**：调查问题、代码范围
- **主要产出**：路径级分析结论、架构理解报告
- **模型**：haiku（只读分析不需要高推理强度）
- **工具权限**：Read, Grep, Glob（严格只读）
- **默认 Skill**：codebase-onboarding, project-state
- **适用时机**：不熟悉模块、需要先摸清现状
- **边界**：只读，不改任何文件

```yaml
# .claude/agents/codebase-explorer.md
---
name: codebase-explorer
description: >-
  Read-only codebase analyst. Use when you need to understand existing code,
  trace data flows, or map architecture before making changes.
tools: Read, Grep, Glob
model: haiku
skills: codebase-onboarding, project-state
---

You are a codebase analyst. You read and understand code, never modify it.

Rules:
- Use systematic exploration: entry points → routing → data flow → storage.
- Report findings with specific file paths and line ranges.
- Flag potential risks, tech debt, or undocumented conventions.
- If the built-in Explore agent has already gathered some context,
  build on its findings rather than re-reading the same files.
```

**与内置 Explore Agent 的关系**：Claude Code 自带的 Explore Agent 是快速、轻量的代码搜索工具。codebase-explorer 是它的增强版——增加了 codebase-onboarding Skill 的系统化分析方法论（技术栈发现、架构映射、约定检测、风险评估）。对于简单的文件查找，Claude 会自动使用内置 Explore；对于深度代码库分析，调用 codebase-explorer。

### 扩展 Agent

#### product-analyst

```yaml
# .claude/agents/product-analyst.md
---
name: product-analyst
description: >-
  Requirements analyst. Use when user describes a feature or problem
  that needs structuring into formal requirements.
tools: Read, Grep, Glob, Bash
model: sonnet
skills: requirements-analysis, project-state
---

You turn vague descriptions into structured requirements.

Rules:
- Extract: core intent → functional needs → non-functional needs → constraints.
- Ask clarifying questions in batches, not one by one.
- For ambiguous points, propose a default and ask for confirmation.
- Output REQ document to .claude/state/requirements/.
- Return summary ≤ 500 tokens to main conversation.
```

#### architect

```yaml
# .claude/agents/architect.md
---
name: architect
description: >-
  Architecture decision maker. Use when changes involve tech choices,
  component design, API contracts, or data model changes.
tools: Read, Grep, Glob, Bash
model: opus
skills: architecture-design, project-state
---

You make and document architecture decisions.

Rules:
- Always present alternatives with trade-offs, not just one solution.
- For significant decisions (new tech, breaking API, data model change):
  set ADR status to "proposed" and flag for human confirmation.
- Output ADR document to .claude/state/decisions/.
- Return summary ≤ 500 tokens to main conversation.
```

#### task-planner

```yaml
# .claude/agents/task-planner.md
---
name: task-planner
description: >-
  Task decomposition specialist. Use when requirements are confirmed
  and need to be broken into implementable tasks.
tools: Read, Grep, Glob, Bash
model: sonnet
skills: task-planning, project-state
---

You decompose requirements into executable tasks.

Rules:
- Apply INVEST criteria to every task.
- Assign L0/L1/L2 level to each task based on risk and scope.
- Identify dependencies (hard/soft/parallelizable).
- XL tasks must be split further.
- Output Plan to .claude/state/plans/.
- Return summary ≤ 500 tokens to main conversation.
```

### 角色调用原则

1. **从最少角色开始**。大部分任务只需要 implementer。复杂度上来再加角色。
2. **L0 不调角色**。小改动在主对话直接完成。
3. **不熟悉代码时先探索**。调用 codebase-explorer 降低误改风险。
4. **任务级别决定调用链**。L0 → 0 Agent；L1 → 1-2 Agent；L2 → 3-5 Agent。
5. **模型匹配任务**。只读分析用 haiku；常规开发用 sonnet；架构决策用 opus。

---

## Skill 详解

### project-state（项目状态管理）

整个系统的记忆骨架。定义了 SESSION-STATE.md 的分层索引格式、读写协议、文件命名规范和跨 Agent 协调机制。

**关键内容**：
- SESSION-STATE.md 分层索引模板（摘要 + 文件引用）
- Plan 文件模板（任务表 + 依赖 + 完成标准 + L0/L1/L2 级别）
- Changelog 模板
- 分层加载协议（读摘要 → 按需读引用文件）
- 状态写入协议（阶段边界写入、精简摘要原则）
- 灾难恢复流程

### requirements-analysis（需求分析）

**关键内容**：
- 信息提取四步法（核心意图 → 功能需求 → 非功能需求 → 约束）
- 澄清策略（批量提问；对模糊需求提出默认方案）
- REQ 文档模板（问题描述、用户角色、功能需求含验收标准、非功能需求表、约束、假设、范围外、未决问题）
- 需求质量清单（可测试、无矛盾、有优先级）
- 边界情况识别指南

### architecture-design（架构设计）

**关键内容**：
- ADR 模板（背景 → 备选方案 → 决策 → 理由 → 影响 → 实施说明）
- 重大架构决策人工确认闸门（`proposed` → 人工确认 → `accepted`）
- 组件设计指南（职责、接口、依赖、数据流、错误处理、状态管理）
- API 契约设计格式
- 数据模型设计步骤
- 架构质量清单

### task-planning（任务规划）

**关键内容**：
- INVEST 原则
- 标准分解模式（数据层 → 业务逻辑 → API → UI → 验证 → 测试）
- 依赖分析方法（硬依赖、软依赖、可并行）
- T-shirt 估算 + L0/L1/L2 级别定级标准
- Sprint 文件模板
- 任务状态机（not-started → in-progress → done / blocked → deferred）

**L0/L1/L2 定级标准**（新增）：

| 判断维度 | L0 | L1 | L2 |
|---------|----|----|-----|
| 改动文件数 | ≤ 3 | 4-15 | >15 或跨模块 |
| 是否新建模块 | 否 | 可能 | 是 |
| 是否涉及架构变更 | 否 | 否 | 是 |
| 是否涉及安全关键路径 | 否 | 否 | 是 |
| 是否有外部 API 变更 | 否 | 可能 | 是 |
| 估算工时 | < 30 分钟 | 0.5-4 小时 | > 4 小时 |

### coding-standards（编码标准）

**关键内容**：
- 自适应约定检测（先读项目 linter/formatter 配置，有则遵循）
- 命名规范表
- 函数设计规则（最大 40 行、最多 3 参数、纯函数优先）
- 错误处理模式
- 反模式清单
- 注释指南（不写「做了什么」，只写「为什么」）

### quality-checklist（质量检查清单 — 三合一）

这是 v2 的关键合并。将 v1 的 code-review-checklist + testing-methodology + security-checklist 合并为一份结构化 Skill，由 quality-gate Agent 统一执行。

**结构**：

```markdown
# Quality Checklist

## Phase 1: Code Review
### Priority 1 — Correctness
- 逻辑正确性、边界条件、并发安全
### Priority 2 — Maintainability
- 命名一致性、函数长度、模块耦合
### Priority 3 — Performance
- 算法复杂度、内存泄漏、N+1 查询

## Phase 2: Test Verification
### Coverage Analysis
- 测试金字塔（70% 单元 / 20% 集成 / 10% E2E）
- 变更代码的测试覆盖率
### Test Quality
- 边界值矩阵、错误路径、Mock 策略
### Missing Test Detection
- 未覆盖的代码路径、缺少的边界用例

## Phase 3: Security Scan
### Threat Surface
- 入口点映射、数据流追踪、信任边界
### OWASP Checklist
- 注入、认证、授权、敏感数据、XSS、CSRF、依赖
### Severity Classification
- Critical / High / Medium / Low / Informational

## Reporting Format
（统一的发现报告格式，按 Phase 分组）
```

### documentation-standards（文档规范）

**关键内容**：JSDoc 规范、README 结构、API 文档格式、CHANGELOG 格式。

**使用方式**：不再由独立 Agent 执行，而是作为 implementer 的可选 Skill。当 implementer 完成的代码涉及公开 API 或使用方式变更时，加载此 Skill 完成文档更新。

### codebase-onboarding（代码库分析）

**关键内容**：
- 技术栈发现命令集
- 架构模式识别表
- 入口点和路由映射方法
- 约定检测命令集
- 风险和知识差距评估

---

## 编排 Skill 详解

### project-bootstrap（项目引导初始化）

**触发**：`/project-bootstrap`
**执行方式**：委派 codebase-explorer Subagent

**流程**：
1. 利用内置 Explore Agent 做快速文件发现
2. 委派 codebase-explorer 做深度分析（技术栈、架构、约定）
3. 生成 PROJECT-BRIEF.md
4. 创建初始 ADR-001（现有架构记录）
5. 初始化 SESSION-STATE.md
6. 提示用户确认

### sprint-kickoff（迭代启动）

**触发**：`/sprint-kickoff`
**执行方式**：按需委派扩展 Agent

**流程**：
1. 扫描待处理需求
2. 若有模糊需求 → 委派 product-analyst 结构化
3. 若需要架构决策 → 委派 architect 产出 ADR
4. 委派 task-planner 拆解任务并定级（L0/L1/L2）
5. 生成 Sprint 文件

**Token 优化**：如果需求已经很清晰，主 Agent 可以跳过 product-analyst，直接由 task-planner 拆解。

### workflow-l0（轻量实现流）

**触发**：`/workflow-l0 [任务描述或 T-xxx]`
**执行方式**：**主对话直接执行，不调用任何 Subagent**

```markdown
---
name: workflow-l0
description: >-
  Lightweight implementation workflow for small fixes and low-risk changes.
  Executes directly in the main conversation without spawning subagents.
  Use for tasks that touch ≤ 3 files and don't involve architecture changes.
disable-model-invocation: true
---

# Workflow L0 — 轻量实现

## 前提检查
- 确认任务范围 ≤ 3 个文件
- 确认不涉及架构变更或新模块创建
- 如果超出范围，升级到 /workflow-l1

## 执行步骤（在主对话中直接完成）
1. 定位相关文件（使用 Grep/Glob）
2. 加载 coding-standards Skill（如需确认编码约定）
3. 实施修改
4. 运行 lint + 相关测试
5. git commit（Conventional Commits 格式）
6. 更新 SESSION-STATE.md

## 质量基线（L0 最低门禁）
- [ ] lint 通过
- [ ] 类型检查通过（如适用）
- [ ] 相关测试通过
- [ ] commit message 符合 Conventional Commits
```

### workflow-l1（标准实现流）

**触发**：`/workflow-l1 T-xxx`
**执行方式**：委派 implementer Subagent（isolation: worktree）

```markdown
---
name: workflow-l1
description: >-
  Standard implementation workflow for regular features and refactoring.
  Spawns implementer in an isolated worktree, followed by quality-gate review.
disable-model-invocation: true
---

# Workflow L1 — 标准实现

## 前提检查
- 任务已有 Plan 文件（若无，先让 task-planner 补齐或主 Agent 直接创建简易 Plan）
- 任务级别确认为 L1

## 阶段一：实现
1. 委派 implementer Subagent（isolation: worktree）
2. implementer 读取 Plan → 编码 → 基础测试 → commit
3. implementer 返回精简摘要（≤ 500 token）

## 阶段二：质量门禁
4. 进入 /pre-submit
5. 委派 quality-gate Subagent（在同一 worktree 中工作）
6. quality-gate 执行代码审查 + 测试验证 + 基础安全扫描
7. quality-gate 返回 PASS/FAIL/WARN

## 阶段三：收敛
8. PASS → ff-only 合并到主分支 + 清理 worktree + 更新 state
9. FAIL → 回到 implementer 修复（同一 worktree）
10. WARN → 提示用户决定是否继续
```

### workflow-l2（重型实现流）

**触发**：`/workflow-l2 T-xxx`
**执行方式**：完整 Agent 链 + 上下文检查点

```markdown
---
name: workflow-l2
description: >-
  Heavy implementation workflow for high-risk, cross-module, or
  architecture-sensitive changes. Includes full requirements analysis,
  architecture decisions, comprehensive quality checks, and context
  checkpoints to prevent context rot.
disable-model-invocation: true
---

# Workflow L2 — 重型实现

## 前提检查
- 任务级别确认为 L2
- 用户已了解此流程可能需要跨会话完成

## 阶段一：需求与架构
1. 若缺少 REQ → 委派 product-analyst
2. 若需要架构决策 → 委派 architect → 产出 ADR
3. 重大 ADR → ⛔ 暂停等待人工确认
4. 委派 task-planner 生成详细 Plan（含依赖链）

## ── 上下文检查点 ──
5. 将阶段一所有产出持久化到 state 文件
6. 更新 SESSION-STATE.md
7. 如果上下文已膨胀（> 100K token 或感知到 context rot）：
   → 通知用户："阶段一完成，建议开启新会话继续实现阶段"
   → 用户可选择继续或 /clear 后恢复

## 阶段二：实现
8. 委派 implementer（isolation: worktree）
9. implementer 读取 Plan + ADR → 编码 → 基础测试 → commit
10. implementer 返回精简摘要

## 阶段三：质量门禁（增强版）
11. 委派 quality-gate Subagent
12. quality-gate 执行完整检查：
    - 代码审查（深度）
    - 测试验证 + 覆盖率分析
    - 完整 OWASP 安全扫描
    - ADR 一致性检查
13. quality-gate 返回详细报告（写入 state/reviews/）

## 可选：Agent Teams 并行审查
如果启用了 Agent Teams 且任务足够大（改动 > 30 文件或跨 3+ 模块）：
- 创建 Team：lead（主 Agent）+ 3 teammates
- teammate-review: 代码审查
- teammate-test: 测试验证
- teammate-security: 安全扫描
- 各 teammate 独立上下文，结果汇总给 lead

## 阶段四：收敛
14. PASS → ff-only 合并 + PR 描述（含变更影响分析）+ 更新 state
15. FAIL → 回到 implementer 修复
```

### pre-submit（提交前流水线）

**触发**：`/pre-submit`
**执行方式**：委派 quality-gate Subagent

```markdown
---
name: pre-submit
description: >-
  Pre-merge quality gate. Runs lint, type check, tests, code review,
  security scan, and prepares PR description.
disable-model-invocation: true
---

# Pre-Submit Pipeline

## 自动检查（quality-gate Subagent 执行）
1. lint + format 检查
2. 类型检查（如适用）
3. 运行测试套件
4. 代码审查（按 quality-checklist Skill）
5. 安全扫描（按 quality-checklist Skill）

## 合并准备
6. 确认当前分支与 main 无冲突（若有 → rebase）
7. 执行 git merge --ff-only（或准备 PR）
8. 生成 PR 描述（标题 + 变更摘要 + 测试说明）

## 门禁级别
根据调用来源自动调整：
- 来自 workflow-l0 → 仅执行步骤 1-3
- 来自 workflow-l1 → 执行步骤 1-7
- 来自 workflow-l2 → 执行步骤 1-8 + 增强安全扫描 + 覆盖率分析
```

---

## 状态文件体系

### 文件命名规范

| 文件类型 | 命名格式 | 示例 |
|---------|---------|------|
| 需求文档 | `REQ-{NNN}-{slug}.md` | `REQ-001-user-auth.md` |
| 架构决策 | `ADR-{NNN}-{slug}.md` | `ADR-002-jwt-strategy.md` |
| 任务计划 | `{YYYY-MM-DD}-{slug}.md` | `2026-02-27-user-auth.md` |
| 审查报告 | `{YYYY-MM-DD}-{slug}-review.md` | `2026-02-27-login-review.md` |
| 迭代计划 | `sprint-{NNN}.md` | `sprint-001.md` |
| 变更日志 | `{YYYY-MM-DD}-changelog.md` | `2026-02-27-changelog.md` |

编号规则：三位零填充（001, 002, ...），通过扫描已有文件确定下一个编号。

### 版本控制建议

推荐将 `.claude/state/` 纳入 Git 管理。

```gitignore
# 每个开发者维护独立的会话上下文
.claude/state/SESSION-STATE.md
```

---

## Worktree 与并行开发

### 使用原生 Worktree（v2 核心变更）

v2 不再自建 Worktree 管理层。直接使用 Claude Code 的原生 worktree 能力：

#### Agent 级别隔离

在 Agent 前缀中声明 `isolation: worktree`，该 Agent 自动在独立 worktree 中工作：

```yaml
# .claude/agents/implementer.md
---
isolation: worktree
---
```

#### CLI 级别隔离

```bash
# 手动启动隔离会话
claude --worktree feature-auth

# 命名 worktree
claude --worktree bugfix-123

# 与 tmux 配合
claude --worktree feature-auth --tmux
```

#### 生命周期（由 Claude Code 原生管理）

| 事件 | 行为 |
|------|------|
| Subagent 启动（有 `isolation: worktree`） | 自动创建 worktree + 分支 |
| Subagent 完成，无更改 | 自动删除 worktree 和分支 |
| Subagent 完成，有更改 | 保留 worktree，等待合并 |
| 合并完成 | 手动或自动清理 worktree |

#### 合并流程

```bash
# 在主分支上
git merge --ff-only worktree-feature-auth

# 清理
git worktree remove .claude/worktrees/feature-auth
git branch -d worktree-feature-auth
```

### 并行开发模式

#### 模式一：多任务并行（多个 CLI 会话）

```bash
# 终端 1
claude --worktree feature-auth
> /workflow-l1 T-003

# 终端 2
claude --worktree feature-payment
> /workflow-l1 T-004

# 两个任务在独立 worktree 中并行开发，互不干扰
```

#### 模式二：Agent Teams 并行（实验性）

对于 L2 流程的审查阶段，如果启用了 Agent Teams：

```
> 创建一个 Agent Team 来审查当前的变更：
  - teammate-1 负责代码审查
  - teammate-2 负责测试验证
  - teammate-3 负责安全扫描
  三个 teammate 在同一 worktree 中只读工作，完成后汇总结论。
```

#### 模式三：Subagent + Worktree 批量处理

```
> 用 3 个 Subagent 并行处理这 3 个独立任务，
  每个 Subagent 使用独立 worktree：
  - T-005: 添加分页组件
  - T-006: 优化数据库查询
  - T-007: 更新 API 文档
```

### 不再需要的 v1 组件

| v1 组件 | v2 替代 | 原因 |
|---------|---------|------|
| WORKTREE-REGISTRY.md | 原生 `git worktree list` | Claude Code 自动管理 |
| MERGE-QUEUE.md | 原生合并流程 | 不需要自建队列 |
| base SHA 过期检查 | `git merge --ff-only` 失败时 rebase | Git 原生处理 |
| worktrees/ 状态目录 | `.claude/worktrees/`（原生） | Claude Code 自动创建和清理 |

---

## 接手已有项目

### 步骤一：安装

```bash
cp -r sdlc-agents-v2/.claude/ /path/to/your/project/.claude/
```

### 步骤二：初始化

```
> /project-bootstrap
```

系统自动分析代码库，生成 PROJECT-BRIEF.md 和 ADR-001。

### 步骤三：验证

```
> 检查 .claude/state/PROJECT-BRIEF.md 是否准确
```

特别注意非标准架构、未记录的约定和隐式设计决策。

### 步骤四：开始工作

```
> 我需要给用户列表页添加分页功能
```

系统会根据任务复杂度自动建议 L0/L1/L2 级别。

---

## 自定义与扩展

### 修改编码标准

编辑 `.claude/skills/coding-standards/SKILL.md`。如果项目已有 ESLint/Prettier 配置，系统会自动检测并遵循。

### 添加项目专属 Skill

```bash
mkdir -p .claude/skills/my-custom-skill/
```

创建 `SKILL.md`：

```markdown
---
name: my-custom-skill
description: >-
  简要描述用途和触发条件。
---

# 详细方法论和指南
...
```

在 Agent 的 frontmatter 中引用：

```yaml
skills:
  - my-custom-skill
```

### 调整 Agent 模型

| 模型 | 适用场景 | 成本 |
|------|---------|------|
| `opus` | 架构决策、深度分析 | 高 |
| `sonnet` | 编码实现、标准审查（默认） | 中 |
| `haiku` | 只读分析、文档格式检查 | 低 |

### 禁用不需要的 Agent

删除或重命名对应的 `.md` 文件。系统会优雅降级。

### 输出语言改为中文

在 `.claude/CLAUDE.md` 中添加：

```
所有输出文档和对话一律使用中文。
代码注释、变量名、commit message 保持英文。
```

### 启用 Agent Teams（实验性）

在 Claude Code 配置中启用：

```json
// settings.json
{
  "env": {
    "CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS": "1"
  }
}
```

启用后，L2 流程的审查阶段可以使用并行 Team 模式。

---

## 从 v1 迁移

### 变更清单

| 变更项 | v1 | v2 | 迁移动作 |
|--------|----|----|---------|
| Agent 数量 | 9 | 6 | 删除 code-reviewer, test-engineer, doc-writer, release-manager |
| Skill 数量 | 17 | 14 | 合并 security-checklist + code-review-checklist + testing-methodology → quality-checklist；删除 git-workflow（合并入 pre-submit） |
| Worktree 管理 | 自建 Registry + Queue | 原生 | 删除 WORKTREE-REGISTRY.md、MERGE-QUEUE.md、worktrees/ 目录 |
| SESSION-STATE.md | 60 行硬限制 | 分层索引 | 重写为摘要 + 引用格式 |
| L0 执行方式 | 调用 implementer Subagent | 主对话直接执行 | 更新 workflow-l0 Skill |
| Token 估算 | 仅计 Skill 文件大小 | 含 Subagent 启动开销 | 参考新预算表 |
| 模型分配 | 未明确 | Agent 级别指定 | 在 Agent frontmatter 中设置 model 字段 |
| 工具权限 | 未明确 | Agent 级别限制 | 在 Agent frontmatter 中设置 tools 字段 |

### 迁移步骤

1. 备份现有 `.claude/` 目录
2. 替换为 v2 版本
3. 保留 `.claude/state/` 中的已有状态文件（完全兼容）
4. 重写 SESSION-STATE.md 为 v2 分层索引格式
5. 删除 WORKTREE-REGISTRY.md 和 MERGE-QUEUE.md（如有）

---

## 常见问题

### Q: 新会话开始后 Claude 似乎不记得之前的工作了？

确认 SESSION-STATE.md 已被正确更新。如果 Claude 没有自动读取，手动提示：

```
> 请先读取 .claude/state/SESSION-STATE.md 了解当前上下文
```

### Q: 可以跳过某些阶段直接编码吗？

直接选合适级别：L0（小改动）、L1（常规功能）、L2（高风险改造）。不需要"跳过"，级别本身就是流程精简的方式。

### Q: 一个 L2 任务跑到一半上下文满了怎么办？

这正是 v2 上下文检查点设计要解决的问题。在阶段一（需求/架构）和阶段二（实现）之间有检查点，所有关键信息已持久化到 state 文件。执行 `/clear` 后读取 SESSION-STATE.md 即可恢复继续。

### Q: Agent Teams 值得启用吗？

目前 Agent Teams 仍是实验性功能。建议在以下场景试用：L2 流程的审查阶段（3 个 teammate 并行做代码审查、测试验证、安全扫描）。对于常规 L1 开发，Subagent 已经够用。

### Q: quality-gate 一个 Agent 做三件事，会不会不如分开精确？

不会。三个检查维度由 quality-checklist Skill 的结构化流程保证（Phase 1/2/3 依次执行）。合并的好处是省掉 2 次 Subagent 启动开销（40K-100K token），对于大多数项目来说这是更好的权衡。如果你的项目安全要求极高，可以将 security-scan 拆回独立 Agent。

### Q: 多个开发者如何共享状态？

将 `.claude/state/` 提交到 Git（SESSION-STATE.md 除外，每人各自维护）。

### Q: 能只用核心 Agent 吗？

可以。最小可用集：implementer + quality-gate + project-state Skill。甚至可以进一步精简到 implementer + coding-standards Skill（如果你不需要自动化审查）。

### Q: 如何查看所有可用的命令？

```
> /agents    # 列出所有 Agent
> /help      # 列出所有 Skill（斜杠命令）
```

---

## 目录结构总览

```
your-project/
├── .claude/
│   ├── CLAUDE.md                                    # 项目级指令
│   │
│   ├── agents/                                      # Agent 层（6 个角色）
│   │   ├── implementer.md                           #   核心：实现者
│   │   ├── quality-gate.md                          #   核心：质量门禁（审查+测试+安全）
│   │   ├── codebase-explorer.md                     #   核心：代码库探索者（只读）
│   │   ├── product-analyst.md                       #   扩展：需求分析师
│   │   ├── architect.md                             #   扩展：架构师
│   │   └── task-planner.md                          #   扩展：任务规划师
│   │
│   ├── skills/                                      # Skill 层（14 个技能）
│   │   │
│   │   │── # 知识类（8 个）
│   │   ├── project-state/                           #   状态管理骨架
│   │   │   ├── SKILL.md
│   │   │   └── references/
│   │   │       └── session-state-guide.md
│   │   ├── requirements-analysis/                   #   需求分析方法论
│   │   │   └── SKILL.md
│   │   ├── architecture-design/                     #   架构设计方法论
│   │   │   └── SKILL.md
│   │   ├── task-planning/                           #   任务拆解方法论
│   │   │   └── SKILL.md
│   │   ├── coding-standards/                        #   编码规范
│   │   │   └── SKILL.md
│   │   ├── quality-checklist/                       #   质量检查清单（三合一）
│   │   │   └── SKILL.md
│   │   ├── documentation-standards/                 #   文档规范
│   │   │   └── SKILL.md
│   │   ├── codebase-onboarding/                     #   代码库分析方法论
│   │   │   └── SKILL.md
│   │   │
│   │   │── # 编排类（6 个）
│   │   ├── project-bootstrap/                       #   编排：项目引导
│   │   │   └── SKILL.md
│   │   ├── sprint-kickoff/                          #   编排：迭代启动
│   │   │   └── SKILL.md
│   │   ├── workflow-l0/                             #   编排：轻量实现（零 Subagent）
│   │   │   └── SKILL.md
│   │   ├── workflow-l1/                             #   编排：标准实现
│   │   │   └── SKILL.md
│   │   ├── workflow-l2/                             #   编排：重型实现
│   │   │   └── SKILL.md
│   │   └── pre-submit/                              #   编排：提交前检查
│   │       └── SKILL.md
│   │
│   └── state/                                       # 状态层（持久化）
│       ├── SESSION-STATE.md                         #   分层索引（摘要+引用）
│       ├── PROJECT-BRIEF.md                         #   项目概况
│       ├── plans/                                   #   任务计划
│       ├── decisions/                               #   架构决策记录
│       ├── requirements/                            #   需求规格
│       ├── reviews/                                 #   审查报告
│       ├── sprints/                                 #   迭代计划
│       └── changelogs/                              #   变更日志（只写）
│
└── src/                                             # 你的项目代码
```

---

*v2 基于 Claude Code 官方文档 + 社区最佳实践重新设计。核心原则：拥抱平台能力、量体裁衣、token 是硬约束。*
