"use client";

import { useChatStore } from "@/store/chat-store";
import { useAuthStore } from "@/store/auth-store";
import { cn } from "@/lib/utils";
import { Channel } from "@/types";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Hash, Volume2, Video } from "lucide-react";

interface Props {
  serverId: string;
}

const ChannelIcon = ({ type }: { type: Channel["type"] }) => {
  if (type === "voice")
    return <Volume2 className="h-4 w-4 shrink-0 text-muted-foreground" />;
  if (type === "video")
    return <Video className="h-4 w-4 shrink-0 text-muted-foreground" />;
  return <Hash className="h-4 w-4 shrink-0 text-muted-foreground" />;
};

export default function ChannelSidebar({ serverId }: Props) {
  const { channels, activeChannelId, selectChannel, servers } = useChatStore();
  const { user } = useAuthStore();

  const serverChannels = channels[serverId] ?? [];
  const server = servers.find((s) => s.id === serverId);

  const textChannels = serverChannels.filter((c) => c.type === "text");
  const voiceChannels = serverChannels.filter((c) => c.type !== "text");

  return (
    <div className="w-60 bg-card flex flex-col border-r">
      {/* Server name header */}
      <div className="h-12 px-4 flex items-center border-b">
        <h2 className="font-semibold text-foreground text-sm truncate flex-1">
          {server?.name ?? "Servidor"}
        </h2>
      </div>

      <ScrollArea className="flex-1 py-2">
        {/* Text channels */}
        {textChannels.length > 0 && (
          <ChannelGroup label="Canais de Texto">
            {textChannels.map((ch) => (
              <ChannelItem
                key={ch.id}
                channel={ch}
                active={activeChannelId === ch.id}
                onClick={() => selectChannel(ch)}
              />
            ))}
          </ChannelGroup>
        )}

        {/* Voice channels */}
        {voiceChannels.length > 0 && (
          <ChannelGroup label="Canais de Voz">
            {voiceChannels.map((ch) => (
              <ChannelItem
                key={ch.id}
                channel={ch}
                active={activeChannelId === ch.id}
                onClick={() => selectChannel(ch)}
              />
            ))}
          </ChannelGroup>
        )}
      </ScrollArea>

      {/* User panel */}
      <div className="h-14 bg-secondary border-t px-2 flex items-center gap-2">
        <Avatar className="h-8 w-8">
          <AvatarFallback className="text-[10px]">
            {(user?.displayName ?? user?.username ?? "?")
              .slice(0, 2)
              .toUpperCase()}
          </AvatarFallback>
        </Avatar>
        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold text-foreground truncate">
            {user?.displayName ?? user?.username}
          </p>
          <p className="text-xs text-muted-foreground truncate">
            #{user?.username}
          </p>
        </div>
      </div>
    </div>
  );
}

function ChannelGroup({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mb-2">
      <p className="px-4 py-1 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
        {label}
      </p>
      {children}
    </div>
  );
}

function ChannelItem({
  channel,
  active,
  onClick,
}: {
  channel: Channel;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "w-[calc(100%-8px)] flex items-center gap-2 px-3 py-1.5 mx-1 rounded-md text-sm transition-colors",
        active
          ? "bg-accent text-foreground"
          : "text-muted-foreground hover:bg-accent hover:text-foreground",
      )}
    >
      <ChannelIcon type={channel.type} />
      <span className="truncate">{channel.name}</span>
    </button>
  );
}
