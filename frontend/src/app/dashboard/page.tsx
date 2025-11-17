'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/stores/authStore';
import { coursesApi, clubsApi, eventsApi, announcementsApi, achievementsApi } from '@/lib/api';
import { toast } from 'react-toastify';
import {
  BookOpen,
  Users,
  Calendar,
  Award,
  Bell,
  LogOut,
  User,
  FileText,
  TrendingUp,
} from 'lucide-react';
import Link from 'next/link';

export default function DashboardPage() {
  const router = useRouter();
  const { user, isAuthenticated, logout, initializeAuth } = useAuthStore();
  const [stats, setStats] = useState({
    courses: 0,
    clubs: 0,
    upcomingEvents: 0,
    achievements: 0,
    totalPoints: 0,
  });
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [upcomingEvents, setUpcomingEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    initializeAuth();
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
    } else {
      loadDashboardData();
    }
  }, [isAuthenticated]);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      const [coursesData, clubsData, eventsData, announcementsData, achievementsData]: any =
        await Promise.all([
          coursesApi.getMyEnrollments(),
          clubsApi.getMyMemberships(),
          eventsApi.getMyEvents(),
          announcementsApi.getAll({ limit: 5 }),
          achievementsApi.getMyAchievements(),
        ]);

      setStats({
        courses: coursesData.enrollments?.length || 0,
        clubs: clubsData.memberships?.length || 0,
        upcomingEvents: eventsData.events?.length || 0,
        achievements: achievementsData.achievementCount || 0,
        totalPoints: achievementsData.totalPoints || 0,
      });

      setAnnouncements(announcementsData.announcements?.slice(0, 5) || []);
      setUpcomingEvents(eventsData.events?.slice(0, 5) || []);
    } catch (error: any) {
      console.error('Failed to load dashboard data:', error);
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Student Portal</h1>
              <p className="text-sm text-gray-600">
                Welcome back, {user?.firstName} {user?.lastName}!
              </p>
            </div>
            <div className="flex items-center space-x-4">
              <Link
                href="/dashboard/profile"
                className="flex items-center space-x-2 text-gray-700 hover:text-primary-600"
              >
                <User size={20} />
                <span className="hidden sm:inline">Profile</span>
              </Link>
              <button
                onClick={handleLogout}
                className="flex items-center space-x-2 text-gray-700 hover:text-red-600"
              >
                <LogOut size={20} />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
          <Link
            href="/dashboard/courses"
            className="bg-white p-6 rounded-lg shadow hover:shadow-md transition"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">My Courses</p>
                <p className="text-2xl font-bold text-gray-900">{stats.courses}</p>
              </div>
              <BookOpen className="text-primary-600" size={32} />
            </div>
          </Link>

          <Link
            href="/dashboard/clubs"
            className="bg-white p-6 rounded-lg shadow hover:shadow-md transition"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">My Clubs</p>
                <p className="text-2xl font-bold text-gray-900">{stats.clubs}</p>
              </div>
              <Users className="text-green-600" size={32} />
            </div>
          </Link>

          <Link
            href="/dashboard/events"
            className="bg-white p-6 rounded-lg shadow hover:shadow-md transition"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Upcoming Events</p>
                <p className="text-2xl font-bold text-gray-900">{stats.upcomingEvents}</p>
              </div>
              <Calendar className="text-blue-600" size={32} />
            </div>
          </Link>

          <Link
            href="/dashboard/achievements"
            className="bg-white p-6 rounded-lg shadow hover:shadow-md transition"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Achievements</p>
                <p className="text-2xl font-bold text-gray-900">{stats.achievements}</p>
              </div>
              <Award className="text-yellow-600" size={32} />
            </div>
          </Link>

          <div className="bg-gradient-to-br from-purple-500 to-indigo-600 p-6 rounded-lg shadow text-white">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm opacity-90">Total Points</p>
                <p className="text-2xl font-bold">{stats.totalPoints}</p>
              </div>
              <TrendingUp size={32} />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Recent Announcements */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-gray-900 flex items-center">
                <Bell className="mr-2" size={24} />
                Recent Announcements
              </h2>
              <Link
                href="/dashboard/announcements"
                className="text-sm text-primary-600 hover:text-primary-700"
              >
                View all
              </Link>
            </div>
            <div className="space-y-4">
              {announcements.length > 0 ? (
                announcements.map((announcement) => (
                  <div key={announcement.id} className="border-l-4 border-primary-500 pl-4 py-2">
                    <h3 className="font-semibold text-gray-900">{announcement.title}</h3>
                    <p className="text-sm text-gray-600 line-clamp-2">{announcement.content}</p>
                    <p className="text-xs text-gray-500 mt-1">
                      {announcement.authorName} •{' '}
                      {new Date(announcement.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                ))
              ) : (
                <p className="text-gray-500 text-center py-8">No announcements yet</p>
              )}
            </div>
          </div>

          {/* Upcoming Events */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-gray-900 flex items-center">
                <Calendar className="mr-2" size={24} />
                Upcoming Events
              </h2>
              <Link
                href="/dashboard/events"
                className="text-sm text-primary-600 hover:text-primary-700"
              >
                View all
              </Link>
            </div>
            <div className="space-y-4">
              {upcomingEvents.length > 0 ? (
                upcomingEvents.map((event) => (
                  <div key={event.id} className="flex items-start space-x-4">
                    <div className="bg-primary-100 p-3 rounded">
                      <Calendar className="text-primary-600" size={20} />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-900">{event.title}</h3>
                      <p className="text-sm text-gray-600">{event.location}</p>
                      <p className="text-xs text-gray-500 mt-1">
                        {new Date(event.startTime).toLocaleString()}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-gray-500 text-center py-8">No upcoming events</p>
              )}
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="mt-8 bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Quick Actions</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Link
              href="/dashboard/courses"
              className="flex flex-col items-center p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition"
            >
              <BookOpen className="text-primary-600 mb-2" size={32} />
              <span className="text-sm font-medium text-gray-900">Browse Courses</span>
            </Link>
            <Link
              href="/dashboard/clubs"
              className="flex flex-col items-center p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition"
            >
              <Users className="text-green-600 mb-2" size={32} />
              <span className="text-sm font-medium text-gray-900">Join Clubs</span>
            </Link>
            <Link
              href="/dashboard/submissions"
              className="flex flex-col items-center p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition"
            >
              <FileText className="text-blue-600 mb-2" size={32} />
              <span className="text-sm font-medium text-gray-900">My Submissions</span>
            </Link>
            <Link
              href="/dashboard/achievements"
              className="flex flex-col items-center p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition"
            >
              <Award className="text-yellow-600 mb-2" size={32} />
              <span className="text-sm font-medium text-gray-900">Achievements</span>
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
