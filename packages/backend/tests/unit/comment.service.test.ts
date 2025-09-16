import { CommentService } from '../../modules/v1/comments/comment.service';
import { commentRepository } from '../../modules/v1/comments/comment.repository';
import { postRepository } from '../../modules/v1/posts/post.repository';
import { userRepository } from '../../modules/v1/users/user.repository';
import { logger } from '../../logger/logger';
import { eventProducer } from '../../queues/event.producer';

jest.mock('../../modules/v1/comments/comment.repository');
jest.mock('../../modules/v1/posts/post.repository');
jest.mock('../../modules/v1/users/user.repository');
jest.mock('../../logger/logger');
jest.mock('../../queues/event.producer');

describe('CommentService', () => {
  let commentService: CommentService;

  beforeEach(() => {
    commentService = new CommentService();
    jest.clearAllMocks();
  });

  describe('createComment', () => {
    it('should create comment successfully', async () => {
      const userId = 'user-123';
      const postId = 'post-123';
      const commentData = {
        content: 'Test comment'
      };

      const mockUser = { id: userId, isActive: true };
      const mockPost = { id: postId, isPublished: true };
      const mockComment = {
        id: 'comment-123',
        ...commentData,
        userId,
        postId,
        save: jest.fn().mockResolvedValue(true)
      };

      (userRepository.findById as jest.Mock).mockResolvedValue(mockUser);
      (postRepository.findById as jest.Mock).mockResolvedValue(mockPost);
      (commentRepository.create as jest.Mock).mockResolvedValue(mockComment);

      const result = await commentService.createComment(userId, postId, commentData);

      expect(result.success).toBe(true);
      expect(result.data.content).toBe(commentData.content);
      expect(eventProducer.produceContentEvent).toHaveBeenCalled();
    });

    it('should validate comment content', async () => {
      const userId = 'user-123';
      const postId = 'post-123';
      const commentData = {
        content: '' // Empty content
      };

      const result = await commentService.createComment(userId, postId, commentData);

      expect(result.success).toBe(false);
      expect(result.error).toContain('Validation failed');
    });

    it('should return error for unpublished post', async () => {
      const userId = 'user-123';
      const postId = 'post-123';
      const commentData = {
        content: 'Test comment'
      };

      (userRepository.findById as jest.Mock).mockResolvedValue({ id: userId, isActive: true });
      (postRepository.findById as jest.Mock).mockResolvedValue({
        id: postId,
        isPublished: false
      });

      const result = await commentService.createComment(userId, postId, commentData);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Post not found');
    });
  });

  describe('getPostComments', () => {
    it('should get post comments successfully', async () => {
      const postId = 'post-123';
      const page = 1;
      const limit = 10;

      const mockComments = [
        { id: 'comment-1', content: 'Comment 1', postId },
        { id: 'comment-2', content: 'Comment 2', postId }
      ];

      (commentRepository.findByPostId as jest.Mock).mockResolvedValue({
        comments: mockComments,
        total: 2,
        page,
        limit
      });

      const result = await commentService.getPostComments(postId, page, limit);

      expect(result.success).toBe(true);
      expect(result.data.comments).toHaveLength(2);
      expect(result.data.pagination.total).toBe(2);
    });

    it('should handle empty comments', async () => {
      const postId = 'post-123';
      const page = 1;
      const limit = 10;

      (commentRepository.findByPostId as jest.Mock).mockResolvedValue({
        comments: [],
        total: 0,
        page,
        limit
      });

      const result = await commentService.getPostComments(postId, page, limit);

      expect(result.success).toBe(true);
      expect(result.data.comments).toHaveLength(0);
    });
  });

  describe('deleteComment', () => {
    it('should delete comment successfully', async () => {
      const userId = 'user-123';
      const commentId = 'comment-123';

      const mockComment = {
        id: commentId,
        userId,
        delete: jest.fn().mockResolvedValue(true)
      };

      (commentRepository.findById as jest.Mock).mockResolvedValue(mockComment);

      const result = await commentService.deleteComment(userId, commentId);

      expect(result.success).toBe(true);
      expect(mockComment.delete).toHaveBeenCalled();
    });

    it('should return error for unauthorized deletion', async () => {
      const userId = 'user-123';
      const commentId = 'comment-123';

      const mockComment = {
        id: commentId,
        userId: 'different-user'
      };

      (commentRepository.findById as jest.Mock).mockResolvedValue(mockComment);

      const result = await commentService.deleteComment(userId, commentId);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Unauthorized');
    });
  });
});