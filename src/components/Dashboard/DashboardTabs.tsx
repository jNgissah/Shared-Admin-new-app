import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Dimensions,
  Animated,
  StyleSheet,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';

interface Tab {
  id: string;
  label: string;
  icon: string;
}

export interface DashboardTabsProps {
  tabs: Tab[];
  activeTab: string;
  onTabChange: (tabId: string) => void;
  children: React.ReactNode;
  /** Animated — 0 = tab bar fully visible, positive = bar slid down (hidden) */
  tabBarTranslateY: Animated.Value;
  /** Opens user profile (log out) */
  onProfilePress?: () => void;
}

export default function DashboardTabs({
  tabs,
  activeTab,
  onTabChange,
  children,
  tabBarTranslateY,
  onProfilePress,
}: DashboardTabsProps) {
  const insets = useSafeAreaInsets();
  const screenWidth = Dimensions.get('window').width;
  const tabW = screenWidth / Math.max(tabs.length, 1);

  return (
    <View className="flex-1 bg-slate-50">
      <View
        className="border-b border-slate-200/80 bg-slate-50"
        style={{ paddingTop: insets.top + 8, paddingBottom: 10, paddingHorizontal: 16 }}
      >
        <View className="flex-row items-start justify-between">
          <View className="flex-1 pr-2">
            <Text className="text-slate-900 text-2xl font-bold tracking-tight">Dashboard</Text>
            <Text className="text-slate-500 text-sm mt-0.5">Overview, finance, academics & attendance</Text>
          </View>
          {onProfilePress ? (
            <TouchableOpacity
              onPress={onProfilePress}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              className="bg-white border border-slate-200 rounded-full p-1.5"
              activeOpacity={0.75}
            >
              <MaterialIcons name="account-circle" size={30} color="#0f172a" />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      <View className="flex-1 bg-slate-50">{children}</View>

      <Animated.View
        pointerEvents="box-none"
        style={[
          styles.tabBarRoot,
          {
            paddingBottom: Math.max(insets.bottom, 8),
            transform: [{ translateY: tabBarTranslateY }],
          },
        ]}
      >
        <View style={styles.tabBarFloat} className="bg-white border-slate-200/90">
          <View className="flex-row p-1">
            {tabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <TouchableOpacity
                  key={tab.id}
                  onPress={() => onTabChange(tab.id)}
                  activeOpacity={0.75}
                  className="flex-1"
                  style={{ minWidth: tabW * 0.75 }}
                >
                  <View
                    className={`items-center justify-center py-2 rounded-xl ${
                      isActive ? 'bg-sky-100' : 'bg-transparent'
                    }`}
                  >
                    <MaterialIcons
                      name={tab.icon}
                      size={22}
                      color={isActive ? '#0284c7' : '#94a3b8'}
                      style={{ marginBottom: 2 }}
                    />
                    <Text
                      className="text-[10px] font-semibold"
                      style={{ color: isActive ? '#0c4a6e' : '#64748b' }}
                      numberOfLines={1}
                    >
                      {tab.label}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  tabBarRoot: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 20,
  },
  tabBarFloat: {
    marginHorizontal: 10,
    marginBottom: 0,
    borderRadius: 20,
    borderWidth: 1,
    ...Platform.select({
      ios: {
        shadowColor: '#0f172a',
        shadowOffset: { width: 0, height: -2 },
        shadowOpacity: 0.1,
        shadowRadius: 12,
      },
      android: { elevation: 12 },
    }),
  },
});
