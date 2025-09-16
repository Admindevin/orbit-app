import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';
import { MessageService } from './message.service';
import { MessageRepository } from './message.repository';
import { authRepository } from '../auth/auth.repository';
import { conversationRepository } from './conversation.repository';
import { MessageType } from './message.model';

// Mock dependencies
jest.mock('./message.repository');
jest.mock('../auth/auth.repository');
jest.mock('./conversation.repository');
jest.mock('../../../../config/pubsub.config');

const mockMessageRepository = new MessageRepository() as jest.Mocked<MessageRepository>;
const mockAuthRepository = authRepository as jest.Mocked<typeof authRepository>;
const mockConversationRepository = conversationRepository as jest.Mocked<typeof conversationRepository>;
const messageService = new MessageService();

describe('MessageService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('createMessage', () => {
    it('should create a message successfully', async () => {
      const messageData = {
        conversationId: 'conv123',
        senderId: 'user123',
        type: 'TEXT' as MessageType,
        content: 'Hello world'
      };

      const mockUser = { id: 'user123', isActive: true } as any;
      const mockConversation = { id: 'conv123', participants: ['user123'] } as any;
      const mockMessage = { id: 'msg123', ...messageData } as any;

      mockAuthRepository.findById.mockResolvedValue(mockUser);
      mockConversationRepository.findById.mockResolvedValue(mockConversation);
      mockMessageRepository.createMessage.mockResolvedValue(mockMessage);

      const result = await messageService.createMessage(messageData);

      expect(result).toEqual(mockMessage);
      expect(mockMessageRepository.createMessage).toHaveBeenCalledWith(messageData);
    });

    it('should throw error if sender not found', async () => {
      mockAuthRepository.findById.mockResolvedValue(null);

      await expect(
        messageService.createMessage({
          conversationId: 'conv123',
          senderId: 'user123',
          type: 'TEXT',
          content: 'Hello'
        })
      ).rejects.toThrow('Sender not found or inactive');
    });
  });

  describe('getMessagesByConversation', () => {
    it('should retrieve messages by conversation', async () => {
      const conversationId = 'conv123';
      const mockMessages = [
        { id: 'msg1', conversation_id: conversationId },
        { id: 'msg2', conversation_id: conversationId }
      ] as any[];

      mockMessageRepository.findByConversationId.mockResolvedValue(mockMessages);

      const result = await messageService.getMessagesByConversation(conversationId);

      expect(result).toHaveLength(2);
      expect(mockMessageRepository.findByConversationId).toHaveBeenCalledWith(conversationId, 1, 50);
    });
  });

  describe('updateMessage', () => {
    it('should update message successfully', async () => {
      const messageId = 'msg123';
      const userId = 'user123';
      const updateData = { content: 'Updated content' };

      const mockMessage = {
        id: messageId,
        sender_id: userId,
        type: 'TEXT',
        conversation_id: 'conv123'
      } as any;

      const updatedMessage = {
        ...mockMessage,
        ...updateData
      } as any;

      mockMessageRepository.findById.mockResolvedValue(mockMessage);
      mockMessageRepository.updateMessage.mockResolvedValue(updatedMessage);

      const result = await messageService.updateMessage(messageId, userId, updateData);

      expect(result).toEqual(updatedMessage);
      expect(mockMessageRepository.updateMessage).toHaveBeenCalledWith(messageId, updateData);
    });

    it('should throw error if not authorized', async () => {
      const mockMessage = {
        id: 'msg123',
        sender_id: 'differentUser'
      } as any;

      mockMessageRepository.findById.mockResolvedValue(mockMessage);

      await expect(
        messageService.updateMessage('msg123', 'user123', { content: 'Updated' })
      ).rejects.toThrow('Not authorized to update this message');
    });
  });

  describe('markAsRead', () => {
    it('should mark messages as read', async () => {
      const conversationId = 'conv123';
      const userId = 'user123';

      mockMessageRepository.markAsRead.mockResolvedValue(5);

      const result = await messageService.markAsRead(conversationId, userId);

      expect(result).toBe(5);
      expect(mockMessageRepository.markAsRead).toHaveBeenCalledWith(conversationId, userId);
    });
  });

  describe('addReaction', () => {
    it('should add reaction to message', async () => {
      const messageId = 'msg123';
      const userId = 'user123';
      const emoji = '👍';

      const mockMessage = {
        id: messageId,
        conversation_id: 'conv123'
      } as any;

      const mockConversation = {
        id: 'conv123',
        participants: ['user123']
      } as any;

      const updatedMessage = {
        ...mockMessage,
        reactions: { [userId]: emoji }
      } as any;

      mockMessageRepository.findById.mockResolvedValue(mockMessage);
      mockConversationRepository.findById.mockResolvedValue(mockConversation);
      mockMessageRepository.addReaction.mockResolvedValue(updatedMessage);

      const result = await messageService.addReaction(messageId, userId, emoji);

      expect(result).toEqual(updatedMessage);
      expect(mockMessageRepository.addReaction).toHaveBeenCalledWith(messageId, userId, emoji);
    });
  });

  describe('getUnreadCount', () => {
    it('should return unread message count', async () => {
      const conversationId = 'conv123';
      const userId = 'user123';

      mockMessageRepository.getUnreadCount.mockResolvedValue(3);

      const result = await messageService.getUnreadCount(conversationId, userId);

      expect(result).toBe(3);
      expect(mockMessageRepository.getUnreadCount).toHaveBeenCalledWith(conversationId, userId);
    });
  });

  describe('sendTextMessage', () => {
    it('should send text message', async () => {
      const conversationId = 'conv123';
      const senderId = 'user123';
      const content = 'Hello world';

      const mockUser = { id: senderId, isActive: true } as any;
      const mockConversation = { id: conversationId, participants: [senderId] } as any;
      const mockMessage = { id: 'msg123', content } as any;

      mockAuthRepository.findById.mockResolvedValue(mockUser);
      mockConversationRepository.findById.mockResolvedValue(mockConversation);
      mockMessageRepository.createMessage.mockResolvedValue(mockMessage);

      const result = await messageService.sendTextMessage(conversationId, senderId, content);

      expect(result).toEqual(mockMessage);
      expect(mockMessageRepository.createMessage).toHaveBeenCalledWith({
        conversationId,
        senderId,
        type: 'TEXT',
        content
      });
    });
  });
});