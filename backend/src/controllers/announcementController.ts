import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { query } from '../database/connection';
import { AppError } from '../middleware/errorHandler';

export const getAllAnnouncements = async (req: AuthRequest, res: Response) => {
  try {
    const { type, courseId, clubId } = req.query;

    let queryText = `
      SELECT a.*,
             u.first_name || ' ' || u.last_name as author_name,
             c.name as course_name,
             cl.name as club_name
      FROM announcements a
      LEFT JOIN users u ON a.author_id = u.id
      LEFT JOIN courses c ON a.course_id = c.id
      LEFT JOIN clubs cl ON a.club_id = cl.id
      WHERE (a.expires_at IS NULL OR a.expires_at > NOW())
    `;
    const params: any[] = [];
    let paramCount = 1;

    if (type) {
      queryText += ` AND a.announcement_type = $${paramCount}`;
      params.push(type);
      paramCount++;
    }

    if (courseId) {
      queryText += ` AND a.course_id = $${paramCount}`;
      params.push(courseId);
      paramCount++;
    }

    if (clubId) {
      queryText += ` AND a.club_id = $${paramCount}`;
      params.push(clubId);
      paramCount++;
    }

    queryText += ' ORDER BY a.is_pinned DESC, a.created_at DESC';

    const result = await query(queryText, params);

    res.json({
      announcements: result.rows.map((row) => ({
        id: row.id,
        title: row.title,
        content: row.content,
        authorName: row.author_name,
        announcementType: row.announcement_type,
        courseName: row.course_name,
        clubName: row.club_name,
        priority: row.priority,
        isPinned: row.is_pinned,
        expiresAt: row.expires_at,
        createdAt: row.created_at,
      })),
    });
  } catch (error) {
    throw new AppError('Failed to fetch announcements', 500);
  }
};

export const getAnnouncementById = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const result = await query(
      `SELECT a.*,
              u.first_name || ' ' || u.last_name as author_name
       FROM announcements a
       LEFT JOIN users u ON a.author_id = u.id
       WHERE a.id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      throw new AppError('Announcement not found', 404);
    }

    res.json({ announcement: result.rows[0] });
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError('Failed to fetch announcement', 500);
  }
};

export const createAnnouncement = async (req: AuthRequest, res: Response) => {
  try {
    const { title, content, announcementType, courseId, clubId, priority, isPinned, expiresAt } =
      req.body;
    const authorId = req.user!.id;

    const result = await query(
      `INSERT INTO announcements (title, content, author_id, announcement_type, course_id, club_id, priority, is_pinned, expires_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [
        title,
        content,
        authorId,
        announcementType,
        courseId || null,
        clubId || null,
        priority || 'normal',
        isPinned || false,
        expiresAt || null,
      ]
    );

    res.status(201).json({
      message: 'Announcement created successfully',
      announcement: result.rows[0],
    });
  } catch (error) {
    throw new AppError('Failed to create announcement', 500);
  }
};

export const updateAnnouncement = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { title, content, priority, isPinned, expiresAt } = req.body;

    const result = await query(
      `UPDATE announcements
       SET title = COALESCE($1, title),
           content = COALESCE($2, content),
           priority = COALESCE($3, priority),
           is_pinned = COALESCE($4, is_pinned),
           expires_at = COALESCE($5, expires_at)
       WHERE id = $6
       RETURNING *`,
      [title, content, priority, isPinned, expiresAt, id]
    );

    if (result.rows.length === 0) {
      throw new AppError('Announcement not found', 404);
    }

    res.json({
      message: 'Announcement updated successfully',
      announcement: result.rows[0],
    });
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError('Failed to update announcement', 500);
  }
};

export const deleteAnnouncement = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const result = await query('DELETE FROM announcements WHERE id = $1 RETURNING id', [id]);

    if (result.rows.length === 0) {
      throw new AppError('Announcement not found', 404);
    }

    res.json({ message: 'Announcement deleted successfully' });
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError('Failed to delete announcement', 500);
  }
};
