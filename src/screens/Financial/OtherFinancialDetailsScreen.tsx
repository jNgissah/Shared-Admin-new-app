import React, { useMemo, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, Modal, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSelector } from 'react-redux';
import { Ionicons } from '@expo/vector-icons';
import { startOfMonth, endOfMonth } from 'date-fns';
import Card from '../../components/common/Card';
import DateRangePicker from '../../components/common/DateRangePicker';
import { isDateInRange } from '../../utils/helpers';
import { getStudentsArray, getSchoolDetailsArray } from '../../utils/reduxSelectors';
import { isDiscountPayment, parseAmountPaid } from '../../utils/paymentClassification';
import { useFinanceRefresh } from '../../hooks/useFinanceRefresh';

export default function OtherFinancialDetailsScreen({ navigation }: any) {
  const students = useSelector((state: any) => getStudentsArray(state));
  const schooldetails = useSelector((state: any) => getSchoolDetailsArray(state));

  const [loading] = useState(false);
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

  // Calculate other financial statistics
  const otherFinancialData = useMemo(() => {
    // Admission fees, printing fees, books, uniforms, etc.
    let admissionFees = 0;
    let printingFees = 0;
    let booksRevenue = 0;
    let uniformRevenue = 0;
    let otherIncome = 0;

    students.forEach((student: any) => {
      // Filter by class
      if (selectedClass !== 'All' && student.class_ !== selectedClass) {
        return;
      }

      if (student.finance && student.finance.length > 0) {
        student.finance.forEach((termFinance: any) => {
          if (termFinance.payment && termFinance.payment.length > 0) {
            termFinance.payment.forEach((payment: any) => {
              if (isDiscountPayment(payment.des)) return;
              if (isDateInRange(payment.date, startDate, endDate)) {
                const chargeType = (payment.des || '').toLowerCase();
                const amount = parseAmountPaid(payment);

                if (chargeType.includes('admission')) {
                  admissionFees += amount;
                } else if (chargeType.includes('print')) {
                  printingFees += amount;
                } else if (chargeType.includes('book')) {
                  booksRevenue += amount;
                } else if (chargeType.includes('uniform')) {
                  uniformRevenue += amount;
                } else if (
                  chargeType &&
                  !chargeType.includes('school fee') &&
                  chargeType !== 'canteen' &&
                  !chargeType.includes('canteen')
                ) {
                  otherIncome += amount;
                }
              }
            });
          }
        });
      }
    });

    const totalOtherRevenue =
      admissionFees + printingFees + booksRevenue + uniformRevenue + otherIncome;

    return {
      admissionFees,
      printingFees,
      booksRevenue,
      uniformRevenue,
      otherIncome,
      totalOtherRevenue,
    };
  }, [students, startDate, endDate, selectedClass]);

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
          <Text className="text-2xl font-bold text-gray-900">Other Financial Details</Text>
        </View>
      </View>

      <ScrollView
        className="flex-1"
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <View className="px-4 py-6">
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
            <View className="w-full px-2 mb-4">
              <Card className="bg-indigo-50 border-indigo-200">
                <Text className="text-sm text-gray-600 mb-1">Total Other Revenue</Text>
                <Text className="text-2xl font-bold text-indigo-700">
                  {getCurrencySymbol()} {otherFinancialData.totalOtherRevenue.toFixed(2)}
                </Text>
              </Card>
            </View>
          </View>

          <Card>
            <Text className="text-lg font-semibold text-gray-900 mb-4">
              Revenue Breakdown
            </Text>
            {loading ? (
              <ActivityIndicator size="large" color="#0ea5e9" />
            ) : (
              <View>
                <View className="flex-row justify-between items-center py-3 border-b border-gray-200">
                  <Text className="text-gray-900 font-medium">Admission Fees</Text>
                  <Text className="text-indigo-600 font-semibold">
                    {getCurrencySymbol()} {otherFinancialData.admissionFees.toFixed(2)}
                  </Text>
                </View>
                <View className="flex-row justify-between items-center py-3 border-b border-gray-200">
                  <Text className="text-gray-900 font-medium">Printing Fees</Text>
                  <Text className="text-indigo-600 font-semibold">
                    {getCurrencySymbol()} {otherFinancialData.printingFees.toFixed(2)}
                  </Text>
                </View>
                <View className="flex-row justify-between items-center py-3 border-b border-gray-200">
                  <Text className="text-gray-900 font-medium">Books Revenue</Text>
                  <Text className="text-indigo-600 font-semibold">
                    {getCurrencySymbol()} {otherFinancialData.booksRevenue.toFixed(2)}
                  </Text>
                </View>
                <View className="flex-row justify-between items-center py-3 border-b border-gray-200">
                  <Text className="text-gray-900 font-medium">Uniform Revenue</Text>
                  <Text className="text-indigo-600 font-semibold">
                    {getCurrencySymbol()} {otherFinancialData.uniformRevenue.toFixed(2)}
                  </Text>
                </View>
                <View className="flex-row justify-between items-center py-3">
                  <Text className="text-gray-900 font-medium">Other Income</Text>
                  <Text className="text-indigo-600 font-semibold">
                    {getCurrencySymbol()} {otherFinancialData.otherIncome.toFixed(2)}
                  </Text>
                </View>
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
