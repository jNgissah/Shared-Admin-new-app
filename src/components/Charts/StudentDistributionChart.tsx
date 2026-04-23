import React, { useMemo } from 'react';
import { View, Text } from 'react-native';
import Card from '../common/Card';

interface StudentDistributionChartProps {
  students?: any[];
  classes?: any[];
}

export default function StudentDistributionChart({ students = [], classes = [] }: StudentDistributionChartProps) {
  const distributionData = useMemo(() => {
    const classCounts: { [key: string]: number } = {};
    
    students.forEach((student: any) => {
      const className = student.class_ || 'Unassigned';
      classCounts[className] = (classCounts[className] || 0) + 1;
    });

    return Object.entries(classCounts)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 6);
  }, [students]);

  const total = distributionData.reduce((sum, item) => sum + item.value, 0);
  const maxValue = Math.max(...distributionData.map(d => d.value));

  return (
    <Card>
      <Text className="text-lg font-bold text-gray-900 mb-4">
        Student Distribution by Class
      </Text>
      <Text className="text-gray-500 text-sm mb-4">
        Enrollment across all classes
      </Text>
      
      <View className="space-y-3">
        {distributionData.map((item, index) => {
          const percentage = total > 0 ? (item.value / total) * 100 : 0;
          const colors = ['#1976d2', '#2e7d32', '#ed6c02', '#d32f2f', '#7b1fa2', '#0288d1'];
          const color = colors[index % colors.length];
          
          return (
            <View key={index} className="mb-3">
              <View className="flex-row justify-between items-center mb-1">
                <Text className="text-sm font-medium text-gray-700">{item.name}</Text>
                <Text className="text-sm font-bold" style={{ color }}>
                  {item.value} ({percentage.toFixed(0)}%)
                </Text>
              </View>
              <View className="h-3 bg-gray-200 rounded-full overflow-hidden">
                <View
                  className="h-full rounded-full"
                  style={{ 
                    width: `${percentage}%`,
                    backgroundColor: color
                  }}
                />
              </View>
            </View>
          );
        })}
      </View>
    </Card>
  );
}
