import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { query, transaction } from '../database/connection';
import { AppError } from '../middleware/errorHandler';

export const getAllCourses = async (req: AuthRequest, res: Response) => {
  try {
    const { semester, year, search } = req.query;

    let queryText = `
      SELECT c.*,
             u.first_name || ' ' || u.last_name as instructor_name,
             (SELECT COUNT(*) FROM course_enrollments WHERE course_id = c.id AND status = 'enrolled') as enrolled_count
      FROM courses c
      LEFT JOIN users u ON c.instructor_id = u.id
      WHERE c.is_active = true
    `;
    const params: any[] = [];
    let paramCount = 1;

    if (semester) {
      queryText += ` AND c.semester = $${paramCount}`;
      params.push(semester);
      paramCount++;
    }

    if (year) {
      queryText += ` AND c.year = $${paramCount}`;
      params.push(year);
      paramCount++;
    }

    if (search) {
      queryText += ` AND (c.name ILIKE $${paramCount} OR c.code ILIKE $${paramCount})`;
      params.push(`%${search}%`);
      paramCount++;
    }

    queryText += ' ORDER BY c.code';

    const result = await query(queryText, params);

    res.json({
      courses: result.rows.map((row) => ({
        id: row.id,
        code: row.code,
        name: row.name,
        description: row.description,
        instructorName: row.instructor_name,
        credits: row.credits,
        semester: row.semester,
        year: row.year,
        maxStudents: row.max_students,
        enrolledCount: parseInt(row.enrolled_count),
        syllabusUrl: row.syllabus_url,
      })),
    });
  } catch (error) {
    throw new AppError('Failed to fetch courses', 500);
  }
};

export const getCourseById = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const result = await query(
      `SELECT c.*,
              u.first_name || ' ' || u.last_name as instructor_name,
              u.email as instructor_email
       FROM courses c
       LEFT JOIN users u ON c.instructor_id = u.id
       WHERE c.id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      throw new AppError('Course not found', 404);
    }

    const course = result.rows[0];

    res.json({
      course: {
        id: course.id,
        code: course.code,
        name: course.name,
        description: course.description,
        instructorName: course.instructor_name,
        instructorEmail: course.instructor_email,
        credits: course.credits,
        semester: course.semester,
        year: course.year,
        maxStudents: course.max_students,
        schedule: course.schedule,
        syllabusUrl: course.syllabus_url,
        createdAt: course.created_at,
      },
    });
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError('Failed to fetch course', 500);
  }
};

export const createCourse = async (req: AuthRequest, res: Response) => {
  try {
    const { code, name, description, credits, semester, year, maxStudents, schedule } = req.body;
    const instructorId = req.user!.id;

    const result = await query(
      `INSERT INTO courses (code, name, description, instructor_id, credits, semester, year, max_students, schedule)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [code, name, description, instructorId, credits, semester, year, maxStudents, JSON.stringify(schedule)]
    );

    res.status(201).json({
      message: 'Course created successfully',
      course: result.rows[0],
    });
  } catch (error) {
    throw new AppError('Failed to create course', 500);
  }
};

export const enrollInCourse = async (req: AuthRequest, res: Response) => {
  try {
    const { courseId } = req.body;
    const studentId = req.user!.id;

    await transaction(async (client) => {
      // Check if course exists and has space
      const courseResult = await client.query(
        `SELECT c.*,
                (SELECT COUNT(*) FROM course_enrollments WHERE course_id = c.id AND status = 'enrolled') as enrolled_count
         FROM courses c WHERE c.id = $1`,
        [courseId]
      );

      if (courseResult.rows.length === 0) {
        throw new AppError('Course not found', 404);
      }

      const course = courseResult.rows[0];

      if (parseInt(course.enrolled_count) >= course.max_students) {
        throw new AppError('Course is full', 400);
      }

      // Check if already enrolled
      const enrollmentCheck = await client.query(
        'SELECT id FROM course_enrollments WHERE course_id = $1 AND student_id = $2',
        [courseId, studentId]
      );

      if (enrollmentCheck.rows.length > 0) {
        throw new AppError('Already enrolled in this course', 400);
      }

      // Enroll student
      await client.query(
        'INSERT INTO course_enrollments (course_id, student_id) VALUES ($1, $2)',
        [courseId, studentId]
      );
    });

    res.json({ message: 'Successfully enrolled in course' });
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError('Failed to enroll in course', 500);
  }
};

export const getMyEnrollments = async (req: AuthRequest, res: Response) => {
  try {
    const studentId = req.user!.id;

    const result = await query(
      `SELECT c.*, ce.status, ce.grade, ce.enrolled_at,
              u.first_name || ' ' || u.last_name as instructor_name
       FROM course_enrollments ce
       JOIN courses c ON ce.course_id = c.id
       LEFT JOIN users u ON c.instructor_id = u.id
       WHERE ce.student_id = $1
       ORDER BY ce.enrolled_at DESC`,
      [studentId]
    );

    res.json({
      enrollments: result.rows.map((row) => ({
        id: row.id,
        code: row.code,
        name: row.name,
        instructorName: row.instructor_name,
        credits: row.credits,
        status: row.status,
        grade: row.grade,
        enrolledAt: row.enrolled_at,
      })),
    });
  } catch (error) {
    throw new AppError('Failed to fetch enrollments', 500);
  }
};
