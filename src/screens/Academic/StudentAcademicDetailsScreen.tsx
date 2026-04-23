import React, { useMemo, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, Modal, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSelector } from 'react-redux';
import { Ionicons } from '@expo/vector-icons';
import { startOfMonth, endOfMonth } from 'date-fns';
import Card from '../../components/common/Card';
import DateRangePicker from '../../components/common/DateRangePicker';
import { calculateAcademicMetrics } from '../../utils/academicCalculations';
import StudentAcademicDetailsComponent from '../../components/Academic/StudentAcademicDetails';

export default function StudentAcademicDetailsScreen({ navigation }: any) {
  const students = useSelector((state: any) => state.students || []);
  const schooldetails = useSelector((state: any) => state.schooldetails || []);

  const [loading] = useState(false);
  const [startDate, setStartDate] = useState<Date | null>(startOfMonth(new Date()));
  const [endDate, setEndDate] = useState<Date | null>(endOfMonth(new Date()));
  const [selectedClass, setSelectedClass] = useState<string>('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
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

  // Filter students
  const filteredStudents = useMemo(() => {
    let filtered = students;

    // Filter by class
    if (selectedClass !== 'All') {
      filtered = filtered.filter((s: any) => s.class_ === selectedClass);
    }

    // Filter by search term
    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase();
      filtered = filtered.filter(
        (s: any) =>
          s.lastname?.toLowerCase().includes(searchLower) ||
          s.othernames?.toLowerCase().includes(searchLower) ||
          s.ID?.toLowerCase().includes(searchLower)
      );
    }

    return filtered;
  }, [students, selectedClass, searchTerm]);

  // Calculate academic metrics
  const metrics = useMemo(() => {
    return calculateAcademicMetrics(filteredStudents, schooldetails, startDate, endDate);
  }, [filteredStudents, schooldetails, startDate, endDate]);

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
          <Text className="text-2xl font-bold text-gray-900">Academic Statistics by Student</Text>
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

          {/* Search */}
          <Card className="mb-4">
            <Text className="text-sm font-medium text-gray-700 mb-2">Search Student</Text>
            <View className="flex-row items-center bg-gray-100 rounded-lg px-3 py-2">
              <Ionicons name="search" size={20} color="#6b7280" />
              <TextInput
                placeholder="Search by name or ID..."
                value={searchTerm}
                onChangeText={setSearchTerm}
                className="flex-1 ml-3 text-gray-900"
                placeholderTextColor="#9CA3AF"
              />
              {searchTerm.length > 0 && (
                <TouchableOpacity onPress={() => setSearchTerm('')}>
                  <Ionicons name="close-circle" size={20} color="#6b7280" />
                </TouchableOpacity>
              )}
            </View>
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
                <Text className="text-sm text-gray-600 mb-1">Students</Text>
                <Text className="text-2xl font-bold text-green-700">
                  {metrics.studentsWithRecords}/{metrics.totalStudents}
                </Text>
              </Card>
            </View>
          </View>

          {/* Top Performers */}
          {metrics.topPerformers.length > 0 && (
            <Card className="mb-6">
              <Text className="text-lg font-semibold text-gray-900 mb-4">Top Performers</Text>
              <View>
                {metrics.topPerformers.slice(0, 10).map((performer, index) => (
                  <TouchableOpacity
                    key={performer.studentId}
                    className={`p-4 border-b border-gray-200 ${index === 0 ? 'border-t' : ''}`}
                    onPress={() => setSelectedStudentId(performer.studentId)}
                  >
                    <View className="flex-row justify-between items-start">
                      <View className="flex-1">
                        <Text className="text-gray-900 font-semibold text-base">
                          {index + 1}. {performer.studentName}
                        </Text>
                        <Text className="text-gray-600 text-sm mt-1">
                          {performer.className} • Position: {performer.position}
                        </Text>
                      </View>
                      <Text className="text-green-600 font-bold text-lg">
                        {performer.averageScore.toFixed(1)}%
                      </Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            </Card>
          )}

          {/* Bottom Performers */}
          {metrics.bottomPerformers.length > 0 && (
            <Card className="mb-6">
              <Text className="text-lg font-semibold text-gray-900 mb-4">Needs Improvement</Text>
              <View>
                {metrics.bottomPerformers.slice(0, 10).map((performer, index) => (
                  <TouchableOpacity
                    key={performer.studentId}
                    className={`p-4 border-b border-gray-200 ${index === 0 ? 'border-t' : ''}`}
                    onPress={() => setSelectedStudentId(performer.studentId)}
                  >
                    <View className="flex-row justify-between items-start">
                      <View className="flex-1">
                        <Text className="text-gray-900 font-semibold text-base">
                          {performer.studentName}
                        </Text>
                        <Text className="text-gray-600 text-sm mt-1">
                          {performer.className} • Position: {performer.position}
                        </Text>
                      </View>
                      <Text className="text-red-600 font-bold text-lg">
                        {performer.averageScore.toFixed(1)}%
                      </Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            </Card>
          )}

          {/* Student Academic Details Component */}
          {selectedStudentId && (
            <Card className="mb-6">
              <View className="flex-row items-center justify-between mb-4">
                <Text className="text-lg font-semibold text-gray-900">Student Details</Text>
                <TouchableOpacity onPress={() => setSelectedStudentId(null)}>
                  <Ionicons name="close" size={24} color="#6B7280" />
                </TouchableOpacity>
              </View>
              <StudentAcademicDetailsComponent
                students={filteredStudents}
                schooldetails={schooldetails}
                selectedStudentId={selectedStudentId}
                onStudentSelect={setSelectedStudentId}
              />
            </Card>
          )}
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
