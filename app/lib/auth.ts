import { getItemAsync, setItemAsync, deleteItemAsync } from 'expo-secure-store';
import { Platform } from 'react-native';
import axios, { AxiosInstance } from 'axios';

// Platform-specific storage functions
const storage = {
  getItem: async (key: string): Promise<string | null> => {
    if (Platform.OS === 'web') {
      return localStorage.getItem(key);
    } else {
      try {
        return await getItemAsync(key);
      } catch {
        console.warn('SecureStore not available, falling back to localStorage');
        return localStorage.getItem(key);
      }
    }
  },
  setItem: async (key: string, value: string): Promise<void> => {
    if (Platform.OS === 'web') {
      localStorage.setItem(key, value);
    } else {
      try {
        await setItemAsync(key, value);
      } catch {
        console.warn('SecureStore not available, falling back to localStorage');
        localStorage.setItem(key, value);
      }
    }
  },
  removeItem: async (key: string): Promise<void> => {
    if (Platform.OS === 'web') {
      localStorage.removeItem(key);
    } else {
      try {
        await deleteItemAsync(key);
      } catch {
        console.warn('SecureStore not available, falling back to localStorage');
        localStorage.removeItem(key);
      }
    }
  },
};

const resolveDefaultBaseUrl = () => {
  if (Platform.OS === 'web') return 'http://localhost:3000';
  if (Platform.OS === 'android') return 'http://192.168.1.9:3000';
  if (Platform.OS === 'ios') return 'http://localhost:3000';
  return 'http://localhost:3000';
};

// Base URL - prefer explicit EXPO_PUBLIC_API_URL (set to your machine IP when hitting from devices)
const BASE_URL = process.env.EXPO_PUBLIC_API_URL || resolveDefaultBaseUrl();

const API: AxiosInstance = axios.create({
  baseURL: `${BASE_URL}/api`,
  headers: {
    'Content-Type': 'application/json',
  },
});

const ACCESS_KEY = 'accessToken';
const REFRESH_KEY = 'refreshToken';

export async function saveTokens({ accessToken, refreshToken }: { accessToken: string; refreshToken: string; }) {
  await storage.setItem(ACCESS_KEY, accessToken);
  await storage.setItem(REFRESH_KEY, refreshToken);
  API.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`;
}

export async function loadAccessToken() {
  const t = await storage.getItem(ACCESS_KEY);
  if (t) API.defaults.headers.common['Authorization'] = `Bearer ${t}`;
  return t;
}

export async function getRefreshToken() {
  return await storage.getItem(REFRESH_KEY);
}

export async function clearTokens() {
  await storage.removeItem(ACCESS_KEY);
  await storage.removeItem(REFRESH_KEY);
  delete API.defaults.headers.common['Authorization'];
}

// Request interceptor to ensure Authorization header is always set
API.interceptors.request.use(
  async (config) => {
    // Always try to get the latest token before making requests
    const token = await storage.getItem(ACCESS_KEY);
    if (token && !config.headers.Authorization) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor: when we get 401 try to refresh, then retry original request once.
API.interceptors.response.use(
  (res) => res,
  async (error) => {
    const originalReq = error.config;
    if (!originalReq) throw error;

    if (error.response?.status === 401 && !originalReq._retry) {
      originalReq._retry = true;
      const refreshToken = await getRefreshToken();
      if (!refreshToken) {
        await clearTokens();
        throw error;
      }
      try {
        const { data } = await API.post('/auth/refresh', { refreshToken });
        if (data?.accessToken && data?.refreshToken) {
          await saveTokens({ accessToken: data.accessToken, refreshToken: data.refreshToken });
          originalReq.headers['Authorization'] = `Bearer ${data.accessToken}`;
          return API(originalReq);
        }
        // If refresh did not return tokens, clear and throw
        await clearTokens();
        throw error;
      } catch (e) {
        await clearTokens();
        throw e;
      }
    }
    throw error;
  }
);

// Convenience auth helpers
export async function loginRequest(email: string, password: string) {
  const res = await API.post('/auth/login', { email, password });
  // Expecting { accessToken, refreshToken, ... }
  if (res.data?.accessToken && res.data?.refreshToken) {
    await saveTokens({ accessToken: res.data.accessToken, refreshToken: res.data.refreshToken });
  }
  return res.data;
}

export async function signupRequest(name: string, email: string, password: string) {
  // server route is registered as POST /api/auth/register
  const res = await API.post('/auth/register', { name, email, password });
  return res.data;
}

export async function logoutRequest() {
  const refreshToken = await getRefreshToken();
  try {
    if (refreshToken) await API.post('/auth/logout', { refreshToken });
  } catch (err) {
    // ignore server logout errors, still clear tokens locally
    console.warn('logout request failed', err);
  }
  await clearTokens();
}

// Medicine API functions
export async function getMedicines() {
  const res = await API.get('/medicines');
  return res.data;
}

export async function addMedicine(medicineData: {
  name: string;
  dosage?: string;
  scheduleTime: string;
  repeatPattern?: 'once' | 'daily' | 'weekly' | 'custom';
  reminderEnabled?: boolean;
}) {
  const res = await API.post('/medicines', medicineData);
  return res.data;
}

export async function updateMedicineStatus(medicineId: string, status: 'upcoming' | 'taken' | 'missed') {
  const res = await API.patch(`/medicines/${medicineId}/status`, { status });
  return res.data;
}

// Vitals API functions
export async function getVitals(limit?: number) {
  const params = limit ? { limit } : {};
  const res = await API.get('/vitals', { params });
  return res.data;
}

export async function getLatestVitals() {
  const res = await API.get('/vitals/latest');
  return res.data;
}

export async function logVital(vitalData: {
  bloodPressure?: string;
  sugarLevel?: number;
  weight?: number;
}) {
  const res = await API.post('/vitals', vitalData);
  return res.data;
}

// Appointment API functions
export async function getAppointments(upcoming?: boolean) {
  const params = upcoming !== undefined ? { upcoming } : {};
  const res = await API.get('/appointments', { params });
  return res.data;
}

export async function addAppointment(appointmentData: {
  doctorName: string;
  date: string;
  location?: string;
  notes?: string;
}) {
  const res = await API.post('/appointments', appointmentData);
  return res.data;
}

export async function updateAppointment(appointmentId: string, appointmentData: {
  doctorName?: string;
  date?: string;
  location?: string;
  notes?: string;
}) {
  const res = await API.patch(`/appointments/${appointmentId}`, appointmentData);
  return res.data;
}

export async function deleteAppointment(appointmentId: string) {
  const res = await API.delete(`/appointments/${appointmentId}`);
  return res.data;
}

export default API;
