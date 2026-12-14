# PostgreSQL + Prisma 命名规则（PG 17 / Prisma 7）

## PostgreSQL

1. **全小写 + 下划线（snake_case），永远不加引号。**
2. **多词之间用下划线**，不用连字符、驼峰、空格。
3. **表名单数名词**：`product`、`order_item`。
4. **前后缀**：用后缀/前缀标明类型或角色（`_id` 外键、`_at` 时间戳、`is_`/`has_` 布尔、`_count` 计数），例：`created_at` 一眼可知是时间戳。
5. **`text` 优于 `varchar(n)`**。
6. **时间一律 `timestamptz`**，不用无时区的 `timestamp`。
7. 金额用 `numeric`，不用 `float`；布尔用 `boolean`。
8. 约束/索引显式命名：`{table}_pkey`、`{table}_{cols}_key`、`{table}_{cols}_idx`、`{table}_{col}_fkey`。

## Prisma

1. **model 用单数 PascalCase**（`Product`），**字段用 camelCase**（`createdAt`）。
2. **必须用 `@@map` / `@map` 映射到 snake_case。**
3. **每个 `DateTime` 都加 `@db.Timestamptz(3)`**：Prisma 7 默认映射成无时区的 `timestamp(3)`。
4. **`@unique` 已经建了唯一索引**，不要再加 `@@index`。
5. **约束名默认对齐 PG**（`product_pkey`、`product_slug_key`），取的是映射后的数据库表名/列名。
6. Prisma 7 结构：generator 用 `prisma-client` 且 `output` 必填；连接串写在 `prisma.config.ts`，不在 schema 里；PG 驱动用 `@prisma/adapter-pg`。

## 例子：Product

```prisma
model Product {
  id          Int      @id @default(autoincrement())
  slug        String   @unique
  name        String
  description String
  createdAt   DateTime @default(now()) @db.Timestamptz(3) @map("created_at")
  updatedAt   DateTime @updatedAt      @db.Timestamptz(3) @map("updated_at")

  @@map("product")
}
```

对应 SQL（`prisma migrate` 会生成的样子，仅供对照）：

```sql
CREATE TABLE "product" (
    "id"          SERIAL         NOT NULL,
    "slug"        TEXT           NOT NULL,
    "name"        TEXT           NOT NULL,
    "description" TEXT           NOT NULL,
    "created_at"  TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at"  TIMESTAMPTZ(3) NOT NULL,
    CONSTRAINT "product_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "product_slug_key" ON "product"("slug");
```

## 注意点

- **主键**统一叫 `id`，用 `Int @default(autoincrement())` → PG `serial`。手写 DDL 时用 `serial` 而非 `GENERATED ALWAYS AS IDENTITY`，否则 Prisma 迁移会判定 drift。
- **外键列**用 `<引用表单数>_id`（如 `category_id`），并在 Prisma 里写 `@map("category_id")`。
- **必填列**写 `String` / `Int`（NOT NULL）；可空才加 `?`（`String?`）。
- **`updatedAt` 的 `@updatedAt` 是 Prisma 在应用层写入的**，不是数据库触发器，所以列上没有 DB 默认值；绕过 Prisma 直接写 SQL 时要自己填。
- **格式校验放在应用层**：Prisma 不支持 CHECK 约束；确需数据库层约束时用手写 SQL 迁移。
- 连接串里的 `?schema=public` 是 Prisma 特有参数，`psql` 不认。
