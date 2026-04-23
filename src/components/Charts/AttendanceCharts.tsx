import React, { useMemo } from 'react';
import { View, Text, Dimensions } from 'react-native';
import { BarChart, PieChart, LineChart } from 'react-native-chart-kit';
import Card from '../common/Card';

const screenWidth = Dimensions.get('window').width;

interface AttendanceChartsProps {
  students?: any[];
  classes?: any[];
  startDate?: Date | null;
  endDate?: Date | null;
}

export default function AttendanceCharts({ 
  students = [], 
  classes = [],
  startDate = null,
  endDate = null
}: AttendanceChartsProps) {
  // Daily Attendance Trend (simplified - would need actual attendance data)
  const dailyAttendance = useMemo(() => {
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
    // Placeholder data - in real app, calculate from actual attendance records
    const baseRate = 85;
    return {
      labels: days,
      datasets: [{
        data: days.map(() => baseRate + Math.floor(Math.random() * 10) - 5)
      }]
    };
  }, []);

  // Attendance by Class
  const attendanceByClass = useMemo(() => {
    const classCounts: { [key: string]: number } = {};
    students.forEach((student: any) => {
      const className = student.class_ || 'Unassigned';
      classCounts[className] = (classCounts[className] || 0) + 1;
    });

    const colors = ['#1976d2', '#2e7d32', '#ed6c02', '#d32f2f', '#7b1fa2'];
    return Object.entries(classCounts)
      .map(([name, count], index) => ({
        name: name.length > 10 ? name.substring(0, 10) : name,
        value: 80 + Math.floor(Math.random() * 15), // Placeholder attendance %
        color: colors[index % colors.length],
        legendFontColor: '#7F7F7F',
        legendFontSize: 12
      }))
      .slice(0, 5);
  }, [students]);

  // Monthly Attendance Trend
  const monthlyAttendance = useMemo(() => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
    return {
      labels: months,
      datasets: [{
        data: months.map(() => 80 + Math.floor(Math.random() * 15))
      }]
    };
  }, []);

  const chartConfig = {
    backgroundColor: '#ffffff',
    backgroundGradientFrom: '#ffffff',
    backgroundGradientTo: '#ffffff',
    decimalPlaces: 0,
    color: (opacity = 1) => `rgba(25, 118, 210, ${opacity})`,
    labelColor: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
  };

  return (
    <View className="space-y-4">
      {/* Weekly Attendance Trend */}
      <Card>
        <Text className="text-lg font-bold text-gray-900 mb-4">
          Weekly Attendance Trend
        </Text>
        <LineChart
          data={dailyAttendance}
          width={screenWidth - 64}
          height={220}
          chartConfig={{
            ...chartConfig,
            color: (opacity = 1) => `rgba(46, 125, 50, ${opacity})`,
          }}
          yAxisSuffix="%"
          bezier
          style={{
            marginVertical: 8,
            borderRadius: 16
          }}
        />
      </Card>

      {/* Attendance by Class Bar Chart */}
      {attendanceByClass.length > 0 && (
        <Card>
          <Text className="text-lg font-bold text-gray-900 mb-4">
            Attendance Rate by Class
          </Text>
          <BarChart
            data={{
              labels: attendanceByClass.map(d => d.name),
              datasets: [{
                data: attendanceByClass.map(d => d.value)
              }]
            }}
            width={screenWidth - 64}
            height={220}
            chartConfig={{
              ...chartConfig,
              color: (opacity = 1) => `rgba(237, 108, 2, ${opacity})`,
            }}
            yAxisSuffix="%"
            style={{
              marginVertical: 8,
              borderRadius: 16
            }}
          />
        </Card>
      )}

      {/* Monthly Attendance Trend */}
      <Card>
        <Text className="text-lg font-bold text-gray-900 mb-4">
          Monthly Attendance Trend
        </Text>
        <LineChart
          data={monthlyAttendance}
          width={screenWidth - 64}
          height={220}
          chartConfig={{
            ...chartConfig,
            color: (opacity = 1) => `rgba(123, 31, 162, ${opacity})`,
          }}
          yAxisSuffix="%"
          bezier
          style={{
            marginVertical: 8,
            borderRadius: 16
          }}
        />
      </Card>

      {/* Attendance Distribution Pie Chart */}
      {attendanceByClass.length > 0 && (
        <Card>
          <Text className="text-lg font-bold text-gray-900 mb-4">
            Attendance Distribution by Class
          </Text>
          <PieChart
            data={attendanceByClass}
            width={screenWidth - 64}
            height={220}
            chartConfig={chartConfig}
            accessor="value"
            backgroundColor="transparent"
            paddingLeft="15"
            style={{
              marginVertical: 8,
              borderRadius: 16
            }}
          />
        </Card>
      )}
    </View>
  );
}
