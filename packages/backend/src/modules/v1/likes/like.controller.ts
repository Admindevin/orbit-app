import { Request, Response } from 'express';
import { likeService } from './like.service';
import { asyncHandler } from '../../../../utils/asyncHandler';
import { ApiResponse } from '../../../../utils/response.util';
import { validationResult } from 'express-validator';

export class LikeController {
  likePost = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = req.user?.userId;
    const { postId } = req.params;
    
    if (!userId) {
      throw new Error('User ID not found');
    }

    const like = await likeService.likePost(userId, postId);
    ApiResponse.success(res, 'Post liked successfully', { like });
  });

  unlikePost = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = req.user?.userId;
    const { postId } = req.params;
    
    if (!userId) {
      throw new Error('User ID not found');
    }

    const deleted = await likeService.unlikePost(userId, postId);
    ApiResponse.success(res, 'Post unliked successfully', { deleted });
  });

  likeComment = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = req.user?.userId;
    const { commentId } = req.params;
    
    if (!userId) {
      throw new Error('User ID not found');
    }

    const like = await likeService.likeComment(userId, commentId);
    ApiResponse.success(res, 'Comment liked successfully', { like });
  });

  unlikeComment = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = req.user?.userId;
    const { commentId } = req.params;
    
    if (!userId) {
      throw new Error('User ID not found');
    }

    const deleted = await likeService.unlikeComment(userId, commentId);
    ApiResponse.success(res, 'Comment unliked successfully', { deleted });
  });

  hasLikedPost = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = req.user?.userId;
    const { postId } = req.params;
    
    if (!userId) {
      throw new Error('User ID not found');
    }

    const hasLiked = await likeService.hasLikedPost(userId, postId);
    ApiResponse.success(res, 'Like status retrieved', { hasLiked });
  });

  hasLikedComment = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = req.user?.userId;
    const { commentId } = req.params;
    
    if (!userId) {
      throw new Error('User ID not found');
    }

    const hasLiked = await likeService.hasLikedComment(userId, commentId);
    ApiResponse.success(res, 'Like status retrieved', { hasLiked });
  });

  getPostLikesCount = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { postId } = req.params;
    
    const count = await likeService.getPostLikesCount(postId);
    ApiResponse.success(res, 'Post likes count retrieved', { count });
  });

  getCommentLikesCount = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { commentId } = req.params;
    
    const count = await likeService.getCommentLikesCount(commentId);
    ApiResponse.success(res, 'Comment likes count retrieved', { count });
  });

  getPostLikers = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { postId } = req.params;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    
    const likers = await likeService.getPostLikers(postId, page, limit);
    ApiResponse.success(res, 'Post likers retrieved', { likers });
  });

  getCommentLikers = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { commentId } = req.params;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    
    const likers = await likeService.getCommentLikers(commentId, page, limit);
    ApiResponse.success(res, 'Comment likers retrieved', { likers });
  });

  getUserLikedPosts = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { userId } = req.params;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    
    const posts = await likeService.getUserLikedPosts(userId, page, limit);
    ApiResponse.success(res, 'User liked posts retrieved', { posts });
  });

  getUserLikedComments = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { userId } = req.params;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    
    const comments = await likeService.getUserLikedComments(userId, page, limit);
    ApiResponse.success(res, 'User liked comments retrieved', { comments });
  });

  getRecentLikes = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = req.user?.userId;
    const limit = parseInt(req.query.limit as string) || 10;
    
    if (!userId) {
      throw new Error('User ID not found');
    }

    const likes = await likeService.getRecentLikes(userId, limit);
    ApiResponse.success(res, 'Recent likes retrieved', { likes });
  });

  togglePostLike = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = req.user?.userId;
    const { postId } = req.params;
    
    if (!userId) {
      throw new Error('User ID not found');
    }

    const result = await likeService.togglePostLike(userId, postId);
    ApiResponse.success(res, result.liked ? 'Post liked' : 'Post unliked', result);
  });

  toggleCommentLike = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = req.user?.userId;
    const { commentId } = req.params;
    
    if (!userId) {
      throw new Error('User ID not found');
    }

    const result = await likeService.toggleCommentLike(userId, commentId);
    ApiResponse.success(res, result.liked ? 'Comment liked' : 'Comment unliked', result);
  });

  bulkHasLikedPosts = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = req.user?.userId;
    const { postIds } = req.body;
    
    if (!userId) {
      throw new Error('User ID not found');
    }

    if (!Array.isArray(postIds)) {
      throw new Error('postIds must be an array');
    }

    const likedMap = await likeService.bulkHasLikedPosts(userId, postIds);
    ApiResponse.success(res, 'Bulk like status retrieved', { likedMap });
  });

  bulkHasLikedComments = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = req.user?.userId;
    const { commentIds } = req.body;
    
    if (!userId) {
      throw new Error('User ID not found');
    }

    if (!Array.isArray(commentIds)) {
      throw new Error('commentIds must be an array');
    }

    const likedMap = await likeService.bulkHasLikedComments(userId, commentIds);
    ApiResponse.success(res, 'Bulk like status retrieved', { likedMap });
  });
}

export const likeController = new LikeController();