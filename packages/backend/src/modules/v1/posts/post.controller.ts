import { Request, Response } from 'express';
import { postService } from './post.service';
import { asyncHandler } from '../../../../utils/asyncHandler';
import { ApiResponse } from '../../../../utils/response.util';
import { validationResult } from 'express-validator';

export class PostController {
  createPost = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new Error('Validation failed');
    }

    const userId = req.user?.userId;
    if (!userId) {
      throw new Error('User ID not found');
    }

    const { content, media, hashtags, mentions, location, privacy } = req.body;
    
    const post = await postService.createPost(userId, {
      content,
      media,
      hashtags,
      mentions,
      location,
      privacy
    });

    ApiResponse.success(res, 'Post created successfully', { post }, 201);
  });

  getPost = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    
    const post = await postService.getPostById(id);
    ApiResponse.success(res, 'Post retrieved successfully', { post });
  });

  updatePost = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new Error('Validation failed');
    }

    const userId = req.user?.userId;
    const { id } = req.params;
    
    if (!userId) {
      throw new Error('User ID not found');
    }

    const { content, media, hashtags, mentions, location, privacy } = req.body;
    
    const post = await postService.updatePost(id, userId, {
      content,
      media,
      hashtags,
      mentions,
      location,
      privacy
    });

    ApiResponse.success(res, 'Post updated successfully', { post });
  });

  deletePost = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = req.user?.userId;
    const { id } = req.params;
    
    if (!userId) {
      throw new Error('User ID not found');
    }

    await postService.deletePost(id, userId);
    ApiResponse.success(res, 'Post deleted successfully');
  });

  getUserPosts = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { userId } = req.params;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    
    const posts = await postService.getUserPosts(userId, page, limit);
    ApiResponse.success(res, 'User posts retrieved successfully', { posts });
  });

  getFeedPosts = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = req.user?.userId;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    
    if (!userId) {
      throw new Error('User ID not found');
    }

    const posts = await postService.getFeedPosts(userId, page, limit);
    ApiResponse.success(res, 'Feed posts retrieved successfully', { posts });
  });

  searchPosts = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { q } = req.query;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    
    if (!q || typeof q !== 'string') {
      throw new Error('Search query is required');
    }

    const posts = await postService.searchPosts(q, page, limit);
    ApiResponse.success(res, 'Search results retrieved successfully', { posts });
  });

  getPopularPosts = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const limit = parseInt(req.query.limit as string) || 10;
    
    const posts = await postService.getPopularPosts(limit);
    ApiResponse.success(res, 'Popular posts retrieved successfully', { posts });
  });

  getPostsByHashtag = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { hashtag } = req.params;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    
    const posts = await postService.getPostsByHashtag(hashtag, page, limit);
    ApiResponse.success(res, 'Hashtag posts retrieved successfully', { posts });
  });

  generateMediaUploadUrl = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = req.user?.userId;
    const { fileType } = req.body;
    
    if (!userId) {
      throw new Error('User ID not found');
    }

    if (!fileType) {
      throw new Error('File type is required');
    }

    const uploadUrl = await postService.generateMediaUploadUrl(userId, fileType);
    ApiResponse.success(res, 'Upload URL generated successfully', { uploadUrl });
  });

  likePost = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = req.user?.userId;
    const { id } = req.params;
    
    if (!userId) {
      throw new Error('User ID not found');
    }

    await postService.likePost(id, userId);
    ApiResponse.success(res, 'Post liked successfully');
  });

  unlikePost = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = req.user?.userId;
    const { id } = req.params;
    
    if (!userId) {
      throw new Error('User ID not found');
    }

    await postService.unlikePost(id, userId);
    ApiResponse.success(res, 'Post unliked successfully');
  });

  sharePost = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = req.user?.userId;
    const { id } = req.params;
    
    if (!userId) {
      throw new Error('User ID not found');
    }

    await postService.sharePost(id, userId);
    ApiResponse.success(res, 'Post shared successfully');
  });

  bookmarkPost = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = req.user?.userId;
    const { id } = req.params;
    
    if (!userId) {
      throw new Error('User ID not found');
    }

    await postService.bookmarkPost(id, userId);
    ApiResponse.success(res, 'Post bookmarked successfully');
  });
}

export const postController = new PostController();