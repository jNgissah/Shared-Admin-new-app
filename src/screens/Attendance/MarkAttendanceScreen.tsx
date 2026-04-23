import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput, ActivityIndicator, Alert, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSelector } from 'react-redux';
import { format } from 'date-fns';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import { API_CONFIG } from '../../utils/constants';

interface Student {
  _id: string;
  ID: string;
  lastname: string;
  othernames: string;
  class_: string;
  attendance?: {
    [term: string]: Array<{
      date: string;
      time: string;
      attendance: 'present' | 'absent';
    }>;
  };
}

export default function MarkAttendanceScreen({ navigation }: any) {
  const studentsState = useSelector((state: any) => state.students);
  const classes = useSelector((state: any) => state.class || []);
  const schooldetails = useSelector((state: any) => state.schooldetails || []);
  const admin = useSelector((state: any) => state.admin || {});

  const [selectedClass, setSelectedClass] = useState<string>('');
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState<string | null>(null);
  const [showClassPicker, setShowClassPicker] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);

  // Normalize students to always be an array
  const students = useMemo(() => {
    if (!studentsState) return [];
    if (Array.isArray(studentsState)) return studentsState;
    if (studentsState.data && Array.isArray(studentsState.data)) return studentsState.data;
    return [];
  }, [studentsState]);

  // Get current term
  const getCurrentTerm = (): string => {
    if (schooldetails && schooldetails.length > 0 && schooldetails[0].terms && schooldetails[0].terms.length > 0) {
      const lastTerm = schooldetails[0].terms[schooldetails[0].terms.length - 1];
      return `${lastTerm.term}_${lastTerm.year}`;
    }
    return '';
  };

  // Filter students by class and search term
  const filteredStudents = useMemo(() => {
    if (!Array.isArray(students)) return [];
    
    let filtered = students as Student[];

    if (selectedClass) {
      filtered = filtered.filter(student => student.class_ === selectedClass);
    }

    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase();
      filtered = filtered.filter(student =>
        student.lastname?.toLowerCase().includes(searchLower) ||
        student.othernames?.toLowerCase().includes(searchLower) ||
        student.ID?.toLowerCase().includes(searchLower)
      );
    }

    return filtered;
  }, [students, selectedClass, searchTerm]);

  // Calculate statistics
  const stats = useMemo(() => {
    if (!Array.isArray(filteredStudents)) {
      return { total: 0, present: 0, absent: 0, percentage: 0 };
    }

    const currentTerm = getCurrentTerm();
    const dateString = format(selectedDate, 'yyyy-MM-dd');
    
    let total = filteredStudents.length;
    let present = 0;
    let absent = 0;

    filteredStudents.forEach((student) => {
      const termAttendance = student.attendance?.[currentTerm] || [];
      const todayAttendance = termAttendance.find(att => att.date === dateString);
      
      if (todayAttendance) {
        if (todayAttendance.attendance === 'present') {
          present++;
        } else {
          absent++;
        }
      }
    });

    const percentage = total > 0 ? Math.round((present / total) * 100) : 0;

    return { total, present, absent, percentage };
  }, [filteredStudents, selectedDate, schooldetails]);

  // Get student attendance status for selected date
  const getStudentStatus = (student: Student): 'present' | 'absent' | null => {
    const currentTerm = getCurrentTerm();
    const dateString = format(selectedDate, 'yyyy-MM-dd');
    const termAttendance = student.attendance?.[currentTerm] || [];
    const todayAttendance = termAttendance.find(att => att.date === dateString);
    return todayAttendance?.attendance || null;
  };

  // Mark attendance for a student
  const markAttendance = async (student: Student, status: 'present' | 'absent') => {
    const currentTerm = getCurrentTerm();
    if (!currentTerm) {
      Alert.alert('Error', 'No current term found. Please check school settings.');
      return;
    }

    const dateString = format(selectedDate, 'yyyy-MM-dd');
    const time = new Date().toTimeString().split(' ')[0];

    // Check if attendance already exists
    const existingAttendance = student.attendance?.[currentTerm]?.find(
      att => att.date === dateString
    );

    if (existingAttendance && existingAttendance.attendance === status) {
      Alert.alert('Info', `Student is already marked as ${status} for this date.`);
      return;
    }

    setSaving(student._id);

    try {
      const attendanceRecord = {
        date: dateString,
        time: time,
        attendance: status,
      };

      const apiData = {
        id: student._id,
        class: student.class_,
        data: {
          ...student.attendance,
          [currentTerm]: [
            ...(student.attendance?.[currentTerm]?.filter(att => att.date !== dateString) || []),
            attendanceRecord,
          ],
        },
        term: currentTerm,
        schoolID: admin.schoolID,
      };

      if (status === 'absent') {
        apiData.type = 'absent';
        apiData.info = student;
        apiData.smsname = admin.smsname || 'School';
        apiData.smsID = admin.smsID || '';
      }

      const response = await fetch(`${API_CONFIG.BASE_URL}/api/students/markattendance/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(apiData),
      });

      if (response.ok) {
        // Refresh students data
        // In a real app, you'd dispatch a Redux action to update the state
        Alert.alert('Success', `Student marked as ${status}`);
      } else {
        throw new Error('Failed to mark attendance');
      }
    } catch (error) {
      console.error('Error marking attendance:', error);
      Alert.alert('Error', 'Failed to mark attendance. Please try again.');
    } finally {
      setSaving(null);
    }
  };

  // Bulk mark all students
  const bulkMarkAttendance = async (status: 'present' | 'absent') => {
    if (filteredStudents.length === 0) {
      Alert.alert('Info', 'No students to mark.');
      return;
    }

    Alert.alert(
      'Confirm',
      `Mark all ${filteredStudents.length} students as ${status}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          onPress: async () => {
            setLoading(true);
            try {
              // Mark each student one by one
              for (const student of filteredStudents) {
                await markAttendance(student, status);
              }
              Alert.alert('Success', `All students marked as ${status}`);
            } catch (error) {
              Alert.alert('Error', 'Failed to mark all students. Please try again.');
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  // Get unique classes from students
  const uniqueClasses = useMemo(() => {
    if (!Array.isArray(students)) return [];
    
    const classSet = new Set<string>();
    students.forEach((student: Student) => {
      if (student.class_) {
        classSet.add(student.class_);
      }
    });
    return Array.from(classSet).sort();
  }, [students]);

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
          <Text className="text-2xl font-bold text-gray-900">Mark Attendance</Text>
        </View>

        {/* Date Picker */}
        <View className="mb-3">
          <Text className="text-sm font-medium text-gray-700 mb-2">Select Date</Text>
          <TouchableOpacity
            className="bg-gray-100 rounded-lg px-4 py-3 border border-gray-300"
            onPress={() => setShowDatePicker(true)}
          >
            <Text className="text-gray-900 font-medium">
              {format(selectedDate, 'EEEE, MMMM dd, yyyy')}
            </Text>
          </TouchableOpacity>
          {showDatePicker && (
            <DateTimePicker
              value={selectedDate}
              mode="date"
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              onChange={(event, date) => {
                setShowDatePicker(Platform.OS === 'ios');
                if (date) {
                  setSelectedDate(date);
                }
              }}
            />
          )}
        </View>

        {/* Class Filter */}
        <View className="mb-3">
          <Text className="text-sm font-medium text-gray-700 mb-2">Filter by Class</Text>
          <View className="flex-row">
            <TouchableOpacity
              className={`flex-1 rounded-lg px-4 py-3 border mr-2 ${
                selectedClass === '' ? 'bg-primary-600 border-primary-600' : 'bg-gray-100 border-gray-300'
              }`}
              onPress={() => setSelectedClass('')}
            >
              <Text className={`text-center font-medium ${selectedClass === '' ? 'text-white' : 'text-gray-900'}`}>
                All Classes
              </Text>
            </TouchableOpacity>
            {uniqueClasses.slice(0, 3).map((className) => (
              <TouchableOpacity
                key={className}
                className={`flex-1 rounded-lg px-3 py-3 border ml-1 ${
                  selectedClass === className ? 'bg-primary-600 border-primary-600' : 'bg-gray-100 border-gray-300'
                }`}
                onPress={() => setSelectedClass(className)}
              >
                <Text className={`text-center text-xs font-medium ${selectedClass === className ? 'text-white' : 'text-gray-900'}`}>
                  {className}
                </Text>
              </TouchableOpacity>
            ))}
            {uniqueClasses.length > 3 && (
              <TouchableOpacity
                className="bg-gray-100 rounded-lg px-3 py-3 border border-gray-300 ml-1"
                onPress={() => setShowClassPicker(!showClassPicker)}
              >
                <Text className="text-center text-xs font-medium text-gray-900">+{uniqueClasses.length - 3}</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Search */}
        <View>
          <TextInput
            className="bg-gray-100 rounded-lg px-4 py-3 border border-gray-300"
            placeholder="Search by name or ID..."
            value={searchTerm}
            onChangeText={setSearchTerm}
            placeholderTextColor="#9CA3AF"
          />
        </View>
      </View>

      {/* Statistics */}
      <View className="px-4 py-4 bg-white border-b border-gray-200">
        <View className="flex-row justify-between mb-3">
          <View className="flex-1 items-center">
            <Text className="text-2xl font-bold text-gray-900">{stats.total}</Text>
            <Text className="text-xs text-gray-600">Total Students</Text>
          </View>
          <View className="flex-1 items-center border-l border-r border-gray-200">
            <Text className="text-2xl font-bold text-success-600">{stats.present}</Text>
            <Text className="text-xs text-gray-600">Present</Text>
          </View>
          <View className="flex-1 items-center border-r border-gray-200">
            <Text className="text-2xl font-bold text-danger-600">{stats.absent}</Text>
            <Text className="text-xs text-gray-600">Absent</Text>
          </View>
          <View className="flex-1 items-center">
            <Text className="text-2xl font-bold text-primary-600">{stats.percentage}%</Text>
            <Text className="text-xs text-gray-600">Attendance</Text>
          </View>
        </View>

        {/* Bulk Actions */}
        <View className="flex-row mt-3">
          <Button
            title="Mark All Present"
            onPress={() => bulkMarkAttendance('present')}
            variant="success"
            size="small"
            className="flex-1 mr-2"
            disabled={loading || filteredStudents.length === 0}
          />
          <Button
            title="Mark All Absent"
            onPress={() => bulkMarkAttendance('absent')}
            variant="danger"
            size="small"
            className="flex-1"
            disabled={loading || filteredStudents.length === 0}
          />
        </View>
      </View>

      {/* Student List */}
      <ScrollView className="flex-1">
        {loading && (
          <View className="py-8">
            <ActivityIndicator size="large" color="#0ea5e9" />
          </View>
        )}

        {!loading && filteredStudents.length === 0 && (
          <View className="py-8 items-center">
            <Text className="text-gray-500 text-lg">No students found</Text>
            <Text className="text-gray-400 text-sm mt-2">
              {searchTerm ? 'Try a different search term' : 'Select a class to view students'}
            </Text>
          </View>
        )}

        {!loading && filteredStudents.map((student: Student) => {
          const status = getStudentStatus(student);
          const isSaving = saving === student._id;

          return (
            <Card key={student._id} className="mx-4 my-2">
              <View className="flex-row items-center justify-between">
                <View className="flex-1 mr-3">
                  <Text className="text-lg font-semibold text-gray-900">
                    {student.othernames} {student.lastname}
                  </Text>
                  <Text className="text-sm text-gray-600 mt-1">
                    ID: {student.ID} • Class: {student.class_}
                  </Text>
                  {status && (
                    <View className={`mt-2 self-start px-3 py-1 rounded-full ${
                      status === 'present' ? 'bg-success-100' : 'bg-danger-100'
                    }`}>
                      <Text className={`text-xs font-medium ${
                        status === 'present' ? 'text-success-700' : 'text-danger-700'
                      }`}>
                        {status === 'present' ? '✓ Present' : '✗ Absent'}
                      </Text>
                    </View>
                  )}
                </View>

                <View className="flex-row">
                  <TouchableOpacity
                    className={`px-4 py-2 rounded-lg mr-2 ${
                      status === 'present' ? 'bg-success-600' : 'bg-gray-200'
                    }`}
                    onPress={() => markAttendance(student, 'present')}
                    disabled={isSaving}
                  >
                    {isSaving && status === 'present' ? (
                      <ActivityIndicator size="small" color="white" />
                    ) : (
                      <Text className={`font-medium text-sm ${
                        status === 'present' ? 'text-white' : 'text-gray-700'
                      }`}>
                        Present
                      </Text>
                    )}
                  </TouchableOpacity>

                  <TouchableOpacity
                    className={`px-4 py-2 rounded-lg ${
                      status === 'absent' ? 'bg-danger-600' : 'bg-gray-200'
                    }`}
                    onPress={() => markAttendance(student, 'absent')}
                    disabled={isSaving}
                  >
                    {isSaving && status === 'absent' ? (
                      <ActivityIndicator size="small" color="white" />
                    ) : (
                      <Text className={`font-medium text-sm ${
                        status === 'absent' ? 'text-white' : 'text-gray-700'
                      }`}>
                        Absent
                      </Text>
                    )}
                  </TouchableOpacity>
                </View>
              </View>
            </Card>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}
