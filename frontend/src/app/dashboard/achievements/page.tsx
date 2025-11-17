'use client';

import { useEffect, useState } from 'react';
import { achievementsApi } from '@/lib/api';
import { toast } from 'react-toastify';
import { Award, Trophy, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function AchievementsPage() {
  const [achievements, setAchievements] = useState<any[]>([]);
  const [myAchievements, setMyAchievements] = useState<any>({});
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<'all' | 'earned' | 'leaderboard'>('earned');

  useEffect(() => {
    loadData();
  }, [view]);

  const loadData = async () => {
    try {
      setLoading(true);
      if (view === 'earned') {
        const data: any = await achievementsApi.getMyAchievements();
        setMyAchievements(data);
      } else if (view === 'leaderboard') {
        const data: any = await achievementsApi.getLeaderboard(20);
        setLeaderboard(data.leaderboard || []);
      } else {
        const data: any = await achievementsApi.getAll();
        setAchievements(data.achievements || []);
      }
    } catch (error) {
      toast.error('Failed to load achievements');
    } finally {
      setLoading(false);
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
            <h1 className="text-2xl font-bold text-gray-900">Achievements</h1>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6">
          <div className="flex space-x-4 border-b">
            <button
              onClick={() => setView('earned')}
              className={`px-4 py-2 font-medium ${
                view === 'earned'
                  ? 'text-primary-600 border-b-2 border-primary-600'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              My Achievements
            </button>
            <button
              onClick={() => setView('all')}
              className={`px-4 py-2 font-medium ${
                view === 'all'
                  ? 'text-primary-600 border-b-2 border-primary-600'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              All Achievements
            </button>
            <button
              onClick={() => setView('leaderboard')}
              className={`px-4 py-2 font-medium ${
                view === 'leaderboard'
                  ? 'text-primary-600 border-b-2 border-primary-600'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Leaderboard
            </button>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
          </div>
        ) : view === 'earned' ? (
          <>
            <div className="bg-gradient-to-r from-yellow-400 to-orange-500 rounded-lg p-6 text-white mb-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold mb-2">Your Progress</h2>
                  <p className="text-lg">
                    {myAchievements.achievementCount || 0} achievements earned
                  </p>
                </div>
                <div className="text-center">
                  <Trophy size={48} />
                  <p className="text-2xl font-bold mt-2">{myAchievements.totalPoints || 0}</p>
                  <p className="text-sm">Total Points</p>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {myAchievements.achievements?.length > 0 ? (
                myAchievements.achievements.map((achievement: any) => (
                  <div
                    key={achievement.id}
                    className="bg-white rounded-lg shadow p-6 border-2 border-yellow-400"
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <h3 className="text-lg font-bold text-gray-900">{achievement.name}</h3>
                        <p className="text-sm text-gray-600">{achievement.category}</p>
                      </div>
                      <Award className="text-yellow-500" size={32} />
                    </div>
                    <p className="text-sm text-gray-600 mb-4">{achievement.description}</p>
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-yellow-600">
                        {achievement.points} points
                      </span>
                      <span className="text-xs text-gray-500">
                        {new Date(achievement.earnedAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="col-span-full text-center py-12 text-gray-500">
                  No achievements earned yet
                </div>
              )}
            </div>
          </>
        ) : view === 'leaderboard' ? (
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Rank
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Student
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Achievements
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Points
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {leaderboard.map((entry) => (
                  <tr key={entry.userId}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`text-lg font-bold ${
                          entry.rank === 1
                            ? 'text-yellow-500'
                            : entry.rank === 2
                            ? 'text-gray-400'
                            : entry.rank === 3
                            ? 'text-orange-600'
                            : 'text-gray-900'
                        }`}
                      >
                        #{entry.rank}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">
                        {entry.firstName} {entry.lastName}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">{entry.achievementCount}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-semibold text-primary-600">
                        {entry.totalPoints}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {achievements.map((achievement) => (
              <div
                key={achievement.id}
                className={`bg-white rounded-lg shadow p-6 ${
                  achievement.earned ? 'border-2 border-yellow-400' : ''
                }`}
              >
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="text-lg font-bold text-gray-900">{achievement.name}</h3>
                    <p className="text-sm text-gray-600">{achievement.category}</p>
                  </div>
                  <Award
                    className={achievement.earned ? 'text-yellow-500' : 'text-gray-400'}
                    size={32}
                  />
                </div>
                <p className="text-sm text-gray-600 mb-4">{achievement.description}</p>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-primary-600">
                    {achievement.points} points
                  </span>
                  {achievement.earned && (
                    <span className="px-2 py-1 bg-yellow-100 text-yellow-800 text-xs font-medium rounded">
                      Earned
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
