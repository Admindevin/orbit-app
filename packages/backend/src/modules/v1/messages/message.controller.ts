import { Request, Response } from 'express';
import { messageService } from './message.service';
import { asyncHandler } from '../../../../utils/asyncHandler';
import { ApiResponse } from '../../../../utils/response.util';
import { validationResult } from 'express-validator';

export class MessageController {
  createMessage = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new Error('Validation failed');
    }

    const senderId = req.user?.userId;
    const { conversationId, type, content, media, replyTo, mentions, expiresAt } = req.body;
    
    if (!senderId) {
      throw new Error('User ID not found');
    }

    const message = await messageService.createMessage({
      conversationId,
      senderId,
      type,
      content,
      media,
      replyTo,
      mentions,
      expiresAt
    });

    ApiResponse.success(res, 'Message sent successfully', { message }, 201);
  });

  getMessage = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    
    const message = await messageService.getMessageById(id);
    ApiResponse.success(res, 'Message retrieved successfully', { message });
  });

  getMessages = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { conversationId } = req.params;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 50;
    
    const messages = await messageService.getMessagesByConversation(conversationId, page, limit);
    ApiResponse.success(res, 'Messages retrieved successfully', { messages });
  });

  updateMessage = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new Error('Validation failed');
    }

    const userId = req.user?.userId;
    const { id } = req.params;
    const { content } = req.body;
    
    if (!userId) {
      throw new Error('User ID not found');
    }

    const message = await messageService.updateMessage(id, userId, { content });
    ApiResponse.success(res, 'Message updated successfully', { message });
  });

  deleteMessage = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = req.user?.userId;
    const { id } = req.params;
    
    if (!userId) {
      throw new Error('User ID not found');
    }

    const deleted = await messageService.deleteMessage(id, userId);
    ApiResponse.success(res, 'Message deleted successfully', { deleted });
  });

  markAsRead = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = req.user?.userId;
    const { conversationId } = req.params;
    
    if (!userId) {
      throw new Error('User ID not found');
    }

    const count = await messageService.markAsRead(conversationId, userId);
    ApiResponse.success(res, 'Messages marked as read', { count });
  });

  addReaction = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = req.user?.userId;
    const { id } = req.params;
    const { emoji } = req.body;
    
    if (!userId) {
      throw new Error('User ID not found');
    }

    if (!emoji) {
      throw new Error('Emoji is required');
    }

    const message = await messageService.addReaction(id, userId, emoji);
    ApiResponse.success(res, 'Reaction added successfully', { message });
  });

  removeReaction = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = req.user?.userId;
    const { id } = req.params;
    
    if (!userId) {
      throw new Error('User ID not found');
    }

    const message = await messageService.removeReaction(id, userId);
    ApiResponse.success(res, 'Reaction removed successfully', { message });
  });

  getUnreadCount = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = req.user?.userId;
    const { conversationId } = req.params;
    
    if (!userId) {
      throw new Error('User ID not found');
    }

    const count = await messageService.getUnreadCount(conversationId, userId);
    ApiResponse.success(res, 'Unread count retrieved', { count });
  });

  searchMessages = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { conversationId } = req.params;
    const { q } = req.query;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    
    if (!q || typeof q !== 'string') {
      throw new Error('Search query is required');
    }

    const messages = await messageService.searchMessages(conversationId, q, page, limit);
    ApiResponse.success(res, 'Search results retrieved', { messages });
  });

  getStats = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { conversationId } = req.params;
    
    const stats = await messageService.getMessageStats(conversationId);
    ApiResponse.success(res, 'Message stats retrieved', { stats });
  });

  sendTextMessage = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new Error('Validation failed');
    }

    const senderId = req.user?.userId;
    const { conversationId, content } = req.body;
    
    if (!senderId) {
      throw new Error('User ID not found');
    }

    const message = await messageService.sendTextMessage(conversationId, senderId, content);
    ApiResponse.success(res, 'Text message sent successfully', { message }, 201);
  });

  sendMediaMessage = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new Error('Validation failed');
    }

    const senderId = req.user?.userId;
    const { conversationId, type, media } = req.body;
    
    if (!senderId) {
      throw new Error('User ID not found');
    }

    const message = await messageService.sendMediaMessage(conversationId, senderId, type, media);
    ApiResponse.success(res, 'Media message sent successfully', { message }, 201);
  });

  sendReplyMessage = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new Error('Validation failed');
    }

    const senderId = req.user?.userId;
    const { conversationId, content, replyTo } = req.body;
    
    if (!senderId) {
      throw new Error('User ID not found');
    }

    const message = await messageService.sendReplyMessage(conversationId, senderId, content, replyTo);
    ApiResponse.success(res, 'Reply message sent successfully', { message }, 201);
  });
}

export const messageController = new MessageController();