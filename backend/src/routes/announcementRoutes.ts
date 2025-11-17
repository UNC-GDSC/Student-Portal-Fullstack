import { Router } from 'express';
import { body } from 'express-validator';
import * as announcementController from '../controllers/announcementController';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validation';

const router = Router();

router.get('/', authenticate, announcementController.getAllAnnouncements);
router.get('/:id', authenticate, announcementController.getAnnouncementById);

router.post(
  '/',
  authenticate,
  authorize('instructor', 'admin'),
  validate([
    body('title').notEmpty().withMessage('Title is required'),
    body('content').notEmpty().withMessage('Content is required'),
    body('announcementType').isIn(['course', 'club', 'campus', 'emergency']).withMessage('Valid announcement type is required'),
  ]),
  announcementController.createAnnouncement
);

router.put(
  '/:id',
  authenticate,
  authorize('instructor', 'admin'),
  announcementController.updateAnnouncement
);

router.delete(
  '/:id',
  authenticate,
  authorize('instructor', 'admin'),
  announcementController.deleteAnnouncement
);

export default router;
