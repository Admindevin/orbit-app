import { Router } from 'express';
import { commentController } from './comment.controller';
import { 
  createCommentValidator, 
  updateCommentValidator, 
  commentIdValidator, 
  postIdValidator,
  userIdValidator
} from './comment.validator';
import { authenticate } from '../../../../middlewares/auth.middleware';
import { validate } from '../../../../middlewares/validation.middleware';

const router = Router();

// Public routes
router.get('/post/:postId', validate(postIdValidator), commentController.getCommentsByPost);
router.get('/:id', validate(commentIdValidator), commentController.getComment);
router.get('/:id/replies', validate(commentIdValidator), commentController.getCommentReplies);
router.get('/:id/with-replies', validate(commentIdValidator), commentController.getCommentWithReplies);
router.get('/user/:userId', validate(userIdValidator), commentController.getUserComments);
router.get('/post/:postId/count', validate(postIdValidator), commentController.getCommentCount);

// Protected routes
router.use(authenticate);
router.post('/', validate(createCommentValidator), commentController.createComment);
router.put('/:id', validate(updateCommentValidator), commentController.updateComment);
router.delete('/:id', validate(commentIdValidator), commentController.deleteComment);
router.post('/:id/like', validate(commentIdValidator), commentController.likeComment);
router.post('/:id/unlike', validate(commentIdValidator), commentController.unlikeComment);

export default router;