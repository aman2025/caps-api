-- AlterTable
-- sku 是必填列且表里已有数据，先用空串占位让迁移能执行，
-- 紧接着去掉默认值（与 schema 一致：以后新增记录必须显式给 sku）。
-- 占位的空串由 seed 重新写入真实货号覆盖。
ALTER TABLE "product" ADD COLUMN     "price" DECIMAL(10,2) NOT NULL DEFAULT 0,
ADD COLUMN     "sku" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "stock" INTEGER NOT NULL DEFAULT 0;

ALTER TABLE "product" ALTER COLUMN "sku" DROP DEFAULT;
