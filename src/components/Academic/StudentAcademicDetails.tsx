import React, { useState, useMemo } from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput, Dimensions } from 'react-native';
import { LineChart } from 'react-native-chart-kit';
import Card from '../common/Card';

interface StudentAcademicDetailsProps {
  students: any[];
  schooldetails?: any[];
  selectedStudentId?: string | null;
  onStudentSelect?: (studentId: string | null) => void;
}

const screenWidth = Dimensions.get('window').width;

export default function StudentAcademicDetails({
  students = [],
  schooldetails = [],
  selectedStudentId = null,
  onStudentSelect
}: StudentAcademicDetailsProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTerm, setSelectedTerm] = useState<string | null>(null);

  // Get current term
  const currentTerm = useMemo(() => {
    return schooldetails?.[0]?.terms && schooldetails[0].terms.length > 0
      ? schooldetails[0].terms[schooldetails[0].terms.length - 1]
      : null;
  }, [schooldetails]);

  // Filter students by search
  const filteredStudents = useMemo(() => {
    if (!searchQuery) return students;
    const query = searchQuery.toLowerCase();
    return students.filter(student => {
      const name = `${student.lastname || ''} ${student.othernames || ''}`.toLowerCase();
      const id = (student.ID || student.id || '').toLowerCase();
      const className = (student.class_ || '').toLowerCase();
      return name.includes(query) || id.includes(query) || className.includes(query);
    });
  }, [students, searchQuery]);

  // Get selected student
  const selectedStudent = useMemo(() => {
    if (!selectedStudentId) return null;
    return students.find(s => (s.ID || s.id) === selectedStudentId) || null;
  }, [students, selectedStudentId]);

  // Get academic record for selected student
  const academicRecord = useMemo(() => {
    if (!selectedStudent || !selectedStudent.academics2) return null;
    
    const termToUse = selectedTerm || currentTerm;
    if (!termToUse) return selectedStudent.academics2[selectedStudent.academics2.length - 1] || null;

    // Match term
    const matchesTerm = (termId: any, termToMatch: any): boolean => {
      if (!termToMatch || !termId) return false;
      if (typeof termId === 'string' && typeof termToMatch === 'string') {
        return termId === termToMatch;
      }
      if (typeof termToMatch === 'object' && termToMatch.name) {
        return termId === termToMatch.name || termId === JSON.stringify(termToMatch);
      }
      return false;
    };

    const record = selectedStudent.academics2.find((record: any) => 
      matchesTerm(record.termId, termToUse)
    );
    
    return record || selectedStudent.academics2[selectedStudent.academics2.length - 1] || null;
  }, [selectedStudent, selectedTerm, currentTerm]);

  // Calculate detailed statistics
  const studentStats = useMemo(() => {
    if (!academicRecord || !academicRecord.subjects) return null;

    const subjects = academicRecord.subjects || [];
    const totalScore = subjects.reduce((sum: number, subj: any) => {
      return sum + (parseFloat(subj.totalScore) || 0);
    }, 0);
    
    const averageScore = subjects.length > 0 ? totalScore / subjects.length : 0;
    
    // Subject performance breakdown
    const subjectBreakdown = subjects.map((subj: any) => ({
      name: subj.subjectName || subj.subject || subj.subjectId || 'Unknown',
      classScore: parseFloat(subj.classScore) || 0,
      examScore: parseFloat(subj.examScore) || 0,
      totalScore: parseFloat(subj.totalScore) || 0,
      grade: subj.grade || subj.gradeType || 'N/A',
      gradePoint: parseFloat(subj.gradePoint) || 0,
      position: subj.position || 'N/A',
      remarks: subj.remarks || '',
      assessments: subj.assessments || []
    }));

    // Grade distribution for this student
    const gradeCounts: { [key: string]: number } = {};
    subjects.forEach((subj: any) => {
      const grade = (subj.grade || subj.gradeType || '').toUpperCase();
      if (grade && grade !== 'N/A') {
        gradeCounts[grade] = (gradeCounts[grade] || 0) + 1;
      }
    });

    // Best and worst subjects
    const sortedSubjects = [...subjectBreakdown].sort((a, b) => b.totalScore - a.totalScore);
    const bestSubject = sortedSubjects[0];
    const worstSubject = sortedSubjects[sortedSubjects.length - 1];

    return {
      totalScore,
      averageScore,
      subjectCount: subjects.length,
      subjectBreakdown,
      gradeCounts,
      bestSubject,
      worstSubject,
      overallPosition: academicRecord.aggregateResults?.overallPosition || 'N/A',
      aggregate: academicRecord.aggregateResults?.aggregate || 'N/A',
      attendanceScore: academicRecord.aggregateResults?.attendanceScore || 'N/A',
      overallRemarks: academicRecord.aggregateResults?.overallRemarks || ''
    };
  }, [academicRecord]);

  // Performance trend across terms
  const performanceTrend = useMemo(() => {
    if (!selectedStudent || !selectedStudent.academics2) return null;

    const trends = selectedStudent.academics2.map((record: any, index: number) => {
      const subjects = record.subjects || [];
      const avg = subjects.length > 0
        ? subjects.reduce((sum: number, subj: any) => sum + (parseFloat(subj.totalScore) || 0), 0) / subjects.length
        : 0;
      
      return {
        term: record.termId || `Term ${index + 1}`,
        average: avg
      };
    });

    if (trends.length < 2) return null;

    return {
      labels: trends.map(t => {
        const termName = typeof t.term === 'string' ? t.term : (t.term.name || t.term);
        return termName.length > 6 ? termName.substring(0, 6) : termName;
      }),
      datasets: [{
        data: trends.map(t => Math.round(t.average))
      }]
    };
  }, [selectedStudent]);

  if (!selectedStudent) {
    return (
      <View className="p-4">
        <Text className="text-lg font-bold text-gray-900 mb-4">
          Select a Student
        </Text>
        
        {/* Search Bar */}
        <View className="mb-4">
          <TextInput
            className="bg-white border border-gray-300 rounded-lg p-3 mb-2"
            placeholder="Search by name, ID, or class..."
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>

        {/* Student List */}
        <ScrollView className="max-h-96">
          {filteredStudents.length === 0 ? (
            <Card>
              <Text className="text-gray-600 text-center py-4">
                No students found
              </Text>
            </Card>
          ) : (
            filteredStudents.map((student) => (
              <TouchableOpacity
                key={student.ID || student.id}
                onPress={() => onStudentSelect?.(student.ID || student.id)}
                className="bg-white rounded-lg p-4 mb-2 border border-gray-200"
              >
                <Text className="font-semibold text-gray-900">
                  {student.lastname || ''} {student.othernames || ''}
                </Text>
                <Text className="text-sm text-gray-600">
                  ID: {student.ID || student.id} | Class: {student.class_ || 'N/A'}
                </Text>
              </TouchableOpacity>
            ))
          )}
        </ScrollView>
      </View>
    );
  }

  return (
    <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
      <View className="p-4">
        {/* Student Header */}
        <Card className="mb-4">
          <View className="flex-row items-center justify-between mb-4">
            <View className="flex-1">
              <Text className="text-2xl font-bold text-gray-900">
                {selectedStudent.lastname || ''} {selectedStudent.othernames || ''}
              </Text>
              <Text className="text-gray-600">
                ID: {selectedStudent.ID || selectedStudent.id} | Class: {selectedStudent.class_ || 'N/A'}
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => onStudentSelect?.(null)}
              className="bg-gray-200 rounded-lg px-4 py-2"
            >
              <Text className="text-gray-700 font-semibold">Change</Text>
            </TouchableOpacity>
          </View>

          {/* Term Selector */}
          {schooldetails?.[0]?.terms && schooldetails[0].terms.length > 0 && (
            <View className="flex-row flex-wrap">
              {schooldetails[0].terms.map((term: any, index: number) => {
                const termName = typeof term === 'string' ? term : term.name || `Term ${index + 1}`;
                const termValue = typeof term === 'string' ? term : term.name;
                const isSelected = selectedTerm 
                  ? termValue === selectedTerm
                  : index === schooldetails[0].terms.length - 1;
                
                return (
                  <TouchableOpacity
                    key={index}
                    onPress={() => setSelectedTerm(termValue)}
                    className={`px-4 py-2 rounded-lg mr-2 mb-2 ${
                      isSelected ? 'bg-primary-600' : 'bg-gray-200'
                    }`}
                  >
                    <Text className={`font-semibold ${
                      isSelected ? 'text-white' : 'text-gray-700'
                    }`}>
                      {termName}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
        </Card>

        {!studentStats ? (
          <Card>
            <Text className="text-gray-600 text-center py-8">
              No academic records available for this student
            </Text>
          </Card>
        ) : (
          <>
            {/* Overall Statistics Cards */}
            <View className="flex-row flex-wrap -mx-2 mb-4">
              <View className="w-1/2 px-2 mb-4">
                <Card className="border-l-4" style={{ borderLeftColor: '#1976d2' }}>
                  <Text className="text-gray-600 text-sm mb-1">Average Score</Text>
                  <Text className="text-2xl font-bold" style={{ color: '#1976d2' }}>
                    {studentStats.averageScore.toFixed(1)}%
                  </Text>
                </Card>
              </View>
              <View className="w-1/2 px-2 mb-4">
                <Card className="border-l-4" style={{ borderLeftColor: '#2e7d32' }}>
                  <Text className="text-gray-600 text-sm mb-1">Total Score</Text>
                  <Text className="text-2xl font-bold" style={{ color: '#2e7d32' }}>
                    {studentStats.totalScore.toFixed(0)}
                  </Text>
                </Card>
              </View>
              <View className="w-1/2 px-2 mb-4">
                <Card className="border-l-4" style={{ borderLeftColor: '#7b1fa2' }}>
                  <Text className="text-gray-600 text-sm mb-1">Overall Position</Text>
                  <Text className="text-2xl font-bold" style={{ color: '#7b1fa2' }}>
                    {studentStats.overallPosition}
                  </Text>
                </Card>
              </View>
              <View className="w-1/2 px-2 mb-4">
                <Card className="border-l-4" style={{ borderLeftColor: '#ed6c02' }}>
                  <Text className="text-gray-600 text-sm mb-1">Subjects</Text>
                  <Text className="text-2xl font-bold" style={{ color: '#ed6c02' }}>
                    {studentStats.subjectCount}
                  </Text>
                </Card>
              </View>
            </View>

            {/* Performance Trend */}
            {performanceTrend && performanceTrend.labels.length > 1 && (
              <Card className="mb-4">
                <Text className="text-lg font-bold text-gray-900 mb-4">
                  Performance Trend
                </Text>
                <LineChart
                  data={performanceTrend}
                  width={screenWidth - 64}
                  height={220}
                  chartConfig={{
                    backgroundColor: '#ffffff',
                    backgroundGradientFrom: '#ffffff',
                    backgroundGradientTo: '#ffffff',
                    decimalPlaces: 0,
                    color: (opacity = 1) => `rgba(25, 118, 210, ${opacity})`,
                    labelColor: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
                  }}
                  yAxisSuffix="%"
                  bezier
                  style={{ marginVertical: 8, borderRadius: 16 }}
                />
              </Card>
            )}

            {/* Subject Breakdown */}
            <Card className="mb-4">
              <Text className="text-lg font-bold text-gray-900 mb-4">
                Subject-by-Subject Breakdown
              </Text>
              <View className="space-y-3">
                {studentStats.subjectBreakdown.map((subject, index) => (
                  <View key={index} className="border border-gray-200 rounded-lg p-4">
                    <View className="flex-row justify-between items-start mb-3">
                      <View className="flex-1">
                        <Text className="font-bold text-gray-900 text-base mb-1">
                          {subject.name}
                        </Text>
                        <View className="flex-row flex-wrap">
                          <View className="bg-blue-100 rounded px-2 py-1 mr-2 mb-1">
                            <Text className="text-xs text-blue-700">
                              Class: {subject.classScore.toFixed(1)}
                            </Text>
                          </View>
                          <View className="bg-green-100 rounded px-2 py-1 mr-2 mb-1">
                            <Text className="text-xs text-green-700">
                              Exam: {subject.examScore.toFixed(1)}
                            </Text>
                          </View>
                          <View className="bg-purple-100 rounded px-2 py-1 mr-2 mb-1">
                            <Text className="text-xs text-purple-700">
                              Total: {subject.totalScore.toFixed(1)}
                            </Text>
                          </View>
                        </View>
                      </View>
                    </View>
                    
                    <View className="flex-row justify-between items-center mt-2">
                      <View className="flex-row items-center flex-wrap">
                        <View className="bg-yellow-100 rounded px-2 py-1 mr-2 mb-1">
                          <Text className="text-xs text-yellow-700">
                            Grade: {subject.grade}
                          </Text>
                        </View>
                        {subject.gradePoint > 0 && (
                          <View className="bg-indigo-100 rounded px-2 py-1 mr-2 mb-1">
                            <Text className="text-xs text-indigo-700">
                              GP: {subject.gradePoint.toFixed(1)}
                            </Text>
                          </View>
                        )}
                        <View className="bg-gray-100 rounded px-2 py-1 mb-1">
                          <Text className="text-xs text-gray-700">
                            Position: {subject.position}
                          </Text>
                        </View>
                      </View>
                    </View>

                    {subject.remarks && (
                      <View className="mt-2 pt-2 border-t border-gray-200">
                        <Text className="text-xs text-gray-600">
                          <Text className="font-semibold">Remarks: </Text>
                          {subject.remarks}
                        </Text>
                      </View>
                    )}

                    {/* Assessment Breakdown */}
                    {subject.assessments && subject.assessments.length > 0 && (
                      <View className="mt-3 pt-3 border-t border-gray-200">
                        <Text className="text-xs font-semibold text-gray-700 mb-2">
                          Assessment Breakdown:
                        </Text>
                        {subject.assessments.map((assessment: any, aIndex: number) => (
                          <View key={aIndex} className="flex-row justify-between items-center py-1">
                            <Text className="text-xs text-gray-600">
                              {assessment.type || 'Assessment'}:
                            </Text>
                            <Text className="text-xs font-semibold text-gray-900">
                              {parseFloat(assessment.score || 0).toFixed(1)} / {parseFloat(assessment.totalScore || 100).toFixed(0)}
                            </Text>
                          </View>
                        ))}
                      </View>
                    )}
                  </View>
                ))}
              </View>
            </Card>

            {/* Best and Worst Subjects */}
            <View className="flex-row -mx-2 mb-4">
              <View className="w-1/2 px-2">
                <Card className="bg-green-50 border-green-200 border-l-4">
                  <Text className="text-sm text-gray-600 mb-1">Best Subject</Text>
                  <Text className="text-lg font-bold text-green-700">
                    {studentStats.bestSubject?.name || 'N/A'}
                  </Text>
                  <Text className="text-sm text-green-600">
                    {studentStats.bestSubject?.totalScore.toFixed(1) || 0}%
                  </Text>
                </Card>
              </View>
              <View className="w-1/2 px-2">
                <Card className="bg-red-50 border-red-200 border-l-4">
                  <Text className="text-sm text-gray-600 mb-1">Needs Improvement</Text>
                  <Text className="text-lg font-bold text-red-700">
                    {studentStats.worstSubject?.name || 'N/A'}
                  </Text>
                  <Text className="text-sm text-red-600">
                    {studentStats.worstSubject?.totalScore.toFixed(1) || 0}%
                  </Text>
                </Card>
              </View>
            </View>

            {/* Grade Distribution */}
            {Object.keys(studentStats.gradeCounts).length > 0 && (
              <Card className="mb-4">
                <Text className="text-lg font-bold text-gray-900 mb-4">
                  Grade Distribution
                </Text>
                <View className="flex-row flex-wrap">
                  {Object.entries(studentStats.gradeCounts).map(([grade, count]) => (
                    <View key={grade} className="w-1/3 mb-3">
                      <View className="items-center">
                        <Text className="text-2xl font-bold text-gray-900">{grade}</Text>
                        <Text className="text-sm text-gray-600">{count} subject{count !== 1 ? 's' : ''}</Text>
                      </View>
                    </View>
                  ))}
                </View>
              </Card>
            )}

            {/* Overall Remarks */}
            {studentStats.overallRemarks && (
              <Card className="mb-4">
                <Text className="text-lg font-bold text-gray-900 mb-2">
                  Overall Remarks
                </Text>
                <Text className="text-gray-700">
                  {studentStats.overallRemarks}
                </Text>
              </Card>
            )}
          </>
        )}
      </View>
    </ScrollView>
  );
}
