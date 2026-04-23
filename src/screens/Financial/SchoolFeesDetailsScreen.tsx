import React, { useMemo, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, Modal, TextInput, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSelector } from 'react-redux';
import { Ionicons } from '@expo/vector-icons';
import { format, startOfMonth, endOfMonth } from 'date-fns';
import Card from '../../components/common/Card';
import DateRangePicker from '../../components/common/DateRangePicker';
import { isDateInRange, parseFlexibleDate } from '../../utils/helpers';
import { getStudentsArray, getSchoolDetailsArray } from '../../utils/reduxSelectors';
import { isSchoolFeesPayment, parseAmountPaid } from '../../utils/paymentClassification';
import { useFinanceRefresh } from '../../hooks/useFinanceRefresh';

export default function SchoolFeesDetailsScreen({ navigation }: any) {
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

  // Calculate school fees statistics
  const schoolFeesData = useMemo(() => {
    let totalFees = 0;
    let totalPaid = 0;
    let totalBalance = 0;
    const paymentRecords: any[] = [];

    students.forEach((student: any) => {
      // Filter by class
      if (selectedClass !== 'All' && student.class_ !== selectedClass) {
        return;
      }

      if (student.finance && student.finance.length > 0) {
        student.finance.forEach((termFinance: any) => {
          totalFees += termFinance.totalfees || 0;
          totalBalance += termFinance.balance || 0;
          
          if (termFinance.payment && termFinance.payment.length > 0) {
            termFinance.payment.forEach((payment: any) => {
              if (isSchoolFeesPayment(payment.des)) {
                if (isDateInRange(payment.date, startDate, endDate)) {
                  totalPaid += parseAmountPaid(payment);
                  paymentRecords.push({
                    ...payment,
                    des: payment.des || 'School Fees',
                    studentName: `${student.othernames} ${student.lastname}`,
                    studentID: student.ID,
                    class: student.class_,
                    term: termFinance.term,
                  });
                }
              }
            });
          }
        });
      }
    });

    return {
      totalFees,
      totalPaid,
      totalBalance,
      paymentRecords: paymentRecords.sort((a, b) => {
        const dateA = parseFlexibleDate(a.date)?.getTime() ?? 0;
        const dateB = parseFlexibleDate(b.date)?.getTime() ?? 0;
        return dateB - dateA;
      }),
    };
  }, [students, startDate, endDate, selectedClass]);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return schoolFeesData.paymentRecords;
    return schoolFeesData.paymentRecords.filter(
      (p: any) =>
        String(p.studentName || '')
          .toLowerCase()
          .includes(q) ||
        String(p.studentID || '')
          .toLowerCase()
          .includes(q)
    );
  }, [schoolFeesData.paymentRecords, searchQuery]);

  return (
    <SafeAreaView className="flex-1 bg-gray-50">
      {/* Header */}
      <View className="px-4 py-4 border-b border-gray-200 bg-white">
        <View className="flex-row items-center mb-4">
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            className="mr-4 p-2 -ml-2"
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="arrow-back" size={28} color="#0ea5e9" />
          </TouchableOpacity>
          <Text className="text-2xl font-bold text-gray-900">School Fees Details</Text>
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

          {/* Summary Cards */}
          <View className="flex-row flex-wrap -mx-2 mb-6">
            <View className="w-1/2 px-2 mb-4">
              <Card className="bg-blue-50 border-blue-200">
                <Text className="text-sm text-gray-600 mb-1">Total Fees</Text>
                <Text className="text-2xl font-bold text-blue-700">
                  {getCurrencySymbol()} {schoolFeesData.totalFees.toFixed(2)}
                </Text>
              </Card>
            </View>
            <View className="w-1/2 px-2 mb-4">
              <Card className="bg-green-50 border-green-200">
                <Text className="text-sm text-gray-600 mb-1">Total Paid</Text>
                <Text className="text-2xl font-bold text-green-700">
                  {getCurrencySymbol()} {schoolFeesData.totalPaid.toFixed(2)}
                </Text>
              </Card>
            </View>
            <View className="w-1/2 px-2 mb-4">
              <Card className="bg-red-50 border-red-200">
                <Text className="text-sm text-gray-600 mb-1">Outstanding</Text>
                <Text className="text-2xl font-bold text-red-700">
                  {getCurrencySymbol()} {schoolFeesData.totalBalance.toFixed(2)}
                </Text>
              </Card>
            </View>
            <View className="w-1/2 px-2 mb-4">
              <Card className="bg-purple-50 border-purple-200">
                <Text className="text-sm text-gray-600 mb-1">Payment Records</Text>
                <Text className="text-2xl font-bold text-purple-700">
                  {schoolFeesData.paymentRecords.length}
                </Text>
              </Card>
            </View>
          </View>

          {/* Payment Records */}
          <Card>
            <Text className="text-lg font-semibold text-gray-900 mb-4">
              Recent Payment Records
            </Text>
            {loading ? (
              <ActivityIndicator size="large" color="#0ea5e9" />
            ) : filteredRecords.length === 0 ? (
              <View className="items-center py-8">
                <Ionicons name="receipt-outline" size={50} color="#9ca3af" />
                <Text className="text-gray-500 text-lg mt-4">
                  {searchQuery ? 'No records match your search' : 'No payment records in this range'}
                </Text>
              </View>
            ) : (
              <View>
                {filteredRecords.slice(0, 200).map((payment: any, index: number) => (
                  <View
                    key={`${payment.studentID}-${payment.date}-${index}`}
                    className={`p-4 border-b border-gray-200 ${
                      index === 0 ? 'border-t' : ''
                    }`}
                  >
                    <View className="flex-row justify-between items-start mb-2">
                      <View className="flex-1">
                        <Text className="text-gray-900 font-semibold text-base">
                          {payment.studentName}
                        </Text>
                        <Text className="text-gray-600 text-sm mt-1">
                          ID: {payment.studentID} • {payment.class}
                        </Text>
                        <Text className="text-gray-500 text-xs mt-1">
                          {typeof payment.term === 'object' && payment.term != null
                            ? `Term: ${(payment.term as any).term || ''} ${(payment.term as any).year || ''}`
                            : `Term: ${String(payment.term)}`}
                        </Text>
                        {payment.des ? (
                          <Text className="text-gray-500 text-xs mt-0.5">Type: {payment.des}</Text>
                        ) : null}
                      </View>
                      <Text className="text-green-600 font-bold text-lg">
                        {getCurrencySymbol()} {parseAmountPaid(payment).toFixed(2)}
                      </Text>
                    </View>
                    <View className="flex-row justify-between items-center mt-2">
                      <Text className="text-gray-500 text-xs">
                        {payment.date
                          ? (() => {
                              const pd = parseFlexibleDate(payment.date);
                              return pd ? format(pd, 'MMM dd, yyyy') : String(payment.date);
                            })()
                          : 'N/A'}
                        {payment.time && ` • ${payment.time}`}
                      </Text>
                      {payment.paidby && (
                        <Text className="text-gray-500 text-xs">Paid by: {payment.paidby}</Text>
                      )}
                    </View>
                  </View>
                ))}
                {filteredRecords.length > 200 && (
                  <Text className="text-center text-gray-500 text-sm mt-4">
                    Showing first 200 of {filteredRecords.length} records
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
