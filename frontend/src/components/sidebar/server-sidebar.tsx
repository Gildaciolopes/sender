"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useChatStore } from "@/store/chat-store";
import { useAuthStore } from "@/store/auth-store";
import { serversApi } from "@/lib/api";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Separator } from "@/components/ui/separator";
import { Plus, Hash, LogOut } from "lucide-react";

export default function ServerSidebar() {
  const { servers, activeServerId, selectServer, addServer } = useChatStore();
  const { user, logout } = useAuthStore();
  const router = useRouter();
  const [showCreate, setShowCreate] = useState(false);
  const [showJoin, setShowJoin] = useState(false);
  const [serverName, setServerName] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSelectServer = (serverId: string) => {
    selectServer(serverId);
    router.push(`/app/servers/${serverId}`);
  };

  const handleCreateServer = async () => {
    if (!serverName.trim()) return;
    setLoading(true);
    try {
      const server = await serversApi.create({ name: serverName.trim() });
      addServer(server);
      setShowCreate(false);
      setServerName("");
      handleSelectServer(server.id);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleJoinServer = async () => {
    if (!inviteCode.trim()) return;
    setLoading(true);
    try {
      const server = await serversApi.join(inviteCode.trim());
      addServer(server);
      setShowJoin(false);
      setInviteCode("");
      handleSelectServer(server.id);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-[72px] bg-background flex flex-col items-center py-3 gap-2 border-r overflow-y-auto">
      {/* Logo / Home */}
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            onClick={() => router.push("/app")}
            className="w-12 h-12 rounded-[24px] bg-primary hover:rounded-[16px] transition-all duration-200 flex items-center justify-center text-primary-foreground font-bold text-lg mb-1"
          >
            S
          </button>
        </TooltipTrigger>
        <TooltipContent side="right">In\u00edcio</TooltipContent>
      </Tooltip>

      <Separator className="w-8" />

      {/* Servers */}
      {servers.map((server) => (
        <Tooltip key={server.id}>
          <TooltipTrigger asChild>
            <button
              onClick={() => handleSelectServer(server.id)}
              className={cn(
                "w-12 h-12 rounded-[24px] transition-all duration-200 flex items-center justify-center text-sm font-semibold relative",
                activeServerId === server.id
                  ? "rounded-[16px] bg-primary text-primary-foreground"
                  : "bg-card hover:rounded-[16px] hover:bg-primary text-secondary-foreground hover:text-primary-foreground",
              )}
            >
              {server.iconUrl ? (
                <img
                  src={server.iconUrl}
                  alt={server.name}
                  className="w-full h-full rounded-inherit object-cover"
                />
              ) : (
                server.name.slice(0, 2).toUpperCase()
              )}
              {activeServerId === server.id && (
                <span className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-1 w-1 h-8 bg-foreground rounded-r-full" />
              )}
            </button>
          </TooltipTrigger>
          <TooltipContent side="right">{server.name}</TooltipContent>
        </Tooltip>
      ))}

      {/* Add server */}
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            onClick={() => setShowCreate(true)}
            className="w-12 h-12 rounded-[24px] bg-card hover:rounded-[16px] hover:bg-success transition-all duration-200 flex items-center justify-center text-success hover:text-primary-foreground"
          >
            <Plus className="h-5 w-5" />
          </button>
        </TooltipTrigger>
        <TooltipContent side="right">Criar servidor</TooltipContent>
      </Tooltip>

      {/* Join server */}
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            onClick={() => setShowJoin(true)}
            className="w-12 h-12 rounded-[24px] bg-card hover:rounded-[16px] hover:bg-primary transition-all duration-200 flex items-center justify-center text-muted-foreground hover:text-primary-foreground"
          >
            <Hash className="h-5 w-5" />
          </button>
        </TooltipTrigger>
        <TooltipContent side="right">Entrar com convite</TooltipContent>
      </Tooltip>

      {/* Logout at bottom */}
      <div className="flex-1" />
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            onClick={() => logout().then(() => router.push("/auth/login"))}
            className="w-12 h-12 rounded-[24px] bg-card hover:rounded-[16px] hover:bg-destructive transition-all duration-200 flex items-center justify-center text-muted-foreground hover:text-primary-foreground text-sm"
          >
            <LogOut className="h-5 w-5" />
          </button>
        </TooltipTrigger>
        <TooltipContent side="right">Sair</TooltipContent>
      </Tooltip>

      {/* Dialog Criar servidor */}
      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Criar servidor</DialogTitle>
            <DialogDescription>
              D\u00ea um nome ao seu novo servidor.
            </DialogDescription>
          </DialogHeader>
          <Input
            placeholder="Nome do servidor"
            value={serverName}
            onChange={(e) => setServerName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleCreateServer()}
            autoFocus
          />
          <Button
            onClick={handleCreateServer}
            disabled={loading}
            className="w-full"
          >
            {loading ? "Criando..." : "Criar"}
          </Button>
        </DialogContent>
      </Dialog>

      {/* Dialog Entrar com código */}
      <Dialog open={showJoin} onOpenChange={setShowJoin}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Entrar com convite</DialogTitle>
            <DialogDescription>
              Cole o código de convite do servidor.
            </DialogDescription>
          </DialogHeader>
          <Input
            placeholder="Código de convite"
            value={inviteCode}
            onChange={(e) => setInviteCode(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleJoinServer()}
            autoFocus
          />
          <Button
            onClick={handleJoinServer}
            disabled={loading}
            className="w-full"
          >
            {loading ? "Entrando..." : "Entrar"}
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
