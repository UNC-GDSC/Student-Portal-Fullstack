export interface User {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  studentId?: string;
  role: string;
  avatarUrl?: string;
  bio?: string;
  major?: string;
  year?: number;
  gpa?: number;
}

export interface Course {
  id: number;
  code: string;
  name: string;
  description: string;
  instructorName: string;
  instructorEmail?: string;
  credits: number;
  semester: string;
  year: number;
  maxStudents: number;
  enrolledCount?: number;
  syllabusUrl?: string;
  schedule?: any;
}

export interface Club {
  id: number;
  name: string;
  description: string;
  category: string;
  presidentName?: string;
  memberCount: number;
  maxMembers?: number;
  contactEmail: string;
  websiteUrl?: string;
  logoUrl?: string;
  meetingSchedule?: any;
}

export interface Event {
  id: number;
  title: string;
  description: string;
  eventType: 'course' | 'club' | 'campus' | 'other';
  organizerName?: string;
  courseName?: string;
  clubName?: string;
  location: string;
  startTime: string;
  endTime: string;
  maxAttendees?: number;
  attendeeCount?: number;
  isMandatory: boolean;
  isVirtual: boolean;
  meetingLink?: string;
}

export interface Announcement {
  id: number;
  title: string;
  content: string;
  authorName: string;
  announcementType: 'course' | 'club' | 'campus' | 'emergency';
  courseName?: string;
  clubName?: string;
  priority: 'low' | 'normal' | 'high' | 'urgent';
  isPinned: boolean;
  expiresAt?: string;
  createdAt: string;
}

export interface Assignment {
  id: number;
  title: string;
  description: string;
  assignmentType: 'homework' | 'project' | 'quiz' | 'exam' | 'lab';
  totalPoints: number;
  dueDate: string;
  lateSubmissionAllowed: boolean;
  latePenaltyPercent?: number;
  attachments?: any[];
}

export interface Submission {
  id: number;
  assignmentTitle: string;
  courseName: string;
  courseCode: string;
  status: 'draft' | 'submitted' | 'graded' | 'late';
  submittedAt?: string;
  grade?: number;
  totalPoints: number;
  feedback?: string;
  dueDate: string;
}

export interface Achievement {
  id: number;
  name: string;
  description: string;
  category: 'academic' | 'participation' | 'leadership' | 'special';
  iconUrl?: string;
  points: number;
  earned?: boolean;
  earnedAt?: string;
}
