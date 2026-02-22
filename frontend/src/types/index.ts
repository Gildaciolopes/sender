export interface User {
  id: string;
  username: string;
  email: string;
  displayName: string | null;
  avatarUrl: string | null;
  status: 'online' | 'offline' | 'away' | 'dnd';
}

export interface Server {
  id: string;
  name: string;
  description: string | null;
  iconUrl: string | null;
  ownerId: string;
  inviteCode: string;
  createdAt: string;
}

export interface Channel {
  id: string;
  serverId: string;
  name: string;
  type: 'text' | 'voice' | 'video';
  description: string | null;
  position: number;
}

export interface Message {
  id: string;
  channelId: string;
  content: string;
  edited: boolean;
  createdAt: string;
  updatedAt: string;
  author: Pick<User, 'id' | 'username' | 'displayName' | 'avatarUrl'>;
}

export interface DirectMessage {
  id: string;
  conversationId: string;
  content: string;
  edited: boolean;
  createdAt: string;
  author: Pick<User, 'id' | 'username' | 'displayName' | 'avatarUrl'>;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  user: User;
}
