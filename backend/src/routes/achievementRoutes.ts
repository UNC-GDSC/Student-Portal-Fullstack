import { Router } from 'express';
import { body } from 'express-validator';
import * as achievementController from '../controllers/achievementController';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validation';

const router = Router();

router.get('/', authenticate, achievementController.getAllAchievements);
router.get('/my-achievements', authenticate, achievementController.getMyAchievements);
router.get('/leaderboard', authenticate, achievementController.getLeaderboard);

router.post(
  '/award',
  authenticate,
  authorize('admin'),
  validate([
    body('userId').isInt().withMessage('Valid user ID is required'),
    body('achievementId').isInt().withMessage('Valid achievement ID is required'),
  ]),
  achievementController.awardAchievement
);

export default router;
