import { create } from "zustand";
import { User, AuthTokens } from "@/types";
import { authApi } from "@/lib/api";
import { connectSocket, disconnectSocket } from "@/lib/socket";

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;

  login: (email: string, password: string) => Promise<void>;
  register: (
    username: string,
    email: string,
    password: string,
  ) => Promise<void>;
  logout: () => Promise<void>;
  restoreSession: () => void;
  setUser: (user: User) => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  isAuthenticated: false,
  isLoading: true,

  login: async (email, password) => {
    const data: AuthTokens = await authApi.login({ email, password });
    localStorage.setItem("accessToken", data.accessToken);
    localStorage.setItem("refreshToken", data.refreshToken);
    set({ user: data.user, isAuthenticated: true });
    connectSocket();
  },

  register: async (username, email, password) => {
    const data: AuthTokens = await authApi.register({
      username,
      email,
      password,
    });
    localStorage.setItem("accessToken", data.accessToken);
    localStorage.setItem("refreshToken", data.refreshToken);
    set({ user: data.user, isAuthenticated: true });
    connectSocket();
  },

  logout: async () => {
    const refreshToken = localStorage.getItem("refreshToken");
    if (refreshToken) {
      try {
        await authApi.logout(refreshToken);
      } catch {}
    }
    localStorage.clear();
    disconnectSocket();
    set({ user: null, isAuthenticated: false });
  },

  restoreSession: () => {
    const token = localStorage.getItem("accessToken");
    if (!token) {
      set({ isLoading: false });
      return;
    }

    // Tenta restaurar user do localStorage como cache enquanto carrega
    try {
      const raw = localStorage.getItem("user");
      if (raw) {
        set({ user: JSON.parse(raw), isAuthenticated: true });
      }
    } catch {}

    import("@/lib/api")
      .then(({ usersApi }) => usersApi.me())
      .then((user) => {
        localStorage.setItem("user", JSON.stringify(user));
        set({ user, isAuthenticated: true, isLoading: false });
        connectSocket();
      })
      .catch(() => {
        localStorage.clear();
        set({ isLoading: false, isAuthenticated: false });
      });
  },

  setUser: (user) => set({ user }),
}));
