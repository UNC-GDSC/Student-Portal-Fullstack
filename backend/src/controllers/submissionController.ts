import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { query, transaction } from '../database/connection';
import { AppError } from '../middleware/errorHandler';

export const getAssignmentsByCourse = async (req: AuthRequest, res: Response) => {
  try {
    const { courseId } = req.params;

    const result = await query(
      `SELECT a.*,
              (SELECT COUNT(*) FROM submissions WHERE assignment_id = a.id AND status = 'submitted') as submission_count
       FROM assignments a
       WHERE a.course_id = $1
       ORDER BY a.due_date`,
      [courseId]
    );

    res.json({
      assignments: result.rows.map((row) => ({
        id: row.id,
        title: row.title,
        description: row.description,
        assignmentType: row.assignment_type,
        totalPoints: row.total_points,
        dueDate: row.due_date,
        lateSubmissionAllowed: row.late_submission_allowed,
        latePenaltyPercent: row.late_penalty_percent,
        submissionCount: parseInt(row.submission_count),
        attachments: row.attachments,
        createdAt: row.created_at,
      })),
    });
  } catch (error) {
    throw new AppError('Failed to fetch assignments', 500);
  }
};

export const createAssignment = async (req: AuthRequest, res: Response) => {
  try {
    const {
      courseId,
      title,
      description,
      assignmentType,
      totalPoints,
      dueDate,
      lateSubmissionAllowed,
      latePenaltyPercent,
      attachments,
    } = req.body;

    const result = await query(
      `INSERT INTO assignments (course_id, title, description, assignment_type, total_points,
                                due_date, late_submission_allowed, late_penalty_percent, attachments)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [
        courseId,
        title,
        description,
        assignmentType,
        totalPoints,
        dueDate,
        lateSubmissionAllowed,
        latePenaltyPercent,
        JSON.stringify(attachments || []),
      ]
    );

    res.status(201).json({
      message: 'Assignment created successfully',
      assignment: result.rows[0],
    });
  } catch (error) {
    throw new AppError('Failed to create assignment', 500);
  }
};

export const submitAssignment = async (req: AuthRequest, res: Response) => {
  try {
    const { assignmentId } = req.params;
    const { content, files } = req.body;
    const studentId = req.user!.id;

    await transaction(async (client) => {
      // Check if assignment exists
      const assignmentResult = await client.query(
        'SELECT * FROM assignments WHERE id = $1',
        [assignmentId]
      );

      if (assignmentResult.rows.length === 0) {
        throw new AppError('Assignment not found', 404);
      }

      const assignment = assignmentResult.rows[0];
      const now = new Date();
      const dueDate = new Date(assignment.due_date);
      const isLate = now > dueDate;

      if (isLate && !assignment.late_submission_allowed) {
        throw new AppError('Late submissions are not allowed for this assignment', 400);
      }

      // Check if already submitted
      const existingSubmission = await client.query(
        'SELECT id FROM submissions WHERE assignment_id = $1 AND student_id = $2',
        [assignmentId, studentId]
      );

      if (existingSubmission.rows.length > 0) {
        // Update existing submission
        await client.query(
          `UPDATE submissions
           SET content = $1, files = $2, status = $3, submitted_at = NOW()
           WHERE assignment_id = $4 AND student_id = $5`,
          [content, JSON.stringify(files || []), isLate ? 'late' : 'submitted', assignmentId, studentId]
        );
      } else {
        // Create new submission
        await client.query(
          `INSERT INTO submissions (assignment_id, student_id, content, files, status, submitted_at)
           VALUES ($1, $2, $3, $4, $5, NOW())`,
          [assignmentId, studentId, content, JSON.stringify(files || []), isLate ? 'late' : 'submitted']
        );
      }
    });

    res.json({ message: 'Assignment submitted successfully' });
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError('Failed to submit assignment', 500);
  }
};

export const getMySubmissions = async (req: AuthRequest, res: Response) => {
  try {
    const studentId = req.user!.id;
    const { courseId } = req.query;

    let queryText = `
      SELECT s.*, a.title as assignment_title, a.total_points, a.due_date,
             c.name as course_name, c.code as course_code
      FROM submissions s
      JOIN assignments a ON s.assignment_id = a.id
      JOIN courses c ON a.course_id = c.id
      WHERE s.student_id = $1
    `;
    const params: any[] = [studentId];

    if (courseId) {
      queryText += ` AND a.course_id = $2`;
      params.push(courseId);
    }

    queryText += ' ORDER BY s.submitted_at DESC';

    const result = await query(queryText, params);

    res.json({
      submissions: result.rows.map((row) => ({
        id: row.id,
        assignmentTitle: row.assignment_title,
        courseName: row.course_name,
        courseCode: row.course_code,
        status: row.status,
        submittedAt: row.submitted_at,
        grade: row.grade,
        totalPoints: row.total_points,
        feedback: row.feedback,
        dueDate: row.due_date,
      })),
    });
  } catch (error) {
    throw new AppError('Failed to fetch submissions', 500);
  }
};

export const gradeSubmission = async (req: AuthRequest, res: Response) => {
  try {
    const { submissionId } = req.params;
    const { grade, feedback } = req.body;
    const graderId = req.user!.id;

    const result = await query(
      `UPDATE submissions
       SET grade = $1, feedback = $2, graded_by = $3, graded_at = NOW(), status = 'graded'
       WHERE id = $4
       RETURNING *`,
      [grade, feedback, graderId, submissionId]
    );

    if (result.rows.length === 0) {
      throw new AppError('Submission not found', 404);
    }

    res.json({
      message: 'Submission graded successfully',
      submission: result.rows[0],
    });
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError('Failed to grade submission', 500);
  }
};
