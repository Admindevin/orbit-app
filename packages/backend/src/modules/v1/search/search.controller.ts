import { Request, Response } from 'express';
import { searchService } from './search.service';
import { asyncHandler } from '../../../../utils/asyncHandler';
import { ApiResponse } from '../../../../utils/response.util';
import { validationResult } from 'express-validator';

export class SearchController {
  search = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new Error('Validation failed');
    }

    const { q } = req.query;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    
    if (!q || typeof q !== 'string') {
      throw new Error('Search query is required');
    }

    const filters = this.parseFilters(req.query);
    const options = this.parseOptions(req.query);

    const result = await searchService.search(q, page, limit, options);

    ApiResponse.success(res, 'Search completed successfully', result);
  });

  autocomplete = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { q } = req.query;
    const limit = parseInt(req.query.limit as string) || 10;
    const types = req.query.types ? (req.query.types as string).split(',') as ('user' | 'hashtag')[] : ['user', 'hashtag'];
    
    if (!q || typeof q !== 'string') {
      throw new Error('Query is required');
    }

    const results = await searchService.autocomplete(q, limit, types);

    ApiResponse.success(res, 'Autocomplete results retrieved', { results });
  });

  searchPosts = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { q } = req.query;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    
    if (!q || typeof q !== 'string') {
      throw new Error('Search query is required');
    }

    const filters = this.parsePostFilters(req.query);
    const result = await searchService.searchPosts(q, page, limit, filters);

    ApiResponse.success(res, 'Posts search completed', result);
  });

  searchUsers = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { q } = req.query;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    
    if (!q || typeof q !== 'string') {
      throw new Error('Search query is required');
    }

    const filters = this.parseUserFilters(req.query);
    const result = await searchService.searchUsers(q, page, limit, filters);

    ApiResponse.success(res, 'Users search completed', result);
  });

  searchHashtags = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { q } = req.query;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    
    if (!q || typeof q !== 'string') {
      throw new Error('Search query is required');
    }

    const result = await searchService.searchHashtags(q, page, limit);

    ApiResponse.success(res, 'Hashtags search completed', result);
  });

  getSuggestions = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { q } = req.query;
    const limit = parseInt(req.query.limit as string) || 5;
    
    if (!q || typeof q !== 'string') {
      throw new Error('Query is required');
    }

    const suggestions = await searchService.getSearchSuggestions(q, limit);

    ApiResponse.success(res, 'Search suggestions retrieved', { suggestions });
  });

  getTrending = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const limit = parseInt(req.query.limit as string) || 10;
    
    const trending = await searchService.getTrendingSearches(limit);

    ApiResponse.success(res, 'Trending searches retrieved', { trending });
  });

  getHistory = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = req.user?.userId;
    const limit = parseInt(req.query.limit as string) || 20;
    
    if (!userId) {
      throw new Error('User ID not found');
    }

    const history = await searchService.getSearchHistory(userId, limit);

    ApiResponse.success(res, 'Search history retrieved', { history });
  });

  clearHistory = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = req.user?.userId;
    
    if (!userId) {
      throw new Error('User ID not found');
    }

    await searchService.clearSearchHistory(userId);

    ApiResponse.success(res, 'Search history cleared');
  });

  private parseFilters(query: any): any {
    const filters: any = {};

    if (query.type) {
      filters.type = (query.type as string).split(',');
    }

    if (query.userId) {
      filters.userId = query.userId;
    }

    if (query.hashtag) {
      filters.hashtag = query.hashtag;
    }

    if (query.minLikes) {
      filters.minLikes = parseInt(query.minLikes);
    }

    if (query.fromDate || query.toDate) {
      filters.dateRange = {
        from: query.fromDate ? new Date(query.fromDate) : undefined,
        to: query.toDate ? new Date(query.toDate) : undefined
      };
    }

    return filters;
  }

  private parseOptions(query: any): any {
    const options: any = {};

    if (query.sort) {
      const [field, order] = (query.sort as string).split(':');
      options.sort = { field, order: order || 'desc' };
    }

    if (query.boost) {
      try {
        options.boost = JSON.parse(query.boost);
      } catch (error) {
        // Invalid JSON, ignore
      }
    }

    options.filters = this.parseFilters(query);

    return options;
  }

  private parsePostFilters(query: any): any {
    const filters: any = {};

    if (query.userId) {
      filters.userId = query.userId;
    }

    if (query.hashtag) {
      filters.hashtag = query.hashtag;
    }

    if (query.minLikes) {
      filters.minLikes = parseInt(query.minLikes);
    }

    if (query.fromDate || query.toDate) {
      filters.dateRange = {
        from: query.fromDate ? new Date(query.fromDate) : undefined,
        to: query.toDate ? new Date(query.toDate) : undefined
      };
    }

    return filters;
  }

  private parseUserFilters(query: any): any {
    const filters: any = {};

    if (query.minFollowers) {
      filters.minFollowers = parseInt(query.minFollowers);
    }

    return filters;
  }
}

export const searchController = new SearchController();