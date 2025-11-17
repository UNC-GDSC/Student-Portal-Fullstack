import axios, { AxiosInstance, AxiosRequestConfig } from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

class ApiClient {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: API_URL,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Request interceptor to add auth token
    this.client.interceptors.request.use(
      (config) => {
        const token = localStorage.getItem('token');
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Response interceptor for error handling
    this.client.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          window.location.href = '/login';
        }
        return Promise.reject(error);
      }
    );
  }

  async get<T>(url: string, config?: AxiosRequestConfig) {
    const response = await this.client.get<T>(url, config);
    return response.data;
  }

  async post<T>(url: string, data?: any, config?: AxiosRequestConfig) {
    const response = await this.client.post<T>(url, data, config);
    return response.data;
  }

  async put<T>(url: string, data?: any, config?: AxiosRequestConfig) {
    const response = await this.client.put<T>(url, data, config);
    return response.data;
  }

  async delete<T>(url: string, config?: AxiosRequestConfig) {
    const response = await this.client.delete<T>(url, config);
    return response.data;
  }
}

export const api = new ApiClient();

// Auth API
export const authApi = {
  register: (data: any) => api.post('/auth/register', data),
  login: (data: { email: string; password: string }) => api.post('/auth/login', data),
  googleAuth: (idToken: string) => api.post('/auth/google', { idToken }),
  getProfile: () => api.get('/auth/profile'),
};

// Courses API
export const coursesApi = {
  getAll: (params?: any) => api.get('/courses', { params }),
  getById: (id: number) => api.get(`/courses/${id}`),
  create: (data: any) => api.post('/courses', data),
  enroll: (courseId: number) => api.post('/courses/enroll', { courseId }),
  getMyEnrollments: () => api.get('/courses/my-enrollments'),
};

// Clubs API
export const clubsApi = {
  getAll: (params?: any) => api.get('/clubs', { params }),
  getById: (id: number) => api.get(`/clubs/${id}`),
  create: (data: any) => api.post('/clubs', data),
  join: (clubId: number) => api.post('/clubs/join', { clubId }),
  getMyMemberships: () => api.get('/clubs/my-memberships'),
};

// Events API
export const eventsApi = {
  getAll: (params?: any) => api.get('/events', { params }),
  getById: (id: number) => api.get(`/events/${id}`),
  create: (data: any) => api.post('/events', data),
  register: (eventId: number) => api.post('/events/register', { eventId }),
  getMyEvents: () => api.get('/events/my-events'),
};

// Announcements API
export const announcementsApi = {
  getAll: (params?: any) => api.get('/announcements', { params }),
  getById: (id: number) => api.get(`/announcements/${id}`),
  create: (data: any) => api.post('/announcements', data),
  update: (id: number, data: any) => api.put(`/announcements/${id}`, data),
  delete: (id: number) => api.delete(`/announcements/${id}`),
};

// Submissions API
export const submissionsApi = {
  getAssignments: (courseId: number) => api.get(`/submissions/assignments/${courseId}`),
  createAssignment: (data: any) => api.post('/submissions/assignments', data),
  submit: (assignmentId: number, data: any) => api.post(`/submissions/submit/${assignmentId}`, data),
  getMySubmissions: (params?: any) => api.get('/submissions/my-submissions', { params }),
  grade: (submissionId: number, data: any) => api.put(`/submissions/grade/${submissionId}`, data),
};

// Achievements API
export const achievementsApi = {
  getAll: (params?: any) => api.get('/achievements', { params }),
  getMyAchievements: () => api.get('/achievements/my-achievements'),
  getLeaderboard: (limit?: number) => api.get('/achievements/leaderboard', { params: { limit } }),
  award: (userId: number, achievementId: number) => api.post('/achievements/award', { userId, achievementId }),
};
