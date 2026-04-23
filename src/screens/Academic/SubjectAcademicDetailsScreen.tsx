import React, { useMemo, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSelector } from 'react-redux';
import { Ionicons } from '@expo/vector-icons';
import { startOfMonth, endOfMonth } from 'date-fns';
import Card from '../../components/common/Card';
import DateRangePicker from '../../components/common/DateRangePicker';
import { calculateAcademicMetrics } from '../../utils/academicCalculations';
import { BarChart } from 'react-native-chart-kit';
import { Dimensions } from 'react-native';

const screenWidth = Dimensions.get('window').width;

export default function SubjectAcademicDetailsScreen({ navigation }: any) {
  const students = useSelector((state: any) => state.students || []);
  const schooldetails = useSelector((state: any) => state.schooldetails || []);

  const [loading] = useState(false);
  const [startDate, setStartDate] = useState<Date | null>(startOfMonth(new Date()));
  const [endDate, setEndDate] = useState<Date | null>(endOfMonth(new Date()));
  const [selectedSubject, setSelectedSubject] = useState<string>('All');
  const [showSubjectPicker, setShowSubjectPicker] = useState(false);

  // Calculate academic metrics
  const metrics = useMemo(() => {
    return calculateAcademicMetrics(students, schooldetails, startDate, endDate);
  }, [students, schooldetails, startDate, endDate]);

  // Get unique subjects
  const uniqueSubjects = useMemo(() => {
    const subjectSet = new Set<string>();
    metrics.subjectPerformance.forEach((subj) => {
      if (subj.name) {
        subjectSet.add(subj.name);
      }
    });
    return ['All', ...Array.from(subjectSet).sort()];
  }, [metrics.subjectPerformance]);

  // Filter subject performance
  const filteredSubjectPerformance = useMemo(() => {
    if (selectedSubject === 'All') {
      return metrics.subjectPerformance;
    }
    return metrics.subjectPerformance.filter((subj) => subj.name === selectedSubject);
  }, [metrics.subjectPerformance, selectedSubject]);

  const chartConfig = {
    backgroundColor: '#ffffff',
    backgroundGradientFrom: '#ffffff',
    backgroundGradientTo: '#ffffff',
    decimalPlaces: 0,
    color: (opacity = 1) => `rgba(25, 118, 210, ${opacity})`,
    labelColor: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
  };

  // Prepare subject performance chart data
  const subjectChartData = useMemo(() => {
    const sortedSubjects = [...filteredSubjectPerformance]
      .sort((a, b) => b.average - a.average)
      .slice(0, 10);

    return {
      labels: sortedSubjects.map((s) => s.name.substring(0, 8)),
      datasets: [
        {
          data: sortedSubjects.map((s) => Math.round(s.average)),
        },
      ],
    };
  }, [filteredSubjectPerformance]);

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
          <Text className="text-2xl font-bold text-gray-900">Academic Statistics by Subject</Text>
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

          {/* Subject Filter */}
          <Card className="mb-4">
            <Text className="text-sm font-medium text-gray-700 mb-2">Filter by Subject</Text>
            <TouchableOpacity
              className="bg-gray-100 rounded-lg px-4 py-3 border border-gray-300"
              onPress={() => setShowSubjectPicker(true)}
            >
              <View className="flex-row items-center justify-between">
                <Text className="text-gray-900 font-medium">
                  {selectedSubject === 'All' ? 'All Subjects' : selectedSubject}
                </Text>
                <Ionicons name="chevron-down" size={20} color="#6B7280" />
              </View>
            </TouchableOpacity>
          </Card>

          {/* Summary Cards */}
          <View className="flex-row flex-wrap -mx-2 mb-6">
            <View className="w-1/2 px-2 mb-4">
              <Card className="bg-purple-50 border-purple-200">
                <Text className="text-sm text-gray-600 mb-1">Total Subjects</Text>
                <Text className="text-2xl font-bold text-purple-700">
                  {metrics.subjectPerformance.length}
                </Text>
              </Card>
            </View>
            <View className="w-1/2 px-2 mb-4">
              <Card className="bg-blue-50 border-blue-200">
                <Text className="text-sm text-gray-600 mb-1">Overall Average</Text>
                <Text className="text-2xl font-bold text-blue-700">
                  {metrics.overallAverage.toFixed(1)}%
                </Text>
              </Card>
            </View>
          </View>

          {/* Subject Performance Chart */}
          {subjectChartData.labels.length > 0 && (
            <Card className="mb-6">
              <Text className="text-lg font-semibold text-gray-900 mb-4">
                Subject Performance Comparison
              </Text>
              <BarChart
                data={subjectChartData}
                width={screenWidth - 64}
                height={220}
                chartConfig={chartConfig}
                verticalLabelRotation={30}
                showValuesOnTopOfBars
                fromZero
              />
            </Card>
          )}

          {/* Subject Performance List */}
          <Card>
            <Text className="text-lg font-semibold text-gray-900 mb-4">
              Subject Performance Details
            </Text>
            {loading ? (
              <ActivityIndicator size="large" color="#0ea5e9" />
            ) : filteredSubjectPerformance.length === 0 ? (
              <View className="items-center py-8">
                <Ionicons name="book-outline" size={50} color="#9ca3af" />
                <Text className="text-gray-500 text-lg mt-4">No subject performance data found</Text>
              </View>
            ) : (
              <View>
                {filteredSubjectPerformance
                  .sort((a, b) => b.average - a.average)
                  .map((subject, index) => (
                    <View
                      key={index}
                      className={`p-4 border-b border-gray-200 ${index === 0 ? 'border-t' : ''}`}
                    >
                      <View className="flex-row justify-between items-start mb-2">
                        <View className="flex-1">
                          <Text className="text-gray-900 font-semibold text-base">
                            {subject.name}
                          </Text>
                          <Text className="text-gray-600 text-sm mt-1">
                            Students: {subject.count}
                          </Text>
                          {subject.scores && subject.scores.length > 0 && (
                            <Text className="text-gray-500 text-xs mt-1">
                              Scores Range: {Math.min(...subject.scores).toFixed(1)}% -{' '}
                              {Math.max(...subject.scores).toFixed(1)}%
                            </Text>
                          )}
                        </View>
                        <View className="items-end">
                          <Text className="text-purple-600 font-bold text-lg">
                            {subject.average.toFixed(1)}%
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

      {/* Subject Picker Modal */}
      <Modal
        visible={showSubjectPicker}
        transparent
        animationType="slide"
        onRequestClose={() => setShowSubjectPicker(false)}
      >
        <View className="flex-1 justify-end bg-black/50">
          <View className="bg-white rounded-t-3xl p-6">
            <View className="flex-row items-center justify-between mb-4">
              <Text className="text-xl font-bold text-gray-900">Select Subject</Text>
              <TouchableOpacity onPress={() => setShowSubjectPicker(false)}>
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>

            <ScrollView>
              {uniqueSubjects.map((subjectName) => (
                <TouchableOpacity
                  key={subjectName}
                  className={`p-4 rounded-lg mb-2 ${
                    selectedSubject === subjectName ? 'bg-primary-100' : 'bg-gray-50'
                  }`}
                  onPress={() => {
                    setSelectedSubject(subjectName);
                    setShowSubjectPicker(false);
                  }}
                >
                  <Text className="text-gray-900 font-semibold">
                    {subjectName === 'All' ? 'All Subjects' : subjectName}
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
