'use client';

import { useEffect, useState } from 'react';
import { coursesApi } from '@/lib/api';
import { toast } from 'react-toastify';
import { BookOpen, Users, Calendar, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function CoursesPage() {
  const [courses, setCourses] = useState<any[]>([]);
  const [enrollments, setEnrollments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<'available' | 'enrolled'>('enrolled');

  useEffect(() => {
    loadData();
  }, [view]);

  const loadData = async () => {
    try {
      setLoading(true);
      if (view === 'enrolled') {
        const data: any = await coursesApi.getMyEnrollments();
        setEnrollments(data.enrollments || []);
      } else {
        const data: any = await coursesApi.getAll();
        setCourses(data.courses || []);
      }
    } catch (error) {
      toast.error('Failed to load courses');
    } finally {
      setLoading(false);
    }
  };

  const handleEnroll = async (courseId: number) => {
    try {
      await coursesApi.enroll(courseId);
      toast.success('Successfully enrolled in course!');
      loadData();
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to enroll');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center">
            <Link href="/dashboard" className="mr-4 text-gray-600 hover:text-gray-900">
              <ArrowLeft size={24} />
            </Link>
            <h1 className="text-2xl font-bold text-gray-900">Courses</h1>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6">
          <div className="flex space-x-4 border-b">
            <button
              onClick={() => setView('enrolled')}
              className={`px-4 py-2 font-medium ${
                view === 'enrolled'
                  ? 'text-primary-600 border-b-2 border-primary-600'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              My Courses
            </button>
            <button
              onClick={() => setView('available')}
              className={`px-4 py-2 font-medium ${
                view === 'available'
                  ? 'text-primary-600 border-b-2 border-primary-600'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Available Courses
            </button>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
          </div>
        ) : view === 'enrolled' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {enrollments.length > 0 ? (
              enrollments.map((enrollment) => (
                <div key={enrollment.id} className="bg-white rounded-lg shadow p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h3 className="text-lg font-bold text-gray-900">{enrollment.code}</h3>
                      <p className="text-sm text-gray-600">{enrollment.name}</p>
                    </div>
                    <BookOpen className="text-primary-600" size={24} />
                  </div>
                  <div className="space-y-2">
                    <p className="text-sm text-gray-600">
                      Instructor: {enrollment.instructorName}
                    </p>
                    <p className="text-sm text-gray-600">Credits: {enrollment.credits}</p>
                    <p className="text-sm">
                      <span
                        className={`px-2 py-1 rounded text-xs font-medium ${
                          enrollment.status === 'enrolled'
                            ? 'bg-green-100 text-green-800'
                            : 'bg-gray-100 text-gray-800'
                        }`}
                      >
                        {enrollment.status}
                      </span>
                    </p>
                    {enrollment.grade && (
                      <p className="text-sm text-gray-600">Grade: {enrollment.grade}</p>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div className="col-span-full text-center py-12 text-gray-500">
                No enrolled courses yet
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {courses.length > 0 ? (
              courses.map((course) => (
                <div key={course.id} className="bg-white rounded-lg shadow p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h3 className="text-lg font-bold text-gray-900">{course.code}</h3>
                      <p className="text-sm text-gray-600">{course.name}</p>
                    </div>
                    <BookOpen className="text-primary-600" size={24} />
                  </div>
                  <p className="text-sm text-gray-600 mb-4 line-clamp-2">{course.description}</p>
                  <div className="space-y-2 mb-4">
                    <p className="text-sm text-gray-600">Instructor: {course.instructorName}</p>
                    <p className="text-sm text-gray-600">Credits: {course.credits}</p>
                    <p className="text-sm text-gray-600">
                      {course.semester} {course.year}
                    </p>
                    <p className="text-sm text-gray-600 flex items-center">
                      <Users size={14} className="mr-1" />
                      {course.enrolledCount}/{course.maxStudents} enrolled
                    </p>
                  </div>
                  <button
                    onClick={() => handleEnroll(course.id)}
                    disabled={course.enrolledCount >= course.maxStudents}
                    className="w-full bg-primary-600 text-white py-2 px-4 rounded hover:bg-primary-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
                  >
                    {course.enrolledCount >= course.maxStudents ? 'Full' : 'Enroll'}
                  </button>
                </div>
              ))
            ) : (
              <div className="col-span-full text-center py-12 text-gray-500">
                No courses available
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
