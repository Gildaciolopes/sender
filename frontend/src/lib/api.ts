import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

export const api = axios.create({
  baseURL: `${API_URL}/api`,
  withCredentials: false,
});

// Injeta token automaticamente
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('accessToken');
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Refresh automático em 401
api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;
      try {
        const refreshToken = localStorage.getItem('refreshToken');
        if (!refreshToken) throw new Error('no refresh token');

        const { data } = await axios.post(`${API_URL}/api/auth/refresh`, {
          refreshToken,
        });

        localStorage.setItem('accessToken', data.accessToken);
        localStorage.setItem('refreshToken', data.refreshToken);

        original.headers.Authorization = `Bearer ${data.accessToken}`;
        return api(original);
      } catch {
        localStorage.clear();
        window.location.href = '/auth/login';
      }
    }
    return Promise.reject(error);
  },
);

// ─── Auth ────────────────────────────────────────────────
export const authApi = {
  register: (data: { username: string; email: string; password: string }) =>
    api.post('/auth/register', data).then((r) => r.data),
  login: (data: { email: string; password: string }) =>
    api.post('/auth/login', data).then((r) => r.data),
  logout: (refreshToken: string) =>
    api.post('/auth/logout', { refreshToken }).then((r) => r.data),
};

// ─── Users ───────────────────────────────────────────────
export const usersApi = {
  me: () => api.get('/users/me').then((r) => r.data),
  update: (data: { displayName?: string }) =>
    api.patch('/users/me', data).then((r) => r.data),
  search: (query: string) =>
    api.get(`/users/search/${encodeURIComponent(query)}`).then((r) => r.data),
  get: (userId: string) => api.get(`/users/${userId}`).then((r) => r.data),
};

// ─── Servers ─────────────────────────────────────────────
export const serversApi = {
  list: () => api.get('/servers').then((r) => r.data),
  create: (data: { name: string; description?: string }) =>
    api.post('/servers', data).then((r) => r.data),
  get: (serverId: string) => api.get(`/servers/${serverId}`).then((r) => r.data),
  join: (inviteCode: string) =>
    api.post(`/servers/join/${inviteCode}`).then((r) => r.data),
  getChannels: (serverId: string) =>
    api.get(`/servers/${serverId}/channels`).then((r) => r.data),
};

// ─── Messages ────────────────────────────────────────────
export const messagesApi = {
  getChannel: (channelId: string, cursor?: string) =>
    api
      .get(`/channels/${channelId}/messages`, { params: { cursor } })
      .then((r) => r.data),
  send: (channelId: string, content: string) =>
    api.post(`/channels/${channelId}/messages`, { content }).then((r) => r.data),
  edit: (messageId: string, content: string) =>
    api.patch(`/messages/${messageId}`, { content }).then((r) => r.data),
  delete: (messageId: string) =>
    api.delete(`/messages/${messageId}`).then((r) => r.data),
};

// ─── DMs ─────────────────────────────────────────────────
export const dmApi = {
  getOrCreate: (targetUserId: string) =>
    api.post(`/dm/${targetUserId}`).then((r) => r.data),
  getMessages: (conversationId: string, cursor?: string) =>
    api
      .get(`/conversations/${conversationId}/messages`, { params: { cursor } })
      .then((r) => r.data),
  send: (conversationId: string, content: string) =>
    api
      .post(`/conversations/${conversationId}/messages`, { content })
      .then((r) => r.data),
};

// ─── LiveKit token ───────────────────────────────────────
export const roomsApi = {
  getVoiceToken: (channelId: string) =>
    api.post(`/channels/${channelId}/token`).then((r) => r.data),
  getDmCallToken: (conversationId: string) =>
    api.post(`/conversations/${conversationId}/call-token`).then((r) => r.data),
};
