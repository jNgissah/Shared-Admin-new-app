export const API_CONFIG = {
  BASE_URL: 'http://localhost:3008',
  TIMEOUT: 180000, // 3 minutes
  UPLOAD_TIMEOUT: 300000, // 5 minutes
  
  ENDPOINTS: {
    AUTH: {
      LOGIN: '/api/schools/login',
      REFRESH: '/api/schools/refresh',
      ME: '/api/schools/me',
      LOGOUT: '/api/schools/logout',
    },
    STUDENTS: {
      GET_DATA: '/api/students/getstudentdata/',
      REGISTER: '/api/students/registerstudent',
      /** Daily canteen ledger on `student.canteen` (not term finance). */
      PAY_CANTEEN: '/api/students/paycanteen',
      PAY_FEES: '/api/students/payfees/',
      DISCOUNT: '/api/students/discount/',
      ADD_DEBT: '/api/students/adddebt/',
      UPDATE_IMAGE: '/api/students/updateimage/',
      PAY_CHARGES: '/api/students/paycharges/',
      ATTENDANCE: '/api/students/attendance',
    },
    CLASS: {
      GET_DATA: '/api/class/getclassdata1/',
      CLASS_FEES: '/api/class/classfees/',
    },
    TEACHERS: {
      GET_DATA: '/api/teachers/getteacherdata/',
      UPDATE_SALARY: '/api/teachers/updatesalary/',
    },
    SCHOOLS: {
      GET_DATA: '/api/schools/getschooldata/',
      UPDATE: '/api/schools/update/',
    },
    FINANCIAL: {
      SCHOOL_FEES: '/api/schoolfees/',
      CANTEEN_FEES: '/api/canteenfees/',
      SALARIES: '/api/salaries/',
      EXPENSES: '/api/expenditure/',
      /** POST body: { term, expenses, balance, schoolID } — matches web `addexpenses` */
      EXPENSES_ADD: '/api/expenditure/addexpenses/',
    },
    /**
     * Staff attendance + school geofence — server/routes/staffAttendance.js (mount: /api/attendance)
     * Aligned with shared admin `src/components/StaffAttendance.js` (mark-manual, GPS check-in).
     */
    ATTENDANCE: {
      CHECKIN_GPS: '/api/attendance/checkin-gps',
      CHECKOUT_GPS: '/api/attendance/checkout-gps',
      MARK_MANUAL: '/api/attendance/mark-manual',
      SCHOOL_LOCATION_POST: '/api/attendance/school-location',
      schoolLocation: (schoolID: string) => `/api/attendance/school-location/${encodeURIComponent(schoolID)}`,
      schoolStaffAttendance: (schoolID: string) =>
        `/api/attendance/school/${encodeURIComponent(schoolID)}/attendance`,
      /** Flattened rows — query: startDate, endDate, staffId, status */
      records: (schoolID: string) => `/api/attendance/records/${encodeURIComponent(schoolID)}`,
      /** Summary + staffBreakdown + attendanceRecords — query: startDate, endDate, filter, week, month, year */
      reports: (schoolID: string) => `/api/attendance/reports/${encodeURIComponent(schoolID)}`,
      VALIDATE_LOCATION: '/api/attendance/validate-location',
    },
    COMMUNICATION: {
      ANNOUNCEMENTS: '/api/announcements/',
      ANNOUNCEMENT_ADD: '/api/announcement/addannouncement',
      /** Whole-school guardian SMS (shared admin: `api/students/bulksms/`) */
      BULK_SMS: '/api/students/bulksms/',
      /** One-class guardian SMS (shared admin: `api/students/classbulksms/`) */
      CLASS_BULK_SMS: '/api/students/classbulksms/',
      MESSAGES: '/api/messages/',
      CIRCULARS: '/api/circulars/',
    },
  },
};

export const SOCKET_CONFIG = {
  URL: 'http://localhost:3008',
  OPTIONS: {
    transports: ['websocket'],
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionAttempts: 5,
  },
};

export const APP_CONFIG = {
  NAME: 'SIS Revolution',
  VERSION: '1.0.0',
  DEBOUNCE_DELAY: 300,
  PAGINATION_LIMIT: 20,
};
