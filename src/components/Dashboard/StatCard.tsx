import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import Card from '../common/Card';

const VARIANT = {
  sky: { iconBg: 'bg-sky-100', iconColor: '#0284c7' },
  violet: { iconBg: 'bg-violet-100', iconColor: '#6d28d9' },
  emerald: { iconBg: 'bg-emerald-100', iconColor: '#047857' },
  amber: { iconBg: 'bg-amber-100', iconColor: '#b45309' },
  rose: { iconBg: 'bg-rose-100', iconColor: '#be123c' },
  slate: { iconBg: 'bg-slate-100', iconColor: '#334155' },
} as const;

type VariantKey = keyof typeof VARIANT;

interface StatCardProps {
  title: string;
  value: string | number;
  icon?: string;
  /** @deprecated use variant */
  color?: string;
  variant?: VariantKey;
  trend?: string;
  subtitle?: string;
  onPress?: () => void;
}

export default function StatCard({
  title,
  value,
  icon,
  variant = 'sky',
  trend,
  subtitle,
  onPress,
}: StatCardProps) {
  const v = VARIANT[variant] || VARIANT.sky;
  const cardInner = (
    <Card className="border-0 bg-white rounded-2xl p-4 shadow-sm shadow-slate-200/50">
          <View className="flex-row justify-between items-start mb-3">
            <View className={`rounded-xl p-2.5 ${v.iconBg}`}>
              {icon ? <MaterialIcons name={icon} size={22} color={v.iconColor} /> : null}
            </View>
            {trend ? (
              <View className="bg-slate-100 px-2 py-0.5 rounded-full">
                <Text className="text-slate-600 text-xs font-semibold">{trend}</Text>
              </View>
            ) : null}
          </View>
          <Text className="text-2xl font-bold text-slate-900 mb-0.5" numberOfLines={2} adjustsFontSizeToFit>
            {value}
          </Text>
          <Text className="text-slate-500 text-sm font-medium mb-0.5">{title}</Text>
          {subtitle ? <Text className="text-slate-400 text-xs mt-0.5">{subtitle}</Text> : null}
    </Card>
  );
  return (
    <View className="w-1/2 px-2 mb-4">
      {onPress ? (
        <TouchableOpacity onPress={onPress} activeOpacity={0.86}>
          {cardInner}
        </TouchableOpacity>
      ) : (
        cardInner
      )}
    </View>
  );
}
