import { Router } from 'express';
import { body, param } from 'express-validator';
import * as submissionController from '../controllers/submissionController';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validation';

const router = Router();

router.get('/my-submissions', authenticate, submissionController.getMySubmissions);
router.get('/assignments/:courseId', authenticate, submissionController.getAssignmentsByCourse);

router.post(
  '/assignments',
  authenticate,
  authorize('instructor', 'admin'),
  validate([
    body('courseId').isInt().withMessage('Valid course ID is required'),
    body('title').notEmpty().withMessage('Title is required'),
    body('assignmentType').isIn(['homework', 'project', 'quiz', 'exam', 'lab']).withMessage('Valid assignment type is required'),
    body('totalPoints').isInt({ min: 1 }).withMessage('Total points must be positive'),
    body('dueDate').isISO8601().withMessage('Valid due date is required'),
  ]),
  submissionController.createAssignment
);

router.post(
  '/submit/:assignmentId',
  authenticate,
  validate([param('assignmentId').isInt().withMessage('Valid assignment ID is required')]),
  submissionController.submitAssignment
);

router.put(
  '/grade/:submissionId',
  authenticate,
  authorize('instructor', 'admin'),
  validate([
    param('submissionId').isInt().withMessage('Valid submission ID is required'),
    body('grade').isFloat({ min: 0 }).withMessage('Grade must be a non-negative number'),
  ]),
  submissionController.gradeSubmission
);

export default router;
