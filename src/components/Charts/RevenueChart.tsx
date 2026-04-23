import React, { useMemo } from 'react';
import { View, Text } from 'react-native';
import Card from '../common/Card';

import { isDateInRange } from '../../utils/helpers';

interface RevenueChartProps {
  students?: any[];
  expenses?: any[];
  startDate?: Date | null;
  endDate?: Date | null;
}

export default function RevenueChart({ 
  students = [], 
  expenses = [],
  startDate = null,
  endDate = null
}: RevenueChartProps) {
  const chartData = useMemo(() => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const currentYear = new Date().getFullYear();
    
    return months.map((month, index) => {
      let revenue = 0;
      let expense = 0;

      // Calculate monthly revenue
      students.forEach((student: any) => {
        if (student.finance && student.finance.length > 0) {
          student.finance.forEach((finance: any) => {
            if (finance.payment && Array.isArray(finance.payment)) {
              finance.payment.forEach((payment: any) => {
                if (payment.date) {
                  const date = new Date(payment.date);
                  if (date.getMonth() === index && date.getFullYear() === currentYear) {
                    if (payment.des !== 'Discount' && isDateInRange(payment.date, startDate, endDate)) {
                      revenue += parseFloat(payment.amountpaid) || 0;
                    }
                  }
                }
              });
            }
          });
        }
      });

      // Calculate monthly expenses
      expenses.forEach((exp: any) => {
        if (exp.date) {
          const date = new Date(exp.date);
          if (date.getMonth() === index && date.getFullYear() === currentYear) {
            if (isDateInRange(exp.date, startDate, endDate)) {
              expense += parseFloat(exp.amountspent) || 0;
            }
          }
        }
      });

      return {
        month,
        revenue: Math.round(revenue),
        expenses: Math.round(expense),
        net: Math.round(revenue - expense)
      };
    });
  }, [students, expenses, startDate, endDate]);

  // Simple bar chart visualization
  const maxValue = Math.max(...chartData.map(d => Math.max(d.revenue, d.expenses)));

  return (
    <Card className="mb-4">
      <Text className="text-lg font-bold text-gray-900 mb-4">
        Revenue & Expenses Trend
      </Text>
      <Text className="text-gray-500 text-sm mb-4">
        Monthly financial overview
      </Text>
      
      <View className="space-y-2">
        {chartData.slice(0, 6).map((data, index) => (
          <View key={index} className="mb-3">
            <View className="flex-row justify-between items-center mb-1">
              <Text className="text-xs text-gray-600 w-8">{data.month}</Text>
              <View className="flex-1 flex-row items-center mx-2">
                <View className="flex-1 mr-1">
                  <View 
                    className="bg-primary-600 h-4 rounded"
                    style={{ width: `${(data.revenue / maxValue) * 100}%` }}
                  />
                  <Text className="text-xs text-gray-500 mt-1">₵{data.revenue}</Text>
                </View>
                <View className="flex-1 ml-1">
                  <View 
                    className="bg-danger-500 h-4 rounded"
                    style={{ width: `${(data.expenses / maxValue) * 100}%` }}
                  />
                  <Text className="text-xs text-gray-500 mt-1">₵{data.expenses}</Text>
                </View>
              </View>
            </View>
          </View>
        ))}
      </View>
      
      <View className="flex-row justify-center mt-4 space-x-4">
        <View className="flex-row items-center">
          <View className="w-3 h-3 bg-primary-600 rounded mr-2" />
          <Text className="text-xs text-gray-600">Revenue</Text>
        </View>
        <View className="flex-row items-center">
          <View className="w-3 h-3 bg-danger-500 rounded mr-2" />
          <Text className="text-xs text-gray-600">Expenses</Text>
        </View>
      </View>
    </Card>
  );
}
