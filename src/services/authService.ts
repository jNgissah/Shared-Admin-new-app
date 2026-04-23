import AsyncStorage from '@react-native-async-storage/async-storage';
import axiosInstance from './api';
import { API_CONFIG } from '../utils/constants';

interface LoginResponse {
  success: boolean;
  message?: string;
  user?: any;
  accessToken?: string;
  refreshToken?: string;
  adminData?: any;
}

class AuthService {
  /**
   * Login - matches server/routes/schools.js endpoint
   * POST /api/schools/login
   * Body: { email, password }
   */
  async login(email: string, password: string): Promise<LoginResponse> {
    try {
      console.log('🔵 Attempting login to:', API_CONFIG.BASE_URL + API_CONFIG.ENDPOINTS.AUTH.LOGIN);
      console.log('🔵 Login email:', email);
      
      const response = await axiosInstance.post(
        API_CONFIG.ENDPOINTS.AUTH.LOGIN,
        {
          email, // Server expects 'email', not 'username'
          password,
        },
        {
          timeout: 180000, // 3 minutes
          headers: {
            'Content-Type': 'application/json',
          },
          // Remove Authorization header if it exists (for login, we don't need auth)
          transformRequest: [
            (data, headers) => {
              delete headers.Authorization;
              return JSON.stringify(data);
            },
          ],
        }
      );

      console.log('✅ Login response status:', response.status);
      console.log('✅ Login response data keys:', Object.keys(response.data || {}));

      if (response.status === 200) {
        const responseData = response.data;
        let accessToken, refreshToken, user, adminData;

        // Server returns: { success: true, user: principal, accessToken, refreshToken }
        if (responseData.success && responseData.user) {
          // JWT token response structure
          accessToken = responseData.accessToken;
          refreshToken = responseData.refreshToken;
          user = responseData.user;

          // For schools, user is the full school object
          // For teachers, user is the full teacher object
          adminData = {
            ...user,
            // Ensure positiondescription for schools (defaults to Administrator)
            positiondescription: user.positiondescription || 'Administrator',
          };
        } else if (responseData._id || responseData.schoolID) {
          // Legacy response - direct school/teacher object (no wrapper)
          adminData = responseData;
          user = {
            _id: responseData._id,
            schoolID: responseData.schoolID,
            schoolname: responseData.schoolname,
            email: responseData.email,
            country: responseData.country,
            currency: responseData.currency,
            locale: responseData.locale,
            status: responseData.status,
            smsID: responseData.smsID,
            class_: responseData.class_,
            positiondescription: responseData.positiondescription || 'Administrator',
            // Include all other fields from response
            ...responseData,
          };
          adminData = user;
        } else {
          // Fallback - use responseData directly
          adminData = responseData;
          user = responseData;
        }

        // CRITICAL: Ensure schoolID is present (required for all operations)
        if (!adminData.schoolID && user?.schoolID) {
          adminData.schoolID = user.schoolID;
        }

        // Ensure positiondescription is set (defaults to Administrator for schools)
        if (!adminData.positiondescription) {
          adminData.positiondescription = user?.positiondescription || 'Administrator';
        }

        // Ensure all critical school fields are present
        if (!adminData.schoolname && user?.schoolname) {
          adminData.schoolname = user.schoolname;
        }

        if (!adminData.email && user?.email) {
          adminData.email = user.email;
        }

        console.log('✅ Login successful - schoolID:', adminData.schoolID);
        console.log('✅ Login successful - schoolname:', adminData.schoolname);
        console.log('✅ Login successful - has tokens:', !!(accessToken && refreshToken));

        return {
          success: true,
          user: user || adminData,
          accessToken,
          refreshToken,
          adminData,
        };
      }

      return {
        success: false,
        message: 'Login failed',
      };
    } catch (error: any) {
      console.error('Login error:', error);
      
      // Handle specific error status codes
      if (error.response) {
        const status = error.response.status;
        const responseData = error.response.data;

        let message = 'Login failed';
        
        switch (status) {
          case 202:
            message = 'Wrong password';
            break;
          case 203:
            message = 'Your account is not active';
            break;
          case 204:
            message = 'Account not found';
            break;
          case 206:
            message = 'No access';
            break;
          case 208:
            message = 'Your account is not active';
            break;
          default:
            message = responseData?.error || responseData?.message || responseData || message;
        }

        throw new Error(message);
      }

      throw error;
    }
  }

  /**
   * Logout - remove `user_sis` from every place it may be stored.
   * Clears both localStorage (web) and AsyncStorage (native; also used by some Expo web builds).
   */
  async logout(): Promise<void> {
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        window.localStorage.removeItem('user_sis');
      } catch (e) {
        console.warn('authService.logout: localStorage', e);
      }
    }
    try {
      await AsyncStorage.removeItem('user_sis');
    } catch (e) {
      console.warn('authService.logout: AsyncStorage', e);
    }
  }

  /**
   * Check if user is authenticated
   */
  async isAuthenticated(): Promise<boolean> {
    try {
      const { Platform } = await import('react-native');
      let userData: string | null = null;

      if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
        userData = localStorage.getItem('user_sis');
      } else {
        userData = await AsyncStorage.getItem('user_sis');
      }

      if (userData) {
        const parsed = JSON.parse(userData);
        return !!parsed?.schoolID;
      }

      return false;
    } catch (error) {
      console.error('Auth check error:', error);
      return false;
    }
  }
}

export default new AuthService();

// Export login function for convenience
export const login = (email: string, password: string) => {
  return new AuthService().login(email, password);
};
