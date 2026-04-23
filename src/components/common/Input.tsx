import React from 'react';
import { View, Text, TextInput, TextInputProps } from 'react-native';

interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
  containerClassName?: string;
  inputClassName?: string;
}

export default function Input({
  label,
  error,
  containerClassName = '',
  inputClassName = '',
  ...props
}: InputProps) {
  return (
    <View className={`mb-4 ${containerClassName}`}>
      {label && (
        <Text className="text-sm font-medium text-gray-700 mb-2">{label}</Text>
      )}
      <TextInput
        className={`bg-gray-50 border ${
          error ? 'border-red-300' : 'border-gray-300'
        } rounded-lg px-4 py-3 text-gray-900 ${inputClassName}`}
        placeholderTextColor="#9CA3AF"
        {...props}
      />
      {error && (
        <Text className="text-red-600 text-xs mt-1">{error}</Text>
      )}
    </View>
  );
}
