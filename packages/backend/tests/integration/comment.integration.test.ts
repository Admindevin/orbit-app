import request from 'supertest';
import express from 'express';
import { createServer } from '../../server';
import { commentRepository } from '../../modules/v1/comments/comment.repository';
import { postRepository } from '../../modules/v1/posts/post.repository';
import { userRepository } from '../../modules/v1/users/user.repository';
import CryptoUtil from '../../utils/crypto.util';

jest.mock('../../modules/v1/comments/comment.repository');
jest.mock('../../modules/v1/posts/post.repository');
jest.mock('../../modules/v1/users/user.repository');
jest.mock('../../utils/crypto.util');

describe('Comment Integration Tests', () => {
  let app: express.Application;

  beforeAll(async () => {
    app = await createServer();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('POST /api/v1/posts/:postId/comments', () => {
    it('should create comment successfully', async () => {
      const userId = 'user-123';
      const postId = 'post-123';
      const commentData = {
        content: 'Test comment'
      };

      const mockUser = { id: userId, isActive: true };
      const mockPost = { id: postId, isPublished: true };
      const mockComment = { id: 'comment-123', ...commentData, userId, postId };

      (CryptoUtil.verifyToken as jest.Mock).mockReturnValue({ userId });
      (userRepository.findById as jest.Mock).mockResolvedValue(mockUser);
      (postRepository.findById as jest.Mock).mockResolvedValue(mockPost);
      (commentRepository.create as jest.Mock).mockResolvedValue(mockComment);

      const response = await request(app)
        .post(`/api/v1/posts/${postId}/comments`)
        .set('Authorization', 'Bearer valid_token')
        .send(commentData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.content).toBe(commentData.content);
    });

    it('should return error for invalid comment data', async () => {
      const userId = 'user-123';
      const postId = 'post-123';
      const commentData = {
        content: '' // Empty content
      };

      (CryptoUtil.verifyToken as jest.Mock).mockReturnValue({ userId });

      const response = await request(app)
        .post(`/api/v1/posts/${postId}/comments`)
        .set('Authorization', 'Bearer valid_token')
        .send(commentData)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('Validation failed');
    });
  });

  describe('GET /api/v1/posts/:postId/comments', () => {
    it('should get post comments successfully', async () => {
      const postId = 'post-123';
      const mockComments = [
        { id: 'comment-1', content: 'Comment 1', postId },
        { id: 'comment-2', content: 'Comment 2', postId }
      ];

      (postRepository.findById as jest.Mock).mockResolvedValue({ id: postId });
      (commentRepository.findByPostId as jest.Mock).mockResolvedValue({
        comments: mockComments,
        total: 2,
        page: 1,
        limit: 10
      });

      const response = await request(app)
        .get(`/api/v1/posts/${postId}/comments`)
        .query({ page: 1, limit: 10 })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.comments).toHaveLength(2);
    });

    it('should return empty comments for post with no comments', async () => {
      const postId = 'post-123';

      (postRepository.findById as jest.Mock).mockResolvedValue({ id: postId });
      (commentRepository.findByPostId as jest.Mock).mockResolvedValue({
        comments: [],
        total: 0,
        page: 1,
        limit: 10
      });

      const response = await request(app)
        .get(`/api/v1/posts/${postId}/comments`)
        .query({ page: 1, limit: 10 })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.comments).toHaveLength(0);
    });
  });

  describe('DELETE /api/v1/comments/:id', () => {
    it('should delete comment successfully', async () => {
      const userId = 'user-123';
      const commentId = 'comment-123';

      const mockComment = {
        id: commentId,
        userId,
        delete: jest.fn().mockResolvedValue(true)
      };

      (CryptoUtil.verifyToken as jest.Mock).mockReturnValue({ userId });
      (commentRepository.findById as jest.Mock).mockResolvedValue(mockComment);

      const response = await request(app)
        .delete(`/api/v1/comments/${commentId}`)
        .set('Authorization', 'Bearer valid_token')
        .expect(200);

      expect(response.body.success).toBe(true);
    });

    it('should return 403 for unauthorized deletion', async () => {
      const userId = 'user-123';
      const commentId = 'comment-123';

      const mockComment = {
        id: commentId,
        userId: 'different-user'
      };

      (CryptoUtil.verifyToken as jest.Mock).mockReturnValue({ userId });
      (commentRepository.findById as jest.Mock).mockResolvedValue(mockComment);

      const response = await request(app)
        .delete(`/api/v1/comments/${commentId}`)
        .set('Authorization', 'Bearer valid_token')
        .expect(403);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('Unauthorized');
    });
  });
});