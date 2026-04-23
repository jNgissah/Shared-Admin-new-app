import React, { useState, useMemo } from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput, Alert, Modal, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSelector, useDispatch } from 'react-redux';
import { fetchBulkData, getExpensesData } from '../../redux/store';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';
import DateTimePicker from '@react-native-community/datetimepicker';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import axiosInstance from '../../services/api';
import { API_CONFIG } from '../../utils/constants';
import {
  getSchoolDetailsObject,
  getAvailableTermOptions,
  getDefaultTermValue,
} from '../../utils/schoolTerms';

export default function AddExpenseScreen({ navigation }: any) {
  const dispatch = useDispatch();
  const schooldetailsState = useSelector((state: any) => state.schooldetails);
  const admin = useSelector((state: any) => state.admin || {});

  const school = useMemo(() => getSchoolDetailsObject(schooldetailsState), [schooldetailsState]);

  const [selectedPurpose, setSelectedPurpose] = useState<string>('');
  const [amountSpent, setAmountSpent] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [paidTo, setPaidTo] = useState<string>('');
  const [selectedTerm, setSelectedTerm] = useState<string>('');
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [showPurposePicker, setShowPurposePicker] = useState(false);
  const [showTermPicker, setShowTermPicker] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [loading, setLoading] = useState(false);

  // Expense purpose options matching shared admin app
  const purposeOptions = [
    'Food',
    'Building',
    'Transport',
    'Health',
    'Accident',
    'Books',
    'Academics',
    'Computer',
    'Library',
    'Canteen',
    'Classroom',
    'Office',
    'Washroom',
  ];

  const availableTerms = useMemo(() => getAvailableTermOptions(school), [school]);
  const defaultTermValue = useMemo(() => getDefaultTermValue(school), [school]);

  const getCurrencySymbol = () => {
    if (school && school.currency) return school.currency;
    return '₵';
  };

  // Handle date change
  const handleDateChange = (event: any, selectedDate?: Date) => {
    const currentDate = selectedDate || new Date();
    setShowDatePicker(Platform.OS === 'ios');
    setSelectedDate(currentDate);
  };

  // Add expense
  const addExpense = async () => {
    // Validation
    if (!selectedPurpose || selectedPurpose === '') {
      Alert.alert('Error', 'Please select a purpose');
      return;
    }

    if (!amountSpent || parseFloat(amountSpent) <= 0) {
      Alert.alert('Error', 'Please enter a valid amount');
      return;
    }

    if (!paidTo || paidTo.trim() === '') {
      Alert.alert('Error', 'Please enter who the payment was made to');
      return;
    }

    if (!description || description.trim() === '') {
      Alert.alert('Error', 'Please enter a description');
      return;
    }

    if (!selectedTerm || selectedTerm === '') {
      Alert.alert('Error', 'Please select a term');
      return;
    }

    const schoolID = String(school?.schoolID ?? admin.schoolID ?? '').trim();
    if (!schoolID) {
      Alert.alert('Error', 'School is not loaded. Open the dashboard to refresh, then try again.');
      return;
    }

    setLoading(true);

    try {
      const currentDate = format(selectedDate, 'yyyy-MM-dd');
      const currentTime = format(new Date(), 'HH:mm:ss');
      const termValue = selectedTerm;

      // Match server `Expenditure` model (id as string) and web `addexpenses` body shape.
      const expenseData = {
        date: currentDate,
        time: currentTime,
        term: termValue,
        id: String(Date.now()),
        amountspent: parseFloat(amountSpent),
        balance: 0,
        paidto: paidTo.trim(),
        purpose: selectedPurpose,
        description: description.trim(),
      };

      const res = await axiosInstance.post(API_CONFIG.ENDPOINTS.FINANCIAL.EXPENSES_ADD, {
        term: termValue,
        expenses: expenseData,
        balance: 0,
        schoolID,
      });

      if (res.status === 200 && res.data) {
        const list = res.data;
        if (Array.isArray(list)) {
          dispatch(getExpensesData({ data: list }));
        }
        try {
          await dispatch(fetchBulkData(schoolID) as any);
        } catch (e) {
          console.warn('AddExpense full refresh', e);
        }

        Alert.alert(
          'Success',
          `Expense saved (${getCurrencySymbol()} ${amountSpent}). It is stored in the database. If your school has SMS (mnotify) configured, active staff are notified by text.`,
          [
            {
              text: 'OK',
              onPress: () => {
                setSelectedPurpose('');
                setAmountSpent('');
                setDescription('');
                setPaidTo('');
                setSelectedTerm('');
                setSelectedDate(new Date());
                navigation.goBack();
              },
            },
          ]
        );
      } else {
        throw new Error('Unexpected response from server');
      }
    } catch (error: any) {
      console.error('Error adding expense:', error);
      const msg =
        error?.response?.data?.message ||
        (typeof error?.response?.data === 'string' ? error.response.data : null) ||
        error?.message ||
        'Failed to add expense. Please try again.';
      Alert.alert('Error', String(msg));
    } finally {
      setLoading(false);
    }
  };

  // Keep term aligned with real school terms when data loads or school changes
  React.useEffect(() => {
    if (availableTerms.length === 0) return;
    setSelectedTerm((prev) => {
      if (prev && availableTerms.some((t) => t.value === prev)) return prev;
      return defaultTermValue || availableTerms[availableTerms.length - 1].value;
    });
  }, [availableTerms, defaultTermValue]);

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
          <Text className="text-2xl font-bold text-gray-900">Add Expense</Text>
        </View>
      </View>

      <ScrollView className="flex-1">
        <View className="px-4 py-6">
          {/* Purpose Selection */}
          <Card className="mb-4">
            <Text className="text-sm font-medium text-gray-700 mb-3">Purpose *</Text>
            <TouchableOpacity
              className="bg-gray-100 rounded-lg px-4 py-3 border border-gray-300"
              onPress={() => setShowPurposePicker(true)}
            >
              {selectedPurpose ? (
                <View className="flex-row items-center justify-between">
                  <Text className="text-gray-900 font-medium">{selectedPurpose}</Text>
                  <Ionicons name="chevron-down" size={20} color="#6B7280" />
                </View>
              ) : (
                <View className="flex-row items-center justify-between">
                  <Text className="text-gray-500">Tap to select purpose</Text>
                  <Ionicons name="chevron-down" size={20} color="#6B7280" />
                </View>
              )}
            </TouchableOpacity>
          </Card>

          {/* Term Selection */}
          <Card className="mb-4">
            <Text className="text-sm font-medium text-gray-700 mb-2">Term *</Text>
            <TouchableOpacity
              className="bg-gray-100 rounded-lg px-4 py-3 border border-gray-300"
              onPress={() => setShowTermPicker(true)}
            >
              {selectedTerm ? (
                <View className="flex-row items-center justify-between">
                  <Text className="text-gray-900 font-medium">
                    {availableTerms.find(t => t.value === selectedTerm)?.display || selectedTerm}
                  </Text>
                  <Ionicons name="chevron-down" size={20} color="#6B7280" />
                </View>
              ) : (
                <View className="flex-row items-center justify-between">
                  <Text className="text-gray-500">Tap to select term</Text>
                  <Ionicons name="chevron-down" size={20} color="#6B7280" />
                </View>
              )}
            </TouchableOpacity>
          </Card>

          {/* Date Selection */}
          <Card className="mb-4">
            <Text className="text-sm font-medium text-gray-700 mb-2">Date *</Text>
            <TouchableOpacity
              className="bg-gray-100 rounded-lg px-4 py-3 border border-gray-300"
              onPress={() => setShowDatePicker(true)}
            >
              <View className="flex-row items-center justify-between">
                <Text className="text-gray-900 font-medium">
                  {format(selectedDate, 'EEEE, MMMM dd, yyyy')}
                </Text>
                <Ionicons name="calendar-outline" size={20} color="#6B7280" />
              </View>
            </TouchableOpacity>
            {showDatePicker && (
              <DateTimePicker
                value={selectedDate}
                mode="date"
                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                onChange={handleDateChange}
              />
            )}
          </Card>

          {/* Amount Spent */}
          <Card className="mb-4">
            <Text className="text-sm font-medium text-gray-700 mb-2">Amount Spent *</Text>
            <View className="flex-row items-center bg-gray-100 rounded-lg px-4 py-3 border border-gray-300">
              <Text className="text-gray-700 font-medium mr-2">{getCurrencySymbol()}</Text>
              <TextInput
                className="flex-1 text-gray-900 text-lg"
                placeholder="0.00"
                value={amountSpent}
                onChangeText={setAmountSpent}
                keyboardType="decimal-pad"
                placeholderTextColor="#9CA3AF"
              />
            </View>
          </Card>

          {/* Paid To */}
          <Card className="mb-4">
            <Text className="text-sm font-medium text-gray-700 mb-2">Paid To *</Text>
            <TextInput
              className="bg-gray-100 rounded-lg px-4 py-3 border border-gray-300 text-gray-900"
              placeholder="Enter recipient name or organization"
              value={paidTo}
              onChangeText={setPaidTo}
              placeholderTextColor="#9CA3AF"
            />
          </Card>

          {/* Description */}
          <Card className="mb-4">
            <Text className="text-sm font-medium text-gray-700 mb-2">Description *</Text>
            <TextInput
              className="bg-gray-100 rounded-lg px-4 py-3 border border-gray-300 text-gray-900 min-h-[100px]"
              placeholder="Enter expense description..."
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
              placeholderTextColor="#9CA3AF"
            />
          </Card>

          {/* Submit Button */}
          <Button
            title={loading ? 'Adding Expense...' : 'Add Expense'}
            onPress={addExpense}
            variant="primary"
            size="large"
            loading={loading}
            disabled={loading || !selectedPurpose || !amountSpent || !paidTo || !description || !selectedTerm}
            className="mt-4"
          />
        </View>
      </ScrollView>

      {/* Purpose Picker Modal */}
      <Modal
        visible={showPurposePicker}
        transparent
        animationType="slide"
        onRequestClose={() => setShowPurposePicker(false)}
      >
        <View className="flex-1 justify-end bg-black/50">
          <View className="bg-white rounded-t-3xl p-6">
            <View className="flex-row items-center justify-between mb-4">
              <Text className="text-xl font-bold text-gray-900">Select Purpose</Text>
              <TouchableOpacity onPress={() => setShowPurposePicker(false)}>
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>

            <ScrollView>
              {purposeOptions.map((purpose) => (
                <TouchableOpacity
                  key={purpose}
                  className={`p-4 rounded-lg mb-2 ${
                    selectedPurpose === purpose ? 'bg-primary-100' : 'bg-gray-50'
                  }`}
                  onPress={() => {
                    setSelectedPurpose(purpose);
                    setShowPurposePicker(false);
                  }}
                >
                  <Text className="text-gray-900 font-semibold">{purpose}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Term Picker Modal */}
      <Modal
        visible={showTermPicker}
        transparent
        animationType="slide"
        onRequestClose={() => setShowTermPicker(false)}
      >
        <View className="flex-1 justify-end bg-black/50">
          <View className="bg-white rounded-t-3xl p-6">
            <View className="flex-row items-center justify-between mb-4">
              <Text className="text-xl font-bold text-gray-900">Select Term</Text>
              <TouchableOpacity onPress={() => setShowTermPicker(false)}>
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>

            <ScrollView>
              {availableTerms.length === 0 ? (
                <View className="py-6 px-2">
                  <Text className="text-gray-500 text-center text-sm">
                    No terms found on school record. Check school settings or refresh data.
                  </Text>
                </View>
              ) : (
                availableTerms.map((term, index) => (
                  <TouchableOpacity
                    key={`${term.value}-${index}`}
                    className={`p-4 rounded-lg mb-2 ${
                      selectedTerm === term.value ? 'bg-primary-100' : 'bg-gray-50'
                    }`}
                    onPress={() => {
                      setSelectedTerm(term.value);
                      setShowTermPicker(false);
                    }}
                  >
                    <Text className="text-gray-900 font-semibold">{term.display}</Text>
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
