import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Card from '../common/Card';

interface AcademicDetailButtonsProps {
  onClassPress?: () => void;
  onStudentPress?: () => void;
  onSubjectPress?: () => void;
}

export default function AcademicDetailButtons({
  onClassPress,
  onStudentPress,
  onSubjectPress,
}: AcademicDetailButtonsProps) {
  const buttonConfig = [
    {
      id: 'class',
      label: 'By Class',
      icon: 'people-outline' as const,
      color: '#1976d2',
      onPress: onClassPress,
    },
    {
      id: 'student',
      label: 'By Student',
      icon: 'person-outline' as const,
      color: '#2e7d32',
      onPress: onStudentPress,
    },
    {
      id: 'subject',
      label: 'By Subject',
      icon: 'book-outline' as const,
      color: '#7b1fa2',
      onPress: onSubjectPress,
    },
  ];

  return (
    <Card className="mb-6">
      <Text className="text-lg font-semibold text-gray-900 mb-4">
        View Academic Statistics
      </Text>
      <Text className="text-sm text-gray-600 mb-4">
        Tap to view detailed academic statistics by category
      </Text>
      <View className="flex-row flex-wrap -mx-2">
        {buttonConfig.map((button) => (
          <TouchableOpacity
            key={button.id}
            className="w-1/3 px-2 mb-3"
            onPress={button.onPress}
            activeOpacity={0.7}
          >
            <View className="bg-white border border-gray-200 rounded-lg p-4 items-center shadow-sm">
              <View
                className="w-12 h-12 rounded-full items-center justify-center mb-2"
                style={{ backgroundColor: `${button.color}15` }}
              >
                <Ionicons name={button.icon} size={24} color={button.color} />
              </View>
              <Text className="text-gray-900 font-medium text-sm text-center">
                {button.label}
              </Text>
            </View>
          </TouchableOpacity>
        ))}
      </View>
    </Card>
  );
}
