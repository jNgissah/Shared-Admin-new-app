import React, { useMemo, useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
  Platform,
  TouchableOpacity,
  Animated,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSelector, useDispatch } from 'react-redux';
import { startOfMonth, endOfMonth, format } from 'date-fns';
import AsyncStorage from '@react-native-async-storage/async-storage';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import StatCard from '../../components/Dashboard/StatCard';
import DashboardTabs from '../../components/Dashboard/DashboardTabs';
import DateRangePicker from '../../components/common/DateRangePicker';
import FinancialCharts from '../../components/Charts/FinancialCharts';
import AcademicCharts from '../../components/Charts/AcademicCharts';
import AttendanceCharts from '../../components/Charts/AttendanceCharts';
import RevenueChart from '../../components/Charts/RevenueChart';
import StudentDistributionChart from '../../components/Charts/StudentDistributionChart';
import FinancialDetailButtons from '../../components/Financial/FinancialDetailButtons';
import AcademicDetailButtons from '../../components/Academic/AcademicDetailButtons';
import { formatCurrency } from '../../utils/helpers';
import { getSchoolDetailsObject } from '../../utils/schoolTerms';
import { fetchBulkData } from '../../redux/store';
import Button from '../../components/common/Button';

export default function DashboardScreen({ navigation }: any) {
  const dispatch = useDispatch();
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [startDate, setStartDate] = useState<Date | null>(startOfMonth(new Date()));
  const [endDate, setEndDate] = useState<Date | null>(endOfMonth(new Date()));
  const insets = useSafeAreaInsets();
  const lastScrollY = useRef(0);
  const tabBarHiddenRef = useRef(false);
  const tabBarTranslateY = useRef(new Animated.Value(0)).current;
  /** Pixels to slide the bottom bar down (fully hidden). Tuned to float height + home indicator. */
  const TAB_BAR_HIDE_PX = 102;
  const tabBarBottomPad = 96 + insets.bottom;
  
  const admin = useSelector((state: any) => state.admin || {});
  const students = useSelector((state: any) => state.students?.data || state.students || []);
  const teachers = useSelector((state: any) => state.teachers?.data || state.teachers || []);
  const expenses = useSelector((state: any) => state.expenses?.data || state.expenses || []);
  const classes = useSelector((state: any) => state.class?.data || state.class || []);
  const schooldetailsState = useSelector((state: any) => state.schooldetails);
  const schooldetails = useSelector((state: any) => state.schooldetails?.data || state.schooldetails || []);
  const sales = useSelector((state: any) => state.sales?.sales || state.sales || []);

  const schoolInfo = useMemo(() => getSchoolDetailsObject(schooldetailsState), [schooldetailsState]);
  const schoolName = (schoolInfo?.schoolname || schoolInfo?.schoolName || 'Your school') as string;
  const headName = [admin?.name, admin?.lastname].filter(Boolean).join(' ').trim() || 'Admin';

  // Get schoolID from admin or storage
  const getSchoolID = async () => {
    if (admin?.schoolID) return admin.schoolID;
    
    try {
      // Use AsyncStorage for React Native, localStorage for web
      let userData: string | null = null;
      
      if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
        userData = localStorage.getItem('user_sis');
      } else {
        userData = await AsyncStorage.getItem('user_sis');
      }
      
      if (userData) {
        const parsed = JSON.parse(userData);
        return parsed?.schoolID;
      }
    } catch (err) {
      console.error('Error getting user data:', err);
    }
    
    return null;
  };

  // Fetch data on mount
  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const schoolID = await getSchoolID();
      if (!schoolID) {
        setError('School ID not found. Please login again.');
        setLoading(false);
        return;
      }

      const result = await dispatch(fetchBulkData(schoolID) as any);
      
      if (fetchBulkData.fulfilled.match(result)) {
        // Data is automatically stored in Redux by the thunk
        setError(null);
      } else {
        setError(result.payload || 'Failed to load dashboard data');
      }
    } catch (err: any) {
      setError(err.message || 'Network error');
      console.error('Error loading dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadDashboardData();
    setRefreshing(false);
  };

  const stats = useMemo(() => {
    const studentsArray = Array.isArray(students) ? students : [];
    const teachersArray = Array.isArray(teachers) ? teachers : [];
    const expensesArray = Array.isArray(expenses) ? expenses : [];
    
    const totalStudents = studentsArray.length;
    const totalStaff = teachersArray.length;
    
    // Calculate revenue from student payments
    const totalRevenue = studentsArray.reduce((sum: number, student: any) => {
      if (student.finance && student.finance.length > 0) {
        const latest = student.finance[student.finance.length - 1];
        if (latest.payment && Array.isArray(latest.payment)) {
          return sum + latest.payment.reduce((pSum: number, p: any) => {
            if (p.des !== 'Discount') {
              return pSum + (parseFloat(p.amountpaid) || 0);
            }
            return pSum;
          }, 0);
        }
      }
      return sum;
    }, 0);

    // Calculate outstanding fees
    const outstandingFees = studentsArray.reduce((sum: number, student: any) => {
      if (student.finance && student.finance.length > 0) {
        const latest = student.finance[student.finance.length - 1];
        return sum + (parseFloat(latest.balance) || 0);
      }
      return sum;
    }, 0);

    // Calculate expenses
    const totalExpenses = expensesArray.reduce((sum: number, exp: any) => {
      return sum + (parseFloat(exp.amountspent) || 0);
    }, 0);

    // Calculate attendance rate (simplified - would need actual attendance data)
    const attendanceRate = 85;

    return {
      totalStudents,
      totalStaff,
      totalRevenue,
      outstandingFees,
      totalExpenses,
      netIncome: totalRevenue - totalExpenses,
      attendanceRate
    };
  }, [students, teachers, expenses]);

  const tabs = [
    { id: 'overview', label: 'Overview', icon: 'dashboard' },
    { id: 'financial', label: 'Financial', icon: 'account-balance-wallet' },
    { id: 'academic', label: 'Academic', icon: 'school' },
    { id: 'attendance', label: 'Attendance', icon: 'check-circle' },
  ];

  const showTabBar = useCallback(() => {
    if (!tabBarHiddenRef.current) return;
    tabBarHiddenRef.current = false;
    Animated.spring(tabBarTranslateY, {
      toValue: 0,
      useNativeDriver: true,
      friction: 8,
      tension: 64,
    }).start();
  }, [tabBarTranslateY]);

  const hideTabBar = useCallback(() => {
    if (tabBarHiddenRef.current) return;
    tabBarHiddenRef.current = true;
    Animated.spring(tabBarTranslateY, {
      toValue: TAB_BAR_HIDE_PX,
      useNativeDriver: true,
      friction: 8,
      tension: 64,
    }).start();
  }, [tabBarTranslateY, TAB_BAR_HIDE_PX]);

  const onDashboardScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const y = e.nativeEvent.contentOffset.y;
      if (y <= 8) {
        showTabBar();
        lastScrollY.current = y;
        return;
      }
      const delta = y - lastScrollY.current;
      lastScrollY.current = y;
      if (delta > 12) {
        hideTabBar();
      } else if (delta < -12) {
        showTabBar();
      }
    },
    [showTabBar, hideTabBar]
  );

  useEffect(() => {
    lastScrollY.current = 0;
    tabBarHiddenRef.current = false;
    tabBarTranslateY.setValue(0);
  }, [activeTab, tabBarTranslateY]);

  const scrollViewProps = useMemo(
    () => ({
      onScroll: onDashboardScroll,
      scrollEventThrottle: 16,
      contentContainerStyle: { paddingBottom: tabBarBottomPad },
    }),
    [onDashboardScroll, tabBarBottomPad]
  );

  const renderTabContent = () => {
    switch (activeTab) {
      case 'financial':
        return (
          <ScrollView
            className="flex-1 bg-slate-50"
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}
            {...scrollViewProps}
          >
            <View className="px-4 pt-5 pb-6">
              <Text className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Finance</Text>
              <Text className="text-2xl font-bold text-slate-900 mb-1">Analytics</Text>
              <Text className="text-slate-500 text-sm mb-5">Revenue, expenses, and performance for the selected range</Text>
              <DateRangePicker
                startDate={startDate}
                endDate={endDate}
                onStartDateChange={setStartDate}
                onEndDateChange={setEndDate}
                onReset={() => {
                  setStartDate(startOfMonth(new Date()));
                  setEndDate(endOfMonth(new Date()));
                }}
              />
              
              {/* Financial Detail Buttons */}
              <FinancialDetailButtons
                onSchoolFeesPress={() => navigation.navigate('SchoolFeesDetails')}
                onCanteenPress={() => navigation.navigate('CanteenDetails')}
                onSalesPress={() => navigation.navigate('SalesDetails')}
                onOtherChargesPress={() => navigation.navigate('OtherChargesDetails')}
                onExpensesPress={() => navigation.navigate('ExpensesDetails')}
                onSalariesPress={() => navigation.navigate('SalariesDetails')}
                onOthersPress={() => navigation.navigate('OtherFinancialDetails')}
              />

              <FinancialCharts 
                students={students} 
                expenses={expenses}
                teachers={teachers}
                sales={sales}
                currencySymbol="₵"
                startDate={startDate}
                endDate={endDate}
              />
            </View>
          </ScrollView>
        );
      
      case 'academic':
        return (
          <ScrollView
            className="flex-1 bg-slate-50"
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}
            {...scrollViewProps}
          >
            <View className="px-4 pt-5 pb-6">
              <Text className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Academics</Text>
              <Text className="text-2xl font-bold text-slate-900 mb-1">Performance</Text>
              <Text className="text-slate-500 text-sm mb-5">Grades, classes, and enrollment for the date range</Text>
              <DateRangePicker
                startDate={startDate}
                endDate={endDate}
                onStartDateChange={setStartDate}
                onEndDateChange={setEndDate}
                onReset={() => {
                  setStartDate(startOfMonth(new Date()));
                  setEndDate(endOfMonth(new Date()));
                }}
              />
              
              {/* Academic Detail Buttons */}
              <AcademicDetailButtons
                onClassPress={() => navigation.navigate('ClassAcademicDetails')}
                onStudentPress={() => navigation.navigate('StudentAcademicDetails')}
                onSubjectPress={() => navigation.navigate('SubjectAcademicDetails')}
              />

              <AcademicCharts 
                students={students} 
                classes={classes}
                schooldetails={schooldetails}
                startDate={startDate}
                endDate={endDate}
              />
            </View>
          </ScrollView>
        );
      
      case 'attendance':
        return (
          <ScrollView
            className="flex-1 bg-slate-50"
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}
            {...scrollViewProps}
          >
            <View className="px-4 pt-5 pb-6">
              <Text className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Attendance</Text>
              <Text className="text-2xl font-bold text-slate-900 mb-1">Insights</Text>
              <Text className="text-slate-500 text-sm mb-5">Student attendance patterns over the selected period</Text>
              <DateRangePicker
                startDate={startDate}
                endDate={endDate}
                onStartDateChange={setStartDate}
                onEndDateChange={setEndDate}
                onReset={() => {
                  setStartDate(startOfMonth(new Date()));
                  setEndDate(endOfMonth(new Date()));
                }}
              />
              <AttendanceCharts 
                students={students} 
                classes={classes}
                startDate={startDate}
                endDate={endDate}
              />
            </View>
          </ScrollView>
        );
      
      default: {
        // overview
        const quickActionTiles = [
          { key: 'att', label: 'Mark attendance', sub: 'Class roll', icon: 'event-available' as const, screen: 'MarkAttendance' as const, accent: 'bg-sky-500' },
          { key: 'staff', label: 'Staff attendance', sub: 'GPS & manual', icon: 'badge' as const, screen: 'StaffAttendance' as const, accent: 'bg-cyan-600' },
          { key: 'stu', label: 'Students', sub: 'Directory', icon: 'groups' as const, screen: 'StudentsList' as const, accent: 'bg-violet-500' },
          { key: 'pay', label: 'Process payment', sub: 'Fees & levies', icon: 'payments' as const, screen: 'ProcessPayment' as const, accent: 'bg-emerald-600' },
          { key: 'can', label: 'Canteen ledger', sub: 'Daily sales', icon: 'restaurant' as const, screen: 'CanteenLedger' as const, accent: 'bg-amber-500' },
          { key: 'exp', label: 'Add expense', sub: 'Record spend', icon: 'receipt-long' as const, screen: 'AddExpense' as const, accent: 'bg-rose-500' },
          { key: 'sms', label: 'Bulk SMS', sub: 'Parents', icon: 'forum' as const, screen: 'BulkSms' as const, accent: 'bg-indigo-500' },
          { key: 'rep', label: 'Reports', sub: 'Summaries', icon: 'insert-chart' as const, screen: 'Reports' as const, accent: 'bg-slate-600' },
        ];
        return (
          <ScrollView
            className="flex-1 bg-slate-50"
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}
            {...scrollViewProps}
          >
            <View className="px-4 pt-4 pb-6">
              <View className="mb-5 rounded-2xl overflow-hidden border border-slate-100/80 bg-white p-5 shadow-sm shadow-slate-200/50">
                <Text className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Overview</Text>
                <Text className="text-2xl font-bold text-slate-900 mt-1" numberOfLines={1}>
                  {schoolName}
                </Text>
                <Text className="text-slate-500 text-sm mt-1">
                  Hi {headName} · {format(new Date(), 'EEEE, d MMM yyyy')}
                </Text>
                <Text className="text-slate-400 text-xs mt-3">At-a-glance stats and shortcuts for running the school</Text>
              </View>

              <View className="mb-1">
                <Text className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 px-1">Key metrics</Text>
                <View className="flex-row flex-wrap -mx-2">
                  <StatCard
                    title="Total students"
                    value={stats.totalStudents}
                    icon="people"
                    variant="sky"
                    subtitle="Enrolled"
                  />
                  <StatCard
                    title="Total staff"
                    value={stats.totalStaff}
                    icon="group"
                    variant="violet"
                    subtitle="Active list"
                  />
                  <StatCard
                    title="Total revenue"
                    value={formatCurrency(stats.totalRevenue)}
                    icon="account-balance-wallet"
                    variant="emerald"
                    subtitle="From fee payments (latest term)"
                  />
                  <StatCard
                    title="Outstanding fees"
                    value={formatCurrency(stats.outstandingFees)}
                    icon="receipt-long"
                    variant="amber"
                    subtitle="Balances due"
                  />
                  <StatCard
                    title="Net position"
                    value={formatCurrency(stats.netIncome)}
                    icon="trending-up"
                    variant="rose"
                    subtitle="Revenue − expenses (app data)"
                  />
                  <StatCard
                    title="Attendance (est.)"
                    value={`${stats.attendanceRate}%`}
                    icon="check-circle"
                    variant="slate"
                    subtitle="Placeholders until full feed"
                  />
                </View>
              </View>

              <View className="mb-4">
                <Text className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 px-1">Quick actions</Text>
                <View className="flex-row flex-wrap -mx-2">
                  {quickActionTiles.map((a) => (
                    <TouchableOpacity
                      key={a.key}
                      onPress={() => navigation.navigate(a.screen as never)}
                      className="w-1/2 p-2"
                      activeOpacity={0.86}
                    >
                      <View className="bg-white rounded-2xl border border-slate-100 p-3.5 min-h-[102px] shadow-sm shadow-slate-200/50">
                        <View className={`w-9 h-9 rounded-xl items-center justify-center ${a.accent} mb-2`}>
                          <MaterialIcons name={a.icon} size={20} color="#ffffff" />
                        </View>
                        <Text className="text-slate-900 font-semibold text-sm leading-5" numberOfLines={2}>
                          {a.label}
                        </Text>
                        {a.sub ? <Text className="text-slate-400 text-xs mt-0.5">{a.sub}</Text> : null}
                      </View>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View className="mb-2">
                <Text className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 px-1">Date range</Text>
                <View className="bg-white rounded-2xl border border-slate-100 p-1 shadow-sm">
                  <DateRangePicker
                    startDate={startDate}
                    endDate={endDate}
                    onStartDateChange={setStartDate}
                    onEndDateChange={setEndDate}
                    onReset={() => {
                      setStartDate(startOfMonth(new Date()));
                      setEndDate(endOfMonth(new Date()));
                    }}
                  />
                </View>
              </View>

              <View className="mb-4 mt-2">
                <Text className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 px-1">Charts</Text>
                <RevenueChart
                  students={students}
                  expenses={expenses}
                  startDate={startDate}
                  endDate={endDate}
                />
                <View className="mt-4">
                  <StudentDistributionChart students={students} classes={classes} />
                </View>
              </View>
            </View>
          </ScrollView>
        );
      }
    }
  };

  if (loading && students.length === 0) {
    return (
      <SafeAreaView className="flex-1 bg-slate-50">
        <View className="flex-1 items-center justify-center px-6">
          <View className="w-16 h-16 rounded-2xl bg-sky-100 items-center justify-center mb-4">
            <ActivityIndicator size="large" color="#0ea5e9" />
          </View>
          <Text className="text-slate-800 font-semibold text-lg">Loading dashboard</Text>
          <Text className="text-slate-500 text-sm mt-1 text-center">Syncing your school data…</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error && students.length === 0) {
    return (
      <SafeAreaView className="flex-1 bg-slate-50">
        <View className="flex-1 items-center justify-center px-6">
          <View className="w-16 h-16 rounded-2xl bg-rose-100 items-center justify-center mb-4">
            <MaterialIcons name="error-outline" size={36} color="#e11d48" />
          </View>
          <Text className="text-slate-900 text-lg font-bold mb-1">Couldn&apos;t load data</Text>
          <Text className="text-slate-500 text-center text-sm leading-5 mb-6">{error}</Text>
          <Button title="Try again" onPress={loadDashboardData} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-slate-50" edges={['left', 'right', 'top']}>
      <DashboardTabs
        tabs={tabs}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        tabBarTranslateY={tabBarTranslateY}
        onProfilePress={() => navigation.navigate('Profile')}
      >
        {renderTabContent()}
      </DashboardTabs>
    </SafeAreaView>
  );
}
