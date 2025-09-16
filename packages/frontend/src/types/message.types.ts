export interface User {
  id: string;
  username: string;
  fullName: string;
  avatar?: string;
  isOnline: boolean;
  lastSeen?: string;
  isVerified: boolean;
}

export interface Message {
  id: string;
  content: string;
  sender: User;
  conversationId: string;
  isRead: boolean;
  createdAt: string;
  updatedAt: string;
  type: 'text' | 'image' | 'video' | 'audio' | 'file';
  media?: MessageMedia;
  replyTo?: string;
  reactions?: MessageReaction[];
  deleted: boolean;
}

export interface MessageMedia {
  id: string;
  type: 'image' | 'video' | 'audio' | 'file';
  url: string;
  thumbnail?: string;
  filename?: string;
  size?: number;
  duration?: number;
  width?: number;
  height?: number;
}

export interface MessageReaction {
  id: string;
  userId: string;
  emoji: string;
  createdAt: string;
}

export interface Conversation {
  id: string;
  participants: User[];
  lastMessage?: Message;
  unreadCount: number;
  createdAt: string;
  updatedAt: string;
  isGroup: boolean;
  name?: string;
  avatar?: string;
  description?: string;
  settings: {
    mute: boolean;
    archive: boolean;
    disappear: boolean;
    disappearDuration?: number;
  };
}

export interface GroupConversation extends Conversation {
  admins: string[];
  members: User[];
  inviteLink?: string;
  joinSettings: {
    approvalRequired: boolean;
    inviteOnly: boolean;
  };
}

export interface MessageTyping {
  conversationId: string;
  userId: string;
  isTyping: boolean;
  timestamp: string;
}

export interface MessageReadReceipt {
  messageId: string;
  userId: string;
  readAt: string;
}

export interface MessageDelivery {
  messageId: string;
  userId: string;
  deliveredAt: string;
}

export interface ConversationInvite {
  id: string;
  conversationId: string;
  inviter: User;
  invitee: User;
  status: 'pending' | 'accepted' | 'rejected';
  createdAt: string;
  expiresAt: string;
}

export interface ConversationSearchResult {
  conversations: Conversation[];
  messages: Message[];
  total: number;
  hasMore: boolean;
}

export interface MessageRequest {
  id: string;
  fromUser: User;
  toUser: User;
  status: 'pending' | 'accepted' | 'rejected';
  message?: string;
  createdAt: string;
  updatedAt: string;
}

export interface MessageSettings {
  readReceipts: boolean;
  typingIndicators: boolean;
  linkPreviews: boolean;
  mediaAutoDownload: boolean;
  messageRequests: 'everyone' | 'followers' | 'none';
  blockList: string[];
}

export interface MessageReport {
  id: string;
  reporter: User;
  reportedMessage: Message;
  reason: string;
  status: 'pending' | 'reviewed' | 'resolved';
  createdAt: string;
  updatedAt: string;
}