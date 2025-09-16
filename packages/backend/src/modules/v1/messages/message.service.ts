import { IMessage, MessageType, MessageStatus } from './message.model';
import { MessageRepository, CreateMessageData, UpdateMessageData } from './message.repository';
import { createPubSubClient, PUBSUB_TOPICS } from '../../../../config/pubsub.config';
import { authRepository } from '../auth/auth.repository';
import { conversationRepository } from './conversation.repository';

const messageRepository = new MessageRepository();
const pubsub = createPubSubClient();

export interface MessageResponse extends IMessage {
  sender?: {
    id: string;
    username: string;
    firstName: string;
    lastName: string;
    avatar?: string;
  };
  replyToMessage?: {
    id: string;
    content: string;
    senderId: string;
  };
  mentionedUsers?: Array<{
    id: string;
    username: string;
    firstName: string;
    lastName: string;
    avatar?: string;
  }>;
}

export class MessageService {
  async createMessage(messageData: CreateMessageData): Promise<IMessage> {
    // Verify sender exists and is active
    const sender = await authRepository.findById(messageData.senderId);
    if (!sender || !sender.isActive) {
      throw new Error('Sender not found or inactive');
    }

    // Verify conversation exists and user is participant
    const conversation = await conversationRepository.findById(messageData.conversationId);
    if (!conversation) {
      throw new Error('Conversation not found');
    }

    const isParticipant = conversation.participants.includes(messageData.senderId);
    if (!isParticipant) {
      throw new Error('User is not a participant in this conversation');
    }

    // Verify replyTo message exists and is in same conversation
    if (messageData.replyTo) {
      const replyToMessage = await messageRepository.findById(messageData.replyTo);
      if (!replyToMessage || replyToMessage.conversationId !== messageData.conversationId) {
        throw new Error('Invalid reply message');
      }
    }

    const message = await messageRepository.createMessage(messageData);

    // Publish message created event
    await pubsub.topic(PUBSUB_TOPICS.MESSAGE_EVENTS).publishMessage({
      data: Buffer.from(JSON.stringify({
        type: 'MESSAGE_CREATED',
        messageId: message.id,
        conversationId: messageData.conversationId,
        senderId: messageData.senderId,
        timestamp: new Date().toISOString()
      })),
      attributes: {
        event_type: 'MESSAGE_CREATED',
        conversation_id: messageData.conversationId,
        sender_id: messageData.senderId
      }
    });

    return message;
  }

  async getMessageById(id: string): Promise<MessageResponse> {
    const message = await messageRepository.findById(id);
    if (!message) {
      throw new Error('Message not found');
    }

    return this.enrichMessageWithUsers(message);
  }

  async getMessagesByConversation(conversationId: string, page: number = 1, limit: number = 50): Promise<MessageResponse[]> {
    const messages = await messageRepository.findByConversationId(conversationId, page, limit);
    return this.enrichMessagesWithUsers(messages);
  }

  async updateMessage(id: string, userId: string, updateData: UpdateMessageData): Promise<IMessage> {
    const message = await messageRepository.findById(id);
    if (!message) {
      throw new Error('Message not found');
    }

    // Check ownership
    if (message.sender_id !== userId) {
      throw new Error('Not authorized to update this message');
    }

    // Only text messages can be edited
    if (updateData.content && message.type !== 'TEXT') {
      throw new Error('Only text messages can be edited');
    }

    const updatedMessage = await messageRepository.updateMessage(id, updateData);

    // Publish message updated event
    await pubsub.topic(PUBSUB_TOPICS.MESSAGE_EVENTS).publishMessage({
      data: Buffer.from(JSON.stringify({
        type: 'MESSAGE_UPDATED',
        messageId: id,
        conversationId: message.conversation_id,
        senderId: userId,
        timestamp: new Date().toISOString()
      })),
      attributes: {
        event_type: 'MESSAGE_UPDATED',
        conversation_id: message.conversation_id,
        sender_id: userId
      }
    });

    return updatedMessage;
  }

  async deleteMessage(id: string, userId: string): Promise<boolean> {
    const message = await messageRepository.findById(id);
    if (!message) {
      throw new Error('Message not found');
    }

    // Check ownership or admin role
    if (message.sender_id !== userId) {
      const user = await authRepository.findById(userId);
      if (user?.role !== 'admin') {
        throw new Error('Not authorized to delete this message');
      }
    }

    const deleted = await messageRepository.deleteMessage(id);

    if (deleted) {
      // Publish message deleted event
      await pubsub.topic(PUBSUB_TOPICS.MESSAGE_EVENTS).publishMessage({
        data: Buffer.from(JSON.stringify({
          type: 'MESSAGE_DELETED',
          messageId: id,
          conversationId: message.conversation_id,
          senderId: userId,
          timestamp: new Date().toISOString()
        })),
        attributes: {
          event_type: 'MESSAGE_DELETED',
          conversation_id: message.conversation_id,
          sender_id: userId
        }
      });
    }

    return deleted;
  }

  async markAsRead(conversationId: string, userId: string): Promise<number> {
    const count = await messageRepository.markAsRead(conversationId, userId);

    if (count > 0) {
      // Publish messages read event
      await pubsub.topic(PUBSUB_TOPICS.MESSAGE_EVENTS).publishMessage({
        data: Buffer.from(JSON.stringify({
          type: 'MESSAGES_READ',
          conversationId,
          userId,
          count,
          timestamp: new Date().toISOString()
        })),
        attributes: {
          event_type: 'MESSAGES_READ',
          conversation_id: conversationId,
          user_id: userId
        }
      });
    }

    return count;
  }

  async markAsDelivered(messageIds: string[]): Promise<number> {
    return messageRepository.markAsDelivered(messageIds);
  }

  async addReaction(messageId: string, userId: string, emoji: string): Promise<IMessage> {
    const message = await messageRepository.findById(messageId);
    if (!message) {
      throw new Error('Message not found');
    }

    // Verify user is participant in conversation
    const conversation = await conversationRepository.findById(message.conversation_id);
    if (!conversation || !conversation.participants.includes(userId)) {
      throw new Error('User is not a participant in this conversation');
    }

    const updatedMessage = await messageRepository.addReaction(messageId, userId, emoji);

    // Publish reaction added event
    await pubsub.topic(PUBSUB_TOPICS.MESSAGE_EVENTS).publishMessage({
      data: Buffer.from(JSON.stringify({
        type: 'REACTION_ADDED',
        messageId,
        conversationId: message.conversation_id,
        userId,
        emoji,
        timestamp: new Date().toISOString()
      })),
      attributes: {
        event_type: 'REACTION_ADDED',
        conversation_id: message.conversation_id,
        user_id: userId
      }
    });

    return updatedMessage;
  }

  async removeReaction(messageId: string, userId: string): Promise<IMessage> {
    const message = await messageRepository.findById(messageId);
    if (!message) {
      throw new Error('Message not found');
    }

    const updatedMessage = await messageRepository.removeReaction(messageId, userId);

    // Publish reaction removed event
    await pubsub.topic(PUBSUB_TOPICS.MESSAGE_EVENTS).publishMessage({
      data: Buffer.from(JSON.stringify({
        type: 'REACTION_REMOVED',
        messageId,
        conversationId: message.conversation_id,
        userId,
        timestamp: new Date().toISOString()
      })),
      attributes: {
        event_type: 'REACTION_REMOVED',
        conversation_id: message.conversation_id,
        user_id: userId
      }
    });

    return updatedMessage;
  }

  async getUnreadCount(conversationId: string, userId: string): Promise<number> {
    return messageRepository.getUnreadCount(conversationId, userId);
  }

  async searchMessages(conversationId: string, query: string, page: number = 1, limit: number = 20): Promise<MessageResponse[]> {
    const messages = await messageRepository.searchMessages(conversationId, query, page, limit);
    return this.enrichMessagesWithUsers(messages);
  }

  async getMessageStats(conversationId: string): Promise<{ total: number; byType: Record<string, number> }> {
    return messageRepository.getMessageStats(conversationId);
  }

  async sendTextMessage(conversationId: string, senderId: string, content: string): Promise<IMessage> {
    return this.createMessage({
      conversationId,
      senderId,
      type: 'TEXT',
      content
    });
  }

  async sendMediaMessage(conversationId: string, senderId: string, type: MessageType, media: any): Promise<IMessage> {
    return this.createMessage({
      conversationId,
      senderId,
      type,
      media
    });
  }

  async sendReplyMessage(conversationId: string, senderId: string, content: string, replyTo: string): Promise<IMessage> {
    return this.createMessage({
      conversationId,
      senderId,
      type: 'TEXT',
      content,
      replyTo
    });
  }

  private enrichMessageWithUsers(message: any): MessageResponse {
    return {
      ...message,
      sender: message.sender_id ? {
        id: message.sender_id,
        username: message.username,
        firstName: message.first_name,
        lastName: message.last_name,
        avatar: message.avatar
      } : undefined,
      replyToMessage: message.reply_to ? {
        id: message.reply_to,
        content: message.reply_content,
        senderId: message.reply_sender_id
      } : undefined
    };
  }

  private enrichMessagesWithUsers(messages: any[]): MessageResponse[] {
    return messages.map(message => this.enrichMessageWithUser(message));
  }

  private enrichMessageWithUser(message: any): MessageResponse {
    return {
      ...message,
      sender: {
        id: message.sender_id,
        username: message.username,
        firstName: message.first_name,
        lastName: message.last_name,
        avatar: message.avatar
      }
    };
  }

  async cleanupExpiredMessages(): Promise<number> {
    return messageRepository.cleanupExpiredMessages();
  }
}

export const messageService = new MessageService();