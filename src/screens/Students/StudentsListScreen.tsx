import React, { useState, useMemo } from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput, FlatList, Image, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSelector } from 'react-redux';
import { Ionicons } from '@expo/vector-icons';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import { getStudentThumbnailUrl } from '../../utils/studentPhotoUrl';

interface Student {
  _id: string;
  ID: string;
  lastname: string;
  othernames: string;
  class_: string;
  status?: string;
  image?: string;
  gender?: string;
  dob?: string;
  residence?: string;
  mothercontact?: string;
  fathercontact?: string;
  guardiancontact?: string;
}

export default function StudentsListScreen({ navigation }: any) {
  const studentsState = useSelector((state: any) => state.students);
  const classes = useSelector((state: any) => state.class || []);
  const admin = useSelector((state: any) => state.admin || {});

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedClass, setSelectedClass] = useState<string>('');
  const [activeFilter, setActiveFilter] = useState<'all' | 'active' | 'withdrawn' | 'completed'>('active');
  const [showFilters, setShowFilters] = useState(false);

  // Normalize students to always be an array
  const students = useMemo(() => {
    if (!studentsState) return [];
    if (Array.isArray(studentsState)) return studentsState;
    if (studentsState.data && Array.isArray(studentsState.data)) return studentsState.data;
    return [];
  }, [studentsState]);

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

  // Filter students
  const filteredStudents = useMemo(() => {
    if (!Array.isArray(students)) return [];
    
    let filtered = students as Student[];

    // Status filter
    if (activeFilter === 'active') {
      filtered = filtered.filter(s => !s.status || s.status === 'Active');
    } else if (activeFilter === 'withdrawn') {
      filtered = filtered.filter(s => s.status === 'Withdrawn');
    } else if (activeFilter === 'completed') {
      filtered = filtered.filter(s => s.status === 'Completed');
    }
    // 'all' shows all students regardless of status

    // Class filter
    if (selectedClass) {
      filtered = filtered.filter(s => s.class_ === selectedClass);
    }

    // Search filter
    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase();
      filtered = filtered.filter(s =>
        s.lastname?.toLowerCase().includes(searchLower) ||
        s.othernames?.toLowerCase().includes(searchLower) ||
        s.ID?.toLowerCase().includes(searchLower) ||
        s.class_?.toLowerCase().includes(searchLower)
      );
    }

    return filtered;
  }, [students, activeFilter, selectedClass, searchTerm]);

  // Calculate statistics
  const stats = useMemo(() => {
    if (!Array.isArray(students)) {
      return { total: 0, active: 0, withdrawn: 0, completed: 0 };
    }
    
    const total = students.length;
    const active = students.filter((s: Student) => !s.status || s.status === 'Active').length;
    const withdrawn = students.filter((s: Student) => s.status === 'Withdrawn').length;
    const completed = students.filter((s: Student) => s.status === 'Completed').length;

    return { total, active, withdrawn, completed };
  }, [students]);

  // Get status color classes
  const getStatusColorClasses = (status?: string) => {
    if (!status || status === 'Active') return { bg: 'bg-success-100', text: 'text-success-700' };
    if (status === 'Withdrawn') return { bg: 'bg-danger-100', text: 'text-danger-700' };
    if (status === 'Completed') return { bg: 'bg-primary-100', text: 'text-primary-700' };
    return { bg: 'bg-gray-100', text: 'text-gray-700' };
  };

  // Get status text
  const getStatusText = (status?: string) => {
    return status || 'Active';
  };

  // Render student card
  const openStudent = (item: Student) => {
    navigation.navigate('StudentDetails', { student: item });
  };

  const renderStudent = ({ item }: { item: Student }) => {
    const fullName = `${item.othernames || ''} ${item.lastname || ''}`.trim();
    const imageUri = getStudentThumbnailUrl(item);

    return (
      <Card className="mx-4 my-2">
        <TouchableOpacity onPress={() => openStudent(item)} activeOpacity={0.7}>
          <View className="flex-row items-center">
            {/* Student Image */}
            <View className="mr-4">
              {imageUri ? (
                <Image
                  source={{ uri: imageUri }}
                  className="w-16 h-16 rounded-full"
                  style={{ width: 64, height: 64, borderRadius: 32 }}
                />
              ) : (
                <View className="w-16 h-16 rounded-full bg-primary-100 items-center justify-center">
                  <Ionicons name="person" size={32} color="#0ea5e9" />
                </View>
              )}
            </View>

            {/* Student Info */}
            <View className="flex-1">
              <Text className="text-lg font-semibold text-gray-900" numberOfLines={1}>
                {fullName || 'Unknown Student'}
              </Text>
              <Text className="text-sm text-gray-600 mt-1">
                ID: {item.ID || 'N/A'}
              </Text>
              <View className="flex-row items-center mt-2">
                <View className="bg-gray-100 px-2 py-1 rounded mr-2">
                  <Text className="text-xs text-gray-700 font-medium">
                    {item.class_ || 'No Class'}
                  </Text>
                </View>
                <View className={`px-2 py-1 rounded ${getStatusColorClasses(item.status).bg}`}>
                  <Text className={`text-xs font-medium ${getStatusColorClasses(item.status).text}`}>
                    {getStatusText(item.status)}
                  </Text>
                </View>
              </View>
            </View>

            {/* View Details Icon */}
            <View className="ml-2 p-2">
              <Ionicons name="chevron-forward" size={24} color="#6B7280" />
            </View>
          </View>
        </TouchableOpacity>
      </Card>
    );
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
          <Text className="text-2xl font-bold text-gray-900">Students</Text>
        </View>

        {/* Search */}
        <View className="mb-3">
          <View className="flex-row items-center bg-gray-100 rounded-lg px-4 py-3 border border-gray-300">
            <Ionicons name="search" size={20} color="#6B7280" />
            <TextInput
              className="flex-1 ml-3 text-gray-900"
              placeholder="Search by name, ID, or class..."
              value={searchTerm}
              onChangeText={setSearchTerm}
              placeholderTextColor="#9CA3AF"
            />
            {searchTerm.length > 0 && (
              <TouchableOpacity onPress={() => setSearchTerm('')}>
                <Ionicons name="close-circle" size={20} color="#6B7280" />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Status Filters */}
        <View className="mb-3">
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View className="flex-row">
              <TouchableOpacity
                className={`px-4 py-2 rounded-lg mr-2 ${
                  activeFilter === 'active' ? 'bg-primary-600' : 'bg-gray-100'
                }`}
                onPress={() => setActiveFilter('active')}
              >
                <Text className={`font-medium text-sm ${
                  activeFilter === 'active' ? 'text-white' : 'text-gray-700'
                }`}>
                  Active ({stats.active})
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                className={`px-4 py-2 rounded-lg mr-2 ${
                  activeFilter === 'withdrawn' ? 'bg-danger-600' : 'bg-gray-100'
                }`}
                onPress={() => setActiveFilter('withdrawn')}
              >
                <Text className={`font-medium text-sm ${
                  activeFilter === 'withdrawn' ? 'text-white' : 'text-gray-700'
                }`}>
                  Withdrawn ({stats.withdrawn})
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                className={`px-4 py-2 rounded-lg mr-2 ${
                  activeFilter === 'completed' ? 'bg-primary-600' : 'bg-gray-100'
                }`}
                onPress={() => setActiveFilter('completed')}
              >
                <Text className={`font-medium text-sm ${
                  activeFilter === 'completed' ? 'text-white' : 'text-gray-700'
                }`}>
                  Completed ({stats.completed})
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                className={`px-4 py-2 rounded-lg ${
                  activeFilter === 'all' ? 'bg-gray-800' : 'bg-gray-100'
                }`}
                onPress={() => setActiveFilter('all')}
              >
                <Text className={`font-medium text-sm ${
                  activeFilter === 'all' ? 'text-white' : 'text-gray-700'
                }`}>
                  All ({stats.total})
                </Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>

        {/* Class Filter */}
        {uniqueClasses.length > 0 && (
          <View>
            <TouchableOpacity
              onPress={() => setShowFilters(!showFilters)}
              className="flex-row items-center justify-between bg-gray-100 rounded-lg px-4 py-3"
            >
              <Text className="text-gray-700 font-medium">
                {selectedClass ? `Class: ${selectedClass}` : 'All Classes'}
              </Text>
              <Ionicons
                name={showFilters ? 'chevron-up' : 'chevron-down'}
                size={20}
                color="#6B7280"
              />
            </TouchableOpacity>

            {showFilters && (
              <View className="mt-2 bg-white rounded-lg border border-gray-200 p-2">
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <TouchableOpacity
                    className={`px-4 py-2 rounded-lg mr-2 ${
                      selectedClass === '' ? 'bg-primary-600' : 'bg-gray-100'
                    }`}
                    onPress={() => setSelectedClass('')}
                  >
                    <Text className={`text-sm font-medium ${
                      selectedClass === '' ? 'text-white' : 'text-gray-700'
                    }`}>
                      All
                    </Text>
                  </TouchableOpacity>
                  {uniqueClasses.map((className) => (
                    <TouchableOpacity
                      key={className}
                      className={`px-4 py-2 rounded-lg mr-2 ${
                        selectedClass === className ? 'bg-primary-600' : 'bg-gray-100'
                      }`}
                      onPress={() => setSelectedClass(className)}
                    >
                      <Text className={`text-sm font-medium ${
                        selectedClass === className ? 'text-white' : 'text-gray-700'
                      }`}>
                        {className}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}
          </View>
        )}
      </View>

      {/* Statistics */}
      <View className="px-4 py-3 bg-white border-b border-gray-200">
        <View className="flex-row justify-between">
          <View className="items-center">
            <Text className="text-2xl font-bold text-gray-900">{filteredStudents.length}</Text>
            <Text className="text-xs text-gray-600">Showing</Text>
          </View>
          <View className="items-center border-l border-r border-gray-200 px-4">
            <Text className="text-2xl font-bold text-success-600">{stats.active}</Text>
            <Text className="text-xs text-gray-600">Active</Text>
          </View>
          <View className="items-center border-r border-gray-200 px-4">
            <Text className="text-2xl font-bold text-danger-600">{stats.withdrawn}</Text>
            <Text className="text-xs text-gray-600">Withdrawn</Text>
          </View>
          <View className="items-center">
            <Text className="text-2xl font-bold text-primary-600">{stats.completed}</Text>
            <Text className="text-xs text-gray-600">Completed</Text>
          </View>
        </View>
      </View>

      {/* Student List */}
      {filteredStudents.length === 0 ? (
        <View className="flex-1 items-center justify-center px-4">
          <Ionicons name="people-outline" size={64} color="#D1D5DB" />
          <Text className="text-xl font-semibold text-gray-500 mt-4">No Students Found</Text>
          <Text className="text-gray-400 text-center mt-2">
            {searchTerm || selectedClass
              ? 'Try adjusting your search or filters'
              : 'No students available'}
          </Text>
        </View>
      ) : (
        <FlatList
          data={filteredStudents}
          renderItem={renderStudent}
          keyExtractor={(item) => item._id}
          contentContainerStyle={{ paddingVertical: 8 }}
          showsVerticalScrollIndicator={false}
        />
      )}
    </SafeAreaView>
  );
}
