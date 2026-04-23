import React, { useMemo, useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Modal,
  Platform,
  ToastAndroid,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSelector, useDispatch } from 'react-redux';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';
import DateTimePicker from '@react-native-community/datetimepicker';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import axiosInstance from '../../services/api';
import { API_CONFIG } from '../../utils/constants';
import { fetchBulkData } from '../../redux/store';
import { getCanteenLedgerStatusForDate } from '../../utils/canteenLedger';

async function getSchoolIdFromSession(adminSchoolId: string | undefined | null): Promise<string | null> {
  if (adminSchoolId) return String(adminSchoolId);
  try {
    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
      const raw = localStorage.getItem('user_sis');
      if (!raw) return null;
      return JSON.parse(raw).schoolID ?? null;
    }
    const raw = await AsyncStorage.getItem('user_sis');
    if (!raw) return null;
    return JSON.parse(raw).schoolID ?? null;
  } catch {
    return null;
  }
}

type RowStudent = {
  _id: string;
  ID?: string;
  lastname?: string;
  othernames?: string;
  class_?: string;
  canteen?: any[];
};

export default function CanteenLedgerScreen({ navigation }: any) {
  const dispatch = useDispatch();
  const admin = useSelector((state: any) => state.admin || {});
  const studentsState = useSelector((state: any) => state.students);
  const schooldetailsState = useSelector((state: any) => state.schooldetails);

  const schooldetails = useMemo(() => {
    const sd = schooldetailsState;
    if (!sd) return null;
    if (sd.terms || sd.country || sd.schoolname) return sd;
    if (sd.data && !Array.isArray(sd.data)) return sd.data;
    if (sd.data && Array.isArray(sd.data)) return sd.data[0] || null;
    if (Array.isArray(sd)) return sd[0] || null;
    return null;
  }, [schooldetailsState]);

  const students = useMemo((): RowStudent[] => {
    if (!studentsState) return [];
    if (Array.isArray(studentsState)) return studentsState;
    if (studentsState.data && Array.isArray(studentsState.data)) return studentsState.data;
    return [];
  }, [studentsState]);

  const [paymentDate, setPaymentDate] = useState(() => new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [selectedClass, setSelectedClass] = useState<string>('All');
  const [showClassPicker, setShowClassPicker] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [globalAmount, setGlobalAmount] = useState('');
  const [perStudentAmount, setPerStudentAmount] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);

  const uniqueClasses = useMemo(() => {
    const set = new Set<string>();
    students.forEach((s) => {
      if (s.class_) set.add(s.class_);
    });
    return ['All', ...Array.from(set).sort()];
  }, [students]);

  const dateKey = format(paymentDate, 'yyyy-MM-dd');

  const handlePaymentDateChange = (_event: any, selectedDate?: Date) => {
    const currentDate = selectedDate || new Date();
    setShowDatePicker(Platform.OS === 'ios');
    setPaymentDate(currentDate);
  };

  const getCurrencySymbol = useCallback(() => {
    const sd: any = schooldetails;
    if (sd) {
      if (Array.isArray(sd) && sd[0]?.currency) return sd[0].currency;
      if (sd.currency) return sd.currency;
    }
    if (admin?.currency) return admin.currency;
    return '₵';
  }, [schooldetails, admin]);

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      if (selectedClass !== 'All' && s.class_ !== selectedClass) return false;
      if (!q) return true;
      const name = `${s.othernames || ''} ${s.lastname || ''}`.toLowerCase();
      const id = String(s.ID || '').toLowerCase();
      return name.includes(q) || id.includes(q);
    });
  }, [students, selectedClass, search]);

  const stats = useMemo(() => {
    let paid = 0;
    let unpaid = 0;
    let totalCollected = 0;
    filteredStudents.forEach((s) => {
      const { paid: isPaid, amount } = getCanteenLedgerStatusForDate(s, dateKey);
      if (isPaid) {
        paid += 1;
        totalCollected += amount;
      } else {
        unpaid += 1;
      }
    });
    return { paid, unpaid, totalCollected, total: filteredStudents.length };
  }, [filteredStudents, dateKey]);

  const toggleStudent = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const selectAllVisible = () => {
    setSelectedIds(filteredStudents.map((s) => s._id));
  };

  const clearSelection = () => setSelectedIds([]);

  const applyAmountToSelected = () => {
    const amt = parseFloat(globalAmount);
    if (!amt || amt <= 0) {
      Alert.alert('Invalid amount', 'Enter a positive amount first.');
      return;
    }
    if (selectedIds.length === 0) {
      Alert.alert('No students', 'Select at least one student.');
      return;
    }
    const next: Record<string, string> = { ...perStudentAmount };
    selectedIds.forEach((id) => {
      next[id] = globalAmount;
    });
    setPerStudentAmount(next);
  };

  const amountFor = (id: string): string => {
    if (perStudentAmount[id] !== undefined) return perStudentAmount[id];
    return globalAmount;
  };

  const submitPayments = async () => {
    if (selectedIds.length === 0) {
      Alert.alert('No students', 'Select at least one student.');
      return;
    }
    const paymentData: any[] = [];
    for (const id of selectedIds) {
      const s = students.find((x) => x._id === id);
      if (!s) continue;
      const raw = amountFor(id);
      const a = parseFloat(String(raw).replace(/,/g, ''));
      if (!a || a <= 0) {
        Alert.alert('Amount', `Enter a valid amount for every selected student (missing: ${s.lastname || id}).`);
        return;
      }
      paymentData.push({
        id,
        data: {
          canteen: {
            date: dateKey,
            amount: a,
            description: `Canteen fee payment for ${dateKey}`,
            status: 'Paid',
            addedBy: 'admin',
            timestamp: Date.now(),
            paymentMethod: 'cash',
          },
        },
      });
    }

    if (paymentData.length === 0) {
      Alert.alert('Error', 'No valid payment rows to submit.');
      return;
    }

    setLoading(true);
    setSuccessBanner(null);
    try {
      const schoolID = await getSchoolIdFromSession(admin.schoolID);
      if (!schoolID) {
        throw new Error('School not found. Please sign in again.');
      }

      const res = await axiosInstance.post(API_CONFIG.ENDPOINTS.STUDENTS.PAY_CANTEEN, {
        data: paymentData,
        schoolID,
        status: 'Active',
      });

      if (res.status === 200) {
        const n = paymentData.length;
        const summary = `Daily canteen: ${n} payment(s) recorded for ${dateKey}. Data updated.`;
        if (Platform.OS === 'android') {
          ToastAndroid.show(`Recorded ${n} canteen payment(s)`, ToastAndroid.LONG);
        }
        setSuccessBanner(summary);
        setTimeout(() => setSuccessBanner(null), 5000);

        setSelectedIds([]);
        setPerStudentAmount({});

        const result = await dispatch(fetchBulkData(schoolID) as any);
        if (fetchBulkData.fulfilled.match(result)) {
          // no-op: list refreshes from Redux
        } else {
          Alert.alert('Saved', 'Payment saved but refresh failed. Open dashboard and pull to refresh.');
        }
      }
    } catch (e: any) {
      const msg =
        e?.response?.data?.message ||
        e?.response?.data?.error ||
        e?.message ||
        'Failed to record canteen payments';
      Alert.alert('Payment failed', String(msg));
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-gray-50">
      <View className="px-4 py-4 border-b border-gray-200 bg-white">
        <View className="flex-row items-center mb-1">
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            className="mr-3 p-2 -ml-2"
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="arrow-back" size={28} color="#0ea5e9" />
          </TouchableOpacity>
          <View className="flex-1">
            <Text className="text-xl font-bold text-gray-900">Daily canteen (ledger)</Text>
            <Text className="text-xs text-gray-500 mt-0.5">
              Posts to <Text className="font-medium">student.canteen</Text> (not school-term finance)
            </Text>
          </View>
        </View>
      </View>

      {successBanner ? (
        <View className="bg-green-100 border-b border-green-200 px-4 py-2">
          <Text className="text-green-900 text-sm">{successBanner}</Text>
        </View>
      ) : null}

      <ScrollView className="flex-1" keyboardShouldPersistTaps="handled">
        <View className="px-4 py-4">
          <Card className="mb-4">
            <Text className="text-sm font-medium text-gray-700 mb-2">Payment date *</Text>
            <TouchableOpacity
              className="bg-gray-100 rounded-lg px-4 py-3 border border-gray-300"
              onPress={() => setShowDatePicker(true)}
            >
              <View className="flex-row items-center justify-between">
                <Text className="text-gray-900 font-medium">
                  {format(paymentDate, 'EEEE, MMMM d, yyyy')}
                </Text>
                <Ionicons name="calendar-outline" size={22} color="#6B7280" />
              </View>
            </TouchableOpacity>
            {showDatePicker && (
              <DateTimePicker
                value={paymentDate}
                mode="date"
                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                onChange={handlePaymentDateChange}
              />
            )}
          </Card>

          <Card className="mb-4">
            <Text className="text-sm font-medium text-gray-700 mb-2">Class</Text>
            <TouchableOpacity
              className="bg-gray-100 rounded-lg px-4 py-3 border border-gray-300"
              onPress={() => setShowClassPicker(true)}
            >
              <View className="flex-row items-center justify-between">
                <Text className="text-gray-900 font-medium">
                  {selectedClass === 'All' ? 'All classes' : selectedClass}
                </Text>
                <Ionicons name="chevron-down" size={20} color="#6B7280" />
              </View>
            </TouchableOpacity>
          </Card>

          <Card className="mb-4">
            <Text className="text-sm font-medium text-gray-700 mb-2">Search</Text>
            <View className="flex-row items-center bg-gray-100 rounded-lg px-3 py-2 border border-gray-300">
              <Ionicons name="search" size={20} color="#6B7280" />
              <TextInput
                className="flex-1 ml-2 text-gray-900 py-1"
                placeholder="Name or ID"
                value={search}
                onChangeText={setSearch}
                placeholderTextColor="#9CA3AF"
              />
            </View>
          </Card>

          <View className="flex-row flex-wrap -mx-2 mb-4">
            <View className="w-1/2 px-2 mb-2">
              <Card className="bg-white">
                <Text className="text-xs text-gray-500">Visible / Paid / Unpaid</Text>
                <Text className="text-lg font-bold text-gray-900">
                  {stats.total} / {stats.paid} / {stats.unpaid}
                </Text>
              </Card>
            </View>
            <View className="w-1/2 px-2 mb-2">
              <Card className="bg-white">
                <Text className="text-xs text-gray-500">Collected (this date)</Text>
                <Text className="text-lg font-bold text-green-700">
                  {getCurrencySymbol()} {stats.totalCollected.toFixed(2)}
                </Text>
              </Card>
            </View>
          </View>

          <Card className="mb-4">
            <View className="flex-row items-center justify-between mb-2">
              <Text className="text-sm font-medium text-gray-700">Amount (shared)</Text>
              <View className="flex-row">
                <TouchableOpacity onPress={selectAllVisible} className="mr-2">
                  <Text className="text-primary-600 text-sm">Select all</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={clearSelection}>
                  <Text className="text-gray-500 text-sm">Clear</Text>
                </TouchableOpacity>
              </View>
            </View>
            <View className="flex-row items-center bg-gray-100 rounded-lg px-3 py-2 border border-gray-300 mb-2">
              <Text className="text-gray-700 font-medium mr-1">{getCurrencySymbol()}</Text>
              <TextInput
                className="flex-1 text-gray-900"
                placeholder="0.00"
                value={globalAmount}
                onChangeText={setGlobalAmount}
                keyboardType="decimal-pad"
                placeholderTextColor="#9CA3AF"
              />
            </View>
            <Button title="Apply amount to selected" onPress={applyAmountToSelected} variant="outline" size="small" />
          </Card>

          <Text className="text-sm text-gray-600 mb-2">
            Tap rows to select. You can set per-student amount after applying, by editing (optional) — same amount
            uses the field above.
          </Text>

          {filteredStudents.map((s) => {
            const { paid, amount: paidAmt } = getCanteenLedgerStatusForDate(s, dateKey);
            const sel = selectedIds.includes(s._id);
            return (
              <View
                key={s._id}
                className={`mb-2 rounded-lg border p-3 ${sel ? 'border-primary-500 bg-primary-50' : 'border-gray-200 bg-white'}`}
              >
                <TouchableOpacity
                  onPress={() => toggleStudent(s._id)}
                  activeOpacity={0.7}
                >
                  <View className="flex-row items-start">
                    <Ionicons
                      name={sel ? 'checkbox' : 'square-outline'}
                      size={22}
                      color={sel ? '#0ea5e9' : '#9CA3AF'}
                      style={{ marginRight: 10, marginTop: 2 }}
                    />
                    <View className="flex-1">
                      <Text className="text-gray-900 font-medium">
                        {`${s.othernames || ''} ${s.lastname || ''}`.trim() || '—'}
                      </Text>
                      <Text className="text-gray-500 text-sm">
                        {s.class_ || '—'} · ID {s.ID || '—'}
                      </Text>
                      {paid ? (
                        <Text className="text-green-700 text-sm mt-1">
                          Paid {getCurrencySymbol()}
                          {paidAmt.toFixed(2)} for this date
                        </Text>
                      ) : (
                        <Text className="text-amber-700 text-sm mt-1">No payment for this date</Text>
                      )}
                    </View>
                  </View>
                </TouchableOpacity>
                {sel ? (
                  <TextInput
                    className="mt-2 bg-gray-100 rounded px-2 py-2 border border-gray-200 text-gray-900"
                    placeholder={`Amount (${getCurrencySymbol()})`}
                    value={amountFor(s._id)}
                    onChangeText={(t) => setPerStudentAmount((p) => ({ ...p, [s._id]: t }))}
                    keyboardType="decimal-pad"
                  />
                ) : null}
              </View>
            );
          })}

          {filteredStudents.length === 0 ? (
            <View className="items-center py-8">
              <Ionicons name="people-outline" size={40} color="#9CA3AF" />
              <Text className="text-gray-500 mt-2">No students in this filter</Text>
            </View>
          ) : null}

          <Button
            title={loading ? 'Submitting...' : 'Record canteen payments'}
            onPress={submitPayments}
            variant="primary"
            size="large"
            loading={loading}
            disabled={loading || selectedIds.length === 0}
            className="mt-4 mb-8"
          />
        </View>
      </ScrollView>

      <Modal visible={showClassPicker} transparent animationType="slide" onRequestClose={() => setShowClassPicker(false)}>
        <View className="flex-1 justify-end bg-black/50">
          <View className="bg-white rounded-t-3xl p-6 max-h-[70%]">
            <View className="flex-row items-center justify-between mb-4">
              <Text className="text-lg font-bold text-gray-900">Class</Text>
              <TouchableOpacity onPress={() => setShowClassPicker(false)}>
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>
            <ScrollView>
              {uniqueClasses.map((c) => (
                <TouchableOpacity
                  key={c}
                  className={`p-4 rounded-lg mb-2 ${selectedClass === c ? 'bg-primary-100' : 'bg-gray-50'}`}
                  onPress={() => {
                    setSelectedClass(c);
                    setShowClassPicker(false);
                  }}
                >
                  <Text className="text-gray-900 font-medium">{c === 'All' ? 'All classes' : c}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
