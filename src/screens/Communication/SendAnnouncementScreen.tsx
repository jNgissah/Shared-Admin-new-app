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
import { format } from 'date-fns';
import Card from '../../components/common/Card';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import axiosInstance from '../../services/api';
import { API_CONFIG } from '../../utils/constants';
import { getSchoolDetailsObject } from '../../utils/schoolTerms';
import { getStudentsArray } from '../../utils/reduxSelectors';

const TO_STAFF_AND_PARENTS = 'Staff+Parents';

type ParentScope = 'all' | 'class';

export default function SendAnnouncementScreen({ navigation }: any) {
  const admin = useSelector((state: any) => state.admin || {});
  const schooldetailsState = useSelector((state: any) => state.schooldetails);
  const students = useSelector((state: any) => getStudentsArray(state));

  const school = useMemo(() => getSchoolDetailsObject(schooldetailsState), [schooldetailsState]);

  const [loading, setLoading] = useState(false);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [parentScope, setParentScope] = useState<ParentScope>('all');
  const [parentClass, setParentClass] = useState<string>('');
  const [priority, setPriority] = useState('Normal');
  const [showClassPicker, setShowClassPicker] = useState(false);
  const [showPriorityPicker, setShowPriorityPicker] = useState(false);
  const [showScopePicker, setShowScopePicker] = useState(false);

  const classNames = useMemo(() => {
    const s = new Set<string>();
    students.forEach((st: { class_?: string }) => {
      if (st.class_) s.add(String(st.class_));
    });
    return Array.from(s).sort();
  }, [students]);

  const getCurrentDateTime = () => {
    const d = new Date();
    return {
      date: format(d, 'yyyy-MM-dd'),
      time: format(d, 'HH:mm:ss'),
    };
  };

  const parentScopeLabel =
    parentScope === 'all' ? 'All parents in school' : `Parents in: ${parentClass || '—'}`;

  useEffect(() => {
    if (parentScope === 'class' && !parentClass && classNames.length) {
      setParentClass(classNames[0]);
    }
  }, [parentScope, parentClass, classNames]);

  const handleSend = async () => {
    if (!subject.trim()) {
      Alert.alert('Error', 'Please enter a subject');
      return;
    }
    if (!message.trim()) {
      Alert.alert('Error', 'Please enter a message');
      return;
    }
    if (!school?.schoolID) {
      Alert.alert('Error', 'School details not found. Open the dashboard to refresh data.');
      return;
    }
    if (parentScope === 'class' && !parentClass) {
      Alert.alert('Error', 'Select a class, or choose “All parents” for parent reach.');
      return;
    }
    if (parentScope === 'class' && !classNames.includes(parentClass)) {
      Alert.alert('Error', 'That class is not in the current student list. Refresh and try again.');
      return;
    }

    setLoading(true);
    try {
      const { date, time } = getCurrentDateTime();
      const sender =
        (admin.lastname && admin.othernames
          ? `${admin.lastname} ${admin.othernames}`
          : null) || admin.name || 'School Admin';

      const body = {
        message: message.trim(),
        subject: subject.trim(),
        date,
        time,
        sender,
        to: TO_STAFF_AND_PARENTS,
        parentScope,
        parentClass: parentScope === 'class' ? parentClass : null,
        image: admin.image || '',
        schoolID: school.schoolID,
        priority: priority || 'Normal',
      };

      const res = await axiosInstance.post(API_CONFIG.ENDPOINTS.COMMUNICATION.ANNOUNCEMENT_ADD, body);

      if (res.status === 200) {
        Alert.alert(
          'Success',
          'Announcement saved. If SMS is configured for your school, staff and the selected parent groups will be notified by text.',
          [
            {
              text: 'OK',
              onPress: () => {
                setSubject('');
                setMessage('');
                setParentScope('all');
                setParentClass('');
                setPriority('Normal');
                navigation.goBack();
              },
            },
          ]
        );
      } else {
        Alert.alert('Error', 'Failed to send announcement');
      }
    } catch (error: any) {
      console.error('Error sending announcement:', error);
      Alert.alert(
        'Error',
        error?.response?.data?.message || error?.message || 'Network error. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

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
          <Text className="text-2xl font-bold text-gray-900">Send announcement</Text>
        </View>
        <Text className="text-sm text-gray-600 pl-1">
          Recipients: all staff + parents ({parentScopeLabel.toLowerCase()})
        </Text>
      </View>

      <ScrollView className="flex-1" keyboardShouldPersistTaps="handled">
        <View className="px-4 py-6">
          <Card>
            <Text className="text-lg font-semibold text-gray-900 mb-1">Message</Text>
            <Text className="text-sm text-gray-600 mb-4">
              Staff are always included. Choose whether the parent side goes to the whole school or to one
              class only.
            </Text>

            <Input
              label="Subject *"
              placeholder="Enter subject"
              value={subject}
              onChangeText={setSubject}
              maxLength={200}
            />

            <View className="mb-4">
              <Text className="text-sm font-medium text-gray-700 mb-2">Message *</Text>
              <TextInput
                className="bg-gray-50 border border-gray-300 rounded-lg px-4 py-3 text-gray-900 min-h-[120px]"
                placeholder="Enter the announcement"
                placeholderTextColor="#9CA3AF"
                value={message}
                onChangeText={setMessage}
                multiline
                textAlignVertical="top"
                maxLength={2000}
              />
              <Text className="text-xs text-gray-500 mt-1 text-right">{message.length}/2000</Text>
            </View>

            <View className="mb-4">
              <Text className="text-sm font-medium text-gray-700 mb-2">Parent reach *</Text>
              <TouchableOpacity
                className="bg-gray-50 border border-gray-300 rounded-lg px-4 py-3"
                onPress={() => setShowScopePicker(true)}
              >
                <View className="flex-row items-center justify-between">
                  <View className="flex-1 pr-2">
                    <Text className="text-gray-900 font-medium">
                      {parentScope === 'all' ? 'All parents' : 'One class only'}
                    </Text>
                    {parentScope === 'class' ? (
                      <Text className="text-gray-500 text-sm mt-0.5">{parentClass || 'Select class'}</Text>
                    ) : null}
                  </View>
                  <Ionicons name="chevron-down" size={20} color="#6B7280" />
                </View>
              </TouchableOpacity>
            </View>

            {parentScope === 'class' ? (
              <View className="mb-4">
                <Text className="text-sm font-medium text-gray-700 mb-2">Class *</Text>
                <TouchableOpacity
                  className="bg-gray-50 border border-gray-300 rounded-lg px-4 py-3"
                  onPress={() => setShowClassPicker(true)}
                >
                  <View className="flex-row items-center justify-between">
                    <Text className="text-gray-900 font-medium">
                      {parentClass || 'Select class'}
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
              <Text className="text-sm font-medium text-gray-700 mb-2">Priority</Text>
              <TouchableOpacity
                className="bg-gray-50 border border-gray-300 rounded-lg px-4 py-3"
                onPress={() => setShowPriorityPicker(true)}
              >
                <View className="flex-row items-center justify-between">
                  <View className="flex-row items-center">
                    <View
                      className={`w-3 h-3 rounded-full mr-2 ${
                        priority === 'Urgent' ? 'bg-red-500' : priority === 'High' ? 'bg-orange-500' : 'bg-blue-500'
                      }`}
                    />
                    <Text className="text-gray-900 font-medium">{priority}</Text>
                  </View>
                  <Ionicons name="chevron-down" size={20} color="#6B7280" />
                </View>
              </TouchableOpacity>
            </View>

            <Button
              title="Send to staff and parents"
              onPress={handleSend}
              loading={loading}
              disabled={loading || !subject.trim() || !message.trim()}
              size="large"
            />
          </Card>

          <Card className="mt-4 bg-blue-50 border-blue-200">
            <View className="flex-row items-start">
              <Ionicons name="information-circle" size={20} color="#1976d2" className="mr-2 mt-1" />
              <View className="flex-1">
                <Text className="text-sm font-medium text-blue-900 mb-1">How delivery works</Text>
                <Text className="text-xs text-blue-800 leading-5">
                  The announcement is stored for your school. If your school has SMS (mnotify) configured, texts
                  go to active staff contacts and to guardians of students in the parent scope you chose (whole
                  school or one class). Duplicate phone numbers only get one text.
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
              <Text className="text-xl font-bold text-gray-900">Parent reach</Text>
              <TouchableOpacity onPress={() => setShowScopePicker(false)}>
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>
            <ScrollView>
              <TouchableOpacity
                className={`p-4 rounded-lg mb-2 ${
                  parentScope === 'all' ? 'bg-primary-100' : 'bg-gray-50'
                }`}
                onPress={() => {
                  setParentScope('all');
                  setParentClass('');
                  setShowScopePicker(false);
                }}
              >
                <Text className="text-gray-900 font-semibold">All parents (whole school)</Text>
                <Text className="text-gray-600 text-sm mt-1">Guardians of all active students</Text>
              </TouchableOpacity>
              <TouchableOpacity
                className={`p-4 rounded-lg mb-2 ${
                  parentScope === 'class' ? 'bg-primary-100' : 'bg-gray-50'
                }`}
                onPress={() => {
                  setParentScope('class');
                  if (!parentClass && classNames[0]) setParentClass(classNames[0]);
                  setShowScopePicker(false);
                }}
              >
                <Text className="text-gray-900 font-semibold">One class only</Text>
                <Text className="text-gray-600 text-sm mt-1">Only guardians of students in the selected class</Text>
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
                  className={`p-4 rounded-lg mb-2 ${
                    parentClass === c ? 'bg-primary-100' : 'bg-gray-50'
                  }`}
                  onPress={() => {
                    setParentClass(c);
                    setShowClassPicker(false);
                  }}
                >
                  <Text className="text-gray-900 font-semibold">{c}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal
        visible={showPriorityPicker}
        transparent
        animationType="slide"
        onRequestClose={() => setShowPriorityPicker(false)}
      >
        <View className="flex-1 justify-end bg-black/50">
          <View className="bg-white rounded-t-3xl p-6">
            <View className="flex-row items-center justify-between mb-4">
              <Text className="text-xl font-bold text-gray-900">Priority</Text>
              <TouchableOpacity onPress={() => setShowPriorityPicker(false)}>
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>
            <ScrollView>
              {['Normal', 'High', 'Urgent'].map((option) => (
                <TouchableOpacity
                  key={option}
                  className={`p-4 rounded-lg mb-2 ${
                    priority === option ? 'bg-primary-100' : 'bg-gray-50'
                  }`}
                  onPress={() => {
                    setPriority(option);
                    setShowPriorityPicker(false);
                  }}
                >
                  <View className="flex-row items-center justify-between">
                    <View className="flex-row items-center">
                      <View
                        className={`w-3 h-3 rounded-full mr-2 ${
                          option === 'Urgent' ? 'bg-red-500' : option === 'High' ? 'bg-orange-500' : 'bg-blue-500'
                        }`}
                      />
                      <Text
                        className={`font-semibold ${
                          priority === option ? 'text-primary-700' : 'text-gray-800'
                        }`}
                      >
                        {option}
                      </Text>
                    </View>
                    {priority === option ? (
                      <Ionicons name="checkmark-circle" size={20} color="#1976d2" />
                    ) : null}
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
