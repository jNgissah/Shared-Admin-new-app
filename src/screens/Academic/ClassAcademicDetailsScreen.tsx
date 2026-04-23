import React, { useMemo, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSelector } from 'react-redux';
import { Ionicons } from '@expo/vector-icons';
import { startOfMonth, endOfMonth } from 'date-fns';
import Card from '../../components/common/Card';
import DateRangePicker from '../../components/common/DateRangePicker';
import { calculateAcademicMetrics } from '../../utils/academicCalculations';
import { BarChart, PieChart } from 'react-native-chart-kit';
import { Dimensions } from 'react-native';

const screenWidth = Dimensions.get('window').width;

export default function ClassAcademicDetailsScreen({ navigation }: any) {
  const students = useSelector((state: any) => state.students || []);
  const classes = useSelector((state: any) => state.class || []);
  const schooldetails = useSelector((state: any) => state.schooldetails || []);

  const [loading] = useState(false);
  const [startDate, setStartDate] = useState<Date | null>(startOfMonth(new Date()));
  const [endDate, setEndDate] = useState<Date | null>(endOfMonth(new Date()));
  const [selectedClass, setSelectedClass] = useState<string>('All');
  const [showClassPicker, setShowClassPicker] = useState(false);

  // Get unique classes
  const uniqueClasses = useMemo(() => {
    const classSet = new Set<string>();
    students.forEach((student: any) => {
      if (student.class_) {
        classSet.add(student.class_);
      }
    });
    return ['All', ...Array.from(classSet).sort()];
  }, [students]);

  // Calculate academic metrics
  const metrics = useMemo(() => {
    let filteredStudents = students;
    
    // Filter by class if selected
    if (selectedClass !== 'All') {
      filteredStudents = students.filter((s: any) => s.class_ === selectedClass);
    }

    return calculateAcademicMetrics(filteredStudents, schooldetails, startDate, endDate);
  }, [students, schooldetails, startDate, endDate, selectedClass]);

  const chartConfig = {
    backgroundColor: '#ffffff',
    backgroundGradientFrom: '#ffffff',
    backgroundGradientTo: '#ffffff',
    decimalPlaces: 0,
    color: (opacity = 1) => `rgba(25, 118, 210, ${opacity})`,
    labelColor: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
  };

  // Prepare class performance chart data
  const classChartData = useMemo(() => {
    const sortedClasses = [...metrics.classPerformance].sort(
      (a, b) => b.averageScore - a.averageScore
    );

    return {
      labels: sortedClasses.map((c) => c.class.substring(0, 8)),
      datasets: [
        {
          data: sortedClasses.map((c) => Math.round(c.averageScore)),
        },
      ],
    };
  }, [metrics.classPerformance]);

  // Grade distribution pie chart
  const gradePieData = metrics.gradeDistribution.map((grade) => ({
    name: grade.name,
    value: grade.value,
    color: grade.color,
    legendFontColor: '#7F7F7F',
    legendFontSize: 12,
  }));

  return (
    <SafeAreaView className="flex-1 bg-gray-50">
      <View className="px-4 py-4 border-b border-gray-200 bg-white">
        <View className="flex-row items-center mb-4">
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            className="mr-4 p-2 -ml-2"
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="arrow-back" size={28} color="#0ea5e9" />
          </TouchableOpacity>
          <Text className="text-2xl font-bold text-gray-900">Academic Statistics by Class</Text>
        </View>
      </View>

      <ScrollView className="flex-1">
        <View className="px-4 py-6">
          {/* Date Range Picker */}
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

          {/* Class Filter */}
          <Card className="mb-4">
            <Text className="text-sm font-medium text-gray-700 mb-2">Filter by Class</Text>
            <TouchableOpacity
              className="bg-gray-100 rounded-lg px-4 py-3 border border-gray-300"
              onPress={() => setShowClassPicker(true)}
            >
              <View className="flex-row items-center justify-between">
                <Text className="text-gray-900 font-medium">
                  {selectedClass === 'All' ? 'All Classes' : selectedClass}
                </Text>
                <Ionicons name="chevron-down" size={20} color="#6B7280" />
              </View>
            </TouchableOpacity>
          </Card>

          {/* Summary Cards */}
          <View className="flex-row flex-wrap -mx-2 mb-6">
            <View className="w-1/2 px-2 mb-4">
              <Card className="bg-blue-50 border-blue-200">
                <Text className="text-sm text-gray-600 mb-1">Overall Average</Text>
                <Text className="text-2xl font-bold text-blue-700">
                  {metrics.overallAverage.toFixed(1)}%
                </Text>
              </Card>
            </View>
            <View className="w-1/2 px-2 mb-4">
              <Card className="bg-green-50 border-green-200">
                <Text className="text-sm text-gray-600 mb-1">Total Classes</Text>
                <Text className="text-2xl font-bold text-green-700">
                  {metrics.classPerformance.length}
                </Text>
              </Card>
            </View>
            <View className="w-1/2 px-2 mb-4">
              <Card className="bg-purple-50 border-purple-200">
                <Text className="text-sm text-gray-600 mb-1">Students</Text>
                <Text className="text-2xl font-bold text-purple-700">
                  {metrics.studentsWithRecords}/{metrics.totalStudents}
                </Text>
              </Card>
            </View>
            <View className="w-1/2 px-2 mb-4">
              <Card className="bg-orange-50 border-orange-200">
                <Text className="text-sm text-gray-600 mb-1">Total Subjects</Text>
                <Text className="text-2xl font-bold text-orange-700">
                  {metrics.subjectPerformance.length}
                </Text>
              </Card>
            </View>
          </View>

          {/* Class Performance Chart */}
          {classChartData.labels.length > 0 && (
            <Card className="mb-6">
              <Text className="text-lg font-semibold text-gray-900 mb-4">
                Class Performance Comparison
              </Text>
              <BarChart
                data={classChartData}
                width={screenWidth - 64}
                height={220}
                chartConfig={chartConfig}
                verticalLabelRotation={30}
                showValuesOnTopOfBars
                fromZero
              />
            </Card>
          )}

          {/* Grade Distribution */}
          {gradePieData.length > 0 && (
            <Card className="mb-6">
              <Text className="text-lg font-semibold text-gray-900 mb-4">
                Grade Distribution
              </Text>
              <PieChart
                data={gradePieData}
                width={screenWidth - 64}
                height={220}
                chartConfig={chartConfig}
                accessor="value"
                backgroundColor="transparent"
                paddingLeft="15"
              />
            </Card>
          )}

          {/* Class Performance List */}
          <Card>
            <Text className="text-lg font-semibold text-gray-900 mb-4">
              Class Performance Details
            </Text>
            {loading ? (
              <ActivityIndicator size="large" color="#0ea5e9" />
            ) : metrics.classPerformance.length === 0 ? (
              <View className="items-center py-8">
                <Ionicons name="school-outline" size={50} color="#9ca3af" />
                <Text className="text-gray-500 text-lg mt-4">No class performance data found</Text>
              </View>
            ) : (
              <View>
                {metrics.classPerformance
                  .sort((a, b) => b.averageScore - a.averageScore)
                  .map((classPerf, index) => (
                    <View
                      key={index}
                      className={`p-4 border-b border-gray-200 ${index === 0 ? 'border-t' : ''}`}
                    >
                      <View className="flex-row justify-between items-start mb-2">
                        <View className="flex-1">
                          <Text className="text-gray-900 font-semibold text-base">
                            {classPerf.class}
                          </Text>
                          <Text className="text-gray-600 text-sm mt-1">
                            Students: {classPerf.studentCount}/{classPerf.totalStudents}
                          </Text>
                        </View>
                        <View className="items-end">
                          <Text className="text-blue-600 font-bold text-lg">
                            {classPerf.averageScore.toFixed(1)}%
                          </Text>
                          <Text className="text-gray-500 text-xs mt-1">Average</Text>
                        </View>
                      </View>
                    </View>
                  ))}
              </View>
            )}
          </Card>
        </View>
      </ScrollView>

      {/* Class Picker Modal */}
      <Modal
        visible={showClassPicker}
        transparent
        animationType="slide"
        onRequestClose={() => setShowClassPicker(false)}
      >
        <View className="flex-1 justify-end bg-black/50">
          <View className="bg-white rounded-t-3xl p-6">
            <View className="flex-row items-center justify-between mb-4">
              <Text className="text-xl font-bold text-gray-900">Select Class</Text>
              <TouchableOpacity onPress={() => setShowClassPicker(false)}>
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>

            <ScrollView>
              {uniqueClasses.map((className) => (
                <TouchableOpacity
                  key={className}
                  className={`p-4 rounded-lg mb-2 ${
                    selectedClass === className ? 'bg-primary-100' : 'bg-gray-50'
                  }`}
                  onPress={() => {
                    setSelectedClass(className);
                    setShowClassPicker(false);
                  }}
                >
                  <Text className="text-gray-900 font-semibold">
                    {className === 'All' ? 'All Classes' : className}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
