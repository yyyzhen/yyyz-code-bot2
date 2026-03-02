# SDLC Agent System v2 — Claude Code 专用

一套覆盖软件开发全生命周期的多 Agent 协作系统。

## 快速安装

```bash
cp -r .claude/ /path/to/your/project/.claude/
```

在 Claude Code 中运行：
```
> /project-bootstrap
```

## 设计理念

- **Skill 管知识，Agent 管执行**：Agent 保持精简（~20 行），方法论全在 Skill 中。
- **文件化协调**：Agent 通过 `.claude/state/` 文件协调，不直接通信。
- **三级工作流**：L0（零开销）、L1（标准）、L2（重型），按任务复杂度选用。
- **编排器不编码**：主 Agent 只负责编排，编码统一交给 implementer。

## 组件

- **6 Agent**：implementer、quality-gate、codebase-explorer（核心）+ product-analyst、architect、task-planner（扩展）
- **14 Skill**：8 知识类 + 6 编排类

## 命令

| 命令 | 用途 |
|------|------|
| `/project-bootstrap` | 初始化项目上下文 |
| `/sprint-kickoff` | 规划新迭代 |
| `/workflow-l0 <描述>` | 小改动，主对话直接执行 |
| `/workflow-l1 T-xxx` | 常规功能开发 |
| `/workflow-l2 T-xxx` | 高风险/跨模块变更 |
| `/pre-submit` | 提交前质量检查 |

## 最小安装

```bash
mkdir -p .claude/{agents,skills,state}
cp agents/{implementer,quality-gate,codebase-explorer}.md .claude/agents/
cp -r skills/{project-state,coding-standards,quality-checklist,codebase-onboarding} .claude/skills/
cp -r skills/{workflow-l0,workflow-l1,pre-submit} .claude/skills/
cp CLAUDE.md .claude/
```
