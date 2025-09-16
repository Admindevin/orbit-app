import { Router } from 'express';
import { likeController } from './like.controller';
import { 
  postIdValidator, 
  commentIdValidator, 
  userIdValidator,
  bulkPostIdsValidator,
  bulkCommentIdsValidator,
  paginationValidator
} from './like.validator';
import { authenticate } from '../../../../middlewares/auth.middleware';
import { validate } from '../../../../middlewares/validation.middleware';

const router = Router();

// Public routes
router.get('/post/:postId/count', validate(postIdValidator), likeController.getPostLikesCount);
router.get('/comment/:commentId/count', validate(commentIdValidator), likeController.getCommentLikesCount);
router.get('/post/:postId/likers', validate([postIdValidator, ...paginationValidator]), likeController.getPostLikers);
router.get('/comment/:commentId/likers', validate([commentIdValidator, ...paginationValidator]), likeController.getCommentLikers);
router.get('/user/:userId/posts', validate([userIdValidator, ...paginationValidator]), likeController.getUserLikedPosts);
router.get('/user/:userId/comments', validate([userIdValidator, ...paginationValidator]), likeController.getUserLikedComments);

// Protected routes
router.use(authenticate);
router.post('/post/:postId/like', validate(postIdValidator), likeController.likePost);
router.post('/post/:postId/unlike', validate(postIdValidator), likeController.unlikePost);
router.post('/comment/:commentId/like', validate(commentIdValidator), likeController.likeComment);
router.post('/comment/:commentId/unlike', validate(commentIdValidator), likeController.unlikeComment);
router.get('/post/:postId/has-liked', validate(postIdValidator), likeController.hasLikedPost);
router.get('/comment/:commentId/has-liked', validate(commentIdValidator), likeController.hasLikedComment);
router.get('/recent-likes', likeController.getRecentLikes);
router.post('/post/:postId/toggle', validate(postIdValidator), likeController.togglePostLike);
router.post('/comment/:commentId/toggle', validate(commentIdValidator), likeController.toggleCommentLike);
router.post('/bulk/posts', validate(bulkPostIdsValidator), likeController.bulkHasLikedPosts);
router.post('/bulk/comments', validate(bulkCommentIdsValidator), likeController.bulkHasLikedComments);

export default router;