import React, { useState, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  Modal,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSelector } from 'react-redux';
import { Ionicons } from '@expo/vector-icons';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import { API_CONFIG } from '../../utils/constants';
import { getSchoolDetailsObject } from '../../utils/schoolTerms';
import { getStudentsArray } from '../../utils/reduxSelectors';

type SmsScope = 'school' | 'class';

/**
 * Matches shared admin: `src/announcement.js` (whole school) and `src/tableclass.js` (one class)
 * — POST multipart fields to /api/students/bulksms/ and /api/students/classbulksms/.
 */
export default function BulkSmsScreen({ navigation }: any) {
  const schooldetailsState = useSelector((state: any) => state.schooldetails);
  const students = useSelector((state: any) => getStudentsArray(state));
  const admin = useSelector((state: any) => state.admin || {});

  const school = useMemo(() => getSchoolDetailsObject(schooldetailsState), [schooldetailsState]);

  const [message, setMessage] = useState('');
  const [scope, setScope] = useState<SmsScope>('school');
  const [selectedClass, setSelectedClass] = useState('');
  const [loading, setLoading] = useState(false);
  const [showScopePicker, setShowScopePicker] = useState(false);
  const [showClassPicker, setShowClassPicker] = useState(false);

  const classNames = useMemo(() => {
    const s = new Set<string>();
    students.forEach((st: { class_?: string }) => {
      if (st.class_) s.add(String(st.class_));
    });
    return Array.from(s).sort();
  }, [students]);

  useEffect(() => {
    if (scope === 'class' && !selectedClass && classNames.length) {
      setSelectedClass(classNames[0]);
    }
  }, [scope, selectedClass, classNames]);

  const buildFormDataSchool = (msg: string) => {
    const fd = new FormData();
    fd.append('schoolID', String(school?.schoolID || ''));
    fd.append('smsname', String(school?.smsname || ''));
    fd.append('schoolname', String(school?.schoolname || ''));
    fd.append('image', String(school?.image || ''));
    fd.append('smsID', String(school?.smsID || ''));
    fd.append('message', msg);
    return fd;
  };

  const buildFormDataClass = (msg: string) => {
    const fd = new FormData();
    fd.append('schoolID', String(school?.schoolID || admin.schoolID || ''));
    fd.append('class_', selectedClass);
    fd.append('smsID', String(school?.smsID || ''));
    fd.append('sender', String(school?.schoolname || ''));
    fd.append('image', String(school?.image || ''));
    fd.append('smsname', String(school?.smsname || ''));
    fd.append('message', msg);
    return fd;
  };

  const postMultipart = async (path: string, body: FormData) => {
    const token = admin.token || admin.accessToken;
    const headers: Record<string, string> = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(`${API_CONFIG.BASE_URL}${path}`, {
      method: 'POST',
      headers,
      body: body,
    });
    const text = await res.text();
    let data: any = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = text;
    }
    return { ok: res.ok, status: res.status, data };
  };

  const handleSend = async () => {
    const msg = message.trim();
    if (!msg) {
      Alert.alert('Error', 'Please enter a message');
      return;
    }
    if (!school?.schoolID && !admin.schoolID) {
      Alert.alert('Error', 'School details not found. Open the dashboard to refresh data.');
      return;
    }
    if (!school?.smsID) {
      Alert.alert('SMS not configured', 'This school has no SMS key (smsID). Add it in school settings, then try again.');
      return;
    }
    if (scope === 'class') {
      if (!selectedClass) {
        Alert.alert('Error', 'Select a class, or send to the whole school instead.');
        return;
      }
      if (!classNames.includes(selectedClass)) {
        Alert.alert('Error', 'That class is not in the current student list. Refresh and try again.');
        return;
      }
    }

    setLoading(true);
    try {
      const isClass = scope === 'class';
      const fd = isClass ? buildFormDataClass(msg) : buildFormDataSchool(msg);
      const path = isClass
        ? API_CONFIG.ENDPOINTS.COMMUNICATION.CLASS_BULK_SMS
        : API_CONFIG.ENDPOINTS.COMMUNICATION.BULK_SMS;

      const { ok, status, data } = await postMultipart(path, fd);

      if (status === 204 || !ok) {
        throw new Error(typeof data === 'string' ? data : 'Failed to send bulk SMS');
      }

      const unsent = Array.isArray(data) ? data : [];
      if (unsent.length > 0) {
        Alert.alert(
          'Bulk SMS sent with issues',
          `${unsent.length} guardian(s) could not be reached (missing or failed numbers). If SMS is configured, staff still receive a short heads-up text. Check the web app for similar "unsent" lists.`,
          [
            {
              text: 'OK',
              onPress: () => {
                setMessage('');
                navigation.goBack();
              },
            },
          ]
        );
      } else {
        Alert.alert(
          'Success',
          'Bulk SMS was submitted to guardians (mnotify). When SMS is configured, active staff also receive a short notification with scope and a message preview.',
          [
            {
              text: 'OK',
              onPress: () => {
                setMessage('');
                navigation.goBack();
              },
            },
          ]
        );
      }
    } catch (e: any) {
      console.error('Bulk SMS error', e);
      Alert.alert('Error', e?.message || 'Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const scopeLabel =
    scope === 'school' ? 'All guardians (whole school)' : `One class: ${selectedClass || '—'}`;

  return (
    <SafeAreaView className="flex-1 bg-gray-50">
      <View className="px-4 py-4 border-b border-gray-200 bg-white">
        <View className="flex-row items-center mb-2">
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            className="mr-4 p-2 -ml-2"
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="arrow-back" size={28} color="#0ea5e9" />
          </TouchableOpacity>
          <Text className="text-2xl font-bold text-gray-900">Bulk SMS to parents</Text>
        </View>
        <Text className="text-sm text-gray-600 pl-1">Same as shared admin: whole school or one class</Text>
      </View>

      <ScrollView className="flex-1" keyboardShouldPersistTaps="handled">
        <View className="px-4 py-6">
          <Card>
            <Text className="text-lg font-semibold text-gray-900 mb-1">Message</Text>
            <Text className="text-sm text-gray-600 mb-4">
              Sends to guardian numbers via mnotify, and stores a copy on each student&apos;s parent
              message list (same API as the web app).
            </Text>

            <View className="mb-4">
              <Text className="text-sm font-medium text-gray-700 mb-2">Who receives *</Text>
              <TouchableOpacity
                className="bg-gray-50 border border-gray-300 rounded-lg px-4 py-3"
                onPress={() => setShowScopePicker(true)}
              >
                <View className="flex-row items-center justify-between">
                  <View className="flex-1 pr-2">
                    <Text className="text-gray-900 font-medium">
                      {scope === 'school' ? 'Whole school' : 'Selected class only'}
                    </Text>
                    <Text className="text-gray-500 text-sm mt-0.5">{scopeLabel}</Text>
                  </View>
                  <Ionicons name="chevron-down" size={20} color="#6B7280" />
                </View>
              </TouchableOpacity>
            </View>

            {scope === 'class' ? (
              <View className="mb-4">
                <Text className="text-sm font-medium text-gray-700 mb-2">Class *</Text>
                <TouchableOpacity
                  className="bg-gray-50 border border-gray-300 rounded-lg px-4 py-3"
                  onPress={() => setShowClassPicker(true)}
                >
                  <View className="flex-row items-center justify-between">
                    <Text className="text-gray-900 font-medium">
                      {selectedClass || 'Select class'}
                    </Text>
                    <Ionicons name="chevron-down" size={20} color="#6B7280" />
                  </View>
                </TouchableOpacity>
                {classNames.length === 0 ? (
                  <Text className="text-xs text-amber-700 mt-1">No classes found in current student data.</Text>
                ) : null}
              </View>
            ) : null}

            <View className="mb-6">
              <Text className="text-sm font-medium text-gray-700 mb-2">SMS text *</Text>
              <TextInput
                className="bg-gray-50 border border-gray-300 rounded-lg px-4 py-3 text-gray-900 min-h-[160px]"
                placeholder="Type the message to send to guardians"
                placeholderTextColor="#9CA3AF"
                value={message}
                onChangeText={setMessage}
                multiline
                textAlignVertical="top"
                maxLength={2000}
              />
              <Text className="text-xs text-gray-500 mt-1 text-right">{message.length}/2000</Text>
            </View>

            <Button
              title="Send bulk SMS"
              onPress={handleSend}
              loading={loading}
              disabled={loading || !message.trim()}
              size="large"
            />
          </Card>

          <Card className="mt-4 bg-amber-50 border-amber-200">
            <View className="flex-row items-start">
              <Ionicons name="information-circle" size={20} color="#b45309" className="mr-2 mt-1" />
              <View className="flex-1">
                <Text className="text-sm font-medium text-amber-900 mb-1">How it works</Text>
                <Text className="text-xs text-amber-900 leading-5">
                  Guardian inboxes are updated and mnotify sends the bulk text when smsID is set. Active staff also
                  get a short SMS summary (scope + preview) so the team knows a parent broadcast went out.
                </Text>
              </View>
            </View>
          </Card>
        </View>
      </ScrollView>

      <Modal
        visible={showScopePicker}
        transparent
        animationType="slide"
        onRequestClose={() => setShowScopePicker(false)}
      >
        <View className="flex-1 justify-end bg-black/50">
          <View className="bg-white rounded-t-3xl p-6">
            <View className="flex-row items-center justify-between mb-4">
              <Text className="text-xl font-bold text-gray-900">Recipients</Text>
              <TouchableOpacity onPress={() => setShowScopePicker(false)}>
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>
            <ScrollView>
              <TouchableOpacity
                className={`p-4 rounded-lg mb-2 ${scope === 'school' ? 'bg-primary-100' : 'bg-gray-50'}`}
                onPress={() => {
                  setScope('school');
                  setShowScopePicker(false);
                }}
              >
                <Text className="text-gray-900 font-semibold">Whole school</Text>
                <Text className="text-gray-600 text-sm mt-1">All active students&apos; guardians (bulk SMS)</Text>
              </TouchableOpacity>
              <TouchableOpacity
                className={`p-4 rounded-lg mb-2 ${scope === 'class' ? 'bg-primary-100' : 'bg-gray-50'}`}
                onPress={() => {
                  setScope('class');
                  if (!selectedClass && classNames[0]) setSelectedClass(classNames[0]);
                  setShowScopePicker(false);
                }}
              >
                <Text className="text-gray-900 font-semibold">Selected class only</Text>
                <Text className="text-gray-600 text-sm mt-1">Class bulk SMS (same as class table in web app)</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal
        visible={showClassPicker}
        transparent
        animationType="slide"
        onRequestClose={() => setShowClassPicker(false)}
      >
        <View className="flex-1 justify-end bg-black/50">
          <View className="bg-white rounded-t-3xl p-6 max-h-[80%]">
            <View className="flex-row items-center justify-between mb-4">
              <Text className="text-xl font-bold text-gray-900">Select class</Text>
              <TouchableOpacity onPress={() => setShowClassPicker(false)}>
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>
            <ScrollView>
              {classNames.map((c) => (
                <TouchableOpacity
                  key={c}
                  className={`p-4 rounded-lg mb-2 ${selectedClass === c ? 'bg-primary-100' : 'bg-gray-50'}`}
                  onPress={() => {
                    setSelectedClass(c);
                    setShowClassPicker(false);
                  }}
                >
                  <Text className="text-gray-900 font-medium">{c}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
