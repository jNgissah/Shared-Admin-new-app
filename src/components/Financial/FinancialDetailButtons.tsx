import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Card from '../common/Card';

interface FinancialDetailButtonsProps {
  onSchoolFeesPress?: () => void;
  onCanteenPress?: () => void;
  onSalesPress?: () => void;
  onOtherChargesPress?: () => void;
  onExpensesPress?: () => void;
  onSalariesPress?: () => void;
  onOthersPress?: () => void;
}

export default function FinancialDetailButtons({
  onSchoolFeesPress,
  onCanteenPress,
  onSalesPress,
  onOtherChargesPress,
  onExpensesPress,
  onSalariesPress,
  onOthersPress,
}: FinancialDetailButtonsProps) {
  const buttonConfig = [
    {
      id: 'schoolFees',
      label: 'School Fees',
      icon: 'school-outline' as const,
      color: '#1976d2',
      onPress: onSchoolFeesPress,
    },
    {
      id: 'canteen',
      label: 'Canteen',
      icon: 'restaurant-outline' as const,
      color: '#2e7d32',
      onPress: onCanteenPress,
    },
    {
      id: 'sales',
      label: 'Sales',
      icon: 'cart-outline' as const,
      color: '#ed6c02',
      onPress: onSalesPress,
    },
    {
      id: 'otherCharges',
      label: 'Other Charges',
      icon: 'receipt-outline' as const,
      color: '#7b1fa2',
      onPress: onOtherChargesPress,
    },
    {
      id: 'expenses',
      label: 'Expenses',
      icon: 'cash-outline' as const,
      color: '#d32f2f',
      onPress: onExpensesPress,
    },
    {
      id: 'salaries',
      label: 'Salaries',
      icon: 'people-outline' as const,
      color: '#0288d1',
      onPress: onSalariesPress,
    },
    {
      id: 'others',
      label: 'Others',
      icon: 'ellipsis-horizontal-outline' as const,
      color: '#616161',
      onPress: onOthersPress,
    },
  ];

  return (
    <Card className="mb-6">
      <Text className="text-lg font-semibold text-gray-900 mb-4">
        View Financial Details
      </Text>
      <Text className="text-sm text-gray-600 mb-4">
        Tap on any category to view full details and transactions
      </Text>
      <View className="flex-row flex-wrap -mx-2">
        {buttonConfig.map((button) => (
          <TouchableOpacity
            key={button.id}
            className="w-1/2 px-2 mb-3"
            onPress={button.onPress}
            activeOpacity={0.7}
          >
            <View className="bg-white border border-gray-200 rounded-lg p-4 items-center shadow-sm">
              <View
                className="w-12 h-12 rounded-full items-center justify-center mb-2"
                style={{ backgroundColor: `${button.color}15` }}
              >
                <Ionicons name={button.icon} size={24} color={button.color} />
              </View>
              <Text className="text-gray-900 font-medium text-sm text-center">
                {button.label}
              </Text>
            </View>
          </TouchableOpacity>
        ))}
      </View>
    </Card>
  );
}
