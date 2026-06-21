# Telegram Mini App + Cloudflare MVP

这是一个最小可运行模板：

- `frontend/`: Vite + React + TypeScript Telegram Mini App Demo
- `cloudflare/functions/`: Cloudflare Pages Functions mock API 实现
- `functions/`: Wrangler Pages 默认入口，轻量 re-export 到 `cloudflare/functions/`
- `cloudflare/worker/`: 可独立部署的 Worker API 模板
- `cloudflare/db/schema.sql`: 后续接 D1 的表结构
- `backend-service/`: FastAPI 内网服务 mock

## 本地运行

```bash
npm install
npm run dev
```

前端开发服务默认打开 `http://localhost:5173`。不在 Telegram 内打开时会使用本地 Demo 用户。

完整 Pages + Functions 本地预览：

```bash
npm run dev:pages
```

服务默认打开 `http://localhost:8788`，这个地址会同时托管前端和 `/api/*`。

## 前端 UI 和 Telegram 主题

前端使用 `@telegram-apps/telegram-ui` 作为 Telegram Mini App UI 组件库。主题同步直接基于 Telegram `window.Telegram.WebApp` API 实现，避免引入当前存在生产依赖 audit 告警的未使用 SDK 包。

主题适配策略：

- `frontend/src/main.tsx` 引入 `@telegram-apps/telegram-ui/dist/styles.css`。
- `frontend/src/App.tsx` 使用 `AppRoot` 包裹应用，并根据 Telegram `WebApp.colorScheme` 传入 `appearance="light"` 或 `appearance="dark"`。
- `frontend/src/lib/telegram.ts` 会读取 `WebApp.themeParams`，同步为 `--tg-theme-*` CSS 变量，并监听 `themeChanged` 事件。
- `frontend/src/styles.css` 只保留布局和少量覆盖样式，颜色优先使用 `--tgui--*` 和 `--tg-theme-*`，避免硬编码浅色主题。

注意：`@telegram-apps/telegram-ui@2.1.13` 当前 peer dependency 要求 React 18，因此项目使用 React 18。不要直接升级到 React 19，除非确认 Telegram UI 已发布兼容版本。`@telegram-apps/sdk-react@3.x` 当前依赖链在生产 audit 中会触发 high severity `valibot` 告警，本项目未使用它，暂不引入。

## Cloudflare Pages 部署

首次创建 Pages 项目：

```bash
CLOUDFLARE_PAGES_PROJECT=showmeyyhou npm run pages:create
```

部署前端和 Pages Functions：

```bash
CLOUDFLARE_PAGES_PROJECT=showmeyyhou npm run deploy:pages
```

部署脚本会先构建 Vite 前端，再用 `wrangler pages functions build functions` 校验 Pages Functions，最后通过 `wrangler pages deploy frontend/dist` 上传。根目录 `functions/` 是 Wrangler 默认识别的 Pages Functions 目录，真实业务代码仍放在 `cloudflare/functions/`。

生产环境建议设置 Telegram Bot Token：

```bash
npx wrangler pages secret put TELEGRAM_BOT_TOKEN --project-name showmeyyhou
```

当前默认 `MOCK_AUTH=true`、`MOCK_PAID=true`，方便 Telegram Mini App 直接打开 Demo。要测试未付费状态，把 `MOCK_PAID=false` 放入 `.dev.vars`。

## 独立 Worker 部署

```bash
npm run deploy:worker
```

独立 Worker 使用 `cloudflare/worker/wrangler.jsonc`，通过 Workers Static Assets 托管同一份 React Demo，并让 `/api/*` 先进入 Worker。适合后续把 Pages Functions 迁移成 Worker-first 架构。

## Telegram Mini App 配置

把 Cloudflare Pages 部署后的 HTTPS 地址配置到 BotFather 的 Mini App URL。前端会通过 Telegram WebApp SDK 读取 `initData` 和用户信息，并在调用 `/api/*` 时发送 `X-Telegram-Init-Data`。

### BotFather 创建 Mini App

1. 在 Telegram 打开 `@BotFather`。
2. 如果还没有 Bot，先创建 Bot：

```text
/newbot
```

按提示填写 Bot 显示名称和用户名。完成后保存 BotFather 返回的 Bot Token。这个 token 后续要设置到 Cloudflare Secret，不要提交到仓库。

3. 创建 Mini App：

```text
/newapp
```

按提示选择刚创建的 Bot，然后填写：

- Mini App title：用户看到的应用名称，例如 `Telegram Mini App MVP`
- Short description：一句简短描述
- Photo：应用图标或封面图，按 BotFather 要求上传
- Web App URL：填 Cloudflare 发布后的 HTTPS 地址，例如 `https://showmeyyhou.pages.dev/`
- Short name：Mini App 短名称，用于生成 `https://t.me/<bot_username>/<short_name>` 入口

4. 如果已经创建过 Mini App，只需要修改 URL，使用 BotFather 里对应的编辑入口更新 Web App URL。常见路径是选择目标 Bot 和 Mini App 后编辑 Web App URL；不同 Telegram 客户端展示可能略有差异，以 BotFather 当前提示为准。

5. 把 Bot Token 设置到 Cloudflare：

Pages 路径：

```bash
npx wrangler pages secret put TELEGRAM_BOT_TOKEN --project-name showmeyyhou
```

Worker 路径：

```bash
npx wrangler secret put TELEGRAM_BOT_TOKEN --config cloudflare/worker/wrangler.jsonc
```

6. Demo 阶段可以保持 `MOCK_AUTH=true`，浏览器和 Telegram 都能直接打开。开启真实 Telegram 校验时，把对应 Cloudflare 配置里的 `MOCK_AUTH` 改为 `false` 后重新发布。

7. 测试入口：

```text
https://t.me/<bot_username>/<mini_app_short_name>
```

注意：真实 `initData` 只有在 Telegram 客户端打开 Mini App 时才会注入。普通浏览器直接访问 Cloudflare URL 不会有 Telegram 身份数据；如果 `MOCK_AUTH=false`，浏览器访问 `/api/me` 返回 401 属于预期行为。

## 生产发布参数与操作清单

优先使用 Cloudflare Pages 发布当前 MVP；独立 Worker 是备选发布路径。两条路径不要同时配置到同一个 Telegram Mini App URL，最终只选一个公网 HTTPS 地址填到 BotFather。

### 发布前需要确认的参数

| 参数 | 位置 | Demo 推荐值 | 生产建议 |
| --- | --- | --- | --- |
| Pages 项目名 | `CLOUDFLARE_PAGES_PROJECT`、`wrangler.jsonc:name` | `showmeyyhou` | 改成你的 Cloudflare Pages 项目名 |
| Worker 名称 | `cloudflare/worker/wrangler.jsonc:name` | `telegram-miniapp-api` | 使用独立 Worker 发布时改成你的 Worker 名称 |
| `MOCK_AUTH` | `wrangler.jsonc` 或 `cloudflare/worker/wrangler.jsonc` | `true` | 配好 `TELEGRAM_BOT_TOKEN` 后改为 `false` |
| `MOCK_PAID` | `wrangler.jsonc` 或 `cloudflare/worker/wrangler.jsonc` | `true` | 接入 D1 后可设为 `false`，由 `users.is_paid` 决定是否可查询 |
| `INTERNAL_QUERY_URL` | `wrangler.jsonc` 或 `cloudflare/worker/wrangler.jsonc` | 空字符串 | 接内网查询服务后改为完整 `/query` 地址 |
| D1 绑定 | `wrangler.jsonc:d1_databases` | 不设置也可跑 Demo | 绑定名必须是 `DB`，当前数据库名为 `miniappdb` |
| `TELEGRAM_BOT_TOKEN` | Cloudflare Secret | 不设置也可跑 Demo | 生产必须用 secret 设置，不要写入代码或配置文件 |
| Mini App URL | BotFather | Pages 或 Worker URL | 填最终选定的 HTTPS 地址 |

如果只是先发布一个可打开的 Demo，保持 `MOCK_AUTH=true`、`MOCK_PAID=true`、`INTERNAL_QUERY_URL=""` 即可。这样浏览器和 Telegram 里都能打开，但身份和支付都是 mock。

如果要进入真实 Telegram 校验，先设置 `TELEGRAM_BOT_TOKEN`，再把 `MOCK_AUTH=false`。此时普通浏览器直接访问 `/api/me` 会因为缺少 Telegram `initData` 返回 401，这是预期行为。

### D1 付费权限数据

当前 D1 绑定名必须是 `DB`，数据库名是 `miniappdb`。当 `MOCK_PAID=false` 时，后端会按 Telegram 用户 ID 查询 `users.is_paid`：

- `is_paid=1`：已开通，可以查询。
- `is_paid=0` 或用户记录不存在：未开通，会提示需要完成支付。
- 当前 `/api/pay` 仍是 mock 支付接口，但在 `MOCK_PAID=false` 时会把当前 Telegram 用户写入 D1 并设置 `is_paid=1`，便于先跑通权限流程。

查看线上用户状态：

```bash
npx wrangler d1 execute miniappdb --remote --command "SELECT telegram_id, username, first_name, is_paid, updated_at FROM users ORDER BY updated_at DESC LIMIT 20;"
```

手动给指定 Telegram 用户开通：

```bash
npx wrangler d1 execute miniappdb --remote --command "UPDATE users SET is_paid = 1, updated_at = datetime('now', '+8 hours') WHERE telegram_id = 用户ID;"
```

如果用户还没有记录，可以先让用户在 Telegram 里打开一次 Mini App，后端会自动创建 `users` 记录；或者手动插入一条记录：

```bash
npx wrangler d1 execute miniappdb --remote --command "INSERT INTO users (telegram_id, first_name, is_paid, created_at, updated_at) VALUES (用户ID, 'Manual', 1, datetime('now', '+8 hours'), datetime('now', '+8 hours')) ON CONFLICT(telegram_id) DO UPDATE SET is_paid = 1, updated_at = datetime('now', '+8 hours');"
```

注意：`cloudflare/db/schema.sql` 使用 `CREATE TABLE IF NOT EXISTS`，对已经创建好的线上表不会自动修改字段默认值。应用代码和上面的手动命令已经显式写入 GMT+8；已有旧数据如果确认是 UTC，可以只执行一次转换：

```bash
npx wrangler d1 execute miniappdb --remote --command "UPDATE users SET updated_at = datetime(updated_at, '+8 hours') WHERE updated_at IS NOT NULL;"
```

### Pages 生产发布步骤

1. 登录 Cloudflare：

```bash
npx wrangler login
npx wrangler whoami
```

2. 设置项目名，首次创建 Pages 项目：

```bash
export CLOUDFLARE_PAGES_PROJECT=showmeyyhou
npm run pages:create
```

3. 如需真实 Telegram 校验，设置 secret：

```bash
npx wrangler pages secret put TELEGRAM_BOT_TOKEN --project-name "$CLOUDFLARE_PAGES_PROJECT"
```

4. 发布前检查：

```bash
npm run typecheck
npm run build
npm run build:functions
```

5. 发布到 Pages：

```bash
npm run deploy:pages
```

6. 查看日志：

```bash
npx wrangler pages deployment tail --project-name "$CLOUDFLARE_PAGES_PROJECT"
```

7. 把 Pages 发布后的 HTTPS 地址填到 BotFather 的 Mini App URL。

### Worker 生产发布步骤

使用 Worker 路径前，先确认 `cloudflare/worker/wrangler.jsonc:name` 已改成你的 Worker 名称。

1. 登录 Cloudflare：

```bash
npx wrangler login
npx wrangler whoami
```

2. 如需真实 Telegram 校验，设置 Worker secret：

```bash
npx wrangler secret put TELEGRAM_BOT_TOKEN --config cloudflare/worker/wrangler.jsonc
```

3. 发布前检查：

```bash
npm run typecheck
npm run build
npx wrangler deploy --config cloudflare/worker/wrangler.jsonc --dry-run
```

4. 发布 Worker：

```bash
npm run deploy:worker
```

5. 查看日志：

```bash
npx wrangler tail --config cloudflare/worker/wrangler.jsonc
```

6. 把 Worker 发布后的 HTTPS 地址填到 BotFather 的 Mini App URL。

## Cloudflare 命令速查

以下命令都在仓库根目录执行。

### 通用检查

```bash
npm install
npm run typecheck
npm run build
npm audit --omit=dev
```

### WSL 中 Wrangler 登录卡住处理

现象：在 WSL 中运行 `npx wrangler login` 后，Windows 宿主机浏览器已完成 Cloudflare 授权，但 WSL 里的命令一直不返回。通常原因是 OAuth 回调地址没有正确打回 WSL 内部的临时监听端口。

如果日志里出现以下错误，先清理旧登录状态：

- `ErrorInvalidReturnedStateParam` 或 `Received query string parameter doesn't match the one sent`：浏览器把旧授权回调打到了新的 login 会话，常见于多次重试或复用了旧授权页。
- `Invalid access token [code: 9109]`：WSL 中保存的 Wrangler token 已失效。

```bash
npx wrangler logout
```

执行 logout 后，不要复用旧浏览器页面或旧授权 URL，必须重新运行 login 生成新的授权链接。

先在 WSL 中按 `Ctrl+C` 结束卡住的 login，再检查认证是否已经写入：

```bash
npx wrangler whoami
```

如果 `whoami` 能显示账号，说明已经成功，可以继续发布。否则按下面方式重新登录。

优先尝试手动打开授权链接：

```bash
npx wrangler login --browser=false --callback-host 127.0.0.1 --callback-port 8976
```

复制终端输出的 URL 到 Windows 浏览器打开。若浏览器授权后仍无法回到 WSL，把回调 host 改成 WSL IP：

```bash
WSL_IP=$(hostname -I | awk '{print $1}')
npx wrangler login --browser=false --callback-host "$WSL_IP" --callback-port 8976
```

如果浏览器最后停在 `http://localhost:8976/...` 或 `http://<WSL_IP>:8976/...` 且 WSL 命令仍不返回，可以复制浏览器地址栏完整 URL，在 WSL 里手动触发一次回调：

```bash
curl '把浏览器地址栏里的完整回调URL粘贴到这里'
npx wrangler whoami
```

仍不稳定时，改用 API Token 发布，避免浏览器 OAuth 回调：

```bash
export CLOUDFLARE_API_TOKEN="你的 Cloudflare API Token"
npx wrangler whoami
```

不要把 `CLOUDFLARE_API_TOKEN` 写入仓库文件；如需长期使用，写入本机 shell 配置或本机未提交的环境文件。

### Pages 本地预览

```bash
npm run dev:pages
```

手动拆开执行：

```bash
npm run build
npx wrangler pages dev frontend/dist \
  --compatibility-date 2026-06-18 \
  --compatibility-flags nodejs_compat \
  --port 8788
```

接口检查：

```bash
curl -sS http://127.0.0.1:8788/api/me
curl -sS -X POST http://127.0.0.1:8788/api/query \
  -H 'Content-Type: application/json' \
  --data '{"query":"hello mvp"}'
curl -sS -I http://127.0.0.1:8788/
```

### Pages Functions 编译检查

```bash
npm run build:functions
```

手动等价命令：

```bash
npx wrangler pages functions build functions \
  --outdir .wrangler/pages-functions \
  --compatibility-date 2026-06-18 \
  --compatibility-flags nodejs_compat
```

### Pages 发布

首次创建项目：

```bash
CLOUDFLARE_PAGES_PROJECT=showmeyyhou npm run pages:create
```

手动等价命令：

```bash
npx wrangler pages project create showmeyyhou --production-branch main
```

发布：

```bash
CLOUDFLARE_PAGES_PROJECT=showmeyyhou npm run deploy:pages
```

手动拆开执行：

```bash
npm run build
npm run build:functions
npx wrangler pages deploy frontend/dist --project-name showmeyyhou
```

发布到指定分支预览：

```bash
npm run build
npm run build:functions
npx wrangler pages deploy frontend/dist \
  --project-name showmeyyhou \
  --branch preview
```

### Pages 日志和密钥

```bash
npx wrangler pages deployment tail --project-name showmeyyhou
npx wrangler pages secret put TELEGRAM_BOT_TOKEN --project-name showmeyyhou
npx wrangler pages secret list --project-name showmeyyhou
npx wrangler pages secret delete TELEGRAM_BOT_TOKEN --project-name showmeyyhou
```

### Worker 编译检查

Worker 发布前必须先构建前端，因为 `cloudflare/worker/wrangler.jsonc` 会读取 `frontend/dist` 作为 Workers Static Assets。

```bash
npm run build
npx wrangler deploy --config cloudflare/worker/wrangler.jsonc --dry-run
```

### Worker 发布

```bash
npm run deploy:worker
```

手动拆开执行：

```bash
npm run build
npx wrangler deploy --config cloudflare/worker/wrangler.jsonc
```

### Worker 本地开发和日志

```bash
npm run build
npx wrangler dev --config cloudflare/worker/wrangler.jsonc --port 8787
npx wrangler tail --config cloudflare/worker/wrangler.jsonc
```

本地 Worker 接口检查：

```bash
curl -sS http://127.0.0.1:8787/api/me
curl -sS -X POST http://127.0.0.1:8787/api/query \
  -H 'Content-Type: application/json' \
  --data '{"query":"hello worker"}'
curl -sS -I http://127.0.0.1:8787/
```

## 重点改动记录

维护约定：以后涉及部署架构、运行脚本、Cloudflare 配置、API 行为、数据模型、鉴权/支付链路的重点改动，都要在本节追加记录，保留日期、影响范围和验证方式。

### 2026-06-21

- 项目名调整：Cloudflare Pages 项目名、npm 包名、Pages 创建/部署脚本默认项目名由 `telegram-miniapp-mvp` 改为 `showmeyyhou`，README 中的发布命令和 Pages URL 示例同步改为 `showmeyyhou`。独立 Worker 名称仍为 `telegram-miniapp-api`，如果后续使用 Worker 路径发布，需要单独决定是否改名。
- 接入 D1 付费权限链路：D1 绑定名统一为 `DB`，`MOCK_PAID=false` 时通过 `users.is_paid` 判断查询权限；当前 mock `/api/pay` 会写入 D1 并设置当前用户 `is_paid=1`，用于先跑通开通权限流程。补充 D1 用户状态查询和手动开通命令。
- D1 时间字段调整：`users` 写入和更新时显式使用 GMT+8 时间，schema 中 `users`、`orders` 的 `created_at`/`updated_at` 默认值也改为 `datetime('now', '+8 hours')`；README 的手动开通命令同步改为 GMT+8。
- 生产界面文案清理：移除前端可见的 Demo/Mock/MVP 测试字样，替换为正式的查询、支付和同步状态文案；仅调整展示文案和本地兜底用户显示名，不改变鉴权、支付、D1 权限判断等业务逻辑。

### 2026-06-18

- 初始化可运行模板：新增 `frontend/` Vite + React + TypeScript Mini App，支持 Telegram WebApp SDK；非 Telegram 环境使用 Demo 用户，方便本地直接打开。
- 新增 Pages Functions mock API：`cloudflare/functions/` 提供 `/api/auth`、`/api/me`、`/api/query`、`/api/pay`；`functions/` 作为 Wrangler Pages 默认入口 re-export 到真实实现。
- 新增 Cloudflare Pages 部署链路：`npm run dev:pages` 本地预览完整前端和 `/api/*`，`npm run deploy:pages` 构建前端、校验 Functions 并部署到 Pages。
- 新增独立 Worker 部署链路：`cloudflare/worker/` 可通过 `npm run deploy:worker` 部署。
- 根据更新后的 Cloudflare skill 调整 Worker 路径：独立 Worker 改为 Workers Static Assets 架构，托管 `frontend/dist`，并用 `run_worker_first: ["/api/*"]` 让 API 请求进入 Worker。
- 新增后续接入占位：`cloudflare/db/schema.sql` 提供 D1 表结构，`backend-service/` 提供 FastAPI 内网服务 mock，API 代码中保留接 D1、Telegram 支付、内网查询的 TODO 注释。
- 补充生产发布文档：新增生产发布参数表、Pages/Worker 发布步骤、Cloudflare 编译/发布/检查命令速查，便于后续手动发布。
- 补充 WSL 登录排障：记录 `wrangler login` 在 WSL 中授权后卡住时的 `whoami` 检查、`--browser=false`、`--callback-host`、手动回调和 API Token 备选方案。
- 根据 Wrangler 日志补充登录失败处理：`ErrorInvalidReturnedStateParam` 表示旧 OAuth 回调 state 不匹配，`Invalid access token [code: 9109]` 表示本地 token 失效；处理方式是先 `npx wrangler logout`，再重新生成登录链接。
- 补充 Telegram Mini App 创建文档：记录 BotFather 创建 Bot、创建 Mini App、填写 Cloudflare HTTPS URL、设置 `TELEGRAM_BOT_TOKEN` 和测试入口的流程。
- 接入 Telegram UI 主题体系：安装 `@telegram-apps/telegram-ui`，将前端主要控件替换为 Telegram UI 组件；使用 `AppRoot`、`themeParams` 和 `themeChanged` 实现跟随 Telegram 主题自动更新。为满足 `telegram-ui` peer dependency，React 调整为 18；因 `@telegram-apps/sdk-react@3.x` 当前生产依赖 audit 有 high severity 告警且项目未使用，未保留该依赖。
- 验证记录：已通过 `npm run typecheck`、`npm run build`、`npm run build:functions`、`npx wrangler deploy --config cloudflare/worker/wrangler.jsonc --dry-run`；本地 Pages dev 验证 `/`、`/api/me`、`/api/query` 正常返回。

## 后续替换 mock 的位置

- Telegram 校验：`cloudflare/functions/_shared/telegram.ts`
- 付费判断：`cloudflare/functions/_shared/payments.ts`
- 内网查询：`cloudflare/functions/_shared/internal-service.ts`
- D1 表结构：`cloudflare/db/schema.sql`

生产环境不要信任前端传入的用户 ID；所有权限判断都应放在 Cloudflare API 层。
