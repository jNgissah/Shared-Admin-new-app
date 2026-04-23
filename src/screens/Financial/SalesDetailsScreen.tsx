import React, { useMemo, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, TextInput, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSelector } from 'react-redux';
import { Ionicons } from '@expo/vector-icons';
import { format, startOfMonth, endOfMonth } from 'date-fns';
import Card from '../../components/common/Card';
import DateRangePicker from '../../components/common/DateRangePicker';
import { isDateInRange } from '../../utils/helpers';
import { getSalesArray, getSchoolDetailsArray } from '../../utils/reduxSelectors';
import { useFinanceRefresh } from '../../hooks/useFinanceRefresh';

export default function SalesDetailsScreen({ navigation }: any) {
  const sales = useSelector((state: any) => getSalesArray(state));
  const schooldetails = useSelector((state: any) => getSchoolDetailsArray(state));

  const [loading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const { refreshing, onRefresh } = useFinanceRefresh();
  const [startDate, setStartDate] = useState<Date | null>(startOfMonth(new Date()));
  const [endDate, setEndDate] = useState<Date | null>(endOfMonth(new Date()));

  // Get currency symbol
  const getCurrencySymbol = () => {
    if (schooldetails && schooldetails.length > 0 && schooldetails[0].currency) {
      return schooldetails[0].currency;
    }
    return '₵';
  };

  const salesData = useMemo(() => {
    let totalRevenue = 0;
    const filteredSales = (Array.isArray(sales) ? sales : []).filter((sale: any) => {
      const saleDate = sale.date || sale.createdAt;
      return isDateInRange(saleDate, startDate, endDate);
    });

    filteredSales.forEach((sale: any) => {
      const t = parseFloat(String(sale.total ?? sale.subtotal ?? sale.amount ?? 0)) || 0;
      totalRevenue += t;
    });

    const sortedSales = [...filteredSales].sort((a, b) => {
      const dateA = new Date(a.date || a.createdAt || 0);
      const dateB = new Date(b.date || b.createdAt || 0);
      return dateB.getTime() - dateA.getTime();
    });

    return {
      totalRevenue,
      totalTransactions: filteredSales.length,
      sales: sortedSales,
    };
  }, [sales, startDate, endDate]);

  const filteredBySearch = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return salesData.sales;
    return salesData.sales.filter((sale: any) => {
      const name = String(sale.customerName || sale.customer || '').toLowerCase();
      const phone = String(sale.customerPhone || '').toLowerCase();
      const num = String(sale.saleNumber || sale.receiptNumber || '').toLowerCase();
      return name.includes(q) || phone.includes(q) || num.includes(q);
    });
  }, [salesData.sales, searchQuery]);

  return (
    <SafeAreaView className="flex-1 bg-gray-50">
      <View className="px-4 py-4 border-b border-gray-200 bg-white">
        <View className="flex-row items-center mb-4">
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            className="mr-4 p-2 -ml-2"
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="arrow-back" size={28} color="#0ea5e9" />
          </TouchableOpacity>
          <Text className="text-2xl font-bold text-gray-900">Sales Details</Text>
        </View>
      </View>

      <ScrollView
        className="flex-1"
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <View className="px-4 py-6">
          <Card className="mb-4">
            <Text className="text-sm font-medium text-gray-700 mb-2">Search</Text>
            <View className="flex-row items-center bg-gray-100 rounded-lg px-3 py-2 border border-gray-300">
              <Ionicons name="search" size={20} color="#6B7280" />
              <TextInput
                className="flex-1 ml-2 text-gray-900 py-1"
                placeholder="Customer, phone, or receipt"
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholderTextColor="#9CA3AF"
              />
            </View>
          </Card>
          {/* Date Range Picker */}
          <DateRangePicker
            startDate={startDate}
            endDate={endDate}
            onStartDateChange={setStartDate}
            onEndDateChange={setEndDate}
            onReset={() => {
              setStartDate(startOfMonth(new Date()));
              setEndDate(endOfMonth(new Date()));
            }}
          />

          <View className="flex-row flex-wrap -mx-2 mb-6">
            <View className="w-1/2 px-2 mb-4">
              <Card className="bg-orange-50 border-orange-200">
                <Text className="text-sm text-gray-600 mb-1">Total Revenue</Text>
                <Text className="text-2xl font-bold text-orange-700">
                  {getCurrencySymbol()} {salesData.totalRevenue.toFixed(2)}
                </Text>
              </Card>
            </View>
            <View className="w-1/2 px-2 mb-4">
              <Card className="bg-blue-50 border-blue-200">
                <Text className="text-sm text-gray-600 mb-1">Transactions</Text>
                <Text className="text-2xl font-bold text-blue-700">
                  {salesData.totalTransactions}
                </Text>
              </Card>
            </View>
          </View>

          <Card>
            <Text className="text-lg font-semibold text-gray-900 mb-4">
              Sales Transactions
            </Text>
            {loading ? (
              <ActivityIndicator size="large" color="#0ea5e9" />
            ) : salesData.sales.length === 0 ? (
              <View className="items-center py-8">
                <Ionicons name="cart-outline" size={50} color="#9ca3af" />
                <Text className="text-gray-500 text-lg mt-4">No sales in this date range</Text>
                <Text className="text-gray-400 text-sm mt-2 text-center px-4">
                  Pull to refresh if you added sales in Shared Admin
                </Text>
              </View>
            ) : filteredBySearch.length === 0 ? (
              <View className="items-center py-8">
                <Ionicons name="search" size={40} color="#9ca3af" />
                <Text className="text-gray-500 text-lg mt-4">No sales match your search</Text>
              </View>
            ) : (
              <View>
                {filteredBySearch.slice(0, 200).map((sale: any, index: number) => (
                  <View
                    key={sale._id || index}
                    className={`p-4 border-b border-gray-200 ${index === 0 ? 'border-t' : ''}`}
                  >
                    <View className="flex-row justify-between items-start mb-2">
                      <View className="flex-1">
                        <Text className="text-gray-900 font-semibold text-base">
                          {sale.customerName || sale.customer || 'Walk-in Customer'}
                        </Text>
                        {sale.items && sale.items.length > 0 && (
                          <Text className="text-gray-600 text-sm mt-1">
                            {sale.items.length} item(s)
                          </Text>
                        )}
                        {sale.saleNumber || sale.receiptNumber ? (
                          <Text className="text-gray-500 text-xs mt-1">
                            {sale.saleNumber ? `Sale #${sale.saleNumber}` : ''}
                            {sale.receiptNumber ? ` Receipt: ${sale.receiptNumber}` : ''}
                          </Text>
                        ) : null}
                        {sale.paymentMethod ? (
                          <Text className="text-gray-500 text-xs mt-0.5 capitalize">
                            {String(sale.paymentMethod).replace(/_/g, ' ')}
                          </Text>
                        ) : null}
                      </View>
                      <Text className="text-orange-600 font-bold text-lg">
                        {getCurrencySymbol()}{' '}
                        {(
                          parseFloat(String(sale.total ?? sale.subtotal ?? sale.amount ?? 0)) || 0
                        ).toFixed(2)}
                      </Text>
                    </View>
                    <Text className="text-gray-500 text-xs mt-2">
                      {sale.date
                        ? format(new Date(sale.date), 'MMM dd, yyyy')
                        : sale.createdAt
                        ? format(new Date(sale.createdAt), 'MMM dd, yyyy')
                        : 'N/A'}
                    </Text>
                  </View>
                ))}
                {filteredBySearch.length > 200 && (
                  <Text className="text-center text-gray-500 text-sm mt-4">
                    Showing first 200 of {filteredBySearch.length} records
                  </Text>
                )}
              </View>
            )}
          </Card>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
