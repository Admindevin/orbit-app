export interface Message {
  id: string;
  conversationId: string;
  sender: User;
  content: string;
  type: MessageType;
  media?: Media;
  replyTo?: Message;
  reactions: Reaction[];
  readBy: string[];
  edited: boolean;
  editedAt?: Date;
  deleted: boolean;
  deletedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
  metadata?: Record<string, any>;
}

export type MessageType = 'text' | 'image' | 'video' | 'audio' | 'file' | 'location' | 'contact' | 'sticker' | 'system';

export interface Conversation {
  id: string;
  type: ConversationType;
  name?: string;
  avatar?: string;
  participants: Participant[];
  lastMessage?: Message;
  unreadCount: number;
  isMuted: boolean;
  isBlocked: boolean;
  isArchived: boolean;
  createdAt: Date;
  updatedAt: Date;
  metadata?: Record<string, any>;
}

export type ConversationType = 'direct' | 'group' | 'channel';

export interface Participant {
  user: User;
  role: ParticipantRole;
  joinedAt: Date;
  leftAt?: Date;
  lastReadAt?: Date;
  isTyping: boolean;
  typingSince?: Date;
}

export type ParticipantRole = 'admin' | 'moderator' | 'member' | 'guest';

export interface Reaction {
  userId: string;
  emoji: string;
  createdAt: Date;
}

export interface CreateMessageData {
  conversationId: string;
  content: string;
  type: MessageType;
  media?: File;
  replyToId?: string;
  metadata?: Record<string, any>;
}

export interface CreateConversationData {
  type: ConversationType;
  participantIds: string[];
  name?: string;
  avatar?: File;
  metadata?: Record<string, any>;
}

export interface UpdateConversationData {
  name?: string;
  avatar?: File;
  metadata?: Record<string, any>;
}

export interface MessageReadReceipt {
  messageId: string;
  userId: string;
  readAt: Date;
}

export interface TypingIndicator {
  conversationId: string;
  userId: string;
  isTyping: boolean;
  timestamp: Date;
}

export interface ConversationFilter {
  type?: ConversationType;
  participantId?: string;
  search?: string;
  isMuted?: boolean;
  isArchived?: boolean;
  hasUnread?: boolean;
  page?: number;
  limit?: number;
}

export interface MessageFilter {
  conversationId: string;
  type?: MessageType;
  dateFrom?: Date;
  dateTo?: Date;
  search?: string;
  hasMedia?: boolean;
  hasReactions?: boolean;
  sortBy?: 'createdAt' | 'updatedAt';
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export interface ConversationInvite {
  id: string;
  conversationId: string;
  inviterId: string;
  inviteeId: string;
  token: string;
  status: 'pending' | 'accepted' | 'rejected' | 'expired';
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface MessageSearchResult {
  messages: Message[];
  total: number;
  page: number;
  limit: number;
}

export interface ConversationStats {
  totalMessages: number;
  totalParticipants: number;
  activeParticipants: number;
  messageFrequency: number;
  averageResponseTime: number;
  busiestHours: number[];
}

export interface MessageExport {
  messages: Message[];
  conversation: Conversation;
  exportedAt: Date;
  format: 'json' | 'csv' | 'pdf';
}