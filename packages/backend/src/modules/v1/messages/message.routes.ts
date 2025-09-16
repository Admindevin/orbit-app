import { Router } from 'express';
import { messageController } from './message.controller';
import { 
  messageIdValidator, 
  conversationIdValidator, 
  createMessageValidator,
  updateMessageValidator,
  reactionValidator,
  searchValidator,
  sendTextMessageValidator,
  sendMediaMessageValidator,
  sendReplyMessageValidator,
  paginationValidator
} from './message.validator';
import { authenticate } from '../../../../middlewares/auth.middleware';
import { validate } from '../../../../middlewares/validation.middleware';

const router = Router();

// Public routes (none for messages)

// Protected routes
router.use(authenticate);

router.get('/conversation/:conversationId', validate([conversationIdValidator, ...paginationValidator]), messageController.getMessages);
router.get('/:id', validate(messageIdValidator), messageController.getMessage);
router.get('/:conversationId/unread-count', validate(conversationIdValidator), messageController.getUnreadCount);
router.get('/:conversationId/stats', validate(conversationIdValidator), messageController.getStats);
router.get('/:conversationId/search', validate([conversationIdValidator, searchValidator]), messageController.searchMessages);

router.post('/', validate(createMessageValidator), messageController.createMessage);
router.post('/text', validate(sendTextMessageValidator), messageController.sendTextMessage);
router.post('/media', validate(sendMediaMessageValidator), messageController.sendMediaMessage);
router.post('/reply', validate(sendReplyMessageValidator), messageController.sendReplyMessage);
router.post('/:conversationId/read', validate(conversationIdValidator), messageController.markAsRead);
router.post('/:id/reaction', validate(reactionValidator), messageController.addReaction);

router.put('/:id', validate(updateMessageValidator), messageController.updateMessage);

router.delete('/:id/reaction', validate(messageIdValidator), messageController.removeReaction);
router.delete('/:id', validate(messageIdValidator), messageController.deleteMessage);

export default router;