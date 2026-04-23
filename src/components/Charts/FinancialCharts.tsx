import React, { useMemo } from 'react';
import { View, Text, Dimensions, ScrollView } from 'react-native';
import { LineChart, BarChart, PieChart } from 'react-native-chart-kit';
import Card from '../common/Card';
import { 
  calculateFinancialMetrics, 
  calculateRevenueBreakdown, 
  calculateExpenseBreakdown,
  calculateMonthlyTrends 
} from '../../utils/financialCalculations';

const screenWidth = Dimensions.get('window').width;

interface FinancialChartsProps {
  students?: any[];
  expenses?: any[];
  teachers?: any[];
  sales?: any[];
  currencySymbol?: string;
  startDate?: Date | null;
  endDate?: Date | null;
}

export default function FinancialCharts({ 
  students = [], 
  expenses = [], 
  teachers = [],
  sales = [],
  currencySymbol = '₵',
  startDate = null,
  endDate = null
}: FinancialChartsProps) {
  
  // Calculate all financial metrics
  const metrics = useMemo(() => 
    calculateFinancialMetrics(students, teachers, expenses, sales, [], startDate, endDate), 
    [students, teachers, expenses, sales, startDate, endDate]
  );

  const revenueBreakdown = useMemo(() => 
    calculateRevenueBreakdown(students, sales, startDate, endDate), 
    [students, sales, startDate, endDate]
  );

  const expenseBreakdown = useMemo(() => 
    calculateExpenseBreakdown(teachers, expenses, startDate, endDate), 
    [teachers, expenses, startDate, endDate]
  );

  const monthlyTrends = useMemo(() => 
    calculateMonthlyTrends(students, expenses, sales, startDate, endDate), 
    [students, expenses, sales, startDate, endDate]
  );

  const chartConfig = {
    backgroundColor: '#ffffff',
    backgroundGradientFrom: '#ffffff',
    backgroundGradientTo: '#ffffff',
    decimalPlaces: 0,
    color: (opacity = 1) => `rgba(25, 118, 210, ${opacity})`,
    labelColor: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
  };

  // Revenue Breakdown Pie Chart
  const revenuePieData = [
    {
      name: 'School Fees',
      value: revenueBreakdown.schoolFees,
      color: '#1976d2',
      legendFontColor: '#7F7F7F',
      legendFontSize: 12
    },
    {
      name: 'Canteen',
      value: revenueBreakdown.canteenFees,
      color: '#2e7d32',
      legendFontColor: '#7F7F7F',
      legendFontSize: 12
    },
    {
      name: 'Sales',
      value: revenueBreakdown.sales,
      color: '#ed6c02',
      legendFontColor: '#7F7F7F',
      legendFontSize: 12
    },
    {
      name: 'Other',
      value: revenueBreakdown.otherIncome,
      color: '#7b1fa2',
      legendFontColor: '#7F7F7F',
      legendFontSize: 12
    }
  ].filter(item => item.value > 0);

  // Expense Breakdown Pie Chart
  const expensePieData = [
    {
      name: 'Salaries',
      value: expenseBreakdown.salaries,
      color: '#d32f2f',
      legendFontColor: '#7F7F7F',
      legendFontSize: 12
    },
    {
      name: 'Admin',
      value: expenseBreakdown.administrative,
      color: '#f57c00',
      legendFontColor: '#7F7F7F',
      legendFontSize: 12
    },
    {
      name: 'Utilities',
      value: expenseBreakdown.utilities,
      color: '#0288d1',
      legendFontColor: '#7F7F7F',
      legendFontSize: 12
    },
    {
      name: 'Maintenance',
      value: expenseBreakdown.maintenance,
      color: '#7b1fa2',
      legendFontColor: '#7F7F7F',
      legendFontSize: 12
    },
    {
      name: 'Supplies',
      value: expenseBreakdown.supplies,
      color: '#c2185b',
      legendFontColor: '#7F7F7F',
      legendFontSize: 12
    },
    {
      name: 'Other',
      value: expenseBreakdown.otherExpenses,
      color: '#616161',
      legendFontColor: '#7F7F7F',
      legendFontSize: 12
    }
  ].filter(item => item.value > 0);

  return (
    <ScrollView className="space-y-4" showsVerticalScrollIndicator={false}>
      {/* Key Metrics Cards */}
      <View className="flex-row flex-wrap -mx-2 mb-4">
        <View className="w-1/2 px-2 mb-4">
          <Card className="border-l-4" style={{ borderLeftColor: '#1976d2' }}>
            <Text className="text-gray-600 text-sm mb-1">Total Revenue</Text>
            <Text className="text-2xl font-bold" style={{ color: '#1976d2' }}>
              {currencySymbol}{metrics.totalRevenue.toLocaleString()}
            </Text>
          </Card>
        </View>
        <View className="w-1/2 px-2 mb-4">
          <Card className="border-l-4" style={{ borderLeftColor: '#d32f2f' }}>
            <Text className="text-gray-600 text-sm mb-1">Total Expenses</Text>
            <Text className="text-2xl font-bold" style={{ color: '#d32f2f' }}>
              {currencySymbol}{metrics.totalExpenses.toLocaleString()}
            </Text>
          </Card>
        </View>
        <View className="w-1/2 px-2 mb-4">
          <Card className={`border-l-4 ${metrics.netIncome >= 0 ? 'border-green-600' : 'border-red-600'}`}>
            <Text className="text-gray-600 text-sm mb-1">Net Income</Text>
            <Text 
              className="text-2xl font-bold" 
              style={{ color: metrics.netIncome >= 0 ? '#2e7d32' : '#d32f2f' }}
            >
              {currencySymbol}{metrics.netIncome.toLocaleString()}
            </Text>
          </Card>
        </View>
        <View className="w-1/2 px-2 mb-4">
          <Card className="border-l-4" style={{ borderLeftColor: '#7b1fa2' }}>
            <Text className="text-gray-600 text-sm mb-1">Profit Margin</Text>
            <Text className="text-2xl font-bold" style={{ color: '#7b1fa2' }}>
              {metrics.profitMargin.toFixed(1)}%
            </Text>
          </Card>
        </View>
      </View>

      {/* Revenue vs Expenses Line Chart */}
      <Card>
        <Text className="text-lg font-bold text-gray-900 mb-4">
          Revenue vs Expenses Trend
        </Text>
        <LineChart
          data={{
            labels: monthlyTrends.map(d => d.month),
            datasets: [
              {
                data: monthlyTrends.map(d => d.revenue),
                color: (opacity = 1) => `rgba(25, 118, 210, ${opacity})`,
                strokeWidth: 2
              },
              {
                data: monthlyTrends.map(d => d.expenses),
                color: (opacity = 1) => `rgba(211, 47, 47, ${opacity})`,
                strokeWidth: 2
              }
            ],
            legend: ['Revenue', 'Expenses']
          }}
          width={screenWidth - 64}
          height={220}
          chartConfig={chartConfig}
          bezier
          style={{ marginVertical: 8, borderRadius: 16 }}
        />
      </Card>

      {/* Revenue Breakdown Pie Chart */}
      {revenuePieData.length > 0 && (
        <Card>
          <Text className="text-lg font-bold text-gray-900 mb-4">
            Revenue Sources
          </Text>
          <PieChart
            data={revenuePieData}
            width={screenWidth - 64}
            height={220}
            chartConfig={chartConfig}
            accessor="value"
            backgroundColor="transparent"
            paddingLeft="15"
            style={{ marginVertical: 8, borderRadius: 16 }}
          />
        </Card>
      )}

      {/* Expense Breakdown Pie Chart */}
      {expensePieData.length > 0 && (
        <Card>
          <Text className="text-lg font-bold text-gray-900 mb-4">
            Expense Categories
          </Text>
          <PieChart
            data={expensePieData}
            width={screenWidth - 64}
            height={220}
            chartConfig={chartConfig}
            accessor="value"
            backgroundColor="transparent"
            paddingLeft="15"
            style={{ marginVertical: 8, borderRadius: 16 }}
          />
        </Card>
      )}

      {/* Net Income Bar Chart */}
      <Card>
        <Text className="text-lg font-bold text-gray-900 mb-4">
          Monthly Net Income
        </Text>
        <BarChart
          data={{
            labels: monthlyTrends.map(d => d.month),
            datasets: [{
              data: monthlyTrends.map(d => d.net)
            }]
          }}
          width={screenWidth - 64}
          height={220}
          chartConfig={{
            ...chartConfig,
            color: (opacity = 1) => `rgba(46, 125, 50, ${opacity})`,
          }}
          yAxisSuffix={currencySymbol}
          style={{ marginVertical: 8, borderRadius: 16 }}
        />
      </Card>

      {/* Outstanding Fees Card */}
      {metrics.outstandingFees > 0 && (
        <Card className="bg-yellow-50 border-yellow-200 border-l-4">
          <View className="flex-row justify-between items-center">
            <View className="flex-1">
              <Text className="text-gray-600 text-sm mb-1">Outstanding Fees</Text>
              <Text className="text-2xl font-bold text-yellow-700">
                {currencySymbol}{metrics.outstandingFees.toLocaleString()}
              </Text>
              <Text className="text-xs text-gray-500 mt-1">
                Pending payments from students
              </Text>
            </View>
            <Text className="text-4xl">⚠️</Text>
          </View>
        </Card>
      )}

      {/* Cash Balance Card */}
      <Card className="bg-green-50 border-green-200 border-l-4">
        <View className="flex-row justify-between items-center">
          <View className="flex-1">
            <Text className="text-gray-600 text-sm mb-1">Cash Balance</Text>
            <Text className="text-2xl font-bold text-green-700">
              {currencySymbol}{metrics.cashBalance.toLocaleString()}
            </Text>
            <Text className="text-xs text-gray-500 mt-1">
              Available cash reserves
            </Text>
          </View>
          <Text className="text-4xl">💰</Text>
        </View>
      </Card>
    </ScrollView>
  );
}
