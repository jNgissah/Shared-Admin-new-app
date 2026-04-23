import axiosInstance from './api';
import { API_CONFIG } from '../utils/constants';

class DataService {
  /**
   * Fetch bulk data - matches server/routes/schools.js endpoint
   * POST /api/schools/getbulkdata
   * Returns: { students, classes, teachers, expenses, schoolDetails, announcements, timestamp }
   */
  async getBulkData(schoolID: string) {
    try {
      const response = await axiosInstance.post('/api/schools/getbulkdata', {
        schoolID,
      });
      
      // Server returns: { students, classes, teachers, expenses, schoolDetails, announcements, timestamp }
      return response.data;
    } catch (error: any) {
      console.error('Error fetching bulk data:', error);
      throw new Error(error.response?.data?.message || 'Failed to fetch data');
    }
  }

  /**
   * Fetch students data - matches server/routes/students.js
   * POST /api/students/getstudentdata/
   */
  async getStudents(schoolID: string, status: string = 'Active') {
    try {
      const response = await axiosInstance.post(API_CONFIG.ENDPOINTS.STUDENTS.GET_DATA, {
        status,
        schoolID,
      });
      return response.data;
    } catch (error: any) {
      console.error('Error fetching students:', error);
      throw new Error(error.response?.data?.message || 'Failed to fetch students');
    }
  }

  /**
   * Fetch teachers data - matches server/routes/teachers.js
   * POST /api/teachers/getteacherdata/
   */
  async getTeachers(schoolID: string, status: string = 'Active') {
    try {
      const response = await axiosInstance.post(API_CONFIG.ENDPOINTS.TEACHERS.GET_DATA, {
        status,
        schoolID,
      });
      return response.data;
    } catch (error: any) {
      console.error('Error fetching teachers:', error);
      throw new Error(error.response?.data?.message || 'Failed to fetch teachers');
    }
  }

  /**
   * Fetch classes data - matches server/routes/class.js
   * POST /api/class/getclassdata1/
   */
  async getClasses(schoolID: string, status: string = 'Active') {
    try {
      const response = await axiosInstance.post(API_CONFIG.ENDPOINTS.CLASS.GET_DATA, {
        status,
        schoolID,
      });
      return response.data;
    } catch (error: any) {
      console.error('Error fetching classes:', error);
      throw new Error(error.response?.data?.message || 'Failed to fetch classes');
    }
  }

  /**
   * Fetch school details - matches server/routes/schools.js
   * POST /api/schools/getschooldata/
   */
  async getSchoolDetails(schoolID: string) {
    try {
      const response = await axiosInstance.post(API_CONFIG.ENDPOINTS.SCHOOLS.GET_DATA, {
        schoolID,
      });
      return response.data;
    } catch (error: any) {
      console.error('Error fetching school details:', error);
      throw new Error(error.response?.data?.message || 'Failed to fetch school details');
    }
  }

  /**
   * Fetch expenses data - matches server/routes/expenditure.js
   * POST /api/expenditure/getexpensesdata
   */
  async getExpenses(schoolID: string) {
    try {
      const response = await axiosInstance.post('/api/expenditure/getexpensesdata', {
        schoolID,
      });
      return response.data;
    } catch (error: any) {
      console.error('Error fetching expenses:', error);
      throw new Error(error.response?.data?.message || 'Failed to fetch expenses');
    }
  }

  /**
   * Fetch sales data - matches server/routes/sales.js GET /api/sales/sales
   */
  async getSales(schoolID: string) {
    try {
      const response = await axiosInstance.get('/api/sales/sales', {
        params: { schoolID },
      });
      const payload = response.data;
      if (payload?.data && Array.isArray(payload.data)) {
        return payload.data;
      }
      return Array.isArray(payload) ? payload : [];
    } catch (error: any) {
      console.error('Error fetching sales:', error);
      throw new Error(error.response?.data?.message || 'Failed to fetch sales');
    }
  }

  /**
   * Fetch announcements - matches server/routes/announcement.js
   * POST /api/announcement/getannouncement/
   */
  async getAnnouncements(schoolID: string) {
    try {
      const response = await axiosInstance.post('/api/announcement/getannouncement/', {
        schoolID,
      });
      // Server filters announcements where to === undefined || to === "All"
      return response.data;
    } catch (error: any) {
      console.error('Error fetching announcements:', error);
      throw new Error(error.response?.data?.message || 'Failed to fetch announcements');
    }
  }
}

export default new DataService();
