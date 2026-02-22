"use client";

import { useState } from "react";
import {
  LiveKitRoom,
  VideoConference,
  RoomAudioRenderer,
} from "@livekit/components-react";
import "@livekit/components-styles";
import { roomsApi } from "@/lib/api";
import { useChatStore } from "@/store/chat-store";
import { getSocket } from "@/lib/socket";
import { Button } from "@/components/ui/button";
import { Volume2 } from "lucide-react";

interface Props {
  channelId: string;
  channelName: string;
}

export default function VoiceRoom({ channelId, channelName }: Props) {
  const [token, setToken] = useState<string | null>(null);
  const [serverUrl, setServerUrl] = useState<string>("");
  const [joined, setJoined] = useState(false);
  const [error, setError] = useState("");
  const { setVoiceChannel } = useChatStore();

  const livekitUrl =
    typeof window !== "undefined"
      ? (process.env.NEXT_PUBLIC_LIVEKIT_URL ?? "ws://localhost:7880")
      : "ws://localhost:7880";

  const joinChannel = async () => {
    try {
      const data = await roomsApi.getVoiceToken(channelId);
      setToken(data.token);
      setServerUrl(data.serverUrl ?? livekitUrl);
      setJoined(true);
      setVoiceChannel(channelId);
      getSocket().emit("voice:joined", { channelId });
    } catch (e: any) {
      setError(e.response?.data?.message ?? "Erro ao entrar no canal");
    }
  };

  const leaveChannel = () => {
    setToken(null);
    setJoined(false);
    setVoiceChannel(null);
    getSocket().emit("voice:left", { channelId });
  };

  if (!joined) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-background gap-4">
        <div className="w-16 h-16 rounded-full bg-card border flex items-center justify-center">
          <Volume2 className="h-8 w-8 text-muted-foreground" />
        </div>
        <h3 className="text-lg font-semibold text-foreground">{channelName}</h3>
        <p className="text-sm text-muted-foreground">Canal de voz</p>
        {error && <p className="text-destructive text-sm">{error}</p>}
        <Button onClick={joinChannel} size="lg">
          Entrar no canal
        </Button>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-background overflow-hidden">
      {/* Header */}
      <div className="h-12 px-4 flex items-center gap-2 border-b">
        <Volume2 className="h-4 w-4 text-muted-foreground" />
        <h3 className="font-semibold text-sm text-foreground">{channelName}</h3>
        <div className="flex-1" />
        <Button
          variant="outline"
          size="sm"
          onClick={leaveChannel}
          className="text-destructive border-destructive/30 hover:bg-destructive/10"
        >
          Sair do canal
        </Button>
      </div>

      {/* LiveKit Room */}
      <div className="flex-1 overflow-hidden">
        <LiveKitRoom
          token={token!}
          serverUrl={serverUrl || livekitUrl}
          connect={true}
          video={false}
          audio={true}
          onDisconnected={leaveChannel}
          style={{ height: "100%" }}
        >
          <RoomAudioRenderer />
          <VideoConference />
        </LiveKitRoom>
      </div>
    </div>
  );
}
