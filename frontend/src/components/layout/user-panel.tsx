"use client";

import { useAuthStore } from "@/store/auth-store";
import { useRouter } from "next/navigation";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { LogOut } from "lucide-react";

export default function UserPanel() {
  const { user, logout } = useAuthStore();
  const router = useRouter();

  return (
    <div className="h-14 bg-secondary border-t px-3 flex items-center gap-2">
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
        <p className="text-[10px] text-muted-foreground">● Online</p>
      </div>
      <button
        onClick={() => logout().then(() => router.push("/auth/login"))}
        className="text-muted-foreground hover:text-destructive transition-colors"
        title="Sair"
      >
        <LogOut className="h-4 w-4" />
      </button>
    </div>
  );
}
