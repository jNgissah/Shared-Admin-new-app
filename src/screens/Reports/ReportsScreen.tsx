import React, { useState, useMemo } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSelector } from 'react-redux';
import { Ionicons } from '@expo/vector-icons';
import { startOfMonth, endOfMonth, format } from 'date-fns';
import Card from '../../components/common/Card';
import DateRangePicker from '../../components/common/DateRangePicker';
import { formatCurrency } from '../../utils/helpers';

interface ReportType {
  id: string;
  name: string;
  icon: string;
  color: string;
  description: string;
  type: 'financial' | 'attendance' | 'academic' | 'student' | 'staff';
}

export default function ReportsScreen({ navigation }: any) {
  const studentsState = useSelector((state: any) => state.students);
  const teachersState = useSelector((state: any) => state.teachers);
  const expensesState = useSelector((state: any) => state.expenses);
  const schooldetails = useSelector((state: any) => state.schooldetails || []);

  // Normalize students to always be an array
  const students = useMemo(() => {
    if (!studentsState) return [];
    if (Array.isArray(studentsState)) return studentsState;
    if (studentsState.data && Array.isArray(studentsState.data)) return studentsState.data;
    return [];
  }, [studentsState]);

  // Normalize teachers to always be an array
  const teachers = useMemo(() => {
    if (!teachersState) return [];
    if (Array.isArray(teachersState)) return teachersState;
    if (teachersState.data && Array.isArray(teachersState.data)) return teachersState.data;
    return [];
  }, [teachersState]);

  // Normalize expenses to always be an array
  const expenses = useMemo(() => {
    if (!expensesState) return [];
    if (Array.isArray(expensesState)) return expensesState;
    if (expensesState.data && Array.isArray(expensesState.data)) return expensesState.data;
    return [];
  }, [expensesState]);

  const [loading] = useState(false);
  const [startDate, setStartDate] = useState<Date | null>(startOfMonth(new Date()));
  const [endDate, setEndDate] = useState<Date | null>(endOfMonth(new Date()));

  const reportTypes: ReportType[] = [
    {
      id: 'financial',
      name: 'Financial Report',
      icon: 'cash-outline',
      color: '#1976d2',
      description: 'Revenue, expenses, and financial overview',
      type: 'financial',
    },
    {
      id: 'attendance',
      name: 'Attendance Report',
      icon: 'calendar-outline',
      color: '#2e7d32',
      description: 'Student and staff attendance statistics',
      type: 'attendance',
    },
    {
      id: 'academic',
      name: 'Academic Report',
      icon: 'school-outline',
      color: '#7b1fa2',
      description: 'Student performance and academic statistics',
      type: 'academic',
    },
    {
      id: 'student',
      name: 'Student Report',
      icon: 'people-outline',
      color: '#ed6c02',
      description: 'Student enrollment and demographics',
      type: 'student',
    },
    {
      id: 'staff',
      name: 'Staff Report',
      icon: 'person-outline',
      color: '#0288d1',
      description: 'Staff information and statistics',
      type: 'staff',
    },
  ];

  // Calculate quick stats
  const quickStats = useMemo(() => {
    const totalStudents = Array.isArray(students) ? students.length : 0;
    const totalStaff = Array.isArray(teachers) ? teachers.length : 0;
    
    // Calculate total revenue from students
    let totalRevenue = 0;
    if (Array.isArray(students)) {
      students.forEach((student: any) => {
        if (student.finance && Array.isArray(student.finance) && student.finance.length > 0) {
          student.finance.forEach((termFinance: any) => {
            if (termFinance.payment && Array.isArray(termFinance.payment) && termFinance.payment.length > 0) {
              termFinance.payment.forEach((payment: any) => {
                // Exclude discounts from revenue
                if (payment.des !== 'Discount') {
                  totalRevenue += parseFloat(payment.amountpaid || 0);
                }
              });
            }
          });
        }
      });
    }

    // Calculate total expenses
    let totalExpenses = 0;
    if (Array.isArray(expenses)) {
      expenses.forEach((expense: any) => {
        totalExpenses += parseFloat(expense.amountspent || 0);
      });
    }

    return {
      totalStudents,
      totalStaff,
      totalRevenue,
      totalExpenses,
      netIncome: totalRevenue - totalExpenses,
    };
  }, [students, teachers, expenses]);

  const getCurrencySymbol = () => {
    if (schooldetails && schooldetails.length > 0 && schooldetails[0].currency) {
      return schooldetails[0].currency;
    }
    return '₵';
  };

  const handleReportPress = (report: ReportType) => {
    // Navigate to report detail or generate report
    // For now, we'll show an alert. You can create separate report detail screens later
    navigation.navigate('ReportDetail', {
      reportType: report.type,
      reportName: report.name,
      startDate,
      endDate,
    });
  };

  return (
    <SafeAreaView className="flex-1 bg-gray-50">
      {/* Header */}
      <View className="px-4 py-4 border-b border-gray-200 bg-white">
        <View className="flex-row items-center mb-4">
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            className="mr-4 p-2 -ml-2"
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="arrow-back" size={28} color="#0ea5e9" />
          </TouchableOpacity>
          <Text className="text-2xl font-bold text-gray-900">Reports</Text>
        </View>
      </View>

      <ScrollView className="flex-1">
        <View className="px-4 py-6">
          {/* Date Range Picker */}
          <Card className="mb-6">
            <Text className="text-lg font-semibold text-gray-900 mb-4">
              Report Period
            </Text>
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
          </Card>

          {/* Quick Stats */}
          <Card className="mb-6">
            <Text className="text-lg font-semibold text-gray-900 mb-4">Quick Statistics</Text>
            <View className="flex-row flex-wrap -mx-2">
              <View className="w-1/2 px-2 mb-4">
                <View className="bg-blue-50 rounded-lg p-3 border border-blue-200">
                  <Text className="text-xs text-gray-600 mb-1">Total Students</Text>
                  <Text className="text-xl font-bold text-blue-700">{quickStats.totalStudents}</Text>
                </View>
              </View>
              <View className="w-1/2 px-2 mb-4">
                <View className="bg-green-50 rounded-lg p-3 border border-green-200">
                  <Text className="text-xs text-gray-600 mb-1">Total Staff</Text>
                  <Text className="text-xl font-bold text-green-700">{quickStats.totalStaff}</Text>
                </View>
              </View>
              <View className="w-1/2 px-2 mb-4">
                <View className="bg-purple-50 rounded-lg p-3 border border-purple-200">
                  <Text className="text-xs text-gray-600 mb-1">Total Revenue</Text>
                  <Text className="text-xl font-bold text-purple-700">
                    {getCurrencySymbol()} {quickStats.totalRevenue.toFixed(2)}
                  </Text>
                </View>
              </View>
              <View className="w-1/2 px-2 mb-4">
                <View className="bg-red-50 rounded-lg p-3 border border-red-200">
                  <Text className="text-xs text-gray-600 mb-1">Total Expenses</Text>
                  <Text className="text-xl font-bold text-red-700">
                    {getCurrencySymbol()} {quickStats.totalExpenses.toFixed(2)}
                  </Text>
                </View>
              </View>
            </View>
          </Card>

          {/* Report Types */}
          <View className="mb-4">
            <Text className="text-lg font-semibold text-gray-900 mb-4">Available Reports</Text>
            <Text className="text-sm text-gray-600 mb-4">
              Select a report type to view detailed information
            </Text>
          </View>

          {loading ? (
            <ActivityIndicator size="large" color="#0ea5e9" />
          ) : (
            <View>
              {reportTypes.map((report) => (
                <TouchableOpacity
                  key={report.id}
                  onPress={() => handleReportPress(report)}
                  activeOpacity={0.7}
                  className="mb-4"
                >
                  <Card className="border-l-4" style={{ borderLeftColor: report.color }}>
                    <View className="flex-row items-start">
                      <View
                        className="w-12 h-12 rounded-full items-center justify-center mr-4"
                        style={{ backgroundColor: `${report.color}15` }}
                      >
                        <Ionicons name={report.icon as any} size={24} color={report.color} />
                      </View>
                      <View className="flex-1">
                        <Text className="text-lg font-semibold text-gray-900 mb-1">
                          {report.name}
                        </Text>
                        <Text className="text-sm text-gray-600 mb-2">{report.description}</Text>
                        <View className="flex-row items-center mt-2">
                          <Ionicons name="calendar-outline" size={14} color="#6B7280" />
                          <Text className="text-xs text-gray-500 ml-1">
                            {startDate && endDate
                              ? `${format(startDate, 'MMM dd')} - ${format(endDate, 'MMM dd, yyyy')}`
                              : 'All time'}
                          </Text>
                        </View>
                      </View>
                      <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
                    </View>
                  </Card>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {/* Info Card */}
          <Card className="mt-4 bg-gray-50 border-gray-200">
            <View className="flex-row items-start">
              <Ionicons name="information-circle" size={20} color="#6B7280" className="mr-2 mt-1" />
              <View className="flex-1">
                <Text className="text-sm font-medium text-gray-900 mb-1">
                  Report Information
                </Text>
                <Text className="text-xs text-gray-600">
                  • Reports are generated based on the selected date range{'\n'}
                  • You can export reports to PDF or Excel{'\n'}
                  • All reports include comprehensive data and statistics
                </Text>
              </View>
            </View>
          </Card>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
