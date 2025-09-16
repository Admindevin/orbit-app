import { UserService } from '../../modules/v1/users/user.service';
import { userRepository } from '../../modules/v1/users/user.repository';
import { postRepository } from '../../modules/v1/posts/post.repository';
import { followerRepository } from '../../modules/v1/followers/follower.repository';
import { logger } from '../../logger/logger';

jest.mock('../../modules/v1/users/user.repository');
jest.mock('../../modules/v1/posts/post.repository');
jest.mock('../../modules/v1/followers/follower.repository');
jest.mock('../../logger/logger');

describe('UserService', () => {
  let userService: UserService;

  beforeEach(() => {
    userService = new UserService();
    jest.clearAllMocks();
  });

  describe('getUserProfile', () => {
    it('should return user profile successfully', async () => {
      const userId = 'user-123';
      const mockUser = {
        id: userId,
        email: 'test@example.com',
        firstName: 'Test',
        lastName: 'User',
        isActive: true
      };

      (userRepository.findById as jest.Mock).mockResolvedValue(mockUser);
      (postRepository.countByUserId as jest.Mock).mockResolvedValue(10);
      (followerRepository.countFollowers as jest.Mock).mockResolvedValue(100);
      (followerRepository.countFollowing as jest.Mock).mockResolvedValue(50);

      const result = await userService.getUserProfile(userId);

      expect(result.success).toBe(true);
      expect(result.data).toHaveProperty('user');
      expect(result.data).toHaveProperty('stats');
      expect(result.data.stats.postsCount).toBe(10);
    });

    it('should return error for non-existent user', async () => {
      const userId = 'non-existent-user';

      (userRepository.findById as jest.Mock).mockResolvedValue(null);

      const result = await userService.getUserProfile(userId);

      expect(result.success).toBe(false);
      expect(result.error).toBe('User not found');
    });
  });

  describe('updateUserProfile', () => {
    it('should update user profile successfully', async () => {
      const userId = 'user-123';
      const updateData = {
        firstName: 'Updated',
        lastName: 'Name',
        bio: 'New bio'
      };

      const mockUser = {
        id: userId,
        ...updateData,
        save: jest.fn().mockResolvedValue(true)
      };

      (userRepository.findById as jest.Mock).mockResolvedValue(mockUser);

      const result = await userService.updateUserProfile(userId, updateData);

      expect(result.success).toBe(true);
      expect(result.data.firstName).toBe(updateData.firstName);
      expect(mockUser.save).toHaveBeenCalled();
    });

    it('should validate profile data', async () => {
      const userId = 'user-123';
      const updateData = {
        website: 'invalid-url'
      };

      const result = await userService.updateUserProfile(userId, updateData);

      expect(result.success).toBe(false);
      expect(result.error).toContain('Validation failed');
    });
  });

  describe('searchUsers', () => {
    it('should search users successfully', async () => {
      const query = 'test';
      const page = 1;
      const limit = 10;

      const mockUsers = [
        { id: 'user-1', firstName: 'Test', lastName: 'User' },
        { id: 'user-2', firstName: 'Test', lastName: 'User2' }
      ];

      (userRepository.search as jest.Mock).mockResolvedValue({
        users: mockUsers,
        total: 2,
        page,
        limit
      });

      const result = await userService.searchUsers(query, page, limit);

      expect(result.success).toBe(true);
      expect(result.data.users).toHaveLength(2);
      expect(result.data.pagination.total).toBe(2);
    });

    it('should handle empty search results', async () => {
      const query = 'nonexistent';
      const page = 1;
      const limit = 10;

      (userRepository.search as jest.Mock).mockResolvedValue({
        users: [],
        total: 0,
        page,
        limit
      });

      const result = await userService.searchUsers(query, page, limit);

      expect(result.success).toBe(true);
      expect(result.data.users).toHaveLength(0);
    });
  });

  describe('deactivateUser', () => {
    it('should deactivate user successfully', async () => {
      const userId = 'user-123';

      (userRepository.deactivate as jest.Mock).mockResolvedValue(true);

      const result = await userService.deactivateUser(userId);

      expect(result.success).toBe(true);
      expect(userRepository.deactivate).toHaveBeenCalledWith(userId);
    });

    it('should handle deactivation errors', async () => {
      const userId = 'user-123';

      (userRepository.deactivate as jest.Mock).mockRejectedValue(
        new Error('Database error')
      );

      const result = await userService.deactivateUser(userId);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Failed to deactivate user');
    });
  });
});