# CLAUDE.md

This file provides guidance to Claude Code (claude-code.ai) when working with code in this repository.

## 项目

caps-demo 的后端 API 服务，**唯一访问数据库的服务**。

`caps-demo/` 根目录并列三个独立子项目，各管各的依赖和启动：

| 目录     | 服务               | 端口 | 开发启动      |
| -------- | ------------------ | ---- | ------------- |
| `api/`   | 本仓库（后端 API） | 3001 | `bun run dev` |
| `web/`   | 前端站点           | 3000 | `npm run dev` |
| `admin/` | 后台管理端         | 3002 | `bun run dev` |

本服务端口可用 `PORT` 环境变量覆盖。`web/` 通过 `web/.env.local` 的 `API_BASE_URL` 指向本服务。

### 跨服务边界

- **不要修改 `../web/` 和 `../admin/` 里的代码** —— 那是独立仓库。需要它们配合时把需求写清楚交给用户，不要自己动手改。
- **响应结构 `{ code, message, data }` 是契约**，`web/` 和 `admin/` 的 axios 拦截器按 `code === 200` 判成功。改之前先看 `web/src/lib/api/client.ts` 和 `admin/src/api/client.ts`。
- **公开接口和 admin 接口的 DTO 不同**（公开列表 / 公开详情 / admin 列表各一套），字段清单以 `src/modules/products/` 的代码为准；改 DTO 前先确认消费方。
- admin 的接口契约以 `admin/docs/API-CONTRACT.md` 为准。
- 本服务不配 CORS，浏览器不能直连；admin 通过自己的同源代理访问本服务。

## 技术栈

当前安装版本（`package.json` 用 `^` 范围）：

| 类别   | 依赖                                              | 版本    | 用途                                         |
| ------ | ------------------------------------------------- | ------- | -------------------------------------------- |
| 运行时 | Bun                                               | 1.4.5   | 运行服务和执行脚本；ESM（`"type": "module"`） |
| 框架   | Elysia                                            | 1.4.32  | HTTP 路由，用 `Elysia().group().use()` 组合   |
| ORM    | prisma / @prisma/client                           | 7.10.1  | schema、迁移、类型安全的查询                  |
| 驱动   | @prisma/adapter-pg + pg                           | 7.10.1 / 8.23.1 | Prisma 7 的 driver adapter（不再内置引擎） |
| 数据库 | PostgreSQL                                        | 17      | `DATABASE_URL` 指向，连接串含 `?schema=public` |
| 语言   | TypeScript                                        | 7.0.2   | `strict`，只做类型检查（`noEmit`）            |
| 配置   | dotenv                                            | 18.0.10 | `prisma.config.ts` 里加载 `.env`             |

不引入构建步骤：直接用 `bun src/index.ts` 跑 TypeScript 源码。

## 命令

```bash
bun install
bun run dev              # 热重载，http://localhost:3001（PORT 可覆盖）
bun run start            # 不带 watch
bun run typecheck        # tsc --noEmit
```

Prisma CLI 一律用 `bunx --bun prisma ...`（或 `bun run db:*` 脚本）：

```bash
bunx --bun prisma migrate dev   # 建迁移并应用
bun run db:generate             # 生成 client 到 src/generated/prisma
bunx --bun prisma db seed       # 写入示例产品数据（会先清空 product 表）
```

`migrate dev` 不会重新生成 client，改完 schema 或跑完迁移后必须再跑 `db:generate`，否则新字段在类型里不存在。

目前没有测试和 lint 脚本。

## 验证方式

- **不要用 Chrome DevTools MCP 验证代码。** 本服务只有 HTTP 接口、没有前端页面，DevTools 的截图 / DOM 快照 / 网络面板在这里验证不了什么，纯属浪费时间。要确认接口行为，直接 `curl` 打本服务的接口即可。
- **不跑 ESLint，也不跑 Prettier 格式校验。** 这两个工具本仓库都没装，`package.json` 里也没有 lint / format 脚本（见上面「命令」）。代码风格按现有文件保持一致就行，不需要为了过检查去调整格式。
- **类型检查还是要跑**：`bun run typecheck` 是这个仓库唯一的静态检查，改完 TypeScript 代码后跑一次。
- **不跑任何测试脚本，也别为了验证去新引入测试框架。** 本仓库没有测试（`package.json` 里没有 test 脚本，也没有测试相关依赖）。要确认改动生效，起服务用 `curl` 打接口看返回就行。

## 提交

- **commit message 结尾不要加 `Co-Authored-By`。** 这行是工具默认加的，本仓库明确不要 —— 写完提交信息就结束。

## 架构

请求链路：`src/index.ts` → `src/routes/index.ts` → 各模块。

每个业务模块放在 `src/modules/<name>/`，分四层，职责不要串：

- `index.ts` / `<name>.admin.ts`：路由层，只做参数解析、`set.status` 和错误体，不写业务判断。
- `<name>.service.ts`：业务逻辑和 DTO 转换（`Date` → ISO 字符串，`Prisma.Decimal` → `number`），**不直接碰 Prisma**。
- `<name>.repository.ts`：**唯一**访问 Prisma 的地方，返回原始行。
- `<name>.model.ts`：对外 DTO / 查询参数的类型。

**不要改成 DDD 驱动的写法。** 上面这套是轻量的分层，不是 DDD：没有聚合根、领域事件、领域模型和 DTO 的分离，也没有仓储接口与实现的分离（repository 直接用 Prisma，不另包一层 interface + 实现）。service 里直接做校验和 DTO 转换返回，别绕成 use case / entity / repository interface 三层。

几条约定：

- 响应统一由 `src/shared/response.ts` 的 `success()` 包成 `{ code: 200, message, data }`；错误体必须是 `{ code, message, data: null }` 并设 `set.status`，否则 admin 拿不到后端的 `message`。
- **成功一律 HTTP 200**，`code` 也是 200。不要返回 201 / 204。
- **service 层返回 `ServiceResult<T>`**（`{ ok: true, data }` / `{ ok: false, status, code, message }`），由路由决定 `set.status` 和错误体；路由不直接判断业务错误。
- **服务端是权威校验，不信任前端表单**：字段 trim 后非空、数值范围、列宽上限都在 service 里挡。
- **Prisma 的 `P2002`（唯一键冲突）在 service 层转成 409**，别让它冒成 500。
- `tsconfig.json` 开了 `verbatimModuleSyntax`，只用于类型的导入要写 `import type`。

## 数据库

- Prisma 7：generator 是 `prisma-client`，`output` 指向 `src/generated/prisma`（已 gitignore，需生成）；连接串在 `prisma.config.ts` 从 `DATABASE_URL` 读，schema 里不写。
- `src/infrastructure/database/prisma.ts` 用 `@prisma/adapter-pg` 建单例 client，并给每个连接固定了会话时区 `options: "-c TimeZone=UTC"`，**不要删**。
- **命名规则见 `postgresql-prisma-naming-rules.md`，改动 schema 或写迁移时必须遵守**（snake_case、`@@map` / `@map`、`@db.Timestamptz(3)`、主键 `Int @default(autoincrement())`、约束显式命名等）。

### 变更约束

- 所有数据库变更必须走 Prisma 命令并留下迁移文件：`bunx --bun prisma migrate dev` 生成并应用，改完 schema 再跑 `bun run db:generate`。
- **禁止 `prisma db push`** —— 它直接改库、不产生迁移文件，无法追踪和回滚。也不要手写 SQL 直连改库。
- 种子数据用 `bunx --bun prisma db seed`（会先清空 `product` 表）。
- 可以用 postgres MCP 做**只读**验证（查表结构、比对数据），连接串：`postgresql://postgres:ZR2008@192.168.2.5:5432/caps?schema=public`；**不要**用 MCP 新增、修改或删除数据，数据变更同样走上面的 Prisma 命令。
