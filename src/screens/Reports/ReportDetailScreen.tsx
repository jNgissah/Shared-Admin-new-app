import React, { useMemo } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSelector } from 'react-redux';
import { Ionicons } from '@expo/vector-icons';
import { format, isWithinInterval, parseISO } from 'date-fns';
import Card from '../../components/common/Card';

export default function ReportDetailScreen({ route, navigation }: any) {
  const { reportType, reportName, startDate, endDate } = route.params || {};

  // Get data from Redux
  const studentsState = useSelector((state: any) => state.students);
  const teachersState = useSelector((state: any) => state.teachers);
  const expensesState = useSelector((state: any) => state.expenses);
  const schooldetails = useSelector((state: any) => state.schooldetails || []);

  // Normalize data
  const students = useMemo(() => {
    if (!studentsState) return [];
    if (Array.isArray(studentsState)) return studentsState;
    if (studentsState.data && Array.isArray(studentsState.data)) return studentsState.data;
    return [];
  }, [studentsState]);

  const teachers = useMemo(() => {
    if (!teachersState) return [];
    if (Array.isArray(teachersState)) return teachersState;
    if (teachersState.data && Array.isArray(teachersState.data)) return teachersState.data;
    return [];
  }, [teachersState]);

  const expenses = useMemo(() => {
    if (!expensesState) return [];
    if (Array.isArray(expensesState)) return expensesState;
    if (expensesState.data && Array.isArray(expensesState.data)) return expensesState.data;
    return [];
  }, [expensesState]);

  const schoolDetails = useMemo(() => {
    if (!schooldetails || !Array.isArray(schooldetails) || schooldetails.length === 0) return null;
    return schooldetails[0];
  }, [schooldetails]);

  // Filter data by date range
  const filterByDateRange = (dateStr: string | Date | null | undefined): boolean => {
    if (!startDate || !endDate || !dateStr) return true;
    try {
      const date = typeof dateStr === 'string' ? parseISO(dateStr) : dateStr;
      return isWithinInterval(date, { start: startDate, end: endDate });
    } catch {
      return true;
    }
  };

  const getCurrencySymbol = () => {
    return schoolDetails?.currency || '₵';
  };

  // Financial Report Data
  const financialData = useMemo(() => {
    let totalRevenue = 0;
    let totalExpenses = 0;
    let paymentCount = 0;
    const revenueByTerm: { [key: string]: number } = {};
    const expenseByCategory: { [key: string]: number } = {};

    // Calculate revenue from students
    if (Array.isArray(students)) {
      students.forEach((student: any) => {
        if (student.finance && Array.isArray(student.finance)) {
          student.finance.forEach((termFinance: any) => {
            if (termFinance.payment && Array.isArray(termFinance.payment)) {
              termFinance.payment.forEach((payment: any) => {
                if (payment.des !== 'Discount' && filterByDateRange(payment.date)) {
                  const amount = parseFloat(payment.amountpaid || 0);
                  totalRevenue += amount;
                  paymentCount++;
                  
                  const term = termFinance.term || 'Unknown';
                  revenueByTerm[term] = (revenueByTerm[term] || 0) + amount;
                }
              });
            }
          });
        }
      });
    }

    // Calculate expenses
    if (Array.isArray(expenses)) {
      expenses.forEach((expense: any) => {
        if (filterByDateRange(expense.date)) {
          const amount = parseFloat(expense.amountspent || 0);
          totalExpenses += amount;
          
          const category = expense.category || expense.purpose || 'Uncategorized';
          expenseByCategory[category] = (expenseByCategory[category] || 0) + amount;
        }
      });
    }

    return {
      totalRevenue,
      totalExpenses,
      netIncome: totalRevenue - totalExpenses,
      paymentCount,
      revenueByTerm,
      expenseByCategory,
    };
  }, [students, expenses, startDate, endDate]);

  // Attendance Report Data
  const attendanceData = useMemo(() => {
    const currentTerm = schoolDetails?.terms?.[schoolDetails.terms.length - 1];
    const termName = typeof currentTerm === 'string' ? currentTerm : currentTerm?.name || 'Current Term';

    let totalPresent = 0;
    let totalAbsent = 0;
    let totalLate = 0;
    const attendanceByClass: { [key: string]: { present: number; absent: number; total: number } } = {};
    const dailyAttendance: { [key: string]: { present: number; absent: number } } = {};

    if (Array.isArray(students)) {
      students.forEach((student: any) => {
        const className = student.class_ || 'Unknown';
        if (!attendanceByClass[className]) {
          attendanceByClass[className] = { present: 0, absent: 0, total: 0 };
        }
        attendanceByClass[className].total++;

        if (student.attendance) {
          let termAttendance = null;
          if (student.attendance[termName]) {
            termAttendance = student.attendance[termName];
          } else if (Array.isArray(student.attendance)) {
            termAttendance = student.attendance;
          }

          if (termAttendance && Array.isArray(termAttendance)) {
            termAttendance.forEach((att: any) => {
              if (filterByDateRange(att.date)) {
                const dateStr = att.date || 'Unknown';
                if (!dailyAttendance[dateStr]) {
                  dailyAttendance[dateStr] = { present: 0, absent: 0 };
                }

                if (att.attendance === 'present') {
                  totalPresent++;
                  attendanceByClass[className].present++;
                  dailyAttendance[dateStr].present++;
                } else if (att.attendance === 'absent') {
                  totalAbsent++;
                  attendanceByClass[className].absent++;
                  dailyAttendance[dateStr].absent++;
                } else if (att.attendance === 'late') {
                  totalLate++;
                }
              }
            });
          }
        } else {
          totalAbsent++;
          attendanceByClass[className].absent++;
        }
      });
    }

    const totalMarked = totalPresent + totalAbsent;
    const attendanceRate = totalMarked > 0 ? (totalPresent / totalMarked) * 100 : 0;

    return {
      totalPresent,
      totalAbsent,
      totalLate,
      attendanceRate,
      attendanceByClass,
      dailyAttendance,
    };
  }, [students, schoolDetails, startDate, endDate]);

  // Academic Report Data
  const academicData = useMemo(() => {
    const currentTerm = schoolDetails?.terms?.[schoolDetails.terms.length - 1];
    const termId = typeof currentTerm === 'string' ? currentTerm : currentTerm?.id || currentTerm?.name;

    let studentsWithRecords = 0;
    let totalAverage = 0;
    const classPerformance: { [key: string]: { count: number; total: number; avg: number } } = {};
    const gradeDistribution: { [key: string]: number } = {};

    if (Array.isArray(students)) {
      students.forEach((student: any) => {
        const className = student.class_ || 'Unknown';
        if (!classPerformance[className]) {
          classPerformance[className] = { count: 0, total: 0, avg: 0 };
        }

        if (student.academics2 && Array.isArray(student.academics2)) {
          const record = student.academics2.find((r: any) => 
            r.termId === termId || r.termName === termId
          );

          if (record && record.subjects && Array.isArray(record.subjects)) {
            studentsWithRecords++;
            let studentTotal = 0;
            let subjectCount = 0;

            record.subjects.forEach((subject: any) => {
              if (subject.type !== 'special exams') {
                const score = parseFloat(subject.score || 0);
                studentTotal += score;
                subjectCount++;
              }
            });

            if (subjectCount > 0) {
              const avg = studentTotal / subjectCount;
              totalAverage += avg;
              classPerformance[className].count++;
              classPerformance[className].total += avg;

              // Grade distribution
              let grade = 'F';
              if (avg >= 80) grade = 'A';
              else if (avg >= 70) grade = 'B';
              else if (avg >= 60) grade = 'C';
              else if (avg >= 50) grade = 'D';
              else if (avg >= 40) grade = 'E';

              gradeDistribution[grade] = (gradeDistribution[grade] || 0) + 1;
            }
          }
        }
      });

      // Calculate class averages
      Object.keys(classPerformance).forEach(className => {
        if (classPerformance[className].count > 0) {
          classPerformance[className].avg = classPerformance[className].total / classPerformance[className].count;
        }
      });
    }

    const overallAverage = studentsWithRecords > 0 ? totalAverage / studentsWithRecords : 0;

    return {
      studentsWithRecords,
      overallAverage,
      classPerformance,
      gradeDistribution,
    };
  }, [students, schoolDetails]);

  // Student Report Data
  const studentData = useMemo(() => {
    const enrollmentByClass: { [key: string]: number } = {};
    const enrollmentByGender: { [key: string]: number } = { male: 0, female: 0 };
    const enrollmentByStatus: { [key: string]: number } = { Active: 0, Inactive: 0 };
    let totalEnrolled = 0;

    if (Array.isArray(students)) {
      students.forEach((student: any) => {
        if (filterByDateRange(student.createdAt || student.year)) {
          totalEnrolled++;
          
          const className = student.class_ || 'Unknown';
          enrollmentByClass[className] = (enrollmentByClass[className] || 0) + 1;

          const gender = student.gender || 'Unknown';
          if (gender.toLowerCase() === 'male') enrollmentByGender.male++;
          else if (gender.toLowerCase() === 'female') enrollmentByGender.female++;

          const status = student.status || 'Active';
          enrollmentByStatus[status] = (enrollmentByStatus[status] || 0) + 1;
        }
      });
    }

    return {
      totalEnrolled,
      enrollmentByClass,
      enrollmentByGender,
      enrollmentByStatus,
    };
  }, [students, startDate, endDate]);

  // Staff Report Data
  const staffData = useMemo(() => {
    const staffByDepartment: { [key: string]: number } = {};
    const staffByPosition: { [key: string]: number } = {};
    const staffByStatus: { [key: string]: number } = { Active: 0, Inactive: 0 };
    let totalStaff = 0;

    if (Array.isArray(teachers)) {
      teachers.forEach((teacher: any) => {
        if (filterByDateRange(teacher.createdAt || teacher.year)) {
          totalStaff++;

          const department = teacher.department || 'Unassigned';
          staffByDepartment[department] = (staffByDepartment[department] || 0) + 1;

          const position = teacher.position || teacher.role || 'Unknown';
          staffByPosition[position] = (staffByPosition[position] || 0) + 1;

          const status = teacher.status || 'Active';
          staffByStatus[status] = (staffByStatus[status] || 0) + 1;
        }
      });
    }

    return {
      totalStaff,
      staffByDepartment,
      staffByPosition,
      staffByStatus,
    };
  }, [teachers, startDate, endDate]);

  const renderFinancialReport = () => (
    <View>
      <Card className="mb-4">
        <Text className="text-lg font-semibold text-gray-900 mb-4">Financial Overview</Text>
        <View className="space-y-3">
          <View className="flex-row justify-between items-center py-2 border-b border-gray-200">
            <Text className="text-gray-700">Total Revenue</Text>
            <Text className="text-lg font-bold text-green-600">
              {getCurrencySymbol()} {financialData.totalRevenue.toFixed(2)}
            </Text>
          </View>
          <View className="flex-row justify-between items-center py-2 border-b border-gray-200">
            <Text className="text-gray-700">Total Expenses</Text>
            <Text className="text-lg font-bold text-red-600">
              {getCurrencySymbol()} {financialData.totalExpenses.toFixed(2)}
            </Text>
          </View>
          <View className="flex-row justify-between items-center py-2">
            <Text className="text-gray-700 font-semibold">Net Income</Text>
            <Text className={`text-lg font-bold ${financialData.netIncome >= 0 ? 'text-green-600' : 'text-red-600'}`}>
              {getCurrencySymbol()} {financialData.netIncome.toFixed(2)}
            </Text>
          </View>
          <View className="flex-row justify-between items-center py-2 border-t border-gray-200 mt-2">
            <Text className="text-gray-600 text-sm">Total Payments</Text>
            <Text className="text-gray-900 font-semibold">{financialData.paymentCount}</Text>
          </View>
        </View>
      </Card>

      {Object.keys(financialData.revenueByTerm).length > 0 && (
        <Card className="mb-4">
          <Text className="text-lg font-semibold text-gray-900 mb-4">Revenue by Term</Text>
          {Object.entries(financialData.revenueByTerm).map(([term, amount]) => (
            <View key={term} className="flex-row justify-between items-center py-2 border-b border-gray-200">
              <Text className="text-gray-700">{term}</Text>
              <Text className="text-gray-900 font-semibold">
                {getCurrencySymbol()} {amount.toFixed(2)}
              </Text>
            </View>
          ))}
        </Card>
      )}

      {Object.keys(financialData.expenseByCategory).length > 0 && (
        <Card className="mb-4">
          <Text className="text-lg font-semibold text-gray-900 mb-4">Expenses by Category</Text>
          {Object.entries(financialData.expenseByCategory).map(([category, amount]) => (
            <View key={category} className="flex-row justify-between items-center py-2 border-b border-gray-200">
              <Text className="text-gray-700">{category}</Text>
              <Text className="text-gray-900 font-semibold">
                {getCurrencySymbol()} {amount.toFixed(2)}
              </Text>
            </View>
          ))}
        </Card>
      )}
    </View>
  );

  const renderAttendanceReport = () => (
    <View>
      <Card className="mb-4">
        <Text className="text-lg font-semibold text-gray-900 mb-4">Attendance Overview</Text>
        <View className="space-y-3">
          <View className="flex-row justify-between items-center py-2 border-b border-gray-200">
            <Text className="text-gray-700">Total Present</Text>
            <Text className="text-lg font-bold text-green-600">{attendanceData.totalPresent}</Text>
          </View>
          <View className="flex-row justify-between items-center py-2 border-b border-gray-200">
            <Text className="text-gray-700">Total Absent</Text>
            <Text className="text-lg font-bold text-red-600">{attendanceData.totalAbsent}</Text>
          </View>
          <View className="flex-row justify-between items-center py-2 border-b border-gray-200">
            <Text className="text-gray-700">Total Late</Text>
            <Text className="text-lg font-bold text-yellow-600">{attendanceData.totalLate}</Text>
          </View>
          <View className="flex-row justify-between items-center py-2">
            <Text className="text-gray-700 font-semibold">Attendance Rate</Text>
            <Text className="text-lg font-bold text-blue-600">
              {attendanceData.attendanceRate.toFixed(1)}%
            </Text>
          </View>
        </View>
      </Card>

      {Object.keys(attendanceData.attendanceByClass).length > 0 && (
        <Card className="mb-4">
          <Text className="text-lg font-semibold text-gray-900 mb-4">Attendance by Class</Text>
          {Object.entries(attendanceData.attendanceByClass).map(([className, stats]) => {
            const rate = stats.total > 0 ? (stats.present / stats.total) * 100 : 0;
            return (
              <View key={className} className="py-2 border-b border-gray-200">
                <View className="flex-row justify-between items-center mb-1">
                  <Text className="text-gray-900 font-semibold">{className}</Text>
                  <Text className="text-gray-600">{rate.toFixed(1)}%</Text>
                </View>
                <View className="flex-row justify-between">
                  <Text className="text-sm text-gray-600">Present: {stats.present}</Text>
                  <Text className="text-sm text-gray-600">Absent: {stats.absent}</Text>
                  <Text className="text-sm text-gray-600">Total: {stats.total}</Text>
                </View>
              </View>
            );
          })}
        </Card>
      )}
    </View>
  );

  const renderAcademicReport = () => (
    <View>
      <Card className="mb-4">
        <Text className="text-lg font-semibold text-gray-900 mb-4">Academic Overview</Text>
        <View className="space-y-3">
          <View className="flex-row justify-between items-center py-2 border-b border-gray-200">
            <Text className="text-gray-700">Students with Records</Text>
            <Text className="text-lg font-bold text-blue-600">{academicData.studentsWithRecords}</Text>
          </View>
          <View className="flex-row justify-between items-center py-2">
            <Text className="text-gray-700 font-semibold">Overall Average</Text>
            <Text className="text-lg font-bold text-green-600">
              {academicData.overallAverage.toFixed(2)}%
            </Text>
          </View>
        </View>
      </Card>

      {Object.keys(academicData.classPerformance).length > 0 && (
        <Card className="mb-4">
          <Text className="text-lg font-semibold text-gray-900 mb-4">Performance by Class</Text>
          {Object.entries(academicData.classPerformance).map(([className, stats]) => (
            <View key={className} className="flex-row justify-between items-center py-2 border-b border-gray-200">
              <View className="flex-1">
                <Text className="text-gray-900 font-semibold">{className}</Text>
                <Text className="text-sm text-gray-600">{stats.count} students</Text>
              </View>
              <Text className="text-lg font-bold text-blue-600">
                {stats.avg.toFixed(2)}%
              </Text>
            </View>
          ))}
        </Card>
      )}

      {Object.keys(academicData.gradeDistribution).length > 0 && (
        <Card className="mb-4">
          <Text className="text-lg font-semibold text-gray-900 mb-4">Grade Distribution</Text>
          {Object.entries(academicData.gradeDistribution)
            .sort(([a], [b]) => {
              const order = { A: 0, B: 1, C: 2, D: 3, E: 4, F: 5 };
              return (order[a as keyof typeof order] || 6) - (order[b as keyof typeof order] || 6);
            })
            .map(([grade, count]) => (
              <View key={grade} className="flex-row justify-between items-center py-2 border-b border-gray-200">
                <Text className="text-gray-900 font-semibold">Grade {grade}</Text>
                <Text className="text-gray-600">{count} students</Text>
              </View>
            ))}
        </Card>
      )}
    </View>
  );

  const renderStudentReport = () => (
    <View>
      <Card className="mb-4">
        <Text className="text-lg font-semibold text-gray-900 mb-4">Enrollment Overview</Text>
        <View className="space-y-3">
          <View className="flex-row justify-between items-center py-2 border-b border-gray-200">
            <Text className="text-gray-700 font-semibold">Total Students</Text>
            <Text className="text-lg font-bold text-blue-600">{studentData.totalEnrolled}</Text>
          </View>
        </View>
      </Card>

      {Object.keys(studentData.enrollmentByClass).length > 0 && (
        <Card className="mb-4">
          <Text className="text-lg font-semibold text-gray-900 mb-4">Enrollment by Class</Text>
          {Object.entries(studentData.enrollmentByClass).map(([className, count]) => (
            <View key={className} className="flex-row justify-between items-center py-2 border-b border-gray-200">
              <Text className="text-gray-700">{className}</Text>
              <Text className="text-gray-900 font-semibold">{count}</Text>
            </View>
          ))}
        </Card>
      )}

      <Card className="mb-4">
        <Text className="text-lg font-semibold text-gray-900 mb-4">Enrollment by Gender</Text>
        <View className="flex-row justify-between items-center py-2 border-b border-gray-200">
          <Text className="text-gray-700">Male</Text>
          <Text className="text-gray-900 font-semibold">{studentData.enrollmentByGender.male}</Text>
        </View>
        <View className="flex-row justify-between items-center py-2">
          <Text className="text-gray-700">Female</Text>
          <Text className="text-gray-900 font-semibold">{studentData.enrollmentByGender.female}</Text>
        </View>
      </Card>

      {Object.keys(studentData.enrollmentByStatus).length > 0 && (
        <Card className="mb-4">
          <Text className="text-lg font-semibold text-gray-900 mb-4">Enrollment by Status</Text>
          {Object.entries(studentData.enrollmentByStatus).map(([status, count]) => (
            <View key={status} className="flex-row justify-between items-center py-2 border-b border-gray-200">
              <Text className="text-gray-700">{status}</Text>
              <Text className="text-gray-900 font-semibold">{count}</Text>
            </View>
          ))}
        </Card>
      )}
    </View>
  );

  const renderStaffReport = () => (
    <View>
      <Card className="mb-4">
        <Text className="text-lg font-semibold text-gray-900 mb-4">Staff Overview</Text>
        <View className="space-y-3">
          <View className="flex-row justify-between items-center py-2 border-b border-gray-200">
            <Text className="text-gray-700 font-semibold">Total Staff</Text>
            <Text className="text-lg font-bold text-blue-600">{staffData.totalStaff}</Text>
          </View>
        </View>
      </Card>

      {Object.keys(staffData.staffByDepartment).length > 0 && (
        <Card className="mb-4">
          <Text className="text-lg font-semibold text-gray-900 mb-4">Staff by Department</Text>
          {Object.entries(staffData.staffByDepartment).map(([department, count]) => (
            <View key={department} className="flex-row justify-between items-center py-2 border-b border-gray-200">
              <Text className="text-gray-700">{department}</Text>
              <Text className="text-gray-900 font-semibold">{count}</Text>
            </View>
          ))}
        </Card>
      )}

      {Object.keys(staffData.staffByPosition).length > 0 && (
        <Card className="mb-4">
          <Text className="text-lg font-semibold text-gray-900 mb-4">Staff by Position</Text>
          {Object.entries(staffData.staffByPosition).map(([position, count]) => (
            <View key={position} className="flex-row justify-between items-center py-2 border-b border-gray-200">
              <Text className="text-gray-700">{position}</Text>
              <Text className="text-gray-900 font-semibold">{count}</Text>
            </View>
          ))}
        </Card>
      )}

      {Object.keys(staffData.staffByStatus).length > 0 && (
        <Card className="mb-4">
          <Text className="text-lg font-semibold text-gray-900 mb-4">Staff by Status</Text>
          {Object.entries(staffData.staffByStatus).map(([status, count]) => (
            <View key={status} className="flex-row justify-between items-center py-2 border-b border-gray-200">
              <Text className="text-gray-700">{status}</Text>
              <Text className="text-gray-900 font-semibold">{count}</Text>
            </View>
          ))}
        </Card>
      )}
    </View>
  );

  const renderReportContent = () => {
    switch (reportType) {
      case 'financial':
        return renderFinancialReport();
      case 'attendance':
        return renderAttendanceReport();
      case 'academic':
        return renderAcademicReport();
      case 'student':
        return renderStudentReport();
      case 'staff':
        return renderStaffReport();
      default:
        return (
          <Card>
            <View className="items-center py-8">
              <Ionicons name="document-text-outline" size={64} color="#9ca3af" />
              <Text className="text-xl font-semibold text-gray-900 mt-4 mb-2">
                Report Not Available
              </Text>
              <Text className="text-gray-600 text-center">
                No data available for this report type.
              </Text>
            </View>
          </Card>
        );
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-gray-50">
      {/* Header */}
      <View className="px-4 py-4 border-b border-gray-200 bg-white">
        <View className="flex-row items-center">
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            className="mr-4 p-2 -ml-2"
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="arrow-back" size={28} color="#0ea5e9" />
          </TouchableOpacity>
          <View className="flex-1">
            <Text className="text-2xl font-bold text-gray-900">{reportName || 'Report'}</Text>
            {startDate && endDate && (
              <Text className="text-sm text-gray-600 mt-1">
                {format(startDate, 'MMM dd')} - {format(endDate, 'MMM dd, yyyy')}
              </Text>
            )}
          </View>
        </View>
      </View>

      <ScrollView className="flex-1">
        <View className="px-4 py-6">
          {renderReportContent()}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
