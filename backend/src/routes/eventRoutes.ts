import { Router } from 'express';
import { body } from 'express-validator';
import * as eventController from '../controllers/eventController';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validation';

const router = Router();

router.get('/', authenticate, eventController.getAllEvents);
router.get('/my-events', authenticate, eventController.getMyEvents);
router.get('/:id', authenticate, eventController.getEventById);

router.post(
  '/',
  authenticate,
  authorize('instructor', 'admin'),
  validate([
    body('title').notEmpty().withMessage('Title is required'),
    body('eventType').isIn(['course', 'club', 'campus', 'other']).withMessage('Valid event type is required'),
    body('startTime').isISO8601().withMessage('Valid start time is required'),
    body('endTime').isISO8601().withMessage('Valid end time is required'),
  ]),
  eventController.createEvent
);

router.post(
  '/register',
  authenticate,
  validate([body('eventId').isInt().withMessage('Valid event ID is required')]),
  eventController.registerForEvent
);

export default router;
