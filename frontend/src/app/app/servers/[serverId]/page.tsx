"use client";

import { useEffect } from "react";
import { useParams } from "next/navigation";
import { useChatStore } from "@/store/chat-store";
import ChannelSidebar from "@/components/sidebar/channel-sidebar";
import ChatArea from "@/components/chat/chat-area";
import VoiceRoom from "@/components/voice/voice-room";

export default function ServerPage() {
  const params = useParams();
  const serverId = params.serverId as string;
  const {
    selectServer,
    activeChannelId,
    channels,
    activeServerId,
    voiceChannelId,
  } = useChatStore();

  useEffect(() => {
    if (serverId && serverId !== activeServerId) {
      selectServer(serverId);
    }
  }, [serverId]);

  const serverChannels = channels[serverId] ?? [];
  const activeChannel = serverChannels.find((c) => c.id === activeChannelId);

  return (
    <>
      <ChannelSidebar serverId={serverId} />
      <div className="flex flex-1 overflow-hidden">
        {activeChannel?.type === "text" && (
          <ChatArea
            channelId={activeChannelId!}
            channelName={activeChannel.name}
          />
        )}
        {(activeChannel?.type === "voice" ||
          activeChannel?.type === "video") && (
          <VoiceRoom
            channelId={activeChannelId!}
            channelName={activeChannel.name}
          />
        )}
        {!activeChannel && (
          <div className="flex-1 flex items-center justify-center text-muted-foreground">
            Selecione um canal
          </div>
        )}
      </div>
    </>
  );
}
