# 智能剧本创作平台 PC 运维管理端

Vue 3 + Vite 应用，仅供运维管理员使用。认证使用若依原生接口，业务菜单来自后端 /getRouters。创作与采购分别由创作者端、企业端承载。

## 安装与运行

环境要求：Node.js `^20.19.0 || >=22.12.0`（见 `package.json` 的 `engines`）。

```bash
npm ci
npm run dev
```

开发服务器默认使用 `http://localhost:3000`。联调时设置 `VITE_API_TARGET` 指向后端；后端数据库初始化及启动见 [后端 README](../smart-script-backend/README.md)。

管理员忘记密码时通过绑定手机号重置，短信配置和接口见[后端联调说明](../smart-script-backend/docs/contracts/README.md)。普通用户登录走各自门户。

管理端 `dist/` 部署在 `/`。网关应优先处理 `/user/`、`/enterprise/`、`/prod-api/`、`/api/v1/`、`/profile/` 和 `/ws`，其余管理端路由回退到 `/index.html`。

## 请求路径

`src/utils/request.js` 区分两类请求，配置模板见 [.env.example](.env.example)。

| 请求 | 开发环境 | 生产环境 |
| --- | --- | --- |
| 若依原生接口 | `VITE_APP_ADMIN_BASE_API`，回退到 `VITE_APP_BASE_API` | 默认 `/prod-api/getInfo` 等，网关去掉 `/prod-api` |
| 平台业务接口 | `VITE_APP_PC_BASE_API`，回退到 `VITE_APP_BASE_API` | 直接请求 `/api/v1/admin/`、`/api/v1/pc-auth/` 等，网关保留完整路径 |

Vite 按 `VITE_APP_BASE_API` 注册代理，默认 `/dev-api`，目标 `VITE_API_TARGET` 默认 `http://localhost:8080`。开发时保持两个请求前缀与代理一致。媒体回源使用 `VITE_REMOTE_MEDIA_BASE` 和 `VITE_LOCAL_PROFILE_DIR`。

## 校验与构建

```bash
npm run gate
```

该命令依次执行 lint、静态检查、测试和生产构建。各步骤也可单独运行：

| 命令 | 作用 |
| --- | --- |
| `npm run lint` | 检查 `src/` 中禁用的认证 / 权限写法 |
| `npm run typecheck` | 契约检查：确认生产页面调用真实契约，而不是测试副本 |
| `npm run test` | 单元测试 |
| `npm run build` | 生产构建 |

管理端遵循若依返回体和 RBAC 权限。客户端隐藏无权限操作，写入权限仍由后端校验。

## 目录导航

| 路径 | 内容 |
| --- | --- |
| `src/api/` | 接口封装，按域分文件（`adminChat` 沟通、`copyright` 版权、`trade` 交易等），系统类接口在 `system/`、`monitor/`、`user/` 子目录 |
| `src/views/` | 页面，按模块分目录：`system` 若依管理端、`chat` 沟通、`copyright` 版权、`trade` 交易、`content` 内容、`operation` 运营、`welfare` 福利等 |
| `src/router/` | 路由、动态菜单适配与组件映射 |
| `src/utils/` | `request`、若依返回体解包、菜单图标等公共工具 |
| `src/components/` | 跨页面复用组件 |
| `scripts/` | 自研静态检查脚本（不是标准 eslint） |
| `tests/` | `node --test` 单元测试 |
| `src/views/copyright/` | 版权管理，参见[个人收益查询](../smart-script-backend/docs/contracts/2026-11-02-admin-personal-income.md) |

## 分支与提交规范

- `main`：日常开发分支，需保持可运行。
- `release`：受保护分支，禁止直接 push，只能提 PR，由项目经理在阶段验收通过后合并。
- 一次提交只解决一个明确问题，提交信息写清模块和动作。
- 不得提交编译错误、临时文件、个人配置和密钥。
- 涉及接口、表结构、状态枚举、权限的改动，须同步项目经理与关联开发 / 测试。
- **push 前先确认目标**：`git remote -v` 核对仓库，`git log --oneline -3` 核对历史是否接得上。历史对不上时不要用 `--force`，先把情况说清楚。

开发规范以仓库根目录 `rules.md` 为准。
