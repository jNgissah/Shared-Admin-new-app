import React, { useState } from 'react';
import { View, Text, ScrollView, Alert, KeyboardAvoidingView, Platform, TouchableOpacity, Image, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useDispatch } from 'react-redux';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import GradientView from '../../components/common/GradientView';
import { GRADIENT_CONFIG } from '../../utils/colors';
import authService from '../../services/authService';
import { setAdmin } from '../../redux/store';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Import logos
const sislogo = require('../../../assets/sislogo.png');
const sislogoblue = require('../../../assets/sislogoblue.png');

export default function LoginScreen({ navigation }: any) {
  const dispatch = useDispatch();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});

  const validateForm = () => {
    const newErrors: { email?: string; password?: string } = {};

    if (!email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      newErrors.email = 'Please enter a valid email';
    }

    if (!password.trim()) {
      newErrors.password = 'Password is required';
    } else if (password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleLogin = async () => {
    if (!validateForm()) {
      return;
    }

    setLoading(true);
    setErrors({});

    try {
      const result = await authService.login(email.trim(), password);

      if (result.success) {
        // Use adminData if available, otherwise use user
        const sourceData = result.adminData || result.user;
        
        // Store user data - include all fields from the school object
        const userData = {
          _id: sourceData._id,
          schoolID: sourceData.schoolID,
          schoolname: sourceData.schoolname || sourceData.schoolName,
          email: sourceData.email,
          country: sourceData.country,
          currency: sourceData.currency,
          locale: sourceData.locale,
          status: sourceData.status,
          smsID: sourceData.smsID,
          class_: sourceData.class_,
          positiondescription: sourceData.positiondescription || 'Administrator',
          token: result.accessToken,
          refreshToken: result.refreshToken,
          // Include any additional fields that might be needed
          image: sourceData.image,
          contact: sourceData.contact,
          address: sourceData.address,
        };

        // Store in AsyncStorage (React Native) or localStorage (Web)
        if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
          localStorage.setItem('user_sis', JSON.stringify(userData));
        } else {
          await AsyncStorage.setItem('user_sis', JSON.stringify(userData));
        }

        // Dispatch to Redux
        dispatch(setAdmin(userData));

        // Navigate to Dashboard
        navigation.replace('Dashboard');
      } else {
        Alert.alert('Login Failed', result.message || 'Invalid credentials. Please try again.');
      }
    } catch (error: any) {
      console.error('Login error:', error);
      
      let errorMessage = 'Login failed. Please try again.';
      
      if (error.response) {
        const status = error.response.status;
        const responseData = error.response.data;

        switch (status) {
          case 202:
            errorMessage = 'Wrong password. Please check your password and try again.';
            break;
          case 203:
            errorMessage = 'Your account is not active. Please contact support.';
            break;
          case 204:
            errorMessage = 'Account not found. Please check your email.';
            break;
          case 206:
            errorMessage = 'You do not have access to this application.';
            break;
          case 208:
            errorMessage = 'Your account is not active. Please contact support.';
            break;
          default:
            errorMessage = responseData?.error || responseData?.message || responseData || errorMessage;
        }
      } else if (error.message) {
        errorMessage = error.message;
      }

      Alert.alert('Login Error', errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView className="flex-1" edges={[]}>
      <LinearGradient
        colors={GRADIENT_CONFIG.colors}
        start={GRADIENT_CONFIG.start}
        end={GRADIENT_CONFIG.end}
        locations={GRADIENT_CONFIG.locations}
        className="flex-1"
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          className="flex-1"
        >
          <ScrollView
            className="flex-1"
            contentContainerStyle={{ flexGrow: 1 }}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View className="flex-1 justify-center px-6 py-8">
              {/* Logo/Header Section */}
              <View className="items-center mb-8">
                <View className="mb-4">
                  <Image
                    source={sislogo}
                    style={{ 
                      width: 180, 
                      height: 70, 
                      resizeMode: 'contain',
                      marginBottom: 8,
                    }}
                  />
                </View>
                <Text 
                  className="text-3xl font-bold text-white mb-2"
                  style={{ textShadowColor: 'rgba(0, 0, 0, 0.2)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 4 }}
                >
                  WELCOME
                </Text>
                <Text className="text-white text-center text-base font-semibold mb-1">
                  The best school information system
                </Text>
                <Text className="text-white/90 text-center text-xs mb-4">
                  For Headmasters & Proprietors
                </Text>
              </View>

              {/* Login Card */}
              <View 
                className="bg-white rounded-2xl p-6 mb-4"
                style={{
                  shadowColor: '#000',
                  shadowOffset: { width: 0, height: 8 },
                  shadowOpacity: 0.15,
                  shadowRadius: 16,
                  elevation: 8,
                }}
              >
                <View className="mb-6">
                  <Text className="text-2xl font-bold text-gray-900 mb-1">
                    Sign In
                  </Text>
                  <Text className="text-gray-600 text-sm">
                    Enter your credentials to access your dashboard
                  </Text>
                </View>

                {/* Email Input */}
                <View className="mb-4">
                  <Text className="text-sm font-semibold text-gray-700 mb-2">Email Address</Text>
                  <View 
                    className="bg-gray-50 border rounded-xl px-4 py-3 flex-row items-center"
                    style={{
                      borderColor: errors.email ? '#ef4444' : '#e5e7eb',
                    }}
                  >
                    <Ionicons name="mail-outline" size={20} color={errors.email ? '#ef4444' : '#6b7280'} style={{ marginRight: 12 }} />
                    <View className="flex-1">
                      <TextInput
                        placeholder="Enter your email"
                        placeholderTextColor="#9ca3af"
                        value={email}
                        onChangeText={(text) => {
                          setEmail(text);
                          if (errors.email) setErrors({ ...errors, email: undefined });
                        }}
                        keyboardType="email-address"
                        autoCapitalize="none"
                        autoCorrect={false}
                        style={{ 
                          fontSize: 16,
                          color: '#111827',
                          flex: 1,
                        }}
                      />
                    </View>
                  </View>
                  {errors.email && (
                    <Text className="text-red-600 text-xs mt-1 ml-1">{errors.email}</Text>
                  )}
                </View>

                {/* Password Input */}
                <View className="mb-6">
                  <Text className="text-sm font-semibold text-gray-700 mb-2">Password</Text>
                  <View 
                    className="bg-gray-50 border rounded-xl px-4 py-3 flex-row items-center"
                    style={{
                      borderColor: errors.password ? '#ef4444' : '#e5e7eb',
                    }}
                  >
                    <Ionicons name="lock-closed-outline" size={20} color={errors.password ? '#ef4444' : '#6b7280'} style={{ marginRight: 12 }} />
                    <View className="flex-1">
                      <TextInput
                        placeholder="Enter your password"
                        placeholderTextColor="#9ca3af"
                        value={password}
                        onChangeText={(text) => {
                          setPassword(text);
                          if (errors.password) setErrors({ ...errors, password: undefined });
                        }}
                        secureTextEntry={!showPassword}
                        autoCapitalize="none"
                        autoCorrect={false}
                        style={{ 
                          fontSize: 16,
                          color: '#111827',
                          flex: 1,
                        }}
                      />
                    </View>
                    <TouchableOpacity
                      onPress={() => setShowPassword(!showPassword)}
                      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    >
                      <Ionicons
                        name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                        size={22}
                        color="#6b7280"
                      />
                    </TouchableOpacity>
                  </View>
                  {errors.password && (
                    <Text className="text-red-600 text-xs mt-1 ml-1">{errors.password}</Text>
                  )}
                </View>

                {/* Login Button */}
                <Button
                  title={loading ? "Signing in..." : "Sign In"}
                  onPress={handleLogin}
                  loading={loading}
                  disabled={loading || !email.trim() || !password.trim()}
                  size="large"
                  className="mb-4"
                  style={{
                    backgroundColor: '#1976d2',
                    borderRadius: 12,
                    paddingVertical: 14,
                  }}
                />

                {/* Forgot Password Link */}
                <View className="items-center mt-2">
                  <TouchableOpacity onPress={() => Alert.alert('Forgot Password', 'Please contact support to reset your password.')}>
                    <Text className="text-sm text-gray-600">
                      Forgot your password?{' '}
                      <Text className="text-primary-600 font-semibold">Contact Support</Text>
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Info Card */}
              <View 
                className="bg-white/20 backdrop-blur rounded-xl p-4 border border-white/30"
              >
                <View className="flex-row items-start">
                  <Ionicons name="information-circle" size={20} color="#ffffff" style={{ marginRight: 8, marginTop: 2 }} />
                  <View className="flex-1">
                    <Text className="text-sm font-semibold text-white mb-1">
                      Login Information
                    </Text>
                    <Text className="text-xs text-white/90 leading-4">
                      This portal is designed for Headmasters and Proprietors. Use your school email
                      and password to sign in. If you don't have an account, please contact support.
                    </Text>
                  </View>
                </View>
              </View>

              {/* Footer */}
              <View className="items-center mt-6">
                <Text className="text-white/80 text-xs text-center">
                  Copyright SIS Revolution 2025
                </Text>
                <Text className="text-white/70 text-xs text-center mt-1">
                  Powered by RavinLead Tech Hub
                </Text>
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </LinearGradient>
    </SafeAreaView>
  );
}
