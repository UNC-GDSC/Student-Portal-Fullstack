import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { query } from '../database/connection';
import { AppError } from '../middleware/errorHandler';

export const getAllAchievements = async (req: AuthRequest, res: Response) => {
  try {
    const { category } = req.query;
    const userId = req.user!.id;

    let queryText = `
      SELECT a.*,
             EXISTS(SELECT 1 FROM user_achievements WHERE user_id = $1 AND achievement_id = a.id) as earned
      FROM achievements a
      WHERE a.is_active = true
    `;
    const params: any[] = [userId];
    let paramCount = 2;

    if (category) {
      queryText += ` AND a.category = $${paramCount}`;
      params.push(category);
      paramCount++;
    }

    queryText += ' ORDER BY a.category, a.points';

    const result = await query(queryText, params);

    res.json({
      achievements: result.rows.map((row) => ({
        id: row.id,
        name: row.name,
        description: row.description,
        category: row.category,
        iconUrl: row.icon_url,
        points: row.points,
        earned: row.earned,
        criteria: row.criteria,
      })),
    });
  } catch (error) {
    throw new AppError('Failed to fetch achievements', 500);
  }
};

export const getMyAchievements = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;

    const result = await query(
      `SELECT a.*, ua.earned_at
       FROM user_achievements ua
       JOIN achievements a ON ua.achievement_id = a.id
       WHERE ua.user_id = $1
       ORDER BY ua.earned_at DESC`,
      [userId]
    );

    const totalPoints = result.rows.reduce((sum, row) => sum + (row.points || 0), 0);

    res.json({
      achievements: result.rows.map((row) => ({
        id: row.id,
        name: row.name,
        description: row.description,
        category: row.category,
        iconUrl: row.icon_url,
        points: row.points,
        earnedAt: row.earned_at,
      })),
      totalPoints,
      achievementCount: result.rows.length,
    });
  } catch (error) {
    throw new AppError('Failed to fetch achievements', 500);
  }
};

export const awardAchievement = async (req: AuthRequest, res: Response) => {
  try {
    const { userId, achievementId } = req.body;

    // Check if achievement exists
    const achievementResult = await query('SELECT id FROM achievements WHERE id = $1', [
      achievementId,
    ]);

    if (achievementResult.rows.length === 0) {
      throw new AppError('Achievement not found', 404);
    }

    // Check if already awarded
    const existingAward = await query(
      'SELECT id FROM user_achievements WHERE user_id = $1 AND achievement_id = $2',
      [userId, achievementId]
    );

    if (existingAward.rows.length > 0) {
      throw new AppError('Achievement already awarded to this user', 400);
    }

    // Award achievement
    await query('INSERT INTO user_achievements (user_id, achievement_id) VALUES ($1, $2)', [
      userId,
      achievementId,
    ]);

    // Create notification
    await query(
      `INSERT INTO notifications (user_id, title, message, notification_type, reference_id, reference_type)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [
        userId,
        'New Achievement!',
        'You have earned a new achievement!',
        'achievement',
        achievementId,
        'achievement',
      ]
    );

    res.json({ message: 'Achievement awarded successfully' });
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError('Failed to award achievement', 500);
  }
};

export const getLeaderboard = async (req: AuthRequest, res: Response) => {
  try {
    const { limit = 10 } = req.query;

    const result = await query(
      `SELECT u.id, u.first_name, u.last_name, u.avatar_url,
              COUNT(ua.id) as achievement_count,
              COALESCE(SUM(a.points), 0) as total_points
       FROM users u
       LEFT JOIN user_achievements ua ON u.id = ua.user_id
       LEFT JOIN achievements a ON ua.achievement_id = a.id
       WHERE u.role = 'student' AND u.is_active = true
       GROUP BY u.id, u.first_name, u.last_name, u.avatar_url
       ORDER BY total_points DESC, achievement_count DESC
       LIMIT $1`,
      [limit]
    );

    res.json({
      leaderboard: result.rows.map((row, index) => ({
        rank: index + 1,
        userId: row.id,
        firstName: row.first_name,
        lastName: row.last_name,
        avatarUrl: row.avatar_url,
        achievementCount: parseInt(row.achievement_count),
        totalPoints: parseInt(row.total_points),
      })),
    });
  } catch (error) {
    throw new AppError('Failed to fetch leaderboard', 500);
  }
};
