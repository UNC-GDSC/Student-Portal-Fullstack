import { Router } from 'express';
import { body } from 'express-validator';
import * as clubController from '../controllers/clubController';
import { authenticate } from '../middleware/auth';
import { validate } from '../middleware/validation';

const router = Router();

router.get('/', authenticate, clubController.getAllClubs);
router.get('/my-memberships', authenticate, clubController.getMyMemberships);
router.get('/:id', authenticate, clubController.getClubById);

router.post(
  '/',
  authenticate,
  validate([
    body('name').notEmpty().withMessage('Club name is required'),
    body('description').notEmpty().withMessage('Description is required'),
    body('category').notEmpty().withMessage('Category is required'),
    body('contactEmail').isEmail().withMessage('Valid contact email is required'),
  ]),
  clubController.createClub
);

router.post(
  '/join',
  authenticate,
  validate([body('clubId').isInt().withMessage('Valid club ID is required')]),
  clubController.joinClub
);

export default router;
