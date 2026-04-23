import React, { useState, useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useDispatch, useSelector } from 'react-redux';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { setAdmin } from '../redux/store';
import LoginScreen from '../screens/Auth/LoginScreen';
import DashboardScreen from '../screens/Dashboard/DashboardScreen';
import StudentsListScreen from '../screens/Students/StudentsListScreen';
import StudentDetailsScreen from '../screens/Students/StudentDetailsScreen';
import MarkAttendanceScreen from '../screens/Attendance/MarkAttendanceScreen';
import StaffAttendanceScreen from '../screens/Attendance/StaffAttendanceScreen';
import ProcessPaymentScreen from '../screens/Financial/ProcessPaymentScreen';
import AddExpenseScreen from '../screens/Financial/AddExpenseScreen';
import SchoolFeesDetailsScreen from '../screens/Financial/SchoolFeesDetailsScreen';
import CanteenDetailsScreen from '../screens/Financial/CanteenDetailsScreen';
import CanteenLedgerScreen from '../screens/Financial/CanteenLedgerScreen';
import SalesDetailsScreen from '../screens/Financial/SalesDetailsScreen';
import OtherChargesDetailsScreen from '../screens/Financial/OtherChargesDetailsScreen';
import ExpensesDetailsScreen from '../screens/Financial/ExpensesDetailsScreen';
import SalariesDetailsScreen from '../screens/Financial/SalariesDetailsScreen';
import OtherFinancialDetailsScreen from '../screens/Financial/OtherFinancialDetailsScreen';
import ClassAcademicDetailsScreen from '../screens/Academic/ClassAcademicDetailsScreen';
import StudentAcademicDetailsScreen from '../screens/Academic/StudentAcademicDetailsScreen';
import SubjectAcademicDetailsScreen from '../screens/Academic/SubjectAcademicDetailsScreen';
import SendAnnouncementScreen from '../screens/Communication/SendAnnouncementScreen';
import BulkSmsScreen from '../screens/Communication/BulkSmsScreen';
import ReportsScreen from '../screens/Reports/ReportsScreen';
import ReportDetailScreen from '../screens/Reports/ReportDetailScreen';
import ProfileScreen from '../screens/Profile/ProfileScreen';

const Stack = createNativeStackNavigator();

export default function AppNavigator() {
  const dispatch = useDispatch();
  const admin = useSelector((state: any) => state.admin || {});
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);

  useEffect(() => {
    void checkAuth();
  }, [admin]);

  const checkAuth = async () => {
    try {
      let userData: string | null = null;

      if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
        userData = localStorage.getItem('user_sis');
      } else {
        userData = await AsyncStorage.getItem('user_sis');
      }

      let parsed: Record<string, any> | null = null;
      if (userData) {
        try {
          parsed = JSON.parse(userData) as Record<string, any>;
        } catch {
          parsed = null;
        }
      }

      if (parsed?.schoolID && !admin?.schoolID) {
        dispatch(setAdmin(parsed));
      }

      const hasAdmin = admin && Object.keys(admin).length > 0 && admin.schoolID;
      const hasStorage = !!(parsed && parsed.schoolID);

      setIsAuthenticated(!!(hasAdmin || hasStorage));
    } catch (error) {
      console.error('Auth check error:', error);
      setIsAuthenticated(false);
    }
  };

  // Show loading state while checking auth
  if (isAuthenticated === null) {
    return null; // Or a loading screen
  }

  return (
    <NavigationContainer
      key={isAuthenticated ? 'app-auth' : 'app-guest'}
    >
      <Stack.Navigator
        initialRouteName={isAuthenticated ? 'Dashboard' : 'Login'}
        screenOptions={{
          headerShown: false,
          animation: 'slide_from_right',
        }}
      >
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="Dashboard" component={DashboardScreen} />
        <Stack.Screen name="StudentsList" component={StudentsListScreen} />
        <Stack.Screen name="StudentDetails" component={StudentDetailsScreen} />
        <Stack.Screen name="MarkAttendance" component={MarkAttendanceScreen} />
        <Stack.Screen name="StaffAttendance" component={StaffAttendanceScreen} />
        <Stack.Screen name="ProcessPayment" component={ProcessPaymentScreen} />
        <Stack.Screen name="AddExpense" component={AddExpenseScreen} />
        <Stack.Screen name="SchoolFeesDetails" component={SchoolFeesDetailsScreen} />
        <Stack.Screen name="CanteenDetails" component={CanteenDetailsScreen} />
        <Stack.Screen name="CanteenLedger" component={CanteenLedgerScreen} />
        <Stack.Screen name="SalesDetails" component={SalesDetailsScreen} />
        <Stack.Screen name="OtherChargesDetails" component={OtherChargesDetailsScreen} />
        <Stack.Screen name="ExpensesDetails" component={ExpensesDetailsScreen} />
        <Stack.Screen name="SalariesDetails" component={SalariesDetailsScreen} />
        <Stack.Screen name="OtherFinancialDetails" component={OtherFinancialDetailsScreen} />
        <Stack.Screen name="ClassAcademicDetails" component={ClassAcademicDetailsScreen} />
        <Stack.Screen name="StudentAcademicDetails" component={StudentAcademicDetailsScreen} />
        <Stack.Screen name="SubjectAcademicDetails" component={SubjectAcademicDetailsScreen} />
        <Stack.Screen name="SendAnnouncement" component={SendAnnouncementScreen} />
        <Stack.Screen name="BulkSms" component={BulkSmsScreen} />
        <Stack.Screen name="Reports" component={ReportsScreen} />
        <Stack.Screen name="ReportDetail" component={ReportDetailScreen} />
        <Stack.Screen name="Profile" component={ProfileScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
