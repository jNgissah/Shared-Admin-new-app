import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Image, Linking } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSelector } from 'react-redux';
import { Ionicons } from '@expo/vector-icons';
import Card from '../../components/common/Card';
import { getStudentThumbnailUrl, getStudentFullImageUrl } from '../../utils/studentPhotoUrl';
import { getStudentsArray } from '../../utils/reduxSelectors';

function Row({ label, value }: { label: string; value?: string | null }) {
  if (value == null || String(value).trim() === '') return null;
  return (
    <View className="flex-row py-3 border-b border-gray-100">
      <Text className="text-gray-500 w-36 text-sm">{label}</Text>
      <Text className="flex-1 text-gray-900 text-sm font-medium">{String(value)}</Text>
    </View>
  );
}

function PhoneRow({ label, value }: { label: string; value?: string | null }) {
  if (value == null || String(value).trim() === '') return null;
  return (
    <TouchableOpacity
      className="flex-row py-3 border-b border-gray-100 items-center"
      onPress={() => {
        const tel = String(value).replace(/\s/g, '');
        if (tel) Linking.openURL(`tel:${tel}`);
      }}
      activeOpacity={0.7}
    >
      <Text className="text-gray-500 w-36 text-sm">{label}</Text>
      <Text className="flex-1 text-primary-600 text-sm font-medium">{String(value)}</Text>
      <Ionicons name="call-outline" size={18} color="#0ea5e9" />
    </TouchableOpacity>
  );
}

function fullNameParts(
  other?: string,
  last?: string
): string | undefined {
  const o = [other, last].filter((x) => x && String(x).trim()).join(' ').trim();
  return o || undefined;
}

export default function StudentDetailsScreen({ navigation, route }: any) {
  const paramStudent = route?.params?.student;
  const studentsFromStore = useSelector((state: any) => getStudentsArray(state));

  const student = useMemo(() => {
    if (!paramStudent?._id) return paramStudent;
    const fresh = studentsFromStore.find((s: any) => s._id === paramStudent._id);
    return fresh || paramStudent;
  }, [paramStudent, studentsFromStore]);

  const [photoUri, setPhotoUri] = useState<string | null>(() => {
    const s = route?.params?.student;
    return getStudentThumbnailUrl(s) || getStudentFullImageUrl(s);
  });

  useEffect(() => {
    if (!student?._id) return;
    setPhotoUri(getStudentThumbnailUrl(student) || getStudentFullImageUrl(student));
  }, [student?._id, (student as any)?.image]);

  if (!student) {
    return (
      <SafeAreaView className="flex-1 bg-gray-50 items-center justify-center px-6">
        <Text className="text-gray-600 text-center mb-4">No student selected.</Text>
        <TouchableOpacity onPress={() => navigation.goBack()} className="bg-primary-500 px-4 py-2 rounded-lg">
          <Text className="text-white font-semibold">Go back</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  const displayName = `${student.othernames || ''} ${student.lastname || ''}`.trim() || 'Student';

  const onImageError = () => {
    const full = getStudentFullImageUrl(student);
    if (full && photoUri !== full) {
      setPhotoUri(full);
    } else {
      setPhotoUri(null);
    }
  };

  const financeSummary = useMemo(() => {
    const fin = student.finance;
    if (!Array.isArray(fin) || fin.length === 0) return null;
    const last = fin[fin.length - 1];
    const termLabel =
      typeof last?.term === 'object' && last.term != null
        ? `${(last.term as any).term || ''} ${(last.term as any).year || ''}`.trim()
        : String(last?.term || '');
    return {
      term: termLabel,
      totalfees: last?.totalfees != null ? String(last.totalfees) : null,
      balance: last?.balance != null ? String(last.balance) : null,
    };
  }, [student.finance]);

  return (
    <SafeAreaView className="flex-1 bg-gray-50" edges={['top', 'left', 'right']}>
      <View className="px-4 py-4 border-b border-gray-200 bg-white">
        <View className="flex-row items-center">
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            className="mr-3 p-2 -ml-2"
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="arrow-back" size={28} color="#0ea5e9" />
          </TouchableOpacity>
          <Text className="text-xl font-bold text-gray-900 flex-1" numberOfLines={1}>
            Student details
          </Text>
        </View>
      </View>

      <ScrollView className="flex-1" keyboardShouldPersistTaps="handled">
        <View className="px-4 py-4">
          <Card className="mb-4 items-center pt-6 pb-4">
            <View className="mb-3">
              {photoUri ? (
                <Image
                  source={{ uri: photoUri }}
                  className="w-28 h-28 rounded-full bg-gray-100"
                  style={{ width: 112, height: 112, borderRadius: 56 }}
                  onError={onImageError}
                />
              ) : (
                <View
                  className="w-28 h-28 rounded-full bg-primary-100 items-center justify-center"
                  style={{ width: 112, height: 112, borderRadius: 56 }}
                >
                  <Ionicons name="person" size={56} color="#0ea5e9" />
                </View>
              )}
            </View>
            <Text className="text-2xl font-bold text-gray-900 text-center px-2">{displayName}</Text>
            <Text className="text-gray-600 mt-1">ID: {student.ID || 'N/A'}</Text>
            <View className="flex-row flex-wrap justify-center gap-2 mt-3">
              <View className="bg-gray-100 px-3 py-1 rounded-full">
                <Text className="text-sm text-gray-800">{student.class_ || 'No class'}</Text>
              </View>
              <View className="bg-primary-50 px-3 py-1 rounded-full">
                <Text className="text-sm text-primary-800">{student.status || 'Active'}</Text>
              </View>
            </View>
          </Card>

          <Card className="mb-4">
            <Text className="text-lg font-semibold text-gray-900 mb-1">Profile</Text>
            <Row label="Gender" value={student.gender} />
            <Row label="Date of birth" value={student.dob} />
            <Row label="Hometown" value={student.hometown} />
            <Row label="Residence" value={student.residence} />
            <Row label="Religion" value={student.religion} />
            <Row label="Housing" value={student.housing} />
            <Row label="Special ID" value={student.specialID} />
          </Card>

          <Card className="mb-4">
            <Text className="text-lg font-semibold text-gray-900 mb-1">Mother</Text>
            <Row
              label="Name"
              value={fullNameParts(student.motherothernames, student.motherlastname)}
            />
            <Row label="Occupation" value={student.motheroccupation} />
            <PhoneRow label="Phone" value={student.mothercontact} />
            <Row label="Email" value={student.motheremail} />
            <Row label="Residence" value={student.motherresidence} />
          </Card>

          <Card className="mb-4">
            <Text className="text-lg font-semibold text-gray-900 mb-1">Father</Text>
            <Row
              label="Name"
              value={fullNameParts(
                student.fatherothernames || (student as any).fatherothername,
                student.fatherlastname
              )}
            />
            <Row label="Occupation" value={student.fatheroccupation} />
            <PhoneRow label="Phone" value={student.fathercontact} />
            <Row label="Email" value={student.fatheremail} />
            <Row label="Residence" value={student.fatherresidence} />
          </Card>

          <Card className="mb-4">
            <Text className="text-lg font-semibold text-gray-900 mb-1">Guardian</Text>
            <Row label="Name" value={fullNameParts(student.guardianothernames, student.guardianlastname)} />
            <Row label="Relationship" value={student.guardianrelationship} />
            <Row label="Occupation" value={student.guardianoccupation} />
            <PhoneRow label="Phone" value={student.guardiancontact} />
            <Row label="Email" value={student.guardianemail} />
            <Row label="Residence" value={student.guardianresidence} />
          </Card>

          {financeSummary && (financeSummary.term || financeSummary.totalfees || financeSummary.balance) && (
            <Card className="mb-4">
              <Text className="text-lg font-semibold text-gray-900 mb-2">Latest finance (summary)</Text>
              {!!financeSummary.term && <Row label="Term" value={financeSummary.term} />}
              {!!financeSummary.totalfees && <Row label="Total fees" value={financeSummary.totalfees} />}
              {!!financeSummary.balance && <Row label="Balance" value={financeSummary.balance} />}
              <TouchableOpacity
                onPress={() =>
                  navigation.navigate('ProcessPayment', { student, screenName: 'Student details' } as any)
                }
                className="mt-3 bg-primary-500 py-3 rounded-lg items-center"
                activeOpacity={0.8}
              >
                <Text className="text-white font-semibold">Process payment</Text>
              </TouchableOpacity>
            </Card>
          )}

          <View className="h-6" />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}