"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useChatStore } from "@/store/chat-store";
import { useAuthStore } from "@/store/auth-store";
import { getSocket } from "@/lib/socket";
import { Message } from "@/types";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Hash, Pencil, Trash2, SendHorizonal } from "lucide-react";

interface Props {
  channelId: string;
  channelName: string;
}

export default function ChatArea({ channelId, channelName }: Props) {
  const { messages, addMessage, editMessage, removeMessage, typingUsers } =
    useChatStore();
  const { user } = useAuthStore();
  const [input, setInput] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const typingTimerRef = useRef<NodeJS.Timeout | null>(null);
  const isTypingRef = useRef(false);

  const channelMessages = messages[channelId] ?? [];
  const typingList = typingUsers[channelId] ?? [];

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [channelMessages.length]);

  const sendMessage = useCallback(() => {
    if (!input.trim()) return;
    const socket = getSocket();
    socket.emit("message:send", { channelId, content: input.trim() });
    setInput("");
    stopTyping();
  }, [input, channelId]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const handleInputChange = (val: string) => {
    setInput(val);
    const socket = getSocket();

    if (!isTypingRef.current) {
      isTypingRef.current = true;
      socket.emit("typing:start", { channelId });
    }

    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => stopTyping(), 2500);
  };

  const stopTyping = () => {
    if (isTypingRef.current) {
      isTypingRef.current = false;
      getSocket().emit("typing:stop", { channelId });
    }
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
  };

  const startEdit = (msg: Message) => {
    setEditingId(msg.id);
    setEditContent(msg.content);
  };

  const submitEdit = () => {
    if (!editContent.trim() || !editingId) return;
    getSocket().emit("message:edit", {
      messageId: editingId,
      content: editContent.trim(),
      channelId,
    });
    setEditingId(null);
  };

  const deleteMessage = (messageId: string) => {
    getSocket().emit("message:delete", { messageId, channelId });
  };

  return (
    <div className="flex-1 flex flex-col bg-background overflow-hidden">
      {/* Header */}
      <div className="h-12 px-4 flex items-center gap-2 border-b bg-background shadow-sm">
        <Hash className="h-4 w-4 text-muted-foreground" />
        <h3 className="font-semibold text-foreground text-sm">{channelName}</h3>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 flex flex-col gap-1">
        {channelMessages.length === 0 && (
          <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground py-20">
            <Hash className="h-10 w-10 mb-3" />
            <p className="font-semibold text-foreground">
              Bem-vindo ao #{channelName}
            </p>
            <p className="text-sm">
              Este é o início do canal. Mande a primeira mensagem!
            </p>
          </div>
        )}

        {channelMessages.map((msg, i) => {
          const prev = channelMessages[i - 1];
          const grouped =
            prev &&
            prev.author.id === msg.author.id &&
            new Date(msg.createdAt).getTime() -
              new Date(prev.createdAt).getTime() <
              5 * 60_000;

          return (
            <MessageItem
              key={msg.id}
              msg={msg}
              grouped={grouped}
              isOwn={msg.author.id === user?.id}
              isEditing={editingId === msg.id}
              editContent={editContent}
              onEditContentChange={setEditContent}
              onStartEdit={() => startEdit(msg)}
              onSubmitEdit={submitEdit}
              onCancelEdit={() => setEditingId(null)}
              onDelete={() => deleteMessage(msg.id)}
            />
          );
        })}

        {/* Typing indicator */}
        {typingList.filter((u) => u.userId !== user?.id).length > 0 && (
          <div className="flex items-center gap-1.5 px-1 h-6">
            <div className="flex gap-0.5">
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className="w-1.5 h-1.5 rounded-full bg-muted-foreground animate-bounce"
                  style={{ animationDelay: `${i * 0.15}s` }}
                />
              ))}
            </div>
            <span className="text-xs text-muted-foreground">
              {typingList
                .filter((u) => u.userId !== user?.id)
                .map((u) => u.username)
                .join(", ")}{" "}
              está digitando...
            </span>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="px-4 pb-4">
        <div className="flex items-center gap-2 bg-secondary border rounded-lg px-3 py-2">
          <input
            type="text"
            className="flex-1 bg-transparent text-foreground placeholder:text-muted-foreground text-sm focus:outline-none"
            placeholder={`Mensagem #${channelName}`}
            value={input}
            onChange={(e) => handleInputChange(e.target.value)}
            onKeyDown={handleKeyDown}
          />
          <button
            onClick={sendMessage}
            disabled={!input.trim()}
            className="text-muted-foreground hover:text-primary disabled:opacity-30 transition-colors"
          >
            <SendHorizonal className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  );
}

interface MessageItemProps {
  msg: Message;
  grouped: boolean;
  isOwn: boolean;
  isEditing: boolean;
  editContent: string;
  onEditContentChange: (v: string) => void;
  onStartEdit: () => void;
  onSubmitEdit: () => void;
  onCancelEdit: () => void;
  onDelete: () => void;
}

function MessageItem({
  msg,
  grouped,
  isOwn,
  isEditing,
  editContent,
  onEditContentChange,
  onStartEdit,
  onSubmitEdit,
  onCancelEdit,
  onDelete,
}: MessageItemProps) {
  const [hover, setHover] = useState(false);

  return (
    <div
      className={cn(
        "group relative flex gap-3 px-2 py-0.5 rounded-md hover:bg-card/50",
        !grouped && "mt-3",
      )}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      {/* Avatar */}
      <div className="w-10 flex-shrink-0">
        {!grouped ? (
          <Avatar className="h-10 w-10">
            <AvatarFallback>
              {(msg.author.displayName ?? msg.author.username)
                .slice(0, 2)
                .toUpperCase()}
            </AvatarFallback>
          </Avatar>
        ) : null}
      </div>

      <div className="flex-1 min-w-0">
        {!grouped && (
          <div className="flex items-baseline gap-2 mb-0.5">
            <span className="text-sm font-semibold text-foreground">
              {msg.author.displayName ?? msg.author.username}
            </span>
            <span className="text-xs text-muted-foreground">
              {new Date(msg.createdAt).toLocaleString("pt-BR", {
                hour: "2-digit",
                minute: "2-digit",
                day: "2-digit",
                month: "2-digit",
              })}
            </span>
          </div>
        )}

        {isEditing ? (
          <div className="flex flex-col gap-1.5">
            <Input
              className="text-sm py-1.5 h-8"
              value={editContent}
              onChange={(e) => onEditContentChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") onSubmitEdit();
                if (e.key === "Escape") onCancelEdit();
              }}
              autoFocus
            />
            <div className="flex gap-2 text-xs">
              <button
                onClick={onCancelEdit}
                className="text-muted-foreground hover:text-foreground"
              >
                Cancelar (Esc)
              </button>
              <button
                onClick={onSubmitEdit}
                className="text-primary hover:text-primary/80"
              >
                Salvar (Enter)
              </button>
            </div>
          </div>
        ) : (
          <p className="text-sm text-foreground leading-relaxed break-words">
            {msg.content}
            {msg.edited && (
              <span className="text-xs text-muted-foreground ml-1">
                (editado)
              </span>
            )}
          </p>
        )}
      </div>

      {/* Actions on hover */}
      {hover && !isEditing && isOwn && (
        <div className="absolute right-2 top-0 -translate-y-1/2 flex gap-1 bg-card border rounded-md shadow-lg px-1 py-0.5">
          <button
            onClick={onStartEdit}
            className="text-muted-foreground hover:text-foreground px-1.5 py-0.5 rounded hover:bg-accent"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={onDelete}
            className="text-muted-foreground hover:text-destructive px-1.5 py-0.5 rounded hover:bg-accent"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
