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
import { isOtherChargePayment, parseAmountPaid } from '../../utils/paymentClassification';
import { useFinanceRefresh } from '../../hooks/useFinanceRefresh';

export default function OtherChargesDetailsScreen({ navigation }: any) {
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

  // Calculate other charges statistics
  const otherChargesData = useMemo(() => {
    let totalRevenue = 0;
    const chargeRecords: any[] = [];

    students.forEach((student: any) => {
      // Filter by class
      if (selectedClass !== 'All' && student.class_ !== selectedClass) {
        return;
      }

      if (student.finance && student.finance.length > 0) {
        student.finance.forEach((termFinance: any) => {
          if (termFinance.payment && termFinance.payment.length > 0) {
            termFinance.payment.forEach((payment: any) => {
              if (!isOtherChargePayment(payment.des)) return;
              if (isDateInRange(payment.date, startDate, endDate)) {
                const amount = parseAmountPaid(payment);
                totalRevenue += amount;
                chargeRecords.push({
                  ...payment,
                  studentName: `${student.othernames} ${student.lastname}`,
                  studentID: student.ID,
                  class: student.class_,
                  term: termFinance.term,
                  chargeType: payment.des || 'Other',
                });
              }
            });
          }
        });
      }
    });

    return {
      totalRevenue,
      records: chargeRecords.sort((a, b) => {
        const dateA = new Date(a.date || 0);
        const dateB = new Date(b.date || 0);
        return dateB.getTime() - dateA.getTime();
      }),
    };
  }, [students, startDate, endDate, selectedClass]);

  const filteredCharges = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return otherChargesData.records;
    return otherChargesData.records.filter(
      (r: any) =>
        String(r.studentName || '')
          .toLowerCase()
          .includes(q) ||
        String(r.studentID || '')
          .toLowerCase()
          .includes(q) ||
        String(r.chargeType || '')
          .toLowerCase()
          .includes(q)
    );
  }, [otherChargesData.records, searchQuery]);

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
          <Text className="text-2xl font-bold text-gray-900">Other Charges Details</Text>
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
                placeholder="Student, ID, or charge type"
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
              <Card className="bg-purple-50 border-purple-200">
                <Text className="text-sm text-gray-600 mb-1">Total Revenue</Text>
                <Text className="text-2xl font-bold text-purple-700">
                  {getCurrencySymbol()} {otherChargesData.totalRevenue.toFixed(2)}
                </Text>
              </Card>
            </View>
            <View className="w-1/2 px-2 mb-4">
              <Card className="bg-blue-50 border-blue-200">
                <Text className="text-sm text-gray-600 mb-1">Transactions</Text>
                <Text className="text-2xl font-bold text-blue-700">
                  {otherChargesData.records.length}
                </Text>
              </Card>
            </View>
          </View>

          <Card>
            <Text className="text-lg font-semibold text-gray-900 mb-4">
              Other Charges Records
            </Text>
            {loading ? (
              <ActivityIndicator size="large" color="#0ea5e9" />
            ) : otherChargesData.records.length === 0 ? (
              <View className="items-center py-8">
                <Ionicons name="receipt-outline" size={50} color="#9ca3af" />
                <Text className="text-gray-500 text-lg mt-4">No other charges in this range</Text>
              </View>
            ) : filteredCharges.length === 0 ? (
              <View className="items-center py-8">
                <Ionicons name="search" size={40} color="#9ca3af" />
                <Text className="text-gray-500 text-lg mt-4">No records match your search</Text>
              </View>
            ) : (
              <View>
                {filteredCharges.slice(0, 200).map((record: any, index: number) => (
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
                        <Text className="text-purple-600 text-sm font-medium mt-1">
                          {record.chargeType}
                        </Text>
                        <Text className="text-gray-500 text-xs mt-1">
                          Term:{' '}
                          {typeof record.term === 'object' && record.term != null
                            ? `${(record.term as any).term || ''} ${(record.term as any).year || ''}`
                            : String(record.term)}
                        </Text>
                      </View>
                      <Text className="text-purple-600 font-bold text-lg">
                        {getCurrencySymbol()} {parseAmountPaid(record).toFixed(2)}
                      </Text>
                    </View>
                    <View className="flex-row justify-between items-center mt-2">
                      <Text className="text-gray-500 text-xs">
                        {record.date ? format(new Date(record.date), 'MMM dd, yyyy') : 'N/A'}
                        {record.time && ` • ${record.time}`}
                      </Text>
                      {record.paidby && (
                        <Text className="text-gray-500 text-xs">Paid by: {record.paidby}</Text>
                      )}
                    </View>
                  </View>
                ))}
                {filteredCharges.length > 200 && (
                  <Text className="text-center text-gray-500 text-sm mt-4">
                    Showing first 200 of {filteredCharges.length} records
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
