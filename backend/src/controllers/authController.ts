import { Request, Response } from 'express';
import { OAuth2Client } from 'google-auth-library';
import { query } from '../database/connection';
import { hashPassword, comparePassword } from '../utils/password';
import { generateToken } from '../utils/jwt';
import { AppError } from '../middleware/errorHandler';

const googleClient = new OAuth2Client(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  process.env.GOOGLE_REDIRECT_URI
);

export const register = async (req: Request, res: Response) => {
  try {
    const { email, password, firstName, lastName, studentId, major, year } = req.body;

    // Check if user exists
    const existingUser = await query('SELECT id FROM users WHERE email = $1 OR student_id = $2', [
      email,
      studentId,
    ]);

    if (existingUser.rows.length > 0) {
      throw new AppError('User with this email or student ID already exists', 400);
    }

    // Hash password
    const passwordHash = await hashPassword(password);

    // Create user
    const result = await query(
      `INSERT INTO users (email, password_hash, first_name, last_name, student_id, major, year)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, email, first_name, last_name, student_id, role, created_at`,
      [email, passwordHash, firstName, lastName, studentId, major, year]
    );

    const user = result.rows[0];

    // Generate token
    const token = generateToken({
      id: user.id,
      email: user.email,
      role: user.role,
    });

    res.status(201).json({
      message: 'User registered successfully',
      user: {
        id: user.id,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
        studentId: user.student_id,
        role: user.role,
      },
      token,
    });
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError('Registration failed', 500);
  }
};

export const login = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    // Find user
    const result = await query(
      'SELECT id, email, password_hash, first_name, last_name, role, is_active FROM users WHERE email = $1',
      [email]
    );

    if (result.rows.length === 0) {
      throw new AppError('Invalid credentials', 401);
    }

    const user = result.rows[0];

    if (!user.is_active) {
      throw new AppError('Account is deactivated', 403);
    }

    // Verify password
    const isValidPassword = await comparePassword(password, user.password_hash);

    if (!isValidPassword) {
      throw new AppError('Invalid credentials', 401);
    }

    // Generate token
    const token = generateToken({
      id: user.id,
      email: user.email,
      role: user.role,
    });

    res.json({
      message: 'Login successful',
      user: {
        id: user.id,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
        role: user.role,
      },
      token,
    });
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError('Login failed', 500);
  }
};

export const googleAuth = async (req: Request, res: Response) => {
  try {
    const { idToken } = req.body;

    // Verify Google token
    const ticket = await googleClient.verifyIdToken({
      idToken,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();

    if (!payload) {
      throw new AppError('Invalid Google token', 401);
    }

    const { email, given_name, family_name, sub: googleId, picture } = payload;

    // Check if user exists
    let result = await query('SELECT * FROM users WHERE google_id = $1 OR email = $2', [
      googleId,
      email,
    ]);

    let user;

    if (result.rows.length === 0) {
      // Create new user
      result = await query(
        `INSERT INTO users (email, google_id, first_name, last_name, avatar_url)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id, email, first_name, last_name, role, google_id`,
        [email, googleId, given_name, family_name, picture]
      );
      user = result.rows[0];
    } else {
      user = result.rows[0];
      // Update google_id if not set
      if (!user.google_id) {
        await query('UPDATE users SET google_id = $1, avatar_url = $2 WHERE id = $3', [
          googleId,
          picture,
          user.id,
        ]);
      }
    }

    // Generate token
    const token = generateToken({
      id: user.id,
      email: user.email,
      role: user.role,
    });

    res.json({
      message: 'Google authentication successful',
      user: {
        id: user.id,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
        role: user.role,
      },
      token,
    });
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError('Google authentication failed', 500);
  }
};

export const getProfile = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id;

    const result = await query(
      `SELECT id, email, first_name, last_name, student_id, role, avatar_url,
              bio, major, year, gpa, created_at
       FROM users WHERE id = $1`,
      [userId]
    );

    if (result.rows.length === 0) {
      throw new AppError('User not found', 404);
    }

    const user = result.rows[0];

    res.json({
      user: {
        id: user.id,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
        studentId: user.student_id,
        role: user.role,
        avatarUrl: user.avatar_url,
        bio: user.bio,
        major: user.major,
        year: user.year,
        gpa: user.gpa,
        createdAt: user.created_at,
      },
    });
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError('Failed to fetch profile', 500);
  }
};
