import { create } from "zustand";
import { Server, Channel, Message } from "@/types";
import { serversApi, messagesApi } from "@/lib/api";
import { getSocket } from "@/lib/socket";

interface ChatState {
  servers: Server[];
  activeServerId: string | null;
  activeChannelId: string | null;
  channels: Record<string, Channel[]>; // serverId → channels
  messages: Record<string, Message[]>; // channelId → messages
  voiceChannelId: string | null;
  typingUsers: Record<string, { userId: string; username: string }[]>;

  loadServers: () => Promise<void>;
  selectServer: (serverId: string) => Promise<void>;
  selectChannel: (channel: Channel) => void;
  loadMessages: (channelId: string) => Promise<void>;
  addMessage: (channelId: string, msg: Message) => void;
  editMessage: (channelId: string, msg: Message) => void;
  removeMessage: (channelId: string, messageId: string) => void;
  setVoiceChannel: (channelId: string | null) => void;
  setTyping: (
    channelId: string,
    user: { userId: string; username: string },
    isTyping: boolean,
  ) => void;
  addServer: (server: Server) => void;
}

export const useChatStore = create<ChatState>((set, get) => ({
  servers: [],
  activeServerId: null,
  activeChannelId: null,
  channels: {},
  messages: {},
  voiceChannelId: null,
  typingUsers: {},

  loadServers: async () => {
    const servers = await serversApi.list();
    set({ servers });
  },

  selectServer: async (serverId) => {
    set({ activeServerId: serverId, activeChannelId: null });
    const channels = await serversApi.getChannels(serverId);
    set((s) => ({ channels: { ...s.channels, [serverId]: channels } }));

    // Auto-seleciona primeiro canal de texto
    const firstText = channels.find((c: Channel) => c.type === "text");
    if (firstText) get().selectChannel(firstText);
  },

  selectChannel: (channel) => {
    const socket = getSocket();
    const prev = get().activeChannelId;
    if (prev) socket.emit("channel:leave", { channelId: prev });

    set({ activeChannelId: channel.id });
    socket.emit("channel:join", { channelId: channel.id });

    if (channel.type === "text" && !get().messages[channel.id]) {
      get().loadMessages(channel.id);
    }
  },

  loadMessages: async (channelId) => {
    const msgs = await messagesApi.getChannel(channelId);
    set((s) => ({ messages: { ...s.messages, [channelId]: msgs } }));
  },

  addMessage: (channelId, msg) =>
    set((s) => ({
      messages: {
        ...s.messages,
        [channelId]: [...(s.messages[channelId] ?? []), msg],
      },
    })),

  editMessage: (channelId, updated) =>
    set((s) => ({
      messages: {
        ...s.messages,
        [channelId]: (s.messages[channelId] ?? []).map((m) =>
          m.id === updated.id ? updated : m,
        ),
      },
    })),

  removeMessage: (channelId, messageId) =>
    set((s) => ({
      messages: {
        ...s.messages,
        [channelId]: (s.messages[channelId] ?? []).filter(
          (m) => m.id !== messageId,
        ),
      },
    })),

  setVoiceChannel: (channelId) => set({ voiceChannelId: channelId }),

  setTyping: (channelId, user, isTyping) =>
    set((s) => {
      const current = s.typingUsers[channelId] ?? [];
      const filtered = current.filter((u) => u.userId !== user.userId);
      return {
        typingUsers: {
          ...s.typingUsers,
          [channelId]: isTyping ? [...filtered, user] : filtered,
        },
      };
    }),

  addServer: (server) => set((s) => ({ servers: [...s.servers, server] })),
}));
