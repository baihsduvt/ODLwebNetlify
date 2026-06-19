import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, boolean, text as pgText, jsonb, index, serial, uuid } from "drizzle-orm/pg-core";
import { createSchemaFactory } from "drizzle-zod";
import { z } from "zod";

// 系统表 - 必须保留，否则会导致迁移错误
export const healthCheck = pgTable("health_check", {
  id: serial().notNull(),
  updated_at: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow(),
});

// 用户表 - 存储用户信息（与 Supabase Auth 配合）
export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    username: varchar("username", { length: 128 }).notNull().unique(),
    password: varchar("password", { length: 255 }).notNull(),
    role: varchar("role", { length: 20 }).notNull().default("user"), // admin or user
    created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updated_at: timestamp("updated_at", { withTimezone: true }),
  },
  (table) => [
    index("users_username_idx").on(table.username),
  ]
);

// 博客表 - 存储博客文章
export const blogs = pgTable(
  "blogs",
  {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    title: varchar("title", { length: 255 }).notNull(),
    summary: text("summary"),
    content: pgText("content").notNull(),
    tags: jsonb("tags").$type<string[]>(),
    image_url: varchar("image_url", { length: 500 }),
    author_id: uuid("author_id").notNull(), // 关联用户表
    created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updated_at: timestamp("updated_at", { withTimezone: true }),
  },
  (table) => [
    index("blogs_author_id_idx").on(table.author_id),
    index("blogs_created_at_idx").on(table.created_at),
  ]
);

// 定义类型（简化版，避免 drizzle-zod 类型问题）
export type User = typeof users.$inferSelect;
export type InsertUser = {
  username: string;
  password: string;
  role?: string;
};
export type Blog = typeof blogs.$inferSelect;
export type InsertBlog = {
  title: string;
  summary?: string;
  content: string;
  tags?: string[];
  image_url?: string;
  author_id: string;
};
