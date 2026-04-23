import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import Button from '../common/Button';

interface QuickActionsProps {
  onAddStudent?: () => void;
  onProcessPayment?: () => void;
  onMarkAttendance?: () => void;
  onAddExpense?: () => void;
  onSendAnnouncement?: () => void;
  onViewReports?: () => void;
}

export default function QuickActions({
  onAddStudent,
  onProcessPayment,
  onMarkAttendance,
  onAddExpense,
  onSendAnnouncement,
  onViewReports,
}: QuickActionsProps) {
  return (
    <View className="mb-6">
      <Text className="text-lg font-semibold text-gray-900 mb-4">
        Quick Actions
      </Text>
      
      <Button
        title="Mark Attendance"
        onPress={onMarkAttendance || (() => {})}
        variant="primary"
        className="mb-3"
      />

      <Button
        title="View Students"
        onPress={onAddStudent || (() => {})}
        variant="secondary"
        className="mb-3"
      />

      <Button
        title="Process Payment"
        onPress={onProcessPayment || (() => {})}
        variant="success"
        className="mb-3"
      />

      <Button
        title="Add Expense"
        onPress={onAddExpense || (() => {})}
        variant="danger"
        className="mb-3"
      />

      <Button
        title="Send Announcement"
        onPress={onSendAnnouncement || (() => {})}
        variant="outline"
        className="mb-3"
      />

      <Button
        title="View Reports"
        onPress={onViewReports || (() => {})}
        variant="primary"
        className="mb-3"
      />
    </View>
  );
}
