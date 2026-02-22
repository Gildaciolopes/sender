import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  boolean,
  integer,
  pgEnum,
} from "drizzle-orm/pg-core";
import { users } from "./users";

// ─── Servidores (como guilds no Discord) ──────────────────
export const servers = pgTable("servers", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  description: text("description"),
  iconUrl: text("icon_url"),
  ownerId: uuid("owner_id")
    .notNull()
    .references(() => users.id),
  inviteCode: varchar("invite_code", { length: 16 }).unique(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ─── Membros de um servidor ────────────────────────────────
export const serverMembers = pgTable("server_members", {
  id: uuid("id").defaultRandom().primaryKey(),
  serverId: uuid("server_id")
    .notNull()
    .references(() => servers.id, { onDelete: "cascade" }),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  role: varchar("role", { length: 16 }).default("member"), // owner | admin | member
  joinedAt: timestamp("joined_at").defaultNow().notNull(),
});

// ─── Tipos de canal ────────────────────────────────────────
export const channelTypeEnum = pgEnum("channel_type", [
  "text",
  "voice",
  "video",
]);

// ─── Canais de um servidor ─────────────────────────────────
export const channels = pgTable("channels", {
  id: uuid("id").defaultRandom().primaryKey(),
  serverId: uuid("server_id")
    .notNull()
    .references(() => servers.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 100 }).notNull(),
  type: channelTypeEnum("type").default("text").notNull(),
  description: text("description"),
  position: integer("position").default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ─── Mensagens ─────────────────────────────────────────────
export const messages = pgTable("messages", {
  id: uuid("id").defaultRandom().primaryKey(),
  channelId: uuid("channel_id")
    .notNull()
    .references(() => channels.id, { onDelete: "cascade" }),
  authorId: uuid("author_id")
    .notNull()
    .references(() => users.id),
  content: text("content").notNull(),
  edited: boolean("edited").default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// ─── Conversas diretas (DMs) ───────────────────────────────
export const directConversations = pgTable("direct_conversations", {
  id: uuid("id").defaultRandom().primaryKey(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const directConversationMembers = pgTable(
  "direct_conversation_members",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    conversationId: uuid("conversation_id")
      .notNull()
      .references(() => directConversations.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
  },
);

export const directMessages = pgTable("direct_messages", {
  id: uuid("id").defaultRandom().primaryKey(),
  conversationId: uuid("conversation_id")
    .notNull()
    .references(() => directConversations.id, { onDelete: "cascade" }),
  authorId: uuid("author_id")
    .notNull()
    .references(() => users.id),
  content: text("content").notNull(),
  edited: boolean("edited").default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});
