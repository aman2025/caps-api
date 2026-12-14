import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../generated/prisma/client";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is not set");

// Prisma 的 pg 适配器按 UTC 读写时间戳：写入时发送不带时区的 UTC 字符串，
// 读取时把数据库返回的偏移当作 +00:00。数据库会话时区不是 UTC 时，时间会整体偏移，
// 所以这里把每个连接的会话时区固定为 UTC。
const adapter = new PrismaPg({ connectionString, options: "-c TimeZone=UTC" });
export const prisma = new PrismaClient({ adapter });
