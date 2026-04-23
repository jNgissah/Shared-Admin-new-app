import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Modal, Platform } from 'react-native';
import { format, startOfMonth, endOfMonth, subMonths, startOfYear, endOfYear } from 'date-fns';

interface DateRangePickerProps {
  startDate: Date | null;
  endDate: Date | null;
  onStartDateChange: (date: Date) => void;
  onEndDateChange: (date: Date) => void;
  onReset: () => void;
}

export default function DateRangePicker({
  startDate,
  endDate,
  onStartDateChange,
  onEndDateChange,
  onReset,
}: DateRangePickerProps) {
  const [showStartPicker, setShowStartPicker] = useState(false);
  const [showEndPicker, setShowEndPicker] = useState(false);

  const quickFilters = [
    {
      label: 'This Month',
      getDates: () => ({
        start: startOfMonth(new Date()),
        end: endOfMonth(new Date()),
      }),
    },
    {
      label: 'Last Month',
      getDates: () => {
        const lastMonth = subMonths(new Date(), 1);
        return {
          start: startOfMonth(lastMonth),
          end: endOfMonth(lastMonth),
        };
      },
    },
    {
      label: 'This Year',
      getDates: () => ({
        start: startOfYear(new Date()),
        end: endOfYear(new Date()),
      }),
    },
    {
      label: 'Last 3 Months',
      getDates: () => ({
        start: startOfMonth(subMonths(new Date(), 2)),
        end: endOfMonth(new Date()),
      }),
    },
  ];

  const handleQuickFilter = (getDates: () => { start: Date; end: Date }) => {
    const { start, end } = getDates();
    onStartDateChange(start);
    onEndDateChange(end);
  };

  // Simple date input using text input (for cross-platform compatibility)
  const renderDateInput = (
    label: string,
    date: Date | null,
    onPress: () => void
  ) => (
    <TouchableOpacity
      onPress={onPress}
      className="flex-1 bg-white rounded-lg p-3 border border-gray-300 mr-2"
      activeOpacity={0.7}
    >
      <Text className="text-xs text-gray-500 mb-1">{label}</Text>
      <Text className="text-sm font-semibold text-gray-900">
        {date ? format(date, 'MMM dd, yyyy') : 'Select date'}
      </Text>
    </TouchableOpacity>
  );

  return (
    <View className="mb-4">
      <View className="flex-row mb-3">
        {renderDateInput('Start Date', startDate, () => setShowStartPicker(true))}
        {renderDateInput('End Date', endDate, () => setShowEndPicker(true))}
      </View>

      {/* Quick Filter Buttons */}
      <View className="flex-row flex-wrap -mx-1">
        {quickFilters.map((filter, index) => (
          <TouchableOpacity
            key={index}
            onPress={() => handleQuickFilter(filter.getDates)}
            className="px-3 py-2 bg-primary-100 rounded-lg mr-2 mb-2"
            activeOpacity={0.7}
          >
            <Text className="text-xs font-semibold text-primary-700">
              {filter.label}
            </Text>
          </TouchableOpacity>
        ))}
        {(startDate || endDate) && (
          <TouchableOpacity
            onPress={onReset}
            className="px-3 py-2 bg-gray-200 rounded-lg mr-2 mb-2"
            activeOpacity={0.7}
          >
            <Text className="text-xs font-semibold text-gray-700">Reset</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Date Picker Modals - Simplified for cross-platform */}
      <Modal
        visible={showStartPicker}
        transparent
        animationType="slide"
        onRequestClose={() => setShowStartPicker(false)}
      >
        <View className="flex-1 justify-end bg-black/50">
          <View className="bg-white rounded-t-3xl p-6">
            <Text className="text-lg font-bold mb-4">Select Start Date</Text>
            {Platform.OS === 'web' ? (
              <>
                {/* @ts-ignore - web input element */}
                <input
                  type="date"
                  value={startDate ? format(startDate, 'yyyy-MM-dd') : ''}
                  onChange={(e) => {
                    if (e.target.value) {
                      onStartDateChange(new Date(e.target.value));
                      setShowStartPicker(false);
                    }
                  }}
                  style={{ width: '100%', padding: 12, borderWidth: 1, borderColor: '#d1d5db', borderRadius: 8, marginBottom: 16 }}
                />
              </>
            ) : (
              <Text className="text-gray-600 mb-4">
                Use quick filters or tap date inputs to select
              </Text>
            )}
            <TouchableOpacity
              onPress={() => setShowStartPicker(false)}
              className="bg-primary-600 rounded-lg p-3"
            >
              <Text className="text-white text-center font-semibold">Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal
        visible={showEndPicker}
        transparent
        animationType="slide"
        onRequestClose={() => setShowEndPicker(false)}
      >
        <View className="flex-1 justify-end bg-black/50">
          <View className="bg-white rounded-t-3xl p-6">
            <Text className="text-lg font-bold mb-4">Select End Date</Text>
            {Platform.OS === 'web' ? (
              <>
                {/* @ts-ignore - web input element */}
                <input
                  type="date"
                  value={endDate ? format(endDate, 'yyyy-MM-dd') : ''}
                  onChange={(e) => {
                    if (e.target.value) {
                      onEndDateChange(new Date(e.target.value));
                      setShowEndPicker(false);
                    }
                  }}
                  style={{ width: '100%', padding: 12, borderWidth: 1, borderColor: '#d1d5db', borderRadius: 8, marginBottom: 16 }}
                />
              </>
            ) : (
              <Text className="text-gray-600 mb-4">
                Use quick filters or tap date inputs to select
              </Text>
            )}
            <TouchableOpacity
              onPress={() => setShowEndPicker(false)}
              className="bg-primary-600 rounded-lg p-3"
            >
              <Text className="text-white text-center font-semibold">Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}
