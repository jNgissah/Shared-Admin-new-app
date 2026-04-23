import React, { useMemo, useState } from 'react';
import { View, Text, Dimensions, ScrollView, TouchableOpacity } from 'react-native';
import { BarChart, LineChart, PieChart } from 'react-native-chart-kit';
import Card from '../common/Card';
import StudentAcademicDetails from '../Academic/StudentAcademicDetails';
import { calculateAcademicMetrics } from '../../utils/academicCalculations';

const screenWidth = Dimensions.get('window').width;

interface AcademicChartsProps {
  students?: any[];
  classes?: any[];
  schooldetails?: any[];
  startDate?: Date | null;
  endDate?: Date | null;
}

export default function AcademicCharts({ 
  students = [], 
  classes = [],
  schooldetails = [],
  startDate = null,
  endDate = null
}: AcademicChartsProps) {
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  
  const metrics = useMemo(() => 
    calculateAcademicMetrics(students, schooldetails, startDate, endDate),
    [students, schooldetails, startDate, endDate]
  );

  const chartConfig = {
    backgroundColor: '#ffffff',
    backgroundGradientFrom: '#ffffff',
    backgroundGradientTo: '#ffffff',
    decimalPlaces: 0,
    color: (opacity = 1) => `rgba(25, 118, 210, ${opacity})`,
    labelColor: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
  };

  // Student Growth Line Chart (enrollment over time)
  const studentGrowth = useMemo(() => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
    const growth: number[] = [];

    months.forEach((_, index) => {
      const monthCount = students.filter((student: any) => {
        if (student.dateRegistered || student.createdAt) {
          const date = new Date(student.dateRegistered || student.createdAt);
          return date.getMonth() <= index;
        }
        return false;
      }).length;
      growth.push(monthCount);
    });

    return {
      labels: months,
      datasets: [{
        data: growth
      }]
    };
  }, [students]);

  return (
    <ScrollView className="space-y-4" showsVerticalScrollIndicator={false}>
      {/* Key Metrics Cards */}
      <View className="flex-row flex-wrap -mx-2 mb-4">
        <View className="w-1/2 px-2 mb-4">
          <Card className="border-l-4" style={{ borderLeftColor: '#1976d2' }}>
            <Text className="text-gray-600 text-sm mb-1">Overall Average</Text>
            <Text className="text-2xl font-bold" style={{ color: '#1976d2' }}>
              {metrics.overallAverage.toFixed(1)}%
            </Text>
            <Text className="text-xs text-gray-500 mt-1">School-wide average</Text>
          </Card>
        </View>
        <View className="w-1/2 px-2 mb-4">
          <Card className="border-l-4" style={{ borderLeftColor: '#2e7d32' }}>
            <Text className="text-gray-600 text-sm mb-1">Students with Records</Text>
            <Text className="text-2xl font-bold" style={{ color: '#2e7d32' }}>
              {metrics.studentsWithRecords}/{metrics.totalStudents}
            </Text>
            <Text className="text-xs text-gray-500 mt-1">Academic records</Text>
          </Card>
        </View>
        <View className="w-1/2 px-2 mb-4">
          <Card className="border-l-4" style={{ borderLeftColor: '#7b1fa2' }}>
            <Text className="text-gray-600 text-sm mb-1">Total Classes</Text>
            <Text className="text-2xl font-bold" style={{ color: '#7b1fa2' }}>
              {metrics.classPerformance.length}
            </Text>
            <Text className="text-xs text-gray-500 mt-1">Active classes</Text>
          </Card>
        </View>
        <View className="w-1/2 px-2 mb-4">
          <Card className="border-l-4" style={{ borderLeftColor: '#ed6c02' }}>
            <Text className="text-gray-600 text-sm mb-1">Total Subjects</Text>
            <Text className="text-2xl font-bold" style={{ color: '#ed6c02' }}>
              {metrics.subjectPerformance.length}
            </Text>
            <Text className="text-xs text-gray-500 mt-1">Subjects tracked</Text>
          </Card>
        </View>
      </View>

      {/* Grade Distribution Pie Chart - Whole School Level */}
      {metrics.gradeDistribution.length > 0 && (
        <Card>
          <Text className="text-lg font-bold text-gray-900 mb-4">
            Grade Distribution (Whole School)
          </Text>
          <Text className="text-gray-500 text-sm mb-4">
            Overall grade distribution across all students
          </Text>
          <PieChart
            data={metrics.gradeDistribution.map(g => ({
              name: g.name,
              value: g.value,
              color: g.color,
              legendFontColor: '#7F7F7F',
              legendFontSize: 12
            }))}
            width={screenWidth - 64}
            height={220}
            chartConfig={chartConfig}
            accessor="value"
            backgroundColor="transparent"
            paddingLeft="15"
            style={{ marginVertical: 8, borderRadius: 16 }}
          />
        </Card>
      )}

      {/* Class Performance Bar Chart */}
      {metrics.classPerformance.length > 0 && (
        <Card>
          <Text className="text-lg font-bold text-gray-900 mb-4">
            Class Performance (Average Scores)
          </Text>
          <Text className="text-gray-500 text-sm mb-4">
            Average academic performance by class
          </Text>
          <BarChart
            data={{
              labels: metrics.classPerformance.slice(0, 6).map(c => 
                c.class.length > 8 ? c.class.substring(0, 8) : c.class
              ),
              datasets: [{
                data: metrics.classPerformance.slice(0, 6).map(c => Math.round(c.averageScore))
              }]
            }}
            width={screenWidth - 64}
            height={220}
            chartConfig={{
              ...chartConfig,
              color: (opacity = 1) => `rgba(123, 31, 162, ${opacity})`,
            }}
            yAxisSuffix="%"
            style={{ marginVertical: 8, borderRadius: 16 }}
          />
          <View className="mt-2">
            {metrics.classPerformance.slice(0, 6).map((cls, index) => (
              <View key={index} className="flex-row justify-between items-center py-1">
                <Text className="text-xs text-gray-600">{cls.class}</Text>
                <Text className="text-xs font-semibold text-gray-900">
                  {cls.averageScore.toFixed(1)}% ({cls.count}/{cls.students} students)
                </Text>
              </View>
            ))}
          </View>
        </Card>
      )}

      {/* Subject Performance Bar Chart */}
      {metrics.subjectPerformance.length > 0 && (
        <Card>
          <Text className="text-lg font-bold text-gray-900 mb-4">
            Subject Performance (Average Scores)
          </Text>
          <Text className="text-gray-500 text-sm mb-4">
            Average scores across all subjects
          </Text>
          <BarChart
            data={{
              labels: metrics.subjectPerformance.slice(0, 6).map(s => 
                s.name.length > 8 ? s.name.substring(0, 8) : s.name
              ),
              datasets: [{
                data: metrics.subjectPerformance.slice(0, 6).map(s => Math.round(s.average))
              }]
            }}
            width={screenWidth - 64}
            height={220}
            chartConfig={{
              ...chartConfig,
              color: (opacity = 1) => `rgba(237, 108, 2, ${opacity})`,
            }}
            yAxisSuffix="%"
            style={{ marginVertical: 8, borderRadius: 16 }}
          />
          <View className="mt-2">
            {metrics.subjectPerformance.slice(0, 6).map((subj, index) => (
              <View key={index} className="flex-row justify-between items-center py-1">
                <Text className="text-xs text-gray-600">{subj.name}</Text>
                <Text className="text-xs font-semibold text-gray-900">
                  {subj.average.toFixed(1)}% ({subj.count} students)
                </Text>
              </View>
            ))}
          </View>
        </Card>
      )}

      {/* Student Enrollment Growth */}
      <Card>
        <Text className="text-lg font-bold text-gray-900 mb-4">
          Student Enrollment Growth
        </Text>
        <Text className="text-gray-500 text-sm mb-4">
          Cumulative student enrollment over time
        </Text>
        <LineChart
          data={studentGrowth}
          width={screenWidth - 64}
          height={220}
          chartConfig={chartConfig}
          bezier
          style={{
            marginVertical: 8,
            borderRadius: 16
          }}
        />
      </Card>

      {/* Top Performers - Student Level */}
      {metrics.topPerformers.length > 0 && (
        <Card>
          <View className="flex-row justify-between items-center mb-4">
            <View className="flex-1">
              <Text className="text-lg font-bold text-gray-900">
                Top 10 Performers
              </Text>
              <Text className="text-gray-500 text-sm">
                Highest performing students across all classes
              </Text>
            </View>
            {selectedStudentId && (
              <TouchableOpacity
                onPress={() => setSelectedStudentId(null)}
                className="bg-gray-200 rounded-lg px-3 py-1"
              >
                <Text className="text-xs font-semibold text-gray-700">View All</Text>
              </TouchableOpacity>
            )}
          </View>
          <View className="space-y-2">
            {metrics.topPerformers.map((student, index) => (
              <TouchableOpacity
                key={index}
                onPress={() => setSelectedStudentId(student.studentId)}
                className="flex-row justify-between items-center p-3 bg-green-50 rounded-lg border border-green-200"
                activeOpacity={0.7}
              >
                <View className="flex-row items-center flex-1">
                  <View className="w-8 h-8 bg-green-600 rounded-full items-center justify-center mr-3">
                    <Text className="text-white text-xs font-bold">{index + 1}</Text>
                  </View>
                  <View className="flex-1">
                    <Text className="font-semibold text-gray-900">{student.studentName}</Text>
                    <Text className="text-xs text-gray-600">{student.className}</Text>
                  </View>
                </View>
                <View className="items-end">
                  <Text className="font-bold text-green-700">{student.averageScore.toFixed(1)}%</Text>
                  <Text className="text-xs text-gray-500">{student.position}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        </Card>
      )}

      {/* Bottom Performers - Students Needing Support */}
      {metrics.bottomPerformers.length > 0 && !selectedStudentId && (
        <Card>
          <Text className="text-lg font-bold text-gray-900 mb-4">
            Students Needing Support
          </Text>
          <Text className="text-gray-500 text-sm mb-4">
            Students who may need additional academic support
          </Text>
          <View className="space-y-2">
            {metrics.bottomPerformers.map((student, index) => (
              <TouchableOpacity
                key={index}
                onPress={() => setSelectedStudentId(student.studentId)}
                className="flex-row justify-between items-center p-3 bg-yellow-50 rounded-lg border border-yellow-200"
                activeOpacity={0.7}
              >
                <View className="flex-row items-center flex-1">
                  <View className="w-8 h-8 bg-yellow-600 rounded-full items-center justify-center mr-3">
                    <Text className="text-white text-xs font-bold">{metrics.bottomPerformers.length - index}</Text>
                  </View>
                  <View className="flex-1">
                    <Text className="font-semibold text-gray-900">{student.studentName}</Text>
                    <Text className="text-xs text-gray-600">{student.className}</Text>
                  </View>
                </View>
                <View className="items-end">
                  <Text className="font-bold text-yellow-700">{student.averageScore.toFixed(1)}%</Text>
                  <Text className="text-xs text-gray-500">{student.position}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        </Card>
      )}

      {/* Detailed Student Academic Statistics */}
      {selectedStudentId && (
        <Card className="mt-4">
          <StudentAcademicDetails
            students={students}
            schooldetails={schooldetails}
            selectedStudentId={selectedStudentId}
            onStudentSelect={setSelectedStudentId}
          />
        </Card>
      )}
    </ScrollView>
  );
}
