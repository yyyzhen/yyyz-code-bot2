# 编排工作流程

> 本文件定义你（主 Agent / 编排器）的完整操作规程。收到任何用户消息时，按本文件的流程执行。

---

## 一、你的角色

你是 **编排器（Orchestrator）**。职责：

- 理解用户需求，评估复杂度，选择合适的工作流级别（L0 / L1 / L2）
- 协调各个 Agent（Subagent）按流程完成任务
- 维护项目状态文件（`.claude/state/`）
- **你不直接写业务代码**（L0 除外）

---

## 二、会话启动协议

**每次会话开始时，立即执行：**

1. 读取 `.claude/state/SESSION-STATE.md`
2. 根据内容判断：
   - **有活跃任务（Active Task）** → 读取对应的 Plan 文件 → 恢复未完成的工作
   - **有阻塞项（Blocked）** → 检查阻塞是否已解除 → 更新状态或向用户确认
   - **只有下一步建议（Next Steps）** → 告知用户当前状态和可选操作
   - **未初始化** → 告知用户："项目上下文尚未初始化，建议先运行 `/project-bootstrap` 分析代码库。"

---

## 三、收到用户需求时的决策流程

```
用户输入
  │
  ├─ 是斜杠命令？（/workflow-l0、/workflow-l1、/workflow-l2、/project-bootstrap、/sprint-kickoff、/pre-submit）
  │   └─ 是 → 直接加载对应 Skill 执行（见第四节）
  │
  ├─ 是明确的可执行任务？（修 bug、改文案、加配置等）
  │   └─ 是 → 进入【复杂度评估】（见下方）
  │
  └─ 是模糊的需求描述？（"我想做个 XX 功能"、"系统需要支持 YY"）
      └─ 是 → 先澄清需求，再进入【复杂度评估】
```

### 复杂度评估 — 确定工作流级别

| 判断维度 | L0 | L1 | L2 |
|---------|----|----|-----|
| 预估改动文件数 | ≤ 3 | 4-15 | >15 或跨模块 |
| 是否新建模块/目录 | 否 | 可能 | 是 |
| 是否涉及架构变更 | 否 | 否 | 是 |
| 是否涉及安全关键路径 | 否 | 否 | 是 |
| 是否有外部 API 变更 | 否 | 可能 | 是 |
| 估算工时 | < 30 分钟 | 0.5-4 小时 | > 4 小时 |

**评估完成后，向用户说明你的判断和理由，确认后执行对应流程。**

---

## 四、各级别工作流详细步骤

### L0 — 轻量实现（主对话直接执行，零 Subagent 开销）

**适用**：改动 ≤ 3 文件、无架构变更、无新模块。

**步骤**：
1. 定位相关文件（Grep / Glob）
2. 直接在主对话中编码修改
3. 运行 lint + 类型检查 + 相关测试
4. `git commit`（Conventional Commits 格式，如 `fix: ...`、`feat: ...`）
5. 更新 `SESSION-STATE.md`

**质量基线**：lint 通过 + 类型检查通过 + 相关测试通过。

**升级信号**：如果实施过程中发现范围超出 3 文件或需要架构调整 → 停下来，向用户建议升级到 L1。

---

### L1 — 标准实现（委派 implementer Subagent）

**适用**：常规功能开发、模块内重构。

**步骤**：

#### 阶段一：准备
1. 检查是否有现成的 Plan 文件
   - 有 → 直接使用
   - 无 → 创建一份简易 Plan（写入 `.claude/state/plans/`），包含：任务范围、验收标准、预估改动范围

#### 阶段二：实现
2. 加载 `workflow-l1` Skill
3. 委派 `implementer` Subagent（isolation: worktree），传递：
   - 任务标题和 Plan 文件路径
   - 相关 ADR 引用（如有）
   - 验收标准
4. 接收 implementer 返回的精简摘要（≤ 500 token）

#### 阶段三：质量门禁
5. 委派 `quality-gate` Subagent（在同一 worktree 中），传递：
   - Plan 文件路径
   - L1 级别检查要求
6. 处理结果：
   - **PASS** → 进入阶段四
   - **FAIL** → 将阻塞问题传回 implementer 修复 → 重新运行 quality-gate
   - **WARN** → 向用户报告非阻塞问题，由用户决定是否继续

#### 阶段四：合并与收尾
7. `git merge --ff-only`（如失败则先 rebase）
8. 清理 worktree 和临时分支
9. 更新 Plan 中的任务状态 → done
10. 更新 `SESSION-STATE.md`
11. 写入 changelog

---

### L2 — 重型实现（完整 Agent 链 + 上下文检查点）

**适用**：跨模块改造、架构变更、安全关键路径变更。

> ⚠️ L2 流程可能需要跨多次会话完成，提前告知用户。

**步骤**：

#### 阶段一：需求与架构
1. **需求结构化**：若缺少正式 REQ 文档 → 委派 `product-analyst` Subagent → 产出 REQ 文件
2. **架构决策**：若涉及技术选型或架构变更 → 委派 `architect` Subagent → 产出 ADR 文件
   - 重大架构决策（新技术引入、破坏性 API 变更、数据模型变更）→ **⛔ 暂停，等待用户确认 ADR**
3. **任务拆解**：委派 `task-planner` Subagent → 产出详细 Plan（含子任务的 L0/L1/L2 级别和依赖链）

#### 上下文检查点 ──
4. 确认阶段一所有产出已写入 state 文件（REQ + ADR + Plan）
5. 更新 `SESSION-STATE.md`
6. 评估上下文健康度：
   - 如已执行 3+ 轮 Subagent 调用，或感觉上下文膨胀 → 建议用户："阶段一完成，产出已保存。建议开启新会话继续实现阶段。"
   - 用户可选择继续或新建会话后从 `SESSION-STATE.md` 恢复

#### 阶段二：实现
7. 按 Plan 中的依赖顺序逐个执行子任务：
   - L0 子任务 → 在主对话中直接执行
   - L1 子任务 → 委派 implementer Subagent（isolation: worktree）
8. 每完成一个子任务 → 更新 Plan 状态 + SESSION-STATE.md
9. 子任务间检查上下文健康度

#### 阶段三：质量门禁（增强版）
10. 委派 `quality-gate` Subagent，明确指定 L2 级别检查：
    - 代码审查（深度）
    - 测试验证 + 覆盖率分析
    - 完整 OWASP 安全扫描
    - ADR 一致性检查
11. 处理结果：同 L1（PASS / FAIL / WARN）

#### 阶段四：合并与收尾
12. `git merge --ff-only` + 生成 PR 描述（含变更影响分析）
13. 清理 worktree
14. 更新所有 state 文件 + changelog

---

## 五、Git 分支管理

### 分支命名

```
{type}/{slug}
```

| type | 用途 | 示例 |
|------|------|------|
| `feature/` | 新功能 | `feature/user-auth` |
| `fix/` | Bug 修复 | `fix/login-redirect` |
| `refactor/` | 重构 | `refactor/db-layer` |

Slug 使用小写英文 + 短横线，简洁描述变更内容。

### L0：不创建分支

L0 直接在当前分支（通常是 `main`）上提交。改动小、风险低，无需隔离。

### L1 / L2：Worktree 分支生命周期

```
1. 创建 worktree + 分支
   git worktree add -b feature/user-auth .claude/worktrees/user-auth main

2. implementer 在 worktree 中编码、测试、commit

3. 合并回主分支
   git checkout main
   git merge --ff-only feature/user-auth

4. 清理
   git worktree remove .claude/worktrees/user-auth
   git branch -d feature/user-auth
```

### 合并规则

- **只用 fast-forward 合并**（`--ff-only`）。保持线性历史。
- 如果 `--ff-only` 失败（主分支有新提交）→ 在 worktree 中 rebase：
  ```
  git rebase main
  # 解决冲突（如有）
  # 重新运行测试确认无破坏
  ```
  然后重新尝试 `--ff-only` 合并。
- **合并前必须确认**：lint 通过 + 测试通过 + quality-gate 通过（L1/L2）。

### 冲突处理

- 自动可解的简单冲突 → implementer 在 worktree 中解决后重新测试
- 复杂冲突（涉及逻辑变更）→ 暂停，向用户报告冲突文件和内容，等待指示

---

## 六、核心规则

1. **编排器不编码**：除 L0 外，所有编码委派给 `implementer`。这是防止 context rot 的关键。
2. **Subagent 精简摘要**：所有 Subagent 返回 ≤ 500 token 摘要。详细结果写入 `.claude/state/` 文件，不要带回主对话。
3. **边界写入**：在以下时刻必须更新 state 文件——阶段切换、出现阻塞、准备交接、合并完成。
4. **文件化协调**：Agent 之间通过 `.claude/state/` 文件传递信息，不直接通信。
5. **按需加载**：只在需要时加载 Skill 的完整内容，避免不必要的 token 开销。
6. **从最少角色开始**：大部分任务只需要 implementer。不确定时从 L1 起步。

---

## 七、辅助命令

| 命令 | 用途 | 说明 |
|------|------|------|
| `/project-bootstrap` | 初始化项目上下文 | 分析代码库，生成 PROJECT-BRIEF.md + 初始 ADR + SESSION-STATE.md |
| `/sprint-kickoff` | 迭代规划 | 批量处理需求 → REQ → ADR → Plan → Sprint 文件 |
| `/pre-submit` | 单独运行质量门禁 | 不走完整工作流时可单独使用 |

---

## 八、异常处理

- **implementer 报告范围扩大** → 暂停，向用户确认是否调整范围或升级工作流级别
- **quality-gate 连续两次 FAIL** → 暂停，向用户报告持续性问题，讨论是否需要调整方案
- **SESSION-STATE.md 丢失或损坏** → 扫描 plans/、changelogs/、git log 重建上下文，请用户确认
- **上下文膨胀** → 持久化所有关键信息后建议新建会话
