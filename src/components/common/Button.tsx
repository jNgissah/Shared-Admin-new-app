import React from 'react';
import { TouchableOpacity, Text, ActivityIndicator, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { GRADIENT_CONFIG } from '../../utils/colors';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'success' | 'danger' | 'outline' | 'lightBlue';
  size?: 'small' | 'medium' | 'large';
  disabled?: boolean;
  loading?: boolean;
  className?: string;
}

export default function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'medium',
  disabled = false,
  loading = false,
  className = '',
}: ButtonProps) {
  const baseClasses = 'rounded-lg items-center justify-center overflow-hidden';
  
  const sizeClasses = {
    small: 'px-4 py-2',
    medium: 'px-6 py-3',
    large: 'px-8 py-4',
  };

  const textSizeClasses = {
    small: 'text-sm',
    medium: 'text-base',
    large: 'text-lg',
  };

  // Primary variant uses gradient, others use solid colors
  const isGradient = variant === 'primary';

  const variantStyles = {
    primary: {
      textColor: 'text-white',
      bgColor: '', // Gradient handles background
    },
    secondary: {
      textColor: 'text-white',
      bgColor: 'bg-secondary-600',
    },
    success: {
      textColor: 'text-white',
      bgColor: 'bg-success-600',
    },
    danger: {
      textColor: 'text-white',
      bgColor: 'bg-danger-600',
    },
    outline: {
      textColor: 'text-primary-600',
      bgColor: 'bg-transparent border-2 border-primary-600',
    },
    lightBlue: {
      textColor: 'text-[#1976d2]',
      bgColor: 'bg-[#e0eff9]',
    },
  };

  const buttonContent = (
    <View className={`flex-row items-center justify-center ${sizeClasses[size]}`}>
      {loading ? (
        <ActivityIndicator color={variant === 'outline' ? '#0ea5e9' : 'white'} />
      ) : (
        <Text className={`font-semibold ${textSizeClasses[size]} ${variantStyles[variant].textColor}`}>
          {title}
        </Text>
      )}
    </View>
  );

  if (isGradient) {
    return (
      <TouchableOpacity
        className={`${baseClasses} ${className} ${disabled || loading ? 'opacity-50' : ''}`}
        onPress={onPress}
        disabled={disabled || loading}
        activeOpacity={0.8}
      >
        <LinearGradient
          colors={GRADIENT_CONFIG.colors}
          start={GRADIENT_CONFIG.start}
          end={GRADIENT_CONFIG.end}
          locations={GRADIENT_CONFIG.locations}
          className="absolute inset-0"
          style={{ opacity: disabled || loading ? 0.6 : 1 }}
          pointerEvents="none"
        />
        <View className="z-10">
          {buttonContent}
        </View>
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity
      className={`${baseClasses} ${variantStyles[variant].bgColor} ${sizeClasses[size]} ${className} ${
        disabled || loading ? 'opacity-50' : ''
      }`}
      onPress={onPress}
      disabled={disabled || loading}
    >
      {buttonContent}
    </TouchableOpacity>
  );
}
