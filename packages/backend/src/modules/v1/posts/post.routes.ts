import { Router } from 'express';
import { postController } from './post.controller';
import { 
  createPostValidator, 
  updatePostValidator, 
  postIdValidator, 
  hashtagValidator, 
  searchValidator,
  mediaUploadValidator
} from './post.validator';
import { authenticate } from '../../../../middlewares/auth.middleware';
import { validate } from '../../../../middlewares/validation.middleware';

const router = Router();

// Public routes
router.get('/:id', validate(postIdValidator), postController.getPost);
router.get('/user/:userId', postController.getUserPosts);
router.get('/hashtag/:hashtag', validate(hashtagValidator), postController.getPostsByHashtag);
router.get('/search', validate(searchValidator), postController.searchPosts);
router.get('/popular', postController.getPopularPosts);

// Protected routes
router.use(authenticate);
router.post('/', validate(createPostValidator), postController.createPost);
router.put('/:id', validate(updatePostValidator), postController.updatePost);
router.delete('/:id', validate(postIdValidator), postController.deletePost);
router.get('/feed/posts', postController.getFeedPosts);
router.post('/:id/like', validate(postIdValidator), postController.likePost);
router.post('/:id/unlike', validate(postIdValidator), postController.unlikePost);
router.post('/:id/share', validate(postIdValidator), postController.sharePost);
router.post('/:id/bookmark', validate(postIdValidator), postController.bookmarkPost);
router.post('/media/upload-url', validate(mediaUploadValidator), postController.generateMediaUploadUrl);

export default router;