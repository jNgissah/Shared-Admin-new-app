import React from 'react';
import { View, Text, TouchableOpacity, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import GradientView from './GradientView';

interface GradientHeaderProps {
  title: string;
  onBack?: () => void;
  rightAction?: React.ReactNode;
  style?: ViewStyle;
}

/**
 * GradientHeader component matching shared admin app dialog titles
 * Uses the same gradient: linear-gradient(315deg, #17dddd 0%, #1760d3 74%)
 */
export default function GradientHeader({
  title,
  onBack,
  rightAction,
  style,
}: GradientHeaderProps) {
  return (
    <GradientView
      style={[
        {
          paddingHorizontal: 16,
          paddingVertical: 16,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        },
        style,
      ]}
    >
      <View className="flex-row items-center flex-1">
        {onBack && (
          <TouchableOpacity
            onPress={onBack}
            className="mr-3 p-1"
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="close" size={24} color="white" />
          </TouchableOpacity>
        )}
        <Text className="text-white text-xl font-bold flex-1">{title}</Text>
      </View>
      {rightAction && <View>{rightAction}</View>}
    </GradientView>
  );
}
