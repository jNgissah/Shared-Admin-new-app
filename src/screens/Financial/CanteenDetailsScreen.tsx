import React, { useMemo, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, Modal, TextInput, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSelector } from 'react-redux';
import { Ionicons } from '@expo/vector-icons';
import { format, startOfMonth, endOfMonth } from 'date-fns';
import Card from '../../components/common/Card';
import DateRangePicker from '../../components/common/DateRangePicker';
import { isDateInRange } from '../../utils/helpers';
import { getStudentsArray, getSchoolDetailsArray } from '../../utils/reduxSelectors';
import { isCanteenPaymentDes, parseAmountPaid } from '../../utils/paymentClassification';
import { useFinanceRefresh } from '../../hooks/useFinanceRefresh';

export default function CanteenDetailsScreen({ navigation }: any) {
  const students = useSelector((state: any) => getStudentsArray(state));
  const schooldetails = useSelector((state: any) => getSchoolDetailsArray(state));

  const [loading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const { refreshing, onRefresh } = useFinanceRefresh();
  const [startDate, setStartDate] = useState<Date | null>(startOfMonth(new Date()));
  const [endDate, setEndDate] = useState<Date | null>(endOfMonth(new Date()));
  const [selectedClass, setSelectedClass] = useState<string>('All');
  const [showClassPicker, setShowClassPicker] = useState(false);

  // Get unique classes from students
  const uniqueClasses = useMemo(() => {
    const classSet = new Set<string>();
    students.forEach((student: any) => {
      if (student.class_) {
        classSet.add(student.class_);
      }
    });
    return ['All', ...Array.from(classSet).sort()];
  }, [students]);

  // Get currency symbol
  const getCurrencySymbol = () => {
    if (schooldetails && schooldetails.length > 0 && schooldetails[0].currency) {
      return schooldetails[0].currency;
    }
    return '₵';
  };

  // Canteen: legacy `student.canteen` rows + finance payments with canteen `des`
  const canteenData = useMemo(() => {
    let totalRevenue = 0;
    const canteenRecords: any[] = [];

    students.forEach((student: any) => {
      if (selectedClass !== 'All' && student.class_ !== selectedClass) {
        return;
      }

      if (student.canteen && student.canteen.length > 0) {
        student.canteen.forEach((canteenRecord: any) => {
          if (isDateInRange(canteenRecord.date, startDate, endDate)) {
            const amount = parseFloat(String(canteenRecord.amount || 0)) || 0;
            totalRevenue += amount;
            canteenRecords.push({
              ...canteenRecord,
              _source: 'canteen',
              studentName: `${student.othernames} ${student.lastname}`,
              studentID: student.ID,
              class: student.class_,
            });
          }
        });
      }

      if (student.finance && student.finance.length > 0) {
        student.finance.forEach((termFinance: any) => {
          if (!termFinance.payment?.length) return;
          termFinance.payment.forEach((payment: any) => {
            if (!isCanteenPaymentDes(payment.des)) return;
            if (!isDateInRange(payment.date, startDate, endDate)) return;
            const amount = parseAmountPaid(payment);
            totalRevenue += amount;
            canteenRecords.push({
              ...payment,
              _source: 'finance',
              amount,
              description: payment.des,
              studentName: `${student.othernames} ${student.lastname}`,
              studentID: student.ID,
              class: student.class_,
              term: termFinance.term,
            });
          });
        });
      }
    });

    return {
      totalRevenue,
      records: canteenRecords.sort((a, b) => {
        const dateA = new Date(a.date || 0);
        const dateB = new Date(b.date || 0);
        return dateB.getTime() - dateA.getTime();
      }),
    };
  }, [students, startDate, endDate, selectedClass]);

  const filteredCanteen = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return canteenData.records;
    return canteenData.records.filter(
      (r: any) =>
        String(r.studentName || '')
          .toLowerCase()
          .includes(q) ||
        String(r.studentID || '')
          .toLowerCase()
          .includes(q)
    );
  }, [canteenData.records, searchQuery]);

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
          <View className="flex-1">
            <Text className="text-2xl font-bold text-gray-900">Canteen Details</Text>
            <TouchableOpacity
              onPress={() => navigation.navigate('CanteenLedger')}
              className="mt-2 flex-row items-center"
              hitSlop={{ top: 4, bottom: 4, left: 0, right: 0 }}
            >
              <Ionicons name="calendar-outline" size={18} color="#0284c7" />
              <Text className="text-primary-600 text-sm font-medium ml-1">
                Daily canteen ledger (by date) →
              </Text>
            </TouchableOpacity>
          </View>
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
                placeholder="Name or student ID"
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholderTextColor="#9CA3AF"
              />
            </View>
          </Card>
          {/* Date Range Picker */}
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

          {/* Class Filter */}
          <Card className="mb-4">
            <Text className="text-sm font-medium text-gray-700 mb-2">Filter by Class</Text>
            <TouchableOpacity
              className="bg-gray-100 rounded-lg px-4 py-3 border border-gray-300"
              onPress={() => setShowClassPicker(true)}
            >
              <View className="flex-row items-center justify-between">
                <Text className="text-gray-900 font-medium">
                  {selectedClass === 'All' ? 'All Classes' : selectedClass}
                </Text>
                <Ionicons name="chevron-down" size={20} color="#6B7280" />
              </View>
            </TouchableOpacity>
          </Card>

          <View className="flex-row flex-wrap -mx-2 mb-6">
            <View className="w-1/2 px-2 mb-4">
              <Card className="bg-green-50 border-green-200">
                <Text className="text-sm text-gray-600 mb-1">Total Revenue</Text>
                <Text className="text-2xl font-bold text-green-700">
                  {getCurrencySymbol()} {canteenData.totalRevenue.toFixed(2)}
                </Text>
              </Card>
            </View>
            <View className="w-1/2 px-2 mb-4">
              <Card className="bg-blue-50 border-blue-200">
                <Text className="text-sm text-gray-600 mb-1">Transactions</Text>
                <Text className="text-2xl font-bold text-blue-700">
                  {canteenData.records.length}
                </Text>
                {searchQuery ? (
                  <Text className="text-xs text-gray-500 mt-1">
                    {filteredCanteen.length} match filter
                  </Text>
                ) : null}
              </Card>
            </View>
          </View>

          <Card>
            <Text className="text-lg font-semibold text-gray-900 mb-4">
              Canteen Transactions
            </Text>
            {loading ? (
              <ActivityIndicator size="large" color="#0ea5e9" />
            ) : canteenData.records.length === 0 ? (
              <View className="items-center py-8">
                <Ionicons name="restaurant-outline" size={50} color="#9ca3af" />
                <Text className="text-gray-500 text-lg mt-4">No canteen records in this range</Text>
              </View>
            ) : filteredCanteen.length === 0 ? (
              <View className="items-center py-8">
                <Ionicons name="search" size={40} color="#9ca3af" />
                <Text className="text-gray-500 text-lg mt-4">No records match your search</Text>
              </View>
            ) : (
              <View>
                {filteredCanteen.slice(0, 200).map((record: any, index: number) => (
                  <View
                    key={`${record.studentID}-${record.date}-${index}`}
                    className={`p-4 border-b border-gray-200 ${index === 0 ? 'border-t' : ''}`}
                  >
                    <View className="flex-row justify-between items-start mb-2">
                      <View className="flex-1">
                        <Text className="text-gray-900 font-semibold text-base">
                          {record.studentName}
                        </Text>
                        <Text className="text-gray-600 text-sm mt-1">
                          ID: {record.studentID} • {record.class}
                        </Text>
                        {record.description && (
                          <Text className="text-gray-500 text-xs mt-1">{record.description}</Text>
                        )}
                        {record._source ? (
                          <Text className="text-gray-400 text-xs mt-0.5">Source: {record._source}</Text>
                        ) : null}
                      </View>
                      <Text className="text-green-600 font-bold text-lg">
                        {getCurrencySymbol()}{' '}
                        {(parseFloat(String(record.amount || 0)) || 0).toFixed(2)}
                      </Text>
                    </View>
                    <Text className="text-gray-500 text-xs mt-2">
                      {record.date ? format(new Date(record.date), 'MMM dd, yyyy') : 'N/A'}
                      {record.time && ` • ${record.time}`}
                    </Text>
                  </View>
                ))}
                {filteredCanteen.length > 200 && (
                  <Text className="text-center text-gray-500 text-sm mt-4">
                    Showing first 200 of {filteredCanteen.length} records
                  </Text>
                )}
              </View>
            )}
          </Card>
        </View>
      </ScrollView>

      {/* Class Picker Modal */}
      <Modal
        visible={showClassPicker}
        transparent
        animationType="slide"
        onRequestClose={() => setShowClassPicker(false)}
      >
        <View className="flex-1 justify-end bg-black/50">
          <View className="bg-white rounded-t-3xl p-6">
            <View className="flex-row items-center justify-between mb-4">
              <Text className="text-xl font-bold text-gray-900">Select Class</Text>
              <TouchableOpacity onPress={() => setShowClassPicker(false)}>
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>

            <ScrollView>
              {uniqueClasses.map((className) => (
                <TouchableOpacity
                  key={className}
                  className={`p-4 rounded-lg mb-2 ${
                    selectedClass === className ? 'bg-primary-100' : 'bg-gray-50'
                  }`}
                  onPress={() => {
                    setSelectedClass(className);
                    setShowClassPicker(false);
                  }}
                >
                  <Text className="text-gray-900 font-semibold">
                    {className === 'All' ? 'All Classes' : className}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
