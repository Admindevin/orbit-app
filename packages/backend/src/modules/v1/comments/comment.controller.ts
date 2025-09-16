import { Request, Response } from 'express';
import { commentService } from './comment.service';
import { asyncHandler } from '../../../../utils/asyncHandler';
import { ApiResponse } from '../../../../utils/response.util';
import { validationResult } from 'express-validator';

export class CommentController {
  createComment = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new Error('Validation failed');
    }

    const userId = req.user?.userId;
    if (!userId) {
      throw new Error('User ID not found');
    }

    const { postId, parentCommentId, content, media, mentions } = req.body;
    
    const comment = await commentService.createComment(userId, {
      postId,
      parentCommentId,
      content,
      media,
      mentions
    });

    ApiResponse.success(res, 'Comment created successfully', { comment }, 201);
  });

  getComment = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    
    const comment = await commentService.getCommentById(id);
    ApiResponse.success(res, 'Comment retrieved successfully', { comment });
  });

  getCommentsByPost = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { postId } = req.params;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 50;
    
    const comments = await commentService.getCommentsByPostId(postId, page, limit);
    ApiResponse.success(res, 'Comments retrieved successfully', { comments });
  });

  getCommentReplies = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    
    const replies = await commentService.getCommentReplies(id, page, limit);
    ApiResponse.success(res, 'Comment replies retrieved successfully', { replies });
  });

  getCommentWithReplies = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    
    const result = await commentService.getCommentWithReplies(id);
    ApiResponse.success(res, 'Comment with replies retrieved successfully', result);
  });

  updateComment = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new Error('Validation failed');
    }

    const userId = req.user?.userId;
    const { id } = req.params;
    
    if (!userId) {
      throw new Error('User ID not found');
    }

    const { content, media, mentions } = req.body;
    
    const comment = await commentService.updateComment(id, userId, {
      content,
      media,
      mentions
    });

    ApiResponse.success(res, 'Comment updated successfully', { comment });
  });

  deleteComment = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = req.user?.userId;
    const { id } = req.params;
    
    if (!userId) {
      throw new Error('User ID not found');
    }

    await commentService.deleteComment(id, userId);
    ApiResponse.success(res, 'Comment deleted successfully');
  });

  likeComment = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = req.user?.userId;
    const { id } = req.params;
    
    if (!userId) {
      throw new Error('User ID not found');
    }

    await commentService.likeComment(id, userId);
    ApiResponse.success(res, 'Comment liked successfully');
  });

  unlikeComment = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = req.user?.userId;
    const { id } = req.params;
    
    if (!userId) {
      throw new Error('User ID not found');
    }

    await commentService.unlikeComment(id, userId);
    ApiResponse.success(res, 'Comment unliked successfully');
  });

  getUserComments = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { userId } = req.params;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    
    const comments = await commentService.getUserComments(userId, page, limit);
    ApiResponse.success(res, 'User comments retrieved successfully', { comments });
  });

  getCommentCount = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { postId } = req.params;
    
    const count = await commentService.getCommentCount(postId);
    ApiResponse.success(res, 'Comment count retrieved successfully', { count });
  });
}

export const commentController = new CommentController();