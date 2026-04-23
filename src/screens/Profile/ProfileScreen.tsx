import React, { useMemo, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Alert, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CommonActions } from '@react-navigation/native';
import { useDispatch, useSelector } from 'react-redux';
import { Ionicons } from '@expo/vector-icons';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import authService from '../../services/authService';
import { clearAdmin } from '../../redux/store';
import { getSchoolDetailsObject } from '../../utils/schoolTerms';

function displayName(admin: Record<string, any>): string {
  const a = [admin?.name, admin?.lastname, admin?.othernames].filter(Boolean).join(' ').trim();
  if (a) return a;
  return admin?.email || 'User';
}

export default function ProfileScreen({ navigation }: any) {
  const dispatch = useDispatch();
  const admin = useSelector((state: any) => state.admin || {});
  const schooldetailsState = useSelector((state: any) => state.schooldetails);
  const [loggingOut, setLoggingOut] = useState(false);

  const schoolDoc = useMemo(() => getSchoolDetailsObject(schooldetailsState), [schooldetailsState]);

  const rows = useMemo(() => {
    const list: { label: string; value: string }[] = [];
    const email = admin?.email;
    if (email) list.push({ label: 'Email', value: String(email) });
    const school =
      admin?.schoolname ||
      admin?.schoolName ||
      schoolDoc?.schoolname ||
      schoolDoc?.schoolName;
    if (school) list.push({ label: 'School', value: String(school) });
    const role = admin?.positiondescription;
    if (role) list.push({ label: 'Role', value: String(role) });
    const sid = admin?.schoolID ?? schoolDoc?.schoolID;
    if (sid) list.push({ label: 'School ID', value: String(sid) });
    const country = admin?.country ?? schoolDoc?.country;
    if (country) list.push({ label: 'Country', value: String(country) });
    const currency = admin?.currency ?? schoolDoc?.currency;
    if (currency) list.push({ label: 'Currency', value: String(currency) });
    return list;
  }, [admin, schoolDoc]);

  const goToLogin = () => {
    if (typeof navigation?.reset === 'function') {
      navigation.reset({ index: 0, routes: [{ name: 'Login' as const }] });
    } else {
      navigation.dispatch(
        CommonActions.reset({ index: 0, routes: [{ name: 'Login' as const }] })
      );
    }
  };

  const performLogout = async () => {
    setLoggingOut(true);
    try {
      await authService.logout();
    } catch (e) {
      console.warn('authService.logout', e);
    }
    try {
      dispatch(clearAdmin());
    } catch (e) {
      console.warn('clearAdmin', e);
    }
    setLoggingOut(false);
    goToLogin();
  };

  const handleLogout = () => {
    const message = 'You will need to sign in again to use the app.';
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      if (window.confirm(`Log out? ${message}`)) {
        void performLogout();
      }
      return;
    }
    Alert.alert('Log out', message, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log out',
        style: 'destructive',
        onPress: () => {
          void performLogout();
        },
      },
    ]);
  };

  return (
    <SafeAreaView className="flex-1 bg-slate-50" edges={['left', 'right', 'top', 'bottom']}>
      <View className="px-4 pt-1 pb-3 flex-row items-center border-b border-slate-200 bg-white">
        <TouchableOpacity onPress={() => navigation.goBack()} className="mr-3 p-1" hitSlop={12}>
          <Ionicons name="arrow-back" size={26} color="#0ea5e9" />
        </TouchableOpacity>
        <Text className="text-xl font-bold text-slate-900 flex-1">Account</Text>
      </View>

      <ScrollView className="flex-1" contentContainerStyle={{ padding: 16, paddingBottom: 32 }} keyboardShouldPersistTaps="handled">
        <Card className="mb-4 rounded-2xl border border-slate-100">
          <View className="flex-row items-center mb-4">
            <View className="w-16 h-16 rounded-2xl bg-sky-100 items-center justify-center mr-4">
              <Ionicons name="person" size={36} color="#0284c7" />
            </View>
            <View className="flex-1">
              <Text className="text-lg font-bold text-slate-900" numberOfLines={2}>
                {displayName(admin)}
              </Text>
              {admin?.email ? (
                <Text className="text-slate-500 text-sm mt-0.5" numberOfLines={1}>
                  {admin.email}
                </Text>
              ) : null}
            </View>
          </View>
        </Card>

        <Text className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 px-1">Details</Text>
        <Card className="rounded-2xl border border-slate-100 mb-6 p-0 overflow-hidden">
          {rows.length === 0 ? (
            <Text className="text-slate-500 text-sm p-4">No profile details loaded. Try logging in again.</Text>
          ) : (
            rows.map((row, i) => (
              <View
                key={row.label}
                className={`px-4 py-3 flex-row justify-between ${i > 0 ? 'border-t border-slate-100' : ''}`}
              >
                <Text className="text-slate-500 text-sm flex-1">{row.label}</Text>
                <Text className="text-slate-900 text-sm font-medium flex-1 text-right" numberOfLines={3}>
                  {row.value}
                </Text>
              </View>
            ))
          )}
        </Card>

        <Text className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 px-1">Session</Text>
        <Button
          title={loggingOut ? 'Signing out…' : 'Log out'}
          variant="danger"
          onPress={handleLogout}
          disabled={loggingOut}
          loading={loggingOut}
        />
        {Platform.OS === 'web' ? (
          <Text className="text-center text-slate-400 text-xs mt-3">Closes this browser session and clears local sign-in data.</Text>
        ) : (
          <Text className="text-center text-slate-400 text-xs mt-3">Removes sign-in from this device.</Text>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
