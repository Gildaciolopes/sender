"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/auth-store";
import { useChatStore } from "@/store/chat-store";
import { getSocket, connectSocket } from "@/lib/socket";
import ServerSidebar from "@/components/sidebar/server-sidebar";
import UserPanel from "@/components/layout/user-panel";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { isAuthenticated, isLoading, restoreSession, user } = useAuthStore();
  const {
    loadServers,
    addMessage,
    editMessage,
    removeMessage,
    setTyping,
    addServer,
  } = useChatStore();

  useEffect(() => {
    restoreSession();
  }, []);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace("/auth/login");
    }
  }, [isLoading, isAuthenticated, router]);

  // Setup socket listeners once authenticated
  useEffect(() => {
    if (!isAuthenticated) return;

    loadServers();
    const socket = connectSocket();

    socket.on("message:new", (msg) => {
      addMessage(msg.channelId, msg);
    });
    socket.on("message:edited", (msg) => {
      editMessage(msg.channelId, msg);
    });
    socket.on("message:deleted", ({ messageId, channelId }: any) => {
      removeMessage(channelId, messageId);
    });
    socket.on("typing:start", ({ userId, username, channelId }: any) => {
      setTyping(channelId, { userId, username }, true);
    });
    socket.on("typing:stop", ({ userId, channelId }: any) => {
      setTyping(channelId, { userId, username: "" }, false);
    });

    return () => {
      socket.off("message:new");
      socket.off("message:edited");
      socket.off("message:deleted");
      socket.off("typing:start");
      socket.off("typing:stop");
    };
  }, [isAuthenticated]);

  if (isLoading || !isAuthenticated) {
    return (
      <div className="h-screen flex items-center justify-center">
        <div className="w-10 h-10 rounded-full bg-primary animate-pulse" />
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Coluna de servidores */}
      <ServerSidebar />

      {/* Conteúdo principal */}
      <div className="flex flex-1 overflow-hidden">{children}</div>
    </div>
  );
}
