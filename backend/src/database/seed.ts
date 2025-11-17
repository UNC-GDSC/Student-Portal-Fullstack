import bcrypt from 'bcryptjs';
import pool from './connection';

const seed = async () => {
  try {
    console.log('Starting database seeding...');

    // Create admin user
    const hashedPassword = await bcrypt.hash('admin123', 10);
    await pool.query(`
      INSERT INTO users (email, password_hash, first_name, last_name, student_id, role)
      VALUES ($1, $2, $3, $4, $5, $6)
      ON CONFLICT (email) DO NOTHING
    `, ['admin@university.edu', hashedPassword, 'Admin', 'User', 'ADMIN001', 'admin']);

    // Create sample instructor
    const instructorPassword = await bcrypt.hash('instructor123', 10);
    await pool.query(`
      INSERT INTO users (email, password_hash, first_name, last_name, student_id, role)
      VALUES ($1, $2, $3, $4, $5, $6)
      ON CONFLICT (email) DO NOTHING
      RETURNING id
    `, ['instructor@university.edu', instructorPassword, 'John', 'Smith', 'INST001', 'instructor']);

    // Create sample students
    const studentPassword = await bcrypt.hash('student123', 10);
    const students = [
      ['student1@university.edu', 'Alice', 'Johnson', 'STU001', 'Computer Science', 3, 3.8],
      ['student2@university.edu', 'Bob', 'Williams', 'STU002', 'Mathematics', 2, 3.5],
      ['student3@university.edu', 'Carol', 'Davis', 'STU003', 'Physics', 4, 3.9],
    ];

    for (const student of students) {
      await pool.query(`
        INSERT INTO users (email, password_hash, first_name, last_name, student_id, role, major, year, gpa)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        ON CONFLICT (email) DO NOTHING
      `, [student[0], studentPassword, student[1], student[2], student[3], 'student', student[4], student[5], student[6]]);
    }

    // Get instructor ID
    const instructorResult = await pool.query(`SELECT id FROM users WHERE email = $1`, ['instructor@university.edu']);
    const instructorId = instructorResult.rows[0]?.id;

    // Create sample courses
    const courses = [
      ['CS101', 'Introduction to Computer Science', 'Learn the basics of programming and computational thinking', 3, 'Fall', 2024],
      ['CS201', 'Data Structures and Algorithms', 'Advanced programming concepts and algorithm design', 4, 'Fall', 2024],
      ['MATH201', 'Calculus II', 'Integration and infinite series', 4, 'Fall', 2024],
      ['PHYS101', 'General Physics I', 'Mechanics and thermodynamics', 4, 'Fall', 2024],
    ];

    for (const course of courses) {
      await pool.query(`
        INSERT INTO courses (code, name, description, instructor_id, credits, semester, year)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        ON CONFLICT (code) DO NOTHING
      `, [...course.slice(0, 3), instructorId, ...course.slice(3)]);
    }

    // Create sample clubs
    const clubs = [
      ['Computer Science Club', 'A club for CS enthusiasts to learn and collaborate', 'Technology', 'cs-club@university.edu'],
      ['Robotics Club', 'Build and program robots', 'Technology', 'robotics@university.edu'],
      ['Math Society', 'Explore advanced mathematical concepts', 'Academic', 'math@university.edu'],
      ['Photography Club', 'Learn and practice photography', 'Arts', 'photo@university.edu'],
    ];

    for (const club of clubs) {
      await pool.query(`
        INSERT INTO clubs (name, description, category, contact_email)
        VALUES ($1, $2, $3, $4)
        ON CONFLICT (name) DO NOTHING
      `, club);
    }

    // Create sample achievements
    const achievements = [
      ['First Login', 'Complete your first login to the portal', 'participation', 10],
      ['Course Enrolled', 'Enroll in your first course', 'academic', 25],
      ['Club Member', 'Join your first club', 'participation', 25],
      ['Perfect Attendance', 'Attend all events for a semester', 'participation', 100],
      ['Dean\'s List', 'Achieve a GPA of 3.5 or higher', 'academic', 200],
      ['Event Organizer', 'Organize your first event', 'leadership', 150],
    ];

    for (const achievement of achievements) {
      await pool.query(`
        INSERT INTO achievements (name, description, category, points)
        VALUES ($1, $2, $3, $4)
      `, achievement);
    }

    console.log('✅ Database seeding completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Seeding failed:', error);
    process.exit(1);
  }
};

seed();
