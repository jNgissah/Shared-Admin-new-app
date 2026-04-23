import React, { useMemo, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, TextInput, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSelector } from 'react-redux';
import { Ionicons } from '@expo/vector-icons';
import { format, startOfMonth, endOfMonth } from 'date-fns';
import Card from '../../components/common/Card';
import DateRangePicker from '../../components/common/DateRangePicker';
import { isDateInRange } from '../../utils/helpers';
import { getExpensesArray, getSchoolDetailsArray, flattenExpenseLines } from '../../utils/reduxSelectors';
import { useFinanceRefresh } from '../../hooks/useFinanceRefresh';

export default function ExpensesDetailsScreen({ navigation }: any) {
  const rawExpenses = useSelector((state: any) => getExpensesArray(state));
  const schooldetails = useSelector((state: any) => getSchoolDetailsArray(state));
  const expenses = useMemo(() => flattenExpenseLines(rawExpenses), [rawExpenses]);

  const [loading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [startDate, setStartDate] = useState<Date | null>(startOfMonth(new Date()));
  const [endDate, setEndDate] = useState<Date | null>(endOfMonth(new Date()));
  const { refreshing, onRefresh } = useFinanceRefresh();

  const getCurrencySymbol = () => {
    if (schooldetails && schooldetails.length > 0 && schooldetails[0].currency) {
      return schooldetails[0].currency;
    }
    return '₵';
  };

  const expensesData = useMemo(() => {
    let totalExpenses = 0;
    const expensesByPurpose: Record<string, number> = {};

    const filteredExpenses = expenses.filter((expense: any) => {
      return isDateInRange(expense.date, startDate, endDate);
    });

    filteredExpenses.forEach((expense: any) => {
      const amount = parseFloat(String(expense.amountspent || 0)) || 0;
      totalExpenses += amount;
      const purpose = expense.purpose || 'Other';
      expensesByPurpose[purpose] = (expensesByPurpose[purpose] || 0) + amount;
    });

    const sortedExpenses = [...filteredExpenses].sort((a, b) => {
      const dateA = new Date(a.date || 0);
      const dateB = new Date(b.date || 0);
      return dateB.getTime() - dateA.getTime();
    });

    return {
      totalExpenses,
      expensesByPurpose,
      expenses: sortedExpenses,
    };
  }, [expenses, startDate, endDate]);

  const filteredList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return expensesData.expenses;
    return expensesData.expenses.filter((expense: any) => {
      const purpose = String(expense.purpose || '').toLowerCase();
      const paid = String(expense.paidto || '').toLowerCase();
      const desc = String(expense.description || '').toLowerCase();
      return purpose.includes(q) || paid.includes(q) || desc.includes(q);
    });
  }, [expensesData.expenses, searchQuery]);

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
          <Text className="text-2xl font-bold text-gray-900">Expenses Details</Text>
        </View>
      </View>

      <ScrollView
        className="flex-1"
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <View className="px-4 py-6">
          <Card className="mb-4">
            <Text className="text-sm font-medium text-gray-700 mb-2">Search</Text>
            <View className="flex-row items-center bg-gray-100 rounded-lg px-3 py-2 border border-gray-300">
              <Ionicons name="search" size={20} color="#6B7280" />
              <TextInput
                className="flex-1 ml-2 text-gray-900 py-1"
                placeholder="Purpose, payee, or description"
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholderTextColor="#9CA3AF"
              />
            </View>
          </Card>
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

          <View className="flex-row flex-wrap -mx-2 mb-6">
            <View className="w-1/2 px-2 mb-4">
              <Card className="bg-red-50 border-red-200">
                <Text className="text-sm text-gray-600 mb-1">Total Expenses</Text>
                <Text className="text-2xl font-bold text-red-700">
                  {getCurrencySymbol()} {expensesData.totalExpenses.toFixed(2)}
                </Text>
              </Card>
            </View>
            <View className="w-1/2 px-2 mb-4">
              <Card className="bg-blue-50 border-blue-200">
                <Text className="text-sm text-gray-600 mb-1">Transactions</Text>
                <Text className="text-2xl font-bold text-blue-700">
                  {expensesData.expenses.length}
                </Text>
              </Card>
            </View>
          </View>

          {Object.keys(expensesData.expensesByPurpose).length > 0 && (
            <Card className="mb-6">
              <Text className="text-lg font-semibold text-gray-900 mb-4">Expenses by Purpose</Text>
              <View>
                {Object.entries(expensesData.expensesByPurpose)
                  .sort(([, a], [, b]) => b - a)
                  .map(([purpose, amount]) => (
                    <View
                      key={purpose}
                      className="flex-row justify-between items-center py-3 border-b border-gray-200"
                    >
                      <Text className="text-gray-900 font-medium">{purpose}</Text>
                      <Text className="text-red-600 font-semibold">
                        {getCurrencySymbol()} {amount.toFixed(2)}
                      </Text>
                    </View>
                  ))}
              </View>
            </Card>
          )}

          <Card>
            <Text className="text-lg font-semibold text-gray-900 mb-4">Expense Records</Text>
            {loading ? (
              <ActivityIndicator size="large" color="#0ea5e9" />
            ) : expensesData.expenses.length === 0 ? (
              <View className="items-center py-8">
                <Ionicons name="cash-outline" size={50} color="#9ca3af" />
                <Text className="text-gray-500 text-lg mt-4">No expenses in this date range</Text>
              </View>
            ) : filteredList.length === 0 ? (
              <View className="items-center py-8">
                <Ionicons name="search" size={40} color="#9ca3af" />
                <Text className="text-gray-500 text-lg mt-4">No records match your search</Text>
              </View>
            ) : (
              <View>
                {filteredList.slice(0, 200).map((expense: any, index: number) => (
                  <View
                    key={expense._id || expense.id || index}
                    className={`p-4 border-b border-gray-200 ${index === 0 ? 'border-t' : ''}`}
                  >
                    <View className="flex-row justify-between items-start mb-2">
                      <View className="flex-1">
                        <Text className="text-gray-900 font-semibold text-base">
                          {expense.purpose || 'Other'}
                        </Text>
                        <Text className="text-gray-600 text-sm mt-1">
                          Paid to: {expense.paidto || 'N/A'}
                        </Text>
                        {expense.description ? (
                          <Text className="text-gray-500 text-xs mt-1">{expense.description}</Text>
                        ) : null}
                        <Text className="text-gray-500 text-xs mt-1">
                          Term: {expense._parentTerm || expense.term || 'N/A'}
                        </Text>
                      </View>
                      <Text className="text-red-600 font-bold text-lg">
                        {getCurrencySymbol()}{' '}
                        {(parseFloat(String(expense.amountspent || 0)) || 0).toFixed(2)}
                      </Text>
                    </View>
                    <Text className="text-gray-500 text-xs mt-2">
                      {expense.date ? format(new Date(expense.date), 'MMM dd, yyyy') : 'N/A'}
                      {expense.time && ` • ${expense.time}`}
                    </Text>
                  </View>
                ))}
                {filteredList.length > 200 && (
                  <Text className="text-center text-gray-500 text-sm mt-4">
                    Showing first 200 of {filteredList.length} records
                  </Text>
                )}
              </View>
            )}
          </Card>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
