import { relations } from "drizzle-orm";
import {
  users,
  refreshTokens,
  servers,
  serverMembers,
  channels,
  messages,
  directConversations,
  directConversationMembers,
  directMessages,
} from "./index";

export const usersRelations = relations(users, ({ many }) => ({
  refreshTokens: many(refreshTokens),
  serverMemberships: many(serverMembers),
  messages: many(messages),
  directConversationMemberships: many(directConversationMembers),
  directMessages: many(directMessages),
}));

export const refreshTokensRelations = relations(refreshTokens, ({ one }) => ({
  user: one(users, { fields: [refreshTokens.userId], references: [users.id] }),
}));

export const serversRelations = relations(servers, ({ one, many }) => ({
  owner: one(users, { fields: [servers.ownerId], references: [users.id] }),
  channels: many(channels),
  members: many(serverMembers),
}));

export const serverMembersRelations = relations(serverMembers, ({ one }) => ({
  server: one(servers, {
    fields: [serverMembers.serverId],
    references: [servers.id],
  }),
  user: one(users, { fields: [serverMembers.userId], references: [users.id] }),
}));

export const channelsRelations = relations(channels, ({ one, many }) => ({
  server: one(servers, {
    fields: [channels.serverId],
    references: [servers.id],
  }),
  messages: many(messages),
}));

export const messagesRelations = relations(messages, ({ one }) => ({
  channel: one(channels, {
    fields: [messages.channelId],
    references: [channels.id],
  }),
  author: one(users, { fields: [messages.authorId], references: [users.id] }),
}));

export const directConversationsRelations = relations(
  directConversations,
  ({ many }) => ({
    members: many(directConversationMembers),
    messages: many(directMessages),
  }),
);

export const directConversationMembersRelations = relations(
  directConversationMembers,
  ({ one }) => ({
    conversation: one(directConversations, {
      fields: [directConversationMembers.conversationId],
      references: [directConversations.id],
    }),
    user: one(users, {
      fields: [directConversationMembers.userId],
      references: [users.id],
    }),
  }),
);

export const directMessagesRelations = relations(directMessages, ({ one }) => ({
  conversation: one(directConversations, {
    fields: [directMessages.conversationId],
    references: [directConversations.id],
  }),
  author: one(users, {
    fields: [directMessages.authorId],
    references: [users.id],
  }),
}));
