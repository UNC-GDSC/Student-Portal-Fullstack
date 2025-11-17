'use client';

import { useEffect, useState } from 'react';
import { clubsApi } from '@/lib/api';
import { toast } from 'react-toastify';
import { Users, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function ClubsPage() {
  const [clubs, setClubs] = useState<any[]>([]);
  const [memberships, setMemberships] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<'available' | 'joined'>('joined');

  useEffect(() => {
    loadData();
  }, [view]);

  const loadData = async () => {
    try {
      setLoading(true);
      if (view === 'joined') {
        const data: any = await clubsApi.getMyMemberships();
        setMemberships(data.memberships || []);
      } else {
        const data: any = await clubsApi.getAll();
        setClubs(data.clubs || []);
      }
    } catch (error) {
      toast.error('Failed to load clubs');
    } finally {
      setLoading(false);
    }
  };

  const handleJoin = async (clubId: number) => {
    try {
      await clubsApi.join(clubId);
      toast.success('Successfully joined club!');
      loadData();
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to join club');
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
            <h1 className="text-2xl font-bold text-gray-900">Clubs</h1>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6">
          <div className="flex space-x-4 border-b">
            <button
              onClick={() => setView('joined')}
              className={`px-4 py-2 font-medium ${
                view === 'joined'
                  ? 'text-primary-600 border-b-2 border-primary-600'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              My Clubs
            </button>
            <button
              onClick={() => setView('available')}
              className={`px-4 py-2 font-medium ${
                view === 'available'
                  ? 'text-primary-600 border-b-2 border-primary-600'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              All Clubs
            </button>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
          </div>
        ) : view === 'joined' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {memberships.length > 0 ? (
              memberships.map((membership) => (
                <div key={membership.id} className="bg-white rounded-lg shadow p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h3 className="text-lg font-bold text-gray-900">{membership.name}</h3>
                      <p className="text-sm text-gray-600">{membership.category}</p>
                    </div>
                    <Users className="text-green-600" size={24} />
                  </div>
                  <p className="text-sm text-gray-600 mb-4 line-clamp-2">
                    {membership.description}
                  </p>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">
                      {membership.memberCount} members
                    </span>
                    <span
                      className={`px-2 py-1 rounded text-xs font-medium ${
                        membership.role === 'president'
                          ? 'bg-purple-100 text-purple-800'
                          : membership.role === 'officer'
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-green-100 text-green-800'
                      }`}
                    >
                      {membership.role}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <div className="col-span-full text-center py-12 text-gray-500">
                No club memberships yet
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {clubs.length > 0 ? (
              clubs.map((club) => (
                <div key={club.id} className="bg-white rounded-lg shadow p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h3 className="text-lg font-bold text-gray-900">{club.name}</h3>
                      <p className="text-sm text-gray-600">{club.category}</p>
                    </div>
                    <Users className="text-green-600" size={24} />
                  </div>
                  <p className="text-sm text-gray-600 mb-4 line-clamp-3">{club.description}</p>
                  <div className="space-y-2 mb-4">
                    {club.presidentName && (
                      <p className="text-sm text-gray-600">President: {club.presidentName}</p>
                    )}
                    <p className="text-sm text-gray-600">{club.memberCount} members</p>
                  </div>
                  <button
                    onClick={() => handleJoin(club.id)}
                    className="w-full bg-green-600 text-white py-2 px-4 rounded hover:bg-green-700"
                  >
                    Join Club
                  </button>
                </div>
              ))
            ) : (
              <div className="col-span-full text-center py-12 text-gray-500">
                No clubs available
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
