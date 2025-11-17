import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { query, transaction } from '../database/connection';
import { AppError } from '../middleware/errorHandler';

export const getAllEvents = async (req: AuthRequest, res: Response) => {
  try {
    const { type, startDate, endDate, upcoming } = req.query;

    let queryText = `
      SELECT e.*,
             u.first_name || ' ' || u.last_name as organizer_name,
             c.name as course_name,
             cl.name as club_name,
             (SELECT COUNT(*) FROM event_attendance WHERE event_id = e.id) as attendee_count
      FROM events e
      LEFT JOIN users u ON e.organizer_id = u.id
      LEFT JOIN courses c ON e.course_id = c.id
      LEFT JOIN clubs cl ON e.club_id = cl.id
      WHERE 1=1
    `;
    const params: any[] = [];
    let paramCount = 1;

    if (type) {
      queryText += ` AND e.event_type = $${paramCount}`;
      params.push(type);
      paramCount++;
    }

    if (startDate) {
      queryText += ` AND e.start_time >= $${paramCount}`;
      params.push(startDate);
      paramCount++;
    }

    if (endDate) {
      queryText += ` AND e.end_time <= $${paramCount}`;
      params.push(endDate);
      paramCount++;
    }

    if (upcoming === 'true') {
      queryText += ` AND e.start_time > NOW()`;
    }

    queryText += ' ORDER BY e.start_time';

    const result = await query(queryText, params);

    res.json({
      events: result.rows.map((row) => ({
        id: row.id,
        title: row.title,
        description: row.description,
        eventType: row.event_type,
        organizerName: row.organizer_name,
        courseName: row.course_name,
        clubName: row.club_name,
        location: row.location,
        startTime: row.start_time,
        endTime: row.end_time,
        maxAttendees: row.max_attendees,
        attendeeCount: parseInt(row.attendee_count),
        isMandatory: row.is_mandatory,
        isVirtual: row.is_virtual,
        meetingLink: row.meeting_link,
      })),
    });
  } catch (error) {
    throw new AppError('Failed to fetch events', 500);
  }
};

export const getEventById = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const result = await query(
      `SELECT e.*,
              u.first_name || ' ' || u.last_name as organizer_name,
              u.email as organizer_email
       FROM events e
       LEFT JOIN users u ON e.organizer_id = u.id
       WHERE e.id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      throw new AppError('Event not found', 404);
    }

    const event = result.rows[0];

    res.json({ event });
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError('Failed to fetch event', 500);
  }
};

export const createEvent = async (req: AuthRequest, res: Response) => {
  try {
    const {
      title,
      description,
      eventType,
      courseId,
      clubId,
      location,
      startTime,
      endTime,
      maxAttendees,
      isMandatory,
      isVirtual,
      meetingLink,
    } = req.body;
    const organizerId = req.user!.id;

    const result = await query(
      `INSERT INTO events (title, description, event_type, course_id, club_id, organizer_id,
                           location, start_time, end_time, max_attendees, is_mandatory, is_virtual, meeting_link)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
       RETURNING *`,
      [
        title,
        description,
        eventType,
        courseId || null,
        clubId || null,
        organizerId,
        location,
        startTime,
        endTime,
        maxAttendees,
        isMandatory,
        isVirtual,
        meetingLink,
      ]
    );

    res.status(201).json({
      message: 'Event created successfully',
      event: result.rows[0],
    });
  } catch (error) {
    throw new AppError('Failed to create event', 500);
  }
};

export const registerForEvent = async (req: AuthRequest, res: Response) => {
  try {
    const { eventId } = req.body;
    const userId = req.user!.id;

    await transaction(async (client) => {
      // Check if event exists
      const eventResult = await client.query(
        `SELECT e.*,
                (SELECT COUNT(*) FROM event_attendance WHERE event_id = e.id AND status = 'registered') as registered_count
         FROM events e WHERE e.id = $1`,
        [eventId]
      );

      if (eventResult.rows.length === 0) {
        throw new AppError('Event not found', 404);
      }

      const event = eventResult.rows[0];

      if (event.max_attendees && parseInt(event.registered_count) >= event.max_attendees) {
        throw new AppError('Event is full', 400);
      }

      // Check if already registered
      const registrationCheck = await client.query(
        'SELECT id FROM event_attendance WHERE event_id = $1 AND user_id = $2',
        [eventId, userId]
      );

      if (registrationCheck.rows.length > 0) {
        throw new AppError('Already registered for this event', 400);
      }

      // Register for event
      await client.query(
        'INSERT INTO event_attendance (event_id, user_id) VALUES ($1, $2)',
        [eventId, userId]
      );
    });

    res.json({ message: 'Successfully registered for event' });
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError('Failed to register for event', 500);
  }
};

export const getMyEvents = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;

    const result = await query(
      `SELECT e.*, ea.status, ea.registered_at,
              u.first_name || ' ' || u.last_name as organizer_name
       FROM event_attendance ea
       JOIN events e ON ea.event_id = e.id
       LEFT JOIN users u ON e.organizer_id = u.id
       WHERE ea.user_id = $1
       ORDER BY e.start_time`,
      [userId]
    );

    res.json({
      events: result.rows.map((row) => ({
        id: row.id,
        title: row.title,
        organizerName: row.organizer_name,
        location: row.location,
        startTime: row.start_time,
        endTime: row.end_time,
        status: row.status,
        registeredAt: row.registered_at,
      })),
    });
  } catch (error) {
    throw new AppError('Failed to fetch events', 500);
  }
};
