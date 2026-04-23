import React, { useMemo, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, TextInput, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSelector } from 'react-redux';
import { Ionicons } from '@expo/vector-icons';
import { startOfMonth, endOfMonth, format } from 'date-fns';
import Card from '../../components/common/Card';
import DateRangePicker from '../../components/common/DateRangePicker';
import { isDateInRange } from '../../utils/helpers';
import { getTeachersArray, getSchoolDetailsArray } from '../../utils/reduxSelectors';
import { useFinanceRefresh } from '../../hooks/useFinanceRefresh';

function parsePayAmount(p: any): number {
  const n = parseFloat(String(p?.amount ?? p?.amountpaid ?? 0));
  return Number.isNaN(n) ? 0 : n;
}

export default function SalariesDetailsScreen({ navigation }: any) {
  const teachers = useSelector((state: any) => getTeachersArray(state));
  const schooldetails = useSelector((state: any) => getSchoolDetailsArray(state));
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

  const { paymentLines, totalPaidInRange, staffInRange } = useMemo(() => {
    const lines: any[] = [];
    const staffIds = new Set<string>();

    teachers.forEach((teacher: any) => {
      const tname = `${teacher.othernames || ''} ${teacher.lastname || ''}`.trim() || 'N/A';
      const tid = String(teacher.ID || teacher.staffID || '');

      if (teacher.finance && teacher.finance.length > 0) {
        teacher.finance.forEach((financeRecord: any) => {
          if (!financeRecord.payment?.length) return;
          financeRecord.payment.forEach((payment: any) => {
            if (isDateInRange(payment.date, startDate, endDate)) {
              const amount = parsePayAmount(payment);
              if (amount > 0) {
                staffIds.add(tid + tname);
                lines.push({
                  ...payment,
                  amount,
                  staffName: tname,
                  staffID: tid,
                  position: teacher.position || teacher.positiondescription || teacher.role || 'Staff',
                  term: financeRecord.term,
                });
              }
            }
          });
        });
      }
    });

    const sorted = lines.sort((a, b) => {
      const da = new Date(a.date || 0).getTime();
      const db = new Date(b.date || 0).getTime();
      return db - da;
    });
    const total = sorted.reduce((s, l) => s + l.amount, 0);

    return {
      paymentLines: sorted,
      totalPaidInRange: total,
      staffInRange: staffIds.size,
    };
  }, [teachers, startDate, endDate]);

  const filteredLines = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return paymentLines;
    return paymentLines.filter(
      (l) =>
        String(l.staffName || '')
          .toLowerCase()
          .includes(q) ||
        String(l.staffID || '')
          .toLowerCase()
          .includes(q) ||
        String(l.des || l.description || '')
          .toLowerCase()
          .includes(q)
    );
  }, [paymentLines, searchQuery]);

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
          <Text className="text-2xl font-bold text-gray-900">Salaries Details</Text>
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
                placeholder="Staff name, ID, or note"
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
              <Card className="bg-blue-50 border-blue-200">
                <Text className="text-sm text-gray-600 mb-1">Paid in range</Text>
                <Text className="text-2xl font-bold text-blue-700">
                  {getCurrencySymbol()} {totalPaidInRange.toFixed(2)}
                </Text>
              </Card>
            </View>
            <View className="w-1/2 px-2 mb-4">
              <Card className="bg-green-50 border-green-200">
                <Text className="text-sm text-gray-600 mb-1">Staff (paid)</Text>
                <Text className="text-2xl font-bold text-green-700">{staffInRange}</Text>
              </Card>
            </View>
            <View className="w-full px-2 mb-4">
              <Card className="bg-purple-50 border-purple-200">
                <Text className="text-sm text-gray-600 mb-1">Payment lines</Text>
                <Text className="text-2xl font-bold text-purple-700">
                  {paymentLines.length}
                </Text>
              </Card>
            </View>
          </View>

          <Card>
            <Text className="text-lg font-semibold text-gray-900 mb-4">Salary payment transactions</Text>
            {paymentLines.length === 0 ? (
              <View className="items-center py-8">
                <Ionicons name="people-outline" size={50} color="#9ca3af" />
                <Text className="text-gray-500 text-lg mt-4 text-center px-4">
                  No salary payments in this range. If staff are paid through finance records, they will
                  show here.
                </Text>
              </View>
            ) : filteredLines.length === 0 ? (
              <View className="items-center py-8">
                <Ionicons name="search" size={40} color="#9ca3af" />
                <Text className="text-gray-500 text-lg mt-4">No rows match your search</Text>
              </View>
            ) : (
              <View>
                {filteredLines.slice(0, 200).map((row: any, index: number) => (
                  <View
                    key={`${row.staffID}-${row.date}-${index}`}
                    className={`p-4 border-b border-gray-200 ${index === 0 ? 'border-t' : ''}`}
                  >
                    <View className="flex-row justify-between items-start mb-1">
                      <View className="flex-1">
                        <Text className="text-gray-900 font-semibold text-base">{row.staffName}</Text>
                        <Text className="text-gray-600 text-sm mt-0.5">
                          {row.position} • ID: {row.staffID}
                        </Text>
                        {row.des || row.description ? (
                          <Text className="text-gray-500 text-xs mt-1">
                            {row.des || row.description}
                          </Text>
                        ) : null}
                        <Text className="text-gray-500 text-xs mt-1">
                          Term:{' '}
                          {typeof row.term === 'object' && row.term != null
                            ? `${(row.term as any).term || ''} ${(row.term as any).year || ''}`
                            : String(row.term || '')}
                        </Text>
                      </View>
                      <Text className="text-blue-600 font-bold text-lg">
                        {getCurrencySymbol()} {row.amount.toFixed(2)}
                      </Text>
                    </View>
                    <Text className="text-gray-500 text-xs mt-2">
                      {row.date ? format(new Date(row.date), 'MMM dd, yyyy') : 'N/A'}
                      {row.time && ` • ${row.time}`}
                    </Text>
                  </View>
                ))}
                {filteredLines.length > 200 && (
                  <Text className="text-center text-gray-500 text-sm mt-4">
                    Showing first 200 of {filteredLines.length} lines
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
