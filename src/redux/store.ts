import { configureStore, createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import DataService from '../services/dataService';

// Create minimal reducers that match the main app structure
// These will work with the dashboard and can be populated from API calls

const adminSlice = createSlice({
  name: "admin",
  initialState: {} as Record<string, unknown>,
  reducers: {
    setAdmin: (state, action) => action.payload,
    /** Clears the signed-in user (e.g. log out) */
    clearAdmin: () => ({}),
  },
});

const studentsSlice = createSlice({
  name: "students",
  initialState: { data: [], loading: false, error: null },
  reducers: {
    getdata: (state, action) => {
      state.data = action.payload.data || action.payload || [];
      state.loading = false;
      state.error = null;
    },
    addStudent: (state, action) => {
      state.data = [...state.data, action.payload];
    },
  },
});

const teachersSlice = createSlice({
  name: "teachers",
  initialState: { data: [], loading: false, error: null },
  reducers: {
    getdata: (state, action) => {
      state.data = action.payload.data || action.payload || [];
      state.loading = false;
      state.error = null;
    },
  },
});

const expensesSlice = createSlice({
  name: "expenses",
  initialState: { data: [], loading: false, error: null },
  reducers: {
    getdata: (state, action) => {
      state.data = action.payload.data || action.payload || [];
      state.loading = false;
      state.error = null;
    },
  },
});

const schooldetailsSlice = createSlice({
  name: "schooldetails",
  initialState: { data: [], loading: false, error: null },
  reducers: {
    getdata: (state, action) => {
      state.data = action.payload.data || action.payload || [];
      state.loading = false;
      state.error = null;
    },
  },
});

const classSlice = createSlice({
  name: "class",
  initialState: { data: [], loading: false, error: null },
  reducers: {
    getdata: (state, action) => {
      state.data = action.payload.data || action.payload || [];
      state.loading = false;
      state.error = null;
    },
  },
});

const offlineSlice = createSlice({
  name: "offline",
  initialState: { isOffline: false },
  reducers: {
    setOffline: (state, action) => ({ ...state, isOffline: action.payload }),
  },
});

const announcementSlice = createSlice({
  name: "announcement",
  initialState: { data: [], loading: false, error: null },
  reducers: {
    getdata: (state, action) => {
      state.data = action.payload.data || action.payload || [];
      state.loading = false;
      state.error = null;
    },
  },
});

const messagesSlice = createSlice({
  name: "messages",
  initialState: [],
  reducers: {
    getdata: (state, action) => action.payload.data || action.payload || [],
  },
});

const chatSlice = createSlice({
  name: "chat",
  initialState: [],
  reducers: {
    getdata: (state, action) => action.payload.data || action.payload || [],
  },
});

const sirenSlice = createSlice({
  name: "siren",
  initialState: [],
  reducers: {
    getdata: (state, action) => action.payload.data || action.payload || [],
  },
});

const assetsSlice = createSlice({
  name: "assets",
  initialState: [],
  reducers: {
    getdata: (state, action) => action.payload.data || action.payload || [],
  },
});

const salesSlice = createSlice({
  name: "sales",
  initialState: { sales: [] },
  reducers: {
    getdata: (state, action) => {
      return {
        ...state,
        sales: action.payload.data || action.payload.sales || action.payload || []
      };
    },
  },
});

const accountingSlice = createSlice({
  name: "accounting",
  initialState: [],
  reducers: {
    getdata: (state, action) => action.payload.data || action.payload || [],
  },
});

const schoolsSlice = createSlice({
  name: "schools",
  initialState: [],
  reducers: {
    getdata: (state, action) => action.payload.data || action.payload || [],
  },
});

export default configureStore({
  reducer: {
    assets: assetsSlice.reducer,
    siren: sirenSlice.reducer,
    admin: adminSlice.reducer,
    schools: schoolsSlice.reducer,
    students: studentsSlice.reducer,
    teachers: teachersSlice.reducer,
    expenses: expensesSlice.reducer,
    schooldetails: schooldetailsSlice.reducer,
    class: classSlice.reducer,
    offline: offlineSlice.reducer,
    announcement: announcementSlice.reducer,
    messages: messagesSlice.reducer,
    chat: chatSlice.reducer,
    sales: salesSlice.reducer,
    accounting: accountingSlice.reducer,
  },
});

// Create async thunks for data fetching
export const fetchBulkData = createAsyncThunk(
  'data/fetchBulkData',
  async (schoolID: string, { rejectWithValue, dispatch }) => {
    try {
      const data = await DataService.getBulkData(schoolID);
      
      // Dispatch individual data to respective slices (matching server response)
      if (data.students) {
        dispatch(getStudentsData({ data: data.students }));
      }
      if (data.classes) {
        dispatch(getClassData({ data: data.classes }));
      }
      if (data.teachers) {
        dispatch(getTeachersData({ data: data.teachers }));
      }
      if (data.expenses) {
        dispatch(getExpensesData({ data: data.expenses }));
      }
      if (data.schoolDetails) {
        dispatch(getSchoolDetailsData({ data: data.schoolDetails }));
      }
      if (data.announcements) {
        dispatch(getAnnouncementData({ data: data.announcements }));
      }
      if (data.sales && Array.isArray(data.sales)) {
        dispatch(getSalesData({ data: data.sales }));
      } else {
        // Older API without sales in bulk: fetch sales separately
        try {
          const salesList = await DataService.getSales(schoolID);
          if (Array.isArray(salesList) && salesList.length > 0) {
            dispatch(getSalesData({ data: salesList }));
          }
        } catch {
          // ignore; sales stay empty
        }
      }
      
      return data;
    } catch (error: any) {
      return rejectWithValue(error.message);
    }
  }
);

export const fetchStudents = createAsyncThunk(
  'students/fetchStudents',
  async ({ schoolID, status = 'Active' }: { schoolID: string; status?: string }, { rejectWithValue }) => {
    try {
      const data = await DataService.getStudents(schoolID, status);
      return data;
    } catch (error: any) {
      return rejectWithValue(error.message);
    }
  }
);

export const fetchTeachers = createAsyncThunk(
  'teachers/fetchTeachers',
  async ({ schoolID, status = 'Active' }: { schoolID: string; status?: string }, { rejectWithValue }) => {
    try {
      const data = await DataService.getTeachers(schoolID, status);
      return data;
    } catch (error: any) {
      return rejectWithValue(error.message);
    }
  }
);

export const fetchClasses = createAsyncThunk(
  'class/fetchClasses',
  async ({ schoolID, status = 'Active' }: { schoolID: string; status?: string }, { rejectWithValue }) => {
    try {
      const data = await DataService.getClasses(schoolID, status);
      return data;
    } catch (error: any) {
      return rejectWithValue(error.message);
    }
  }
);

export const fetchSchoolDetails = createAsyncThunk(
  'schooldetails/fetchSchoolDetails',
  async (schoolID: string, { rejectWithValue }) => {
    try {
      const data = await DataService.getSchoolDetails(schoolID);
      return data;
    } catch (error: any) {
      return rejectWithValue(error.message);
    }
  }
);

export const fetchExpenses = createAsyncThunk(
  'expenses/fetchExpenses',
  async (schoolID: string, { rejectWithValue }) => {
    try {
      const data = await DataService.getExpenses(schoolID);
      return data;
    } catch (error: any) {
      return rejectWithValue(error.message);
    }
  }
);

export const fetchSales = createAsyncThunk(
  'sales/fetchSales',
  async (schoolID: string, { rejectWithValue }) => {
    try {
      const data = await DataService.getSales(schoolID);
      return data;
    } catch (error: any) {
      return rejectWithValue(error.message);
    }
  }
);

// Export actions for use in components
export const { setAdmin, clearAdmin } = adminSlice.actions;
export const { getdata: getStudentsData, addStudent } = studentsSlice.actions;
export const { getdata: getTeachersData } = teachersSlice.actions;
export const { getdata: getExpensesData } = expensesSlice.actions;
export const { getdata: getSchoolDetailsData } = schooldetailsSlice.actions;
export const { getdata: getClassData } = classSlice.actions;
export const { getdata: getSalesData } = salesSlice.actions;
export const { getdata: getAnnouncementData } = announcementSlice.actions;
