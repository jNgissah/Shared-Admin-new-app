export interface FinancialMetrics {
  totalRevenue: number;
  totalExpenses: number;
  netIncome: number;
  cashBalance: number;
  outstandingFees: number;
  profitMargin: number;
}

export interface RevenueBreakdown {
  schoolFees: number;
  canteenFees: number;
  sales: number;
  otherIncome: number;
  total: number;
}

export interface ExpenseBreakdown {
  salaries: number;
  administrative: number;
  utilities: number;
  maintenance: number;
  supplies: number;
  otherExpenses: number;
  total: number;
}

export interface MonthlyTrend {
  month: string;
  revenue: number;
  expenses: number;
  net: number;
}

import { isDateInRange } from './helpers';

export const calculateFinancialMetrics = (
  students: any[],
  teachers: any[],
  expenses: any[],
  sales: any[],
  assets: any[] = [],
  startDate: Date | null = null,
  endDate: Date | null = null
): FinancialMetrics => {
  // Calculate School Fees Revenue
  const schoolFeesRevenue = students.reduce((sum, student) => {
    if (student.finance && student.finance.length > 0) {
      const latest = student.finance[student.finance.length - 1];
      if (latest.payment && Array.isArray(latest.payment)) {
        return sum + latest.payment.reduce((pSum, p) => {
          if (p.des !== 'Discount' && isDateInRange(p.date, startDate, endDate)) {
            return pSum + (parseFloat(p.amountpaid) || 0);
          }
          return pSum;
        }, 0);
      }
    }
    return sum;
  }, 0);

  // Calculate Outstanding Fees
  const outstandingFees = students.reduce((sum, student) => {
    if (student.finance && student.finance.length > 0) {
      const latest = student.finance[student.finance.length - 1];
      return sum + (parseFloat(latest.balance) || 0);
    }
    return sum;
  }, 0);

  // Calculate Canteen Fees (from student charges)
  const canteenFees = students.reduce((sum, student) => {
    if (student.finance && student.finance.length > 0) {
      const latest = student.finance[student.finance.length - 1];
      if (latest.charges && Array.isArray(latest.charges)) {
        return sum + latest.charges.reduce((cSum, charge) => {
          const type = (charge.type || '').toLowerCase();
          const desc = (charge.description || '').toLowerCase();
          if (type.includes('canteen') || desc.includes('canteen')) {
            return cSum + (parseFloat(charge.amount) || 0);
          }
          return cSum;
        }, 0);
      }
    }
    return sum;
  }, 0);

  // Calculate Sales Revenue
  const salesRevenue = sales.reduce((sum, sale) => {
    if (isDateInRange(sale.date || sale.createdAt || sale.timestamp, startDate, endDate)) {
      return sum + (parseFloat(sale.totalAmount) || parseFloat(sale.amount) || parseFloat(sale.total) || 0);
    }
    return sum;
  }, 0);

  // Calculate Salaries
  const totalSalaries = teachers.reduce((sum, teacher) => {
    return sum + (parseFloat(teacher.salary) || 0);
  }, 0);

  // Calculate Expenses by Category
  const expenseBreakdown = expenses.reduce((acc, exp) => {
    if (!isDateInRange(exp.date, startDate, endDate)) {
      return acc;
    }
    const amount = parseFloat(exp.amountspent) || 0;
    const purpose = ((exp.purpose || exp.description || exp.category || '') as string).toLowerCase();
    
    if (purpose.includes('administrative') || purpose.includes('admin')) {
      acc.administrative += amount;
    } else if (purpose.includes('utility') || purpose.includes('electric') || purpose.includes('water')) {
      acc.utilities += amount;
    } else if (purpose.includes('maintenance') || purpose.includes('repair')) {
      acc.maintenance += amount;
    } else if (purpose.includes('supply') || purpose.includes('material')) {
      acc.supplies += amount;
    } else {
      acc.otherExpenses += amount;
    }
    
    return acc;
  }, {
    administrative: 0,
    utilities: 0,
    maintenance: 0,
    supplies: 0,
    otherExpenses: 0
  });

  const totalExpenses = totalSalaries + 
    expenseBreakdown.administrative +
    expenseBreakdown.utilities +
    expenseBreakdown.maintenance +
    expenseBreakdown.supplies +
    expenseBreakdown.otherExpenses;

  const totalRevenue = schoolFeesRevenue + canteenFees + salesRevenue;
  const netIncome = totalRevenue - totalExpenses;
  const profitMargin = totalRevenue > 0 ? (netIncome / totalRevenue) * 100 : 0;
  const cashBalance = 50000 + totalRevenue - totalExpenses; // Base cash

  return {
    totalRevenue,
    totalExpenses,
    netIncome,
    cashBalance,
    outstandingFees,
    profitMargin
  };
};

export const calculateRevenueBreakdown = (
  students: any[],
  sales: any[],
  startDate: Date | null = null,
  endDate: Date | null = null
): RevenueBreakdown => {
  // School Fees
  const schoolFees = students.reduce((sum, student) => {
    if (student.finance && student.finance.length > 0) {
      const latest = student.finance[student.finance.length - 1];
      if (latest.payment && Array.isArray(latest.payment)) {
        return sum + latest.payment.reduce((pSum, p) => {
          if (p.des !== 'Discount' && isDateInRange(p.date, startDate, endDate)) {
            return pSum + (parseFloat(p.amountpaid) || 0);
          }
          return pSum;
        }, 0);
      }
    }
    return sum;
  }, 0);

  // Canteen Fees
  const canteenFees = students.reduce((sum, student) => {
    if (student.finance && student.finance.length > 0) {
      const latest = student.finance[student.finance.length - 1];
      if (latest.charges && Array.isArray(latest.charges)) {
        return sum + latest.charges.reduce((cSum, charge) => {
          const type = (charge.type || '').toLowerCase();
          const desc = (charge.description || '').toLowerCase();
          if (type.includes('canteen') || desc.includes('canteen')) {
            return cSum + (parseFloat(charge.amount) || 0);
          }
          return cSum;
        }, 0);
      }
    }
    return sum;
  }, 0);

  // Sales
  const salesAmount = sales.reduce((sum, sale) => {
    if (isDateInRange(sale.date || sale.createdAt || sale.timestamp, startDate, endDate)) {
      return sum + (parseFloat(sale.totalAmount) || parseFloat(sale.amount) || parseFloat(sale.total) || 0);
    }
    return sum;
  }, 0);

  // Other Income (admission fees, printing, etc.)
  const otherIncome = students.reduce((sum, student) => {
    if (student.finance && student.finance.length > 0) {
      const latest = student.finance[student.finance.length - 1];
      if (latest.charges && Array.isArray(latest.charges)) {
        return sum + latest.charges.reduce((cSum, charge) => {
          const type = (charge.type || '').toLowerCase();
          const desc = (charge.description || '').toLowerCase();
          if (type.includes('admission') || type.includes('printing') || 
              type.includes('book') || type.includes('uniform') ||
              desc.includes('admission') || desc.includes('printing')) {
            return cSum + (parseFloat(charge.amount) || 0);
          }
          return cSum;
        }, 0);
      }
    }
    return sum;
  }, 0);

  const total = schoolFees + canteenFees + salesAmount + otherIncome;

  return {
    schoolFees,
    canteenFees,
    sales: salesAmount,
    otherIncome,
    total
  };
};

export const calculateExpenseBreakdown = (
  teachers: any[],
  expenses: any[],
  startDate: Date | null = null,
  endDate: Date | null = null
): ExpenseBreakdown => {
  // Salaries
  const salaries = teachers.reduce((sum, teacher) => {
    return sum + (parseFloat(teacher.salary) || 0);
  }, 0);

  // Categorize Expenses
  const breakdown = expenses.reduce((acc, exp) => {
    if (!isDateInRange(exp.date, startDate, endDate)) {
      return acc;
    }
    const amount = parseFloat(exp.amountspent) || 0;
    const purpose = ((exp.purpose || exp.description || exp.category || '') as string).toLowerCase();
    
    if (purpose.includes('administrative') || purpose.includes('admin')) {
      acc.administrative += amount;
    } else if (purpose.includes('utility') || purpose.includes('electric') || purpose.includes('water')) {
      acc.utilities += amount;
    } else if (purpose.includes('maintenance') || purpose.includes('repair')) {
      acc.maintenance += amount;
    } else if (purpose.includes('supply') || purpose.includes('material')) {
      acc.supplies += amount;
    } else {
      acc.otherExpenses += amount;
    }
    
    return acc;
  }, {
    administrative: 0,
    utilities: 0,
    maintenance: 0,
    supplies: 0,
    otherExpenses: 0
  });

  const total = salaries + 
    breakdown.administrative +
    breakdown.utilities +
    breakdown.maintenance +
    breakdown.supplies +
    breakdown.otherExpenses;

  return {
    salaries,
    ...breakdown,
    total
  };
};

// Calculate monthly trends
export const calculateMonthlyTrends = (
  students: any[],
  expenses: any[],
  sales: any[],
  startDate: Date | null = null,
  endDate: Date | null = null
): MonthlyTrend[] => {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const currentYear = new Date().getFullYear();

  return months.map((month, index) => {
    let revenue = 0;
    let expense = 0;

    // Monthly revenue from student payments
    students.forEach((student) => {
      if (student.finance && student.finance.length > 0) {
        student.finance.forEach((finance) => {
          if (finance.payment && Array.isArray(finance.payment)) {
            finance.payment.forEach((payment) => {
              if (payment.date) {
                const date = new Date(payment.date);
                if (date.getMonth() === index && date.getFullYear() === currentYear) {
                  if (payment.des !== 'Discount' && isDateInRange(payment.date, startDate, endDate)) {
                    revenue += parseFloat(payment.amountpaid) || 0;
                  }
                }
              }
            });
          }
        });
      }
    });

    // Monthly expenses
    expenses.forEach((exp) => {
      if (exp.date) {
        const date = new Date(exp.date);
        if (date.getMonth() === index && date.getFullYear() === currentYear) {
          if (isDateInRange(exp.date, startDate, endDate)) {
            expense += parseFloat(exp.amountspent) || 0;
          }
        }
      }
    });

    return {
      month,
      revenue: Math.round(revenue),
      expenses: Math.round(expense),
      net: Math.round(revenue - expense)
    };
  });
};
