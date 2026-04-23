import React from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import { ViewStyle, StyleProp } from 'react-native';
import { GRADIENT_CONFIG } from '../../utils/colors';

interface GradientViewProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  className?: string;
  colors?: string[];
  start?: { x: number; y: number };
  end?: { x: number; y: number };
  locations?: number[];
}

/**
 * GradientView component matching the shared admin app gradient
 * Uses: linear-gradient(315deg, #17dddd 0%, #1760d3 74%)
 */
export default function GradientView({
  children,
  style,
  className,
  colors = GRADIENT_CONFIG.colors,
  start = GRADIENT_CONFIG.start,
  end = GRADIENT_CONFIG.end,
  locations = GRADIENT_CONFIG.locations,
}: GradientViewProps) {
  return (
    <LinearGradient
      colors={colors}
      start={start}
      end={end}
      locations={locations}
      style={style}
      className={className}
    >
      {children}
    </LinearGradient>
  );
}
