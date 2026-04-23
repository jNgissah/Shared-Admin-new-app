import axios from 'axios';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_CONFIG } from '../utils/constants';

// Create axios instance with default config matching shared-admin-app
const axiosInstance = axios.create({
  baseURL: API_CONFIG.BASE_URL, // http://localhost:3008
  timeout: API_CONFIG.TIMEOUT,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor — attach JWT from localStorage (web) or AsyncStorage (native).
axiosInstance.interceptors.request.use(
  async (config) => {
    try {
      if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
        const adminData = localStorage.getItem('user_sis');
        if (adminData) {
          const parsed = JSON.parse(adminData);
          if (parsed?.token || parsed?.accessToken) {
            config.headers.Authorization = `Bearer ${parsed.token || parsed.accessToken}`;
          }
        }
      } else {
        const adminData = await AsyncStorage.getItem('user_sis');
        if (adminData) {
          const parsed = JSON.parse(adminData);
          if (parsed?.token || parsed?.accessToken) {
            config.headers.Authorization = `Bearer ${parsed.token || parsed.accessToken}`;
          }
        }
      }
    } catch (e) {
      console.warn('Error parsing user data for auth header:', e);
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor
axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      console.error('Unauthorized access');
      // Could redirect to login if needed
    }
    return Promise.reject(error);
  }
);

export default axiosInstance;
