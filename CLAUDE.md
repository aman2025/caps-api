# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 项目

caps-demo 的后端 API 服务。

### 同一父目录下的其他服务

`caps-demo/` 是根目录，下面并列三个子项目，各自有独立的依赖和启动方式：

| 目录     | 服务                    | 技术栈                  | 端口   | 启动                     |
| -------- | ----------------------- | ----------------------- | ------ | ------------------------ |
| `api/`   | 本仓库（后端 API）      | Elysia + Prisma + PG    | `3001` | `bun run dev`            |
| `web/`   | 前端站点                | Next.js 15 App Router   | `3000` | `npm run dev`            |
| `admin/` | 后台管理端              | Bun + React 19 + TypeScript + Tailwind CSS 4 + axios | `3002` | `bun run dev` |

`admin/` 已初始化：自己的 Bun 服务（`admin/src/index.ts`）既托管前端静态资源，又把 `/api/*` 反向代理到 `http://localhost:3001/api/*`（本服务没配 CORS，浏览器直连会被拦，所以走同源代理）。前端代码里只写相对路径 `/api`。接口契约见 `admin/docs/API-CONTRACT.md`。

跨服务约定：

- `web/` 通过 `web/.env.local` 的 `API_BASE_URL` 指向本服务，默认 `http://localhost:3001/api`。
- 本服务的响应结构 `{ code, message, data }` 就是 `web/` 的 axios 拦截器所依赖的契约，改响应结构前先看 `web/src/lib/api/`。
- 本服务可用 `PORT` 环境变量覆盖端口。

### 跨服务边界

- **不要修改 `../web/` 和 `../admin/` 里的代码**，那是独立仓库。需要它们配合时，把需求描述清楚交给用户，不要自己动手改。
- 本服务需要其他服务提供：
  - `../web/`：消费 `GET /api/products`（分页列表，query 为 `page` / `pageSize`）和 `GET /api/products/:slug`（详情），依赖 `{ code, message, data }` 响应结构和 5 个字段的公开 DTO。
  - `../admin/`：消费 `GET /api/admin/products`，以及待实现的详情、新增、修改、删除接口，契约见 `../admin/docs/API-CONTRACT.md`；admin 列表要用 `product` 表全部 9 个字段（`FullProduct`）。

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

## 架构

请求链路：`src/index.ts` → `src/routes/index.ts`（挂 `/api` 和 `/api/admin`）→ 各模块。

每个业务模块放在 `src/modules/<name>/`，分四层：

- `index.ts`：公开路由。查不到时 service 返回 `null`，由路由设置 `set.status` 并返回错误体。
- `<name>.admin.ts`：后台路由，与公开路由共用 service / repository；后续的增删改、鉴权、校验都加在这里，不动公开路由。
- `<name>.service.ts`：业务逻辑和 DTO 转换（`Date` → ISO 字符串，`Prisma.Decimal` → `number`），不直接碰 Prisma。
- `<name>.repository.ts`：唯一访问 Prisma 的地方，返回原始行。
- `<name>.model.ts`：对外 DTO / 查询参数的类型。

响应统一由 `src/shared/response.ts` 的 `success()` 包成 `{ code: 200, message, data }`；错误体是手写的 `{ code, message, data: null }`。`web/` 按这个结构消费，改动前先确认。

公开列表和详情是两套 DTO：公开列表（`Product`）只给 `id`、`slug`、`name`、`description`、`createdAt`，详情（`ProductDetail`）多 `sku`、`price`、`stock`、`updatedAt`，schema 里的注释标了哪些字段只在详情返回。

admin 列表是第三套：`GET /api/admin/products` 返回 product 表的全部 9 个字段（`FullProduct`，admin 的表格要展示 SKU / 价格 / 库存 / 更新时间），公开列表不受影响，`web/` 仍然只消费 5 个字段那套。

`tsconfig.json` 开了 `verbatimModuleSyntax`，只用于类型的导入要写 `import type`。

## 数据库

Prisma 7 的结构：`prisma/schema.prisma` 的 generator 是 `prisma-client`，`output` 指向 `src/generated/prisma`（已 gitignore，需生成）；datasource 里不写连接串，连接串在 `prisma.config.ts` 从 `DATABASE_URL` 读取。

`src/infrastructure/database/prisma.ts` 用 `@prisma/adapter-pg` 建单例 client，并给每个连接固定了会话时区 `options: "-c TimeZone=UTC"`，不要删。

### 命名规则

完整版见 `postgresql-prisma-naming-rules.md`，改动 schema 或写迁移时必须遵守。

PostgreSQL：

- 全小写 snake_case，不加引号；多词用下划线。
- 表名单数名词（`product`、`order_item`）。
- 后缀/前缀标明角色：`_id` 外键、`_at` 时间戳、`is_`/`has_` 布尔、`_count` 计数。
- 类型：优先 `text` 而非 `varchar(n)`；时间一律 `timestamptz`；金额用 `numeric`，布尔用 `boolean`。
- 约束/索引显式命名：`{table}_pkey`、`{table}_{cols}_key`、`{table}_{cols}_idx`、`{table}_{col}_fkey`。

Prisma：

- model 用单数 PascalCase，字段用 camelCase，必须用 `@@map` / `@map` 映射到 snake_case。
- 每个 `DateTime` 都加 `@db.Timestamptz(3)`（Prisma 7 默认映射成无时区的 `timestamp(3)`）。
- `@unique` 已建唯一索引，不要再重复加 `@@index`。
- 约束名默认对齐 PG（`product_pkey`、`product_slug_key`），取映射后的表名/列名。

注意点：

- 主键统一叫 `id`，`Int @default(autoincrement())`（PG `serial`）；手写 DDL 用 `serial`，用 `GENERATED ALWAYS AS IDENTITY` 会被 Prisma 判定 drift。
- 外键列用 `<引用表单数>_id`，并在 Prisma 里 `@map`。
- 必填列不写 `?`，可空才加。
- `updatedAt` 的 `@updatedAt` 由 Prisma 在应用层写入，不是 DB 触发器，列上没有 DB 默认值；绕过 Prisma 直写 SQL 时要自己填。
- Prisma 不支持 CHECK 约束，格式校验放应用层；确需 DB 约束时用手写 SQL 迁移。
- 连接串里的 `?schema=public` 是 Prisma 特有参数，`psql` 不认。

### 变更约束

- 所有数据库变更必须走 Prisma 命令，并留下迁移文件和记录：`bunx --bun prisma migrate dev` 生成并应用迁移，改完 schema 再跑 `bun run db:generate` 重新生成 client；种子数据用 `bunx --bun prisma db seed`。
- **禁止 `prisma db push`**——它直接改库、不产生迁移文件，无法追踪和回滚。也不要手写 SQL 直连改库。
- 可以用 postgres MCP 做**只读**验证（查表结构、比对数据），连接串：`postgresql://postgres:ZR2008@192.168.2.5:5432/caps?schema=public`；但不要用 MCP 新增、修改或删除数据，数据变更同样走上面的 Prisma 命令。
