import { Router } from 'express';
import { body } from 'express-validator';
import * as courseController from '../controllers/courseController';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validation';

const router = Router();

router.get('/', authenticate, courseController.getAllCourses);
router.get('/my-enrollments', authenticate, courseController.getMyEnrollments);
router.get('/:id', authenticate, courseController.getCourseById);

router.post(
  '/',
  authenticate,
  authorize('instructor', 'admin'),
  validate([
    body('code').notEmpty().withMessage('Course code is required'),
    body('name').notEmpty().withMessage('Course name is required'),
    body('credits').isInt({ min: 1 }).withMessage('Credits must be a positive integer'),
    body('semester').notEmpty().withMessage('Semester is required'),
    body('year').isInt().withMessage('Year must be an integer'),
  ]),
  courseController.createCourse
);

router.post(
  '/enroll',
  authenticate,
  validate([body('courseId').isInt().withMessage('Valid course ID is required')]),
  courseController.enrollInCourse
);

export default router;
