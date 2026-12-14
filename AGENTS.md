---
description: FinHub 项目发布与自动部署守则：代码更新通过校验后默认自动完成本地 Git 推送与 Cloudflare Workers 部署上线。
---

# FinHub 工作区规则：默认自动推送与部署上线

## 1. 更新后默认自动上线流程
在本仓库完成代码修改并通过校验后，**默认自动执行以下上线步骤**，无需等待用户再次下达“部署”指令：

1. **前置校验（必须通过后才可发布）**
   - 对所有改动涉及的 `.js` 文件执行 `node --check` 语法校验。
   - 运行受影响模块的 `tests/verify_*.mjs` 自动化测试并确认全部通过。
2. **本地 Git 提交与推送**
   - 仅精确 `git add` 正式业务代码、静态资源与测试文件；**严禁**将 `.handoff/`、`tests/artifacts/`、`.dev.vars` 或未整理的临时截图/草稿文件纳入提交。
   - 使用清晰的 Conventional Commits 信息提交，并执行 `git push origin <当前分支>` 推送至远端仓库。
3. **Cloudflare Workers 部署上线**
   - 执行 `npx wrangler deploy` 将最新 Worker 代码与 `public/` 静态资源部署上线。
   - 以 `wrangler deploy` 返回的 `Uploaded`、`Deployed` 及 `Current Version ID` 作为部署成功依据；本机命令行直连 `curl` 若未走系统代理可能无法解析 `workers.dev`，不应据此误判部署失败。

## 2. 例外（不自动部署的情况）
以下场景**不执行**自动推送与部署：
- 仅处于“先规划、后动手”方案讨论阶段，尚未落地代码修改；
- 语法校验或 `tests/verify_*.mjs` 测试存在失败项；
- 用户明确指令“暂不部署”、“仅本地改动”或“先不推送”。
