import React, { useState, useCallback, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Platform,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSelector, useDispatch } from 'react-redux';
import { fetchBulkData } from '../../redux/store';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { format, parseISO, startOfMonth, endOfMonth, isValid } from 'date-fns';
import DateTimePicker from '@react-native-community/datetimepicker';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import axiosInstance from '../../services/api';
import { API_CONFIG } from '../../utils/constants';
import { getSchoolDetailsObject } from '../../utils/schoolTerms';
import { getTeachersArray } from '../../utils/reduxSelectors';

type MainTab = 'checkin' | 'manual' | 'report';

type AttendanceRec = {
  date?: string;
  status?: string;
  checkInTime?: string;
  checkOutTime?: string;
  attendanceType?: string;
  checkInLocation?: { distanceFromSchool?: number };
  workingHours?: number;
};

function staffDisplayName(t: any): string {
  const a = [t?.lastname, t?.othernames].filter(Boolean).join(' ').trim();
  return a || t?.name || 'Staff';
}

function fmtTime(iso: string | Date | undefined | null): string {
  if (iso == null) return '—';
  try {
    const d = typeof iso === 'string' ? parseISO(iso) : new Date(iso);
    if (!isValid(d)) return '—';
    return format(d, 'HH:mm');
  } catch {
    return '—';
  }
}

function ymdToDate(ymd: string): Date {
  const [y, m, d] = ymd.split('-').map((x) => parseInt(x, 10));
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

/** Nicer message when the API returns distance + allowedRadius (outside school radius). */
function formatProximityApiError(e: any, fallback: string): string {
  const data = e?.response?.data;
  const base = data?.message || e?.message || fallback;
  const extra = data?.data;
  if (extra != null && typeof extra === 'object' && 'distance' in extra && 'allowedRadius' in extra) {
    return `${base}\n\n~${(extra as any).distance}m from the school point; allowed ${(extra as any).allowedRadius}m. Move on site or ask an admin to increase the radius.`;
  }
  return String(base);
}

export default function StaffAttendanceScreen({ navigation }: any) {
  const dispatch = useDispatch();
  const schooldetailsState = useSelector((state: any) => state.schooldetails);
  const admin = useSelector((state: any) => state.admin || {});

  const school = useMemo(() => getSchoolDetailsObject(schooldetailsState), [schooldetailsState]);
  const teachers = useSelector((state: any) => getTeachersArray(state));

  const schoolID = useMemo(
    () => String(school?.schoolID || admin.schoolID || '').trim(),
    [school, admin.schoolID]
  );
  const schoolName = (school as any)?.schoolname || (school as any)?.schoolName || 'School';

  const [mainTab, setMainTab] = useState<MainTab>('checkin');

  const [selectedDate, setSelectedDate] = useState(() => format(new Date(), 'yyyy-MM-dd'));
  const [showDatePicker, setShowDatePicker] = useState(false);

  const [locationLoading, setLocationLoading] = useState(true);
  const [hasSchoolLocation, setHasSchoolLocation] = useState(false);
  const [schoolLocationSnapshot, setSchoolLocationSnapshot] = useState<any>(null);

  const [addressInput, setAddressInput] = useState('Main campus');
  const [radiusInput, setRadiusInput] = useState('150');

  const [attLoading, setAttLoading] = useState(true);
  const [attData, setAttData] = useState<any>(null);
  /** When on Manual tab, today’s API row for GPS check-in / check-out (server uses “today” for GPS). */
  const [attDataToday, setAttDataToday] = useState<any>(null);
  const [repLoading, setRepLoading] = useState(false);
  const [repData, setRepData] = useState<any>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [actionId, setActionId] = useState<string | null>(null);

  const [repStart, setRepStart] = useState(() => format(startOfMonth(new Date()), 'yyyy-MM-dd'));
  const [repEnd, setRepEnd] = useState(() => format(endOfMonth(new Date()), 'yyyy-MM-dd'));
  const [showRepStart, setShowRepStart] = useState(false);
  const [showRepEnd, setShowRepEnd] = useState(false);
  /** Report: show all staff lines or only the selected staff. */
  const [repFilterStaffId, setRepFilterStaffId] = useState<'all' | string>('all');
  const activeTeachers = useMemo(() => {
    const list = Array.isArray(teachers) ? teachers : [];
    return list.filter((t: any) => !t.status || t.status === 'Active');
  }, [teachers]);

  const todayYmd = format(new Date(), 'yyyy-MM-dd');

  const byStaffFromApi = useMemo(() => {
    const list = attData?.data?.staffAttendance;
    if (!Array.isArray(list)) return new Map<string, any>();
    const m = new Map<string, any>();
    for (const row of list) {
      const sid = row.staffId?._id != null ? String(row.staffId._id) : String(row.staffId);
      m.set(sid, row);
    }
    return m;
  }, [attData]);

  const byStaffFromApiToday = useMemo(() => {
    const list = attDataToday?.data?.staffAttendance;
    if (!Array.isArray(list)) return new Map<string, any>();
    const m = new Map<string, any>();
    for (const row of list) {
      const sid = row.staffId?._id != null ? String(row.staffId._id) : String(row.staffId);
      m.set(sid, row);
    }
    return m;
  }, [attDataToday]);

  const rows = useMemo(() => {
    return activeTeachers.map((t: any) => {
      const id = String(t._id);
      const block = byStaffFromApi.get(id);
      const rec: AttendanceRec | undefined = Array.isArray(block?.attendanceRecords)
        ? block.attendanceRecords[0]
        : undefined;
      return { teacher: t, record: rec };
    });
  }, [activeTeachers, byStaffFromApi]);

  const loadSchoolLocation = useCallback(async () => {
    if (!schoolID) return;
    setLocationLoading(true);
    try {
      const res = await axiosInstance.get(API_CONFIG.ENDPOINTS.ATTENDANCE.schoolLocation(schoolID));
      if (res.data?.success && res.data?.data) {
        setHasSchoolLocation(true);
        setSchoolLocationSnapshot(res.data.data);
        setRadiusInput(String(res.data.data.attendanceSettings?.allowedRadius ?? 150));
        setAddressInput(res.data.data.location?.address || 'Main campus');
      } else {
        setHasSchoolLocation(false);
        setSchoolLocationSnapshot(null);
      }
    } catch (e: any) {
      if (e?.response?.status === 404) {
        setHasSchoolLocation(false);
        setSchoolLocationSnapshot(null);
      } else {
        console.warn('School location', e?.message);
        setHasSchoolLocation(false);
      }
    } finally {
      setLocationLoading(false);
    }
  }, [schoolID]);

  const loadAttendanceForDate = useCallback(
    async (dateStr: string) => {
      if (!schoolID) return;
      setAttLoading(true);
      try {
        const res = await axiosInstance.get(
          API_CONFIG.ENDPOINTS.ATTENDANCE.schoolStaffAttendance(schoolID),
          { params: { date: dateStr } }
        );
        if (res.data?.success) {
          setAttData(res.data);
        } else {
          setAttData(null);
        }
      } catch (e) {
        console.warn('Staff attendance', e);
        setAttData(null);
      } finally {
        setAttLoading(false);
      }
    },
    [schoolID]
  );

  /** Today’s attendance rows — used for GPS on Manual (GPS always uses server “today”, not the selected manual date). */
  const loadTodayAttendance = useCallback(async () => {
    if (!schoolID) return;
    const d = format(new Date(), 'yyyy-MM-dd');
    try {
      const res = await axiosInstance.get(
        API_CONFIG.ENDPOINTS.ATTENDANCE.schoolStaffAttendance(schoolID),
        { params: { date: d } }
      );
      if (res.data?.success) {
        setAttDataToday(res.data);
      } else {
        setAttDataToday(null);
      }
    } catch (e) {
      console.warn('Staff attendance (today)', e);
      setAttDataToday(null);
    }
  }, [schoolID]);

  const loadReport = useCallback(async () => {
    if (!schoolID) return;
    setRepLoading(true);
    try {
      const res = await axiosInstance.get(API_CONFIG.ENDPOINTS.ATTENDANCE.reports(schoolID), {
        params: {
          startDate: repStart,
          endDate: repEnd,
        },
      });
      if (res.data?.success) {
        setRepData(res.data.data);
      } else {
        setRepData(null);
      }
    } catch (e) {
      console.warn('Report', e);
      setRepData(null);
    } finally {
      setRepLoading(false);
    }
  }, [schoolID, repStart, repEnd]);

  const refreshAllReportData = useCallback(async () => {
    await loadReport();
    if (schoolID) {
      try {
        await dispatch(fetchBulkData(schoolID) as any);
      } catch (e) {
        console.warn('fetchBulkData', e);
      }
    }
  }, [loadReport, schoolID, dispatch]);

  useEffect(() => {
    loadSchoolLocation();
  }, [loadSchoolLocation]);

  useEffect(() => {
    if (mainTab === 'checkin') {
      setAttDataToday(null);
      const d = format(new Date(), 'yyyy-MM-dd');
      loadAttendanceForDate(d);
    } else if (mainTab === 'manual') {
      loadAttendanceForDate(selectedDate);
      loadTodayAttendance();
    } else {
      setAttDataToday(null);
    }
  }, [mainTab, selectedDate, schoolID, loadAttendanceForDate, loadTodayAttendance]);

  useEffect(() => {
    if (mainTab === 'report' && schoolID) {
      loadReport();
    }
  }, [mainTab, schoolID, repStart, repEnd, loadReport]);

  useEffect(() => {
    setRepFilterStaffId('all');
  }, [repStart, repEnd]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    if (mainTab === 'checkin') {
      await loadSchoolLocation();
      await loadAttendanceForDate(format(new Date(), 'yyyy-MM-dd'));
    } else if (mainTab === 'manual') {
      await loadAttendanceForDate(selectedDate);
      await loadTodayAttendance();
    } else {
      await refreshAllReportData();
    }
    setRefreshing(false);
  }, [
    mainTab,
    selectedDate,
    loadSchoolLocation,
    loadAttendanceForDate,
    loadTodayAttendance,
    refreshAllReportData,
  ]);

  const getPosition = async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      throw new Error('Location permission is required for GPS attendance.');
    }
    return Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Highest,
    });
  };

  const saveSchoolSite = async () => {
    if (!schoolID) {
      Alert.alert('Error', 'School ID missing.');
      return;
    }
    try {
      setActionId('loc');
      const pos = await getPosition();
      const allowedRadius = Math.min(1000, Math.max(10, parseInt(radiusInput, 10) || 150));
      await axiosInstance.post(API_CONFIG.ENDPOINTS.ATTENDANCE.SCHOOL_LOCATION_POST, {
        schoolID,
        schoolName,
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
        address: addressInput.trim() || 'School site',
        allowedRadius,
        createdBy: admin.name || 'admin',
      });
      setHasSchoolLocation(true);
      await loadSchoolLocation();
      Alert.alert('Saved', 'School location and check-in radius are stored.');
    } catch (e: any) {
      Alert.alert('Error', e?.response?.data?.message || e?.message || 'Could not save location');
    } finally {
      setActionId(null);
    }
  };

  const refreshAfterAction = async () => {
    if (mainTab === 'checkin') {
      await loadAttendanceForDate(format(new Date(), 'yyyy-MM-dd'));
    } else if (mainTab === 'manual') {
      await Promise.all([loadAttendanceForDate(selectedDate), loadTodayAttendance()]);
    } else {
      await loadAttendanceForDate(selectedDate);
    }
  };

  const checkInGps = async (staffId: string) => {
    if (!hasSchoolLocation) {
      Alert.alert('Set school location', 'Save the school GPS point and radius first.');
      return;
    }
    if (!schoolID) return;
    try {
      setActionId(staffId);
      const pos = await getPosition();
      const res = await axiosInstance.post(API_CONFIG.ENDPOINTS.ATTENDANCE.CHECKIN_GPS, {
        staffId,
        schoolID,
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
        accuracy: pos.coords.accuracy,
        timestamp: new Date().toISOString(),
      });
      if (res.data?.success) {
        const d = res.data.data;
        Alert.alert('Checked in', `${d?.status || 'Present'} · ~${d?.distance ?? '?'}m from school`);
        await refreshAfterAction();
      } else {
        throw new Error(res.data?.message || 'Check-in failed');
      }
    } catch (e: any) {
      Alert.alert('Check-in', formatProximityApiError(e, 'Check-in failed'));
    } finally {
      setActionId(null);
    }
  };

  const checkOutGps = async (staffId: string) => {
    if (!hasSchoolLocation) {
      Alert.alert('Set school location', 'Save the school GPS point and radius on this tab first.');
      return;
    }
    if (!schoolID) return;
    try {
      setActionId(staffId);
      const pos = await getPosition();
      const res = await axiosInstance.post(API_CONFIG.ENDPOINTS.ATTENDANCE.CHECKOUT_GPS, {
        staffId,
        schoolID,
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
        accuracy: pos.coords.accuracy,
        timestamp: new Date().toISOString(),
      });
      if (res.data?.success) {
        Alert.alert('Checked out', `Working hours: ${(res.data.data?.workingHours ?? 0).toFixed(2)}h`);
        await refreshAfterAction();
      } else {
        throw new Error(res.data?.message || 'Check-out failed');
      }
    } catch (e: any) {
      Alert.alert('Check-out', formatProximityApiError(e, 'Check-out failed'));
    } finally {
      setActionId(null);
    }
  };

  const testSchoolProximity = async () => {
    if (!schoolID) {
      Alert.alert('Error', 'School ID missing.');
      return;
    }
    if (!hasSchoolLocation) {
      Alert.alert('School site not saved', 'Save the school location below first, then test again.');
      return;
    }
    try {
      setActionId('prox');
      const pos = await getPosition();
      const res = await axiosInstance.post(API_CONFIG.ENDPOINTS.ATTENDANCE.VALIDATE_LOCATION, {
        schoolID,
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
      });
      if (res.data?.success && res.data?.data) {
        const d = res.data.data;
        const ok = d.isValid === true;
        Alert.alert(
          ok ? 'Within range' : 'Outside range',
          ok
            ? `~${d.distance}m from the saved school point (allow ${d.allowedRadius}m). GPS check-in and check-out can be used.`
            : `~${d.distance}m from the school point; allowed ${d.allowedRadius}m. Move closer to the school or ask an admin to increase the radius.`
        );
      } else {
        throw new Error(res.data?.message || 'Validation failed');
      }
    } catch (e: any) {
      Alert.alert('Test position', e?.response?.data?.message || e?.message || 'Could not test location');
    } finally {
      setActionId(null);
    }
  };

  const markManual = async (staffId: string, status: 'Present' | 'Absent' | 'Late' | 'Half Day' | 'On Leave') => {
    if (!schoolID) return;
    const now = new Date().toISOString();
    try {
      setActionId(staffId);
      await axiosInstance.post(API_CONFIG.ENDPOINTS.ATTENDANCE.MARK_MANUAL, {
        schoolID,
        staffId,
        date: selectedDate,
        status,
        checkInTime: now,
        remarks: `Manual: ${status} on ${selectedDate} (app)`,
        markedBy: admin.name || admin.lastname || 'admin',
      });
      const name = activeTeachers.find((t: any) => String(t._id) === staffId);
      Alert.alert('Saved', staffDisplayName(name || {}));
      await loadAttendanceForDate(selectedDate);
      if (format(new Date(), 'yyyy-MM-dd') === selectedDate) {
        await loadTodayAttendance();
      }
    } catch (e: any) {
      const msg = e?.response?.data?.message || e?.message || 'Failed to save';
      Alert.alert('Error', String(msg));
    } finally {
      setActionId(null);
    }
  };

  /** Records check-out on the **selected manual date** via `mark-manual` (persists `checkOutTime` on the server). */
  const markManualCheckOut = async (staffId: string, record: AttendanceRec | undefined) => {
    if (!schoolID) return;
    if (!record?.checkInTime || record?.checkOutTime) return;
    const now = new Date().toISOString();
    const status =
      (record.status as 'Present' | 'Absent' | 'Late' | 'Half Day' | 'On Leave' | undefined) || 'Present';
    const checkInIso =
      typeof record.checkInTime === 'string'
        ? record.checkInTime
        : new Date(record.checkInTime as Date).toISOString();
    try {
      setActionId(staffId);
      await axiosInstance.post(API_CONFIG.ENDPOINTS.ATTENDANCE.MARK_MANUAL, {
        schoolID,
        staffId,
        date: selectedDate,
        status,
        checkInTime: checkInIso,
        checkOutTime: now,
        remarks: `Manual check-out on ${selectedDate} (app)`,
        markedBy: admin.name || admin.lastname || 'admin',
      });
      const name = activeTeachers.find((t: any) => String(t._id) === staffId);
      Alert.alert('Saved', `Check out recorded for ${staffDisplayName(name || {})}`);
      await loadAttendanceForDate(selectedDate);
      if (format(new Date(), 'yyyy-MM-dd') === selectedDate) {
        await loadTodayAttendance();
      }
    } catch (e: any) {
      const msg = e?.response?.data?.message || e?.message || 'Failed to save check-out';
      Alert.alert('Error', String(msg));
    } finally {
      setActionId(null);
    }
  };

  const dateValue = useMemo(() => ymdToDate(selectedDate), [selectedDate]);
  const repStartVal = useMemo(() => ymdToDate(repStart), [repStart]);
  const repEndVal = useMemo(() => ymdToDate(repEnd), [repEnd]);

  const reportPeriodLabel = useMemo(() => {
    const dr = repData?.dateRange;
    if (dr?.start && dr?.end) {
      try {
        const a = new Date(dr.start);
        const b = new Date(dr.end);
        if (isValid(a) && isValid(b)) {
          return `${format(a, 'd MMM yyyy')} – ${format(b, 'd MMM yyyy')}`;
        }
      } catch {
        /* ignore */
      }
    }
    return `${repStart} → ${repEnd}`;
  }, [repData, repStart, repEnd]);

  const staffBreakdownSorted = useMemo(() => {
    const arr = repData?.staffBreakdown;
    if (!Array.isArray(arr)) return [];
    return [...arr].sort((a, b) =>
      String(a.staff?.name || '').localeCompare(String(b.staff?.name || ''))
    );
  }, [repData]);

  const reportLinesFiltered = useMemo(() => {
    const list = repData?.attendanceRecords;
    if (!Array.isArray(list)) return [];
    if (repFilterStaffId === 'all') return list;
    return list.filter((row: any) => String(row.staffId?._id ?? '') === repFilterStaffId);
  }, [repData, repFilterStaffId]);

  const reportSelectedStaffName = useMemo(() => {
    if (repFilterStaffId === 'all') return null;
    const b = staffBreakdownSorted.find((s: any) => String(s.staff?._id) === repFilterStaffId);
    return b?.staff?.name || 'Staff';
  }, [repFilterStaffId, staffBreakdownSorted]);

  const handleDateChange = (event: any, d?: Date) => {
    setShowDatePicker(Platform.OS === 'ios');
    if (d) setSelectedDate(format(d, 'yyyy-MM-dd'));
  };

  if (!schoolID) {
    return (
      <SafeAreaView className="flex-1 bg-gray-50">
        <View className="px-4 py-4 flex-row items-center border-b border-gray-200 bg-white">
          <TouchableOpacity onPress={() => navigation.goBack()} className="mr-3 p-1">
            <Ionicons name="arrow-back" size={28} color="#0ea5e9" />
          </TouchableOpacity>
          <Text className="text-xl font-bold">Staff attendance</Text>
        </View>
        <View className="p-4">
          <Text className="text-gray-600">Open the dashboard after login so your school is loaded.</Text>
        </View>
      </SafeAreaView>
    );
  }

  const summary = repData?.summary;

  return (
    <SafeAreaView className="flex-1 bg-gray-50">
      <View className="px-4 py-3 border-b border-gray-200 bg-white flex-row items-center">
        <TouchableOpacity onPress={() => navigation.goBack()} className="mr-3 p-1">
          <Ionicons name="arrow-back" size={28} color="#0ea5e9" />
        </TouchableOpacity>
        <View className="flex-1">
          <Text className="text-xl font-bold text-gray-900">Staff attendance</Text>
          <Text className="text-xs text-gray-500">Check in/out, manual marks, reports</Text>
        </View>
      </View>

      <View className="flex-row px-2 py-2 bg-white border-b border-gray-200">
        {(
          [
            { id: 'checkin' as const, label: 'Check in / out' },
            { id: 'manual' as const, label: 'Manual' },
            { id: 'report' as const, label: 'Report' },
          ] as const
        ).map((t) => (
          <TouchableOpacity
            key={t.id}
            onPress={() => setMainTab(t.id)}
            className={`flex-1 py-2.5 rounded-lg mx-0.5 items-center ${
              mainTab === t.id ? 'bg-sky-600' : 'bg-gray-100'
            }`}
          >
            <Text
              className={`text-xs font-semibold text-center ${mainTab === t.id ? 'text-white' : 'text-gray-700'}`}
              numberOfLines={1}
            >
              {t.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView
        className="flex-1"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        keyboardShouldPersistTaps="handled"
      >
        <View className="px-4 py-4">
          {mainTab === 'checkin' && (
            <>
              <Card className="mb-4">
                <Text className="text-sm text-gray-700">
                  <Text className="font-semibold">Today: </Text>
                  {todayYmd} — GPS check-in and check-out count for this calendar day. The server must be able to
                  see you within the allowed radius of the school point you save below (check-in and check-out use the
                  same rule).
                </Text>
              </Card>

              <Card className="mb-4">
                <Text className="text-lg font-semibold text-gray-900 mb-1">School site (proximity)</Text>
                <Text className="text-xs text-gray-600 mb-3">
                  Save where the school is on the map, then set how many meters around that point count as “on site.”
                  Stand in the school yard (or main gate) and tap Save, then use “Test this device” before marking staff.
                </Text>
                {locationLoading ? (
                  <ActivityIndicator color="#0ea5e9" />
                ) : hasSchoolLocation && schoolLocationSnapshot ? (
                  <View>
                    <Text className="text-sm text-gray-800 mb-1">
                      Allowed radius: {schoolLocationSnapshot.attendanceSettings?.allowedRadius ?? '—'}m
                    </Text>
                    <Text className="text-xs text-gray-500" numberOfLines={2}>
                      {schoolLocationSnapshot.location?.address}
                    </Text>
                  </View>
                ) : (
                  <Text className="text-amber-800 text-sm mb-2">No school point saved yet — use Save school location (GPS) below while on site.</Text>
                )}
                <Text className="text-sm font-medium text-gray-700 mt-2">Address label</Text>
                <TextInput
                  className="bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-gray-900 mt-1"
                  value={addressInput}
                  onChangeText={setAddressInput}
                />
                <Text className="text-sm font-medium text-gray-700 mt-2">Allowed radius (m), 10–1000</Text>
                <TextInput
                  className="bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-gray-900 mt-1"
                  value={radiusInput}
                  onChangeText={setRadiusInput}
                  keyboardType="number-pad"
                />
                <View className="mt-3">
                  <View className="mb-2">
                    <Button
                      title={actionId === 'loc' ? 'Saving…' : 'Save school location (GPS)'}
                      onPress={saveSchoolSite}
                      disabled={actionId === 'loc' || actionId === 'prox'}
                      loading={actionId === 'loc'}
                    />
                  </View>
                  <Button
                    title={actionId === 'prox' ? 'Getting location…' : 'Test this device vs school'}
                    onPress={testSchoolProximity}
                    variant="outline"
                    disabled={actionId === 'loc' || actionId === 'prox'}
                    loading={actionId === 'prox'}
                  />
                </View>
              </Card>

              {attLoading && !attData ? (
                <ActivityIndicator color="#0ea5e9" style={{ marginVertical: 20 }} />
              ) : null}

              <Text className="text-lg font-semibold text-gray-900 mb-2">Active staff (today)</Text>
              {rows.length === 0 ? (
                <Text className="text-gray-500 text-sm">No active teachers. Refresh the dashboard.</Text>
              ) : (
                rows.map(({ teacher: t, record }) => {
                  const id = String(t._id);
                  const busy = actionId === id;
                  const hasIn = !!record?.checkInTime;
                  const hasOut = !!record?.checkOutTime;
                  const canGpsIn = hasSchoolLocation && !hasIn;
                  const canGpsOut = hasSchoolLocation && hasIn && !hasOut;
                  return (
                    <Card key={id} className="mb-3">
                      <View className="flex-row justify-between items-start">
                        <View className="flex-1 pr-2">
                          <Text className="text-base font-semibold text-gray-900">{staffDisplayName(t)}</Text>
                          {t.position ? <Text className="text-xs text-gray-500">{t.position}</Text> : null}
                        </View>
                        <View className="bg-slate-100 px-2 py-1 rounded">
                          <Text className="text-xs font-medium text-slate-800">{record?.status || '—'}</Text>
                        </View>
                      </View>
                      <View className="mt-2 flex-row justify-between">
                        <Text className="text-sm text-gray-800">
                          In: <Text className="font-medium">{fmtTime(record?.checkInTime)}</Text>
                        </Text>
                        <Text className="text-sm text-gray-800">
                          Out: <Text className="font-medium">{fmtTime(record?.checkOutTime)}</Text>
                        </Text>
                      </View>
                      {record?.checkInLocation?.distanceFromSchool != null ? (
                        <Text className="text-xs text-gray-500 mt-1">
                          Check-in distance: {record.checkInLocation.distanceFromSchool}m
                        </Text>
                      ) : null}

                      <View className="flex-row flex-wrap mt-3">
                        <TouchableOpacity
                          disabled={busy || !canGpsIn}
                          onPress={() => checkInGps(id)}
                          className={`px-3 py-2 rounded-lg mr-2 mb-2 ${canGpsIn && !busy ? 'bg-sky-600' : 'bg-gray-300'}`}
                        >
                          <Text className="text-white text-sm font-medium">Check in (GPS)</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          disabled={busy || !canGpsOut}
                          onPress={() => checkOutGps(id)}
                          className={`px-3 py-2 rounded-lg mb-2 ${canGpsOut && !busy ? 'bg-slate-700' : 'bg-gray-300'}`}
                        >
                          <Text className="text-white text-sm font-medium">Check out (GPS)</Text>
                        </TouchableOpacity>
                      </View>
                    </Card>
                  );
                })
              )}
            </>
          )}

          {mainTab === 'manual' && (
            <>
              <Card className="mb-4">
                <Text className="text-sm font-medium text-gray-700 mb-2">Date for manual marks</Text>
                <TouchableOpacity
                  onPress={() => setShowDatePicker(true)}
                  className="bg-gray-100 border border-gray-200 rounded-lg px-3 py-2"
                >
                  <Text className="text-gray-900 font-medium">{selectedDate}</Text>
                </TouchableOpacity>
                {showDatePicker && (
                  <DateTimePicker
                    value={dateValue}
                    mode="date"
                    display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                    onChange={handleDateChange}
                  />
                )}
                {Platform.OS === 'ios' && showDatePicker && (
                  <TouchableOpacity onPress={() => setShowDatePicker(false)} className="mt-2 self-end">
                    <Text className="text-sky-600 font-medium">Done</Text>
                  </TouchableOpacity>
                )}
              </Card>

              <Card className="mb-4">
                <Text className="text-sm text-gray-700">
                  <Text className="font-semibold">Today (GPS): </Text>
                  {todayYmd} — check-in and check-out use the current day. Set the school location on the{' '}
                  <Text className="font-semibold">Check in / out</Text> tab if GPS is disabled.
                </Text>
              </Card>

              {attLoading && !attData ? (
                <ActivityIndicator color="#0ea5e9" style={{ marginVertical: 20 }} />
              ) : null}

              <Text className="text-base font-semibold text-gray-800 mb-2">Mark for {selectedDate}</Text>
              {rows.map(({ teacher: t, record }) => {
                const id = String(t._id);
                const busy = actionId === id;
                const blockToday = byStaffFromApiToday.get(id);
                const recToday: AttendanceRec | undefined = Array.isArray(blockToday?.attendanceRecords)
                  ? blockToday?.attendanceRecords[0]
                  : undefined;
                const hasInToday = !!recToday?.checkInTime;
                const hasOutToday = !!recToday?.checkOutTime;
                const canGpsCheckIn = hasSchoolLocation && !hasInToday;
                const canGpsCheckOut = hasSchoolLocation && hasInToday && !hasOutToday;
                const canManualCheckOut = !!record?.checkInTime && !record?.checkOutTime;
                return (
                  <Card key={id} className="mb-3">
                    <Text className="text-base font-semibold text-gray-900 mb-1">{staffDisplayName(t)}</Text>
                    {t.position ? <Text className="text-xs text-gray-500 mb-2">{t.position}</Text> : null}

                    <Text className="text-xs font-semibold text-gray-700 mb-1">Today (GPS)</Text>
                    <View className="bg-sky-50 border border-sky-100 rounded p-2 mb-2">
                      <View className="flex-row justify-between">
                        <Text className="text-xs text-gray-800">
                          In: <Text className="font-medium">{fmtTime(recToday?.checkInTime)}</Text>
                        </Text>
                        <Text className="text-xs text-gray-800">
                          Out: <Text className="font-medium">{fmtTime(recToday?.checkOutTime)}</Text>
                        </Text>
                      </View>
                      <View className="flex-row flex-wrap mt-2">
                        <TouchableOpacity
                          disabled={busy || !canGpsCheckIn}
                          onPress={() => checkInGps(id)}
                          className={`px-2.5 py-1.5 rounded-lg mr-2 mb-1 ${canGpsCheckIn && !busy ? 'bg-sky-600' : 'bg-gray-300'}`}
                        >
                          <Text className="text-white text-xs font-medium">Check in (GPS)</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          disabled={busy || !canGpsCheckOut}
                          onPress={() => checkOutGps(id)}
                          className={`px-2.5 py-1.5 rounded-lg mb-1 ${canGpsCheckOut && !busy ? 'bg-slate-700' : 'bg-gray-300'}`}
                        >
                          <Text className="text-white text-xs font-medium">Check out (GPS)</Text>
                        </TouchableOpacity>
                      </View>
                    </View>

                    <Text className="text-xs font-semibold text-gray-700 mb-1">Manual (selected date)</Text>
                    <View className="bg-gray-50 rounded p-2 mb-2">
                      <Text className="text-xs text-gray-600">
                        Current: {record?.status || '—'} · In {fmtTime(record?.checkInTime)} · Out{' '}
                        {fmtTime(record?.checkOutTime)}
                      </Text>
                    </View>
                    <View className="flex-row flex-wrap">
                      <TouchableOpacity
                        disabled={busy}
                        onPress={() => markManual(id, 'Present')}
                        className="border border-gray-300 px-2 py-1.5 rounded-md bg-white mr-2 mb-2"
                      >
                        <Text className="text-gray-800 text-xs">Check in</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        disabled={busy || !canManualCheckOut}
                        onPress={() => markManualCheckOut(id, record)}
                        className={`border border-gray-300 px-2 py-1.5 rounded-md mr-2 mb-2 ${
                          canManualCheckOut && !busy ? 'bg-slate-700' : 'bg-gray-200'
                        }`}
                      >
                        <Text
                          className={`text-xs font-medium ${canManualCheckOut && !busy ? 'text-white' : 'text-gray-500'}`}
                        >
                          Check out
                        </Text>
                      </TouchableOpacity>
                      {(
                        [
                          { status: 'Absent' as const, label: 'Absent' },
                          { status: 'On Leave' as const, label: 'On Leave' },
                          { status: 'Half Day' as const, label: 'Half Day' },
                        ] as const
                      ).map(({ status, label }) => (
                        <TouchableOpacity
                          key={status}
                          disabled={busy}
                          onPress={() => markManual(id, status)}
                          className="border border-gray-300 px-2 py-1.5 rounded-md bg-white mr-2 mb-2"
                        >
                          <Text className="text-gray-800 text-xs">{label}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </Card>
                );
              })}
            </>
          )}

          {mainTab === 'report' && (
            <>
              <Card className="mb-4">
                <Text className="text-base font-semibold text-gray-900 mb-2">Date range</Text>
                <View className="flex-row items-center justify-between mb-2">
                  <Text className="text-sm text-gray-600">From</Text>
                  <TouchableOpacity
                    onPress={() => {
                      setShowRepEnd(false);
                      setShowRepStart(true);
                    }}
                    className="bg-gray-100 px-3 py-2 rounded-lg"
                  >
                    <Text className="text-gray-900">{repStart}</Text>
                  </TouchableOpacity>
                </View>
                {showRepStart && (
                  <DateTimePicker
                    value={repStartVal}
                    mode="date"
                    display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                    onChange={(_e, d) => {
                      if (Platform.OS === 'android') setShowRepStart(false);
                      if (d) setRepStart(format(d, 'yyyy-MM-dd'));
                    }}
                  />
                )}
                {Platform.OS === 'ios' && showRepStart && (
                  <TouchableOpacity onPress={() => setShowRepStart(false)} className="mt-1 self-end">
                    <Text className="text-sky-600">Done</Text>
                  </TouchableOpacity>
                )}
                <View className="flex-row items-center justify-between mb-2">
                  <Text className="text-sm text-gray-600">To</Text>
                  <TouchableOpacity
                    onPress={() => {
                      setShowRepStart(false);
                      setShowRepEnd(true);
                    }}
                    className="bg-gray-100 px-3 py-2 rounded-lg"
                  >
                    <Text className="text-gray-900">{repEnd}</Text>
                  </TouchableOpacity>
                </View>
                {showRepEnd && (
                  <DateTimePicker
                    value={repEndVal}
                    mode="date"
                    display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                    onChange={(_e, d) => {
                      if (Platform.OS === 'android') setShowRepEnd(false);
                      if (d) setRepEnd(format(d, 'yyyy-MM-dd'));
                    }}
                  />
                )}
                {Platform.OS === 'ios' && showRepEnd && (
                  <TouchableOpacity onPress={() => setShowRepEnd(false)} className="mt-1 self-end">
                    <Text className="text-sky-600">Done</Text>
                  </TouchableOpacity>
                )}
                <Button
                  title={repLoading ? 'Loading…' : 'Refresh data'}
                  onPress={refreshAllReportData}
                  disabled={repLoading}
                  loading={repLoading}
                />
                <Text className="text-xs text-gray-500 mt-2">
                  Refreshes the staff report from the server and reloads dashboard data.
                </Text>
              </Card>

              {repLoading && !repData ? (
                <ActivityIndicator color="#0ea5e9" style={{ marginVertical: 20 }} />
              ) : null}

              <Card className="mb-4">
                <Text className="text-lg font-semibold text-gray-900 mb-1">Period overview</Text>
                <Text className="text-sm text-gray-700 mb-2">{reportPeriodLabel}</Text>
                {summary ? (
                  <View className="flex-row flex-wrap">
                    {[
                      ['Total records', String(summary.totalRecords ?? 0)],
                      ['Presents (all staff)', String(summary.present ?? 0)],
                      ['Absents (all staff)', String(summary.absent ?? 0)],
                      ['Late', String(summary.late ?? 0)],
                      ['On leave', String(summary.onLeave ?? 0)],
                      ['Total hours', (summary.totalWorkingHours ?? 0).toFixed(1)],
                    ].map(([k, v]) => (
                      <View key={k} className="mb-2 mr-4" style={{ minWidth: '45%' }}>
                        <Text className="text-xs text-gray-500">{k}</Text>
                        <Text className="text-base font-semibold text-gray-900">{v}</Text>
                      </View>
                    ))}
                  </View>
                ) : !repLoading ? (
                  <Text className="text-sm text-gray-500">Set a date range and refresh to load the overview.</Text>
                ) : null}
                <Text className="text-xs text-gray-500 mt-2">
                  Counts are for every attendance line in the selected range (one line per staff per day with a
                  mark).
                </Text>
              </Card>

              {staffBreakdownSorted.length > 0 ? (
                <Card className="mb-4">
                  <Text className="text-lg font-semibold text-gray-900 mb-1">By staff</Text>
                  <Text className="text-xs text-gray-500 mb-3">
                    Presents and absents for each person in this period. Tap a name to see only their lines below, or
                    All staff.
                  </Text>
                  <View className="flex-row flex-wrap mb-3">
                    <TouchableOpacity
                      onPress={() => setRepFilterStaffId('all')}
                      className={`px-3 py-1.5 rounded-full mr-2 mb-2 ${
                        repFilterStaffId === 'all' ? 'bg-sky-600' : 'bg-gray-200'
                      }`}
                    >
                      <Text
                        className={`text-xs font-semibold ${repFilterStaffId === 'all' ? 'text-white' : 'text-gray-700'}`}
                      >
                        All staff
                      </Text>
                    </TouchableOpacity>
                  </View>
                  {staffBreakdownSorted.map((row: any) => {
                    const id = String(row.staff?._id ?? '');
                    if (!id) return null;
                    const sel = repFilterStaffId === id;
                    return (
                      <TouchableOpacity
                        key={id}
                        onPress={() => setRepFilterStaffId(id)}
                        activeOpacity={0.7}
                        className={`mb-2 p-3 rounded-lg border ${
                          sel ? 'border-sky-500 bg-sky-50' : 'border-gray-200 bg-gray-50'
                        }`}
                      >
                        <View className="flex-row items-start justify-between">
                          <Text className="text-base font-semibold text-gray-900 flex-1 pr-2">
                            {row.staff?.name || 'Staff'}
                          </Text>
                          {sel ? <Ionicons name="checkmark-circle" size={20} color="#0284c7" /> : null}
                        </View>
                        {row.staff?.position ? (
                          <Text className="text-xs text-gray-500 mt-0.5">{row.staff.position}</Text>
                        ) : null}
                        <View className="flex-row flex-wrap mt-2">
                          <Text className="text-xs text-gray-700 mr-3 mb-1">
                            <Text className="font-semibold text-green-800">Present </Text>
                            {row.present ?? 0}
                          </Text>
                          <Text className="text-xs text-gray-700 mr-3 mb-1">
                            <Text className="font-semibold text-red-800">Absent </Text>
                            {row.absent ?? 0}
                          </Text>
                          <Text className="text-xs text-gray-600 mr-3 mb-1">
                            Late {row.late ?? 0}
                          </Text>
                          <Text className="text-xs text-gray-600 mr-3 mb-1">
                            On leave {row.onLeave ?? 0}
                          </Text>
                        </View>
                        <View className="flex-row flex-wrap mt-1">
                          <Text className="text-xs text-gray-500">
                            Days with marks: {row.totalDays ?? 0} · Total hrs:{' '}
                            {(row.totalWorkingHours ?? 0).toFixed(1)} · Avg hrs/day:{' '}
                            {(row.averageWorkingHours ?? 0).toFixed(2)}
                          </Text>
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </Card>
              ) : !repLoading && repData && Array.isArray(repData.attendanceRecords) && repData.attendanceRecords.length === 0 ? (
                <Card className="mb-4">
                  <Text className="text-sm text-gray-600">No per-staff breakdown yet — no attendance in this range.</Text>
                </Card>
              ) : null}

              <Text className="text-lg font-semibold text-gray-900 mb-1">
                Staff attendance lines
                {repFilterStaffId !== 'all' && reportSelectedStaffName ? (
                  <Text className="text-base font-medium text-sky-700">
                    {' '}
                    — {reportSelectedStaffName}
                  </Text>
                ) : null}
              </Text>
              <Text className="text-xs text-gray-500 mb-2">
                {repFilterStaffId === 'all'
                  ? 'All staff, newest dates first.'
                  : `Only ${reportSelectedStaffName ?? 'this staff'}. Tap “All staff” above to show everyone.`}
              </Text>
              {reportLinesFiltered.length > 0 ? (
                reportLinesFiltered.map((row: any, idx: number) => {
                  const name = row.staffId?.name || 'Staff';
                  return (
                    <Card key={`${row.date}-${row.staffId?._id}-${idx}`} className="mb-2">
                      <Text className="text-sm font-semibold text-gray-900">{row.date}</Text>
                      <Text className="text-base text-gray-800">{name}</Text>
                      <View className="mt-1">
                        <Text className="text-xs text-gray-600">Status: {row.status}</Text>
                        <Text className="text-xs text-gray-600">Type: {row.attendanceType || '—'}</Text>
                        <Text className="text-xs text-gray-600 mt-1">In: {fmtTime(row.checkInTime)}</Text>
                        <Text className="text-xs text-gray-600">Out: {fmtTime(row.checkOutTime)}</Text>
                        {row.workingHours != null ? (
                          <Text className="text-xs text-gray-600 w-full mt-1">
                            Hours: {Number(row.workingHours).toFixed(2)}h
                          </Text>
                        ) : null}
                      </View>
                    </Card>
                  );
                })
              ) : !repLoading && repData ? (
                <Text className="text-gray-500 text-sm">
                  {repFilterStaffId !== 'all'
                    ? 'No lines for this staff in the selected range.'
                    : 'No staff records in this range.'}
                </Text>
              ) : null}
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
