import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { query, transaction } from '../database/connection';
import { AppError } from '../middleware/errorHandler';

export const getAllClubs = async (req: AuthRequest, res: Response) => {
  try {
    const { category, search } = req.query;

    let queryText = `
      SELECT c.*,
             u.first_name || ' ' || u.last_name as president_name,
             (SELECT COUNT(*) FROM club_memberships WHERE club_id = c.id) as member_count
      FROM clubs c
      LEFT JOIN users u ON c.president_id = u.id
      WHERE c.is_active = true
    `;
    const params: any[] = [];
    let paramCount = 1;

    if (category) {
      queryText += ` AND c.category = $${paramCount}`;
      params.push(category);
      paramCount++;
    }

    if (search) {
      queryText += ` AND (c.name ILIKE $${paramCount} OR c.description ILIKE $${paramCount})`;
      params.push(`%${search}%`);
      paramCount++;
    }

    queryText += ' ORDER BY c.name';

    const result = await query(queryText, params);

    res.json({
      clubs: result.rows.map((row) => ({
        id: row.id,
        name: row.name,
        description: row.description,
        category: row.category,
        presidentName: row.president_name,
        memberCount: parseInt(row.member_count),
        contactEmail: row.contact_email,
        websiteUrl: row.website_url,
        logoUrl: row.logo_url,
      })),
    });
  } catch (error) {
    throw new AppError('Failed to fetch clubs', 500);
  }
};

export const getClubById = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const result = await query(
      `SELECT c.*,
              u.first_name || ' ' || u.last_name as president_name,
              (SELECT COUNT(*) FROM club_memberships WHERE club_id = c.id) as member_count
       FROM clubs c
       LEFT JOIN users u ON c.president_id = u.id
       WHERE c.id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      throw new AppError('Club not found', 404);
    }

    const club = result.rows[0];

    // Get members
    const membersResult = await query(
      `SELECT u.id, u.first_name, u.last_name, u.avatar_url, cm.role, cm.joined_at
       FROM club_memberships cm
       JOIN users u ON cm.user_id = u.id
       WHERE cm.club_id = $1
       ORDER BY cm.joined_at`,
      [id]
    );

    res.json({
      club: {
        id: club.id,
        name: club.name,
        description: club.description,
        category: club.category,
        presidentName: club.president_name,
        memberCount: parseInt(club.member_count),
        maxMembers: club.max_members,
        meetingSchedule: club.meeting_schedule,
        contactEmail: club.contact_email,
        websiteUrl: club.website_url,
        logoUrl: club.logo_url,
        createdAt: club.created_at,
      },
      members: membersResult.rows.map((m) => ({
        id: m.id,
        firstName: m.first_name,
        lastName: m.last_name,
        avatarUrl: m.avatar_url,
        role: m.role,
        joinedAt: m.joined_at,
      })),
    });
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError('Failed to fetch club', 500);
  }
};

export const createClub = async (req: AuthRequest, res: Response) => {
  try {
    const { name, description, category, contactEmail, maxMembers } = req.body;
    const presidentId = req.user!.id;

    const result = await transaction(async (client) => {
      // Create club
      const clubResult = await client.query(
        `INSERT INTO clubs (name, description, category, president_id, contact_email, max_members)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING *`,
        [name, description, category, presidentId, contactEmail, maxMembers]
      );

      const club = clubResult.rows[0];

      // Add creator as president
      await client.query(
        `INSERT INTO club_memberships (club_id, user_id, role)
         VALUES ($1, $2, $3)`,
        [club.id, presidentId, 'president']
      );

      return club;
    });

    res.status(201).json({
      message: 'Club created successfully',
      club: result,
    });
  } catch (error) {
    throw new AppError('Failed to create club', 500);
  }
};

export const joinClub = async (req: AuthRequest, res: Response) => {
  try {
    const { clubId } = req.body;
    const userId = req.user!.id;

    await transaction(async (client) => {
      // Check if club exists
      const clubResult = await client.query(
        `SELECT c.*,
                (SELECT COUNT(*) FROM club_memberships WHERE club_id = c.id) as member_count
         FROM clubs c WHERE c.id = $1`,
        [clubId]
      );

      if (clubResult.rows.length === 0) {
        throw new AppError('Club not found', 404);
      }

      const club = clubResult.rows[0];

      if (club.max_members && parseInt(club.member_count) >= club.max_members) {
        throw new AppError('Club is full', 400);
      }

      // Check if already a member
      const memberCheck = await client.query(
        'SELECT id FROM club_memberships WHERE club_id = $1 AND user_id = $2',
        [clubId, userId]
      );

      if (memberCheck.rows.length > 0) {
        throw new AppError('Already a member of this club', 400);
      }

      // Add membership
      await client.query(
        'INSERT INTO club_memberships (club_id, user_id) VALUES ($1, $2)',
        [clubId, userId]
      );
    });

    res.json({ message: 'Successfully joined club' });
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError('Failed to join club', 500);
  }
};

export const getMyMemberships = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;

    const result = await query(
      `SELECT c.*, cm.role, cm.joined_at,
              (SELECT COUNT(*) FROM club_memberships WHERE club_id = c.id) as member_count
       FROM club_memberships cm
       JOIN clubs c ON cm.club_id = c.id
       WHERE cm.user_id = $1
       ORDER BY cm.joined_at DESC`,
      [userId]
    );

    res.json({
      memberships: result.rows.map((row) => ({
        id: row.id,
        name: row.name,
        description: row.description,
        category: row.category,
        role: row.role,
        memberCount: parseInt(row.member_count),
        joinedAt: row.joined_at,
        logoUrl: row.logo_url,
      })),
    });
  } catch (error) {
    throw new AppError('Failed to fetch memberships', 500);
  }
};
