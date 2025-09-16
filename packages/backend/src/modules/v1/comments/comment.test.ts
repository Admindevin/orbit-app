import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';
import { CommentService } from './comment.service';
import { CommentRepository } from './comment.repository';
import { postRepository } from '../posts/post.repository';
import { authRepository } from '../auth/auth.repository';
import { IComment } from './comment.model';

// Mock dependencies
jest.mock('./comment.repository');
jest.mock('../posts/post.repository');
jest.mock('../auth/auth.repository');
jest.mock('../../../../config/pubsub.config');

const mockCommentRepository = new CommentRepository() as jest.Mocked<CommentRepository>;
const mockPostRepository = postRepository as jest.Mocked<typeof postRepository>;
const mockAuthRepository = authRepository as jest.Mocked<typeof authRepository>;
const commentService = new CommentService();

describe('CommentService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('createComment', () => {
    it('should create a comment successfully', async () => {
      const userId = 'user123';
      const postId = 'post123';
      const commentData = {
        postId,
        content: 'Test comment'
      };

      const mockUser = { id: userId, isActive: true } as any;
      const mockPost = { id: postId } as any;
      const mockComment = { id: 'comment123', ...commentData, userId } as IComment;

      mockAuthRepository.findById.mockResolvedValue(mockUser);
      mockPostRepository.findById.mockResolvedValue(mockPost);
      mockCommentRepository.createComment.mockResolvedValue(mockComment);

      const result = await commentService.createComment(userId, commentData);

      expect(result).toEqual(mockComment);
      expect(mockCommentRepository.createComment).toHaveBeenCalledWith({
        ...commentData,
        userId
      });
      expect(mockPostRepository.incrementStats).toHaveBeenCalledWith(postId, 'comments');
    });

    it('should throw error if user not found', async () => {
      mockAuthRepository.findById.mockResolvedValue(null);

      await expect(
        commentService.createComment('user123', { postId: 'post123', content: 'Test' })
      ).rejects.toThrow('User not found or inactive');
    });

    it('should throw error if post not found', async () => {
      mockAuthRepository.findById.mockResolvedValue({} as any);
      mockPostRepository.findById.mockResolvedValue(null);

      await expect(
        commentService.createComment('user123', { postId: 'post123', content: 'Test' })
      ).rejects.toThrow('Post not found');
    });
  });

  describe('getCommentById', () => {
    it('should get comment by id successfully', async () => {
      const commentId = 'comment123';
      const mockComment = {
        id: commentId,
        userId: 'user123',
        content: 'Test comment'
      } as IComment;

      const mockUser = {
        id: 'user123',
        username: 'testuser',
        firstName: 'Test',
        lastName: 'User'
      } as any;

      mockCommentRepository.findById.mockResolvedValue(mockComment);
      mockAuthRepository.findById.mockResolvedValue(mockUser);

      const result = await commentService.getCommentById(commentId);

      expect(result).toHaveProperty('user');
      expect(result.user?.username).toBe('testuser');
    });

    it('should throw error if comment not found', async () => {
      mockCommentRepository.findById.mockResolvedValue(null);

      await expect(commentService.getCommentById('invalid-id')).rejects.toThrow('Comment not found');
    });
  });

  describe('getCommentsByPostId', () => {
    it('should get comments by post id successfully', async () => {
      const postId = 'post123';
      const mockComments = [
        { id: 'comment1', userId: 'user1' },
        { id: 'comment2', userId: 'user2' }
      ] as IComment[];

      const mockUsers = [
        { id: 'user1', username: 'user1' },
        { id: 'user2', username: 'user2' }
      ] as any[];

      mockCommentRepository.findByPostId.mockResolvedValue(mockComments);
      mockAuthRepository.findById.mockImplementation((id: string) => 
        Promise.resolve(mockUsers.find(user => user.id === id) || null)
      );

      const result = await commentService.getCommentsByPostId(postId);

      expect(result).toHaveLength(2);
      expect(result[0]).toHaveProperty('user');
    });
  });

  describe('updateComment', () => {
    it('should update comment successfully', async () => {
      const commentId = 'comment123';
      const userId = 'user123';
      const updateData = { content: 'Updated content' };

      const mockComment = {
        id: commentId,
        userId,
        content: 'Original content',
        postId: 'post123'
      } as IComment;

      const updatedComment = {
        ...mockComment,
        ...updateData
      } as IComment;

      mockCommentRepository.findById.mockResolvedValue(mockComment);
      mockCommentRepository.updateComment.mockResolvedValue(updatedComment);

      const result = await commentService.updateComment(commentId, userId, updateData);

      expect(result).toEqual(updatedComment);
      expect(mockCommentRepository.updateComment).toHaveBeenCalledWith(commentId, updateData);
    });

    it('should throw error if not authorized', async () => {
      const mockComment = {
        id: 'comment123',
        userId: 'differentUser'
      } as IComment;

      mockCommentRepository.findById.mockResolvedValue(mockComment);

      await expect(
        commentService.updateComment('comment123', 'user123', { content: 'Updated' })
      ).rejects.toThrow('Not authorized to update this comment');
    });
  });

  describe('deleteComment', () => {
    it('should delete comment successfully', async () => {
      const commentId = 'comment123';
      const userId = 'user123';

      const mockComment = {
        id: commentId,
        userId,
        postId: 'post123'
      } as IComment;

      mockCommentRepository.findById.mockResolvedValue(mockComment);
      mockCommentRepository.deleteComment.mockResolvedValue();

      await commentService.deleteComment(commentId, userId);

      expect(mockCommentRepository.deleteComment).toHaveBeenCalledWith(commentId);
      expect(mockPostRepository.decrementStats).toHaveBeenCalledWith('post123', 'comments');
    });
  });

  describe('likeComment', () => {
    it('should like comment successfully', async () => {
      const commentId = 'comment123';
      const userId = 'user123';

      const mockComment = {
        id: commentId,
        stats: { likes: 0 }
      } as IComment;

      mockCommentRepository.findById.mockResolvedValue(mockComment);

      await commentService.likeComment(commentId, userId);

      expect(mockCommentRepository.incrementStats).toHaveBeenCalledWith(commentId, 'likes');
    });
  });
});