# Quick Reference Guide - Simplified Dashboard App

## 🚀 Quick Start Commands

```bash
# Install dependencies
npm install

# Start development server
npm start

# Build for production
npm run build
```

---

## 📊 Key Statistics

| Stat | Description | Source |
|------|-------------|--------|
| Total Students | Active student count | Redux: `state.students` |
| Total Staff | Active staff count | Redux: `state.teachers` |
| Total Revenue | Sum of all payments | Calculated from student finance |
| Outstanding Fees | Unpaid fees total | Calculated from student balance |
| Net Income | Revenue - Expenses | Calculated |
| Attendance Rate | Average attendance % | Calculated from attendance data |

---

## ⚡ Quick Actions

| Action | Component | API Endpoint |
|--------|-----------|--------------|
| Add Student | `AddStudentDialog` | `POST /api/students/registerstudent` |
| Process Payment | `ProcessPaymentDialog` | `POST /api/students/payfees/` |
| Mark Attendance | `MarkAttendanceDialog` | `POST /api/students/attendance` |
| Add Expense | `AddExpenseDialog` | `POST /api/expenditure/` |
| Send Announcement | `SendAnnouncementDialog` | `POST /api/announcements/` |
| View Reports | Navigation | Reports page |

---

## 📈 Charts Available

1. **Revenue Chart** - Monthly revenue and expenses trend
2. **Student Distribution** - Pie chart by class
3. **Attendance Chart** - Daily/weekly attendance trends
4. **Financial Overview** - Summary cards with metrics

---

## 🔧 Component Locations

```
src/
├── components/
│   ├── Dashboard/
│   │   ├── StatCard.jsx
│   │   ├── QuickActions.jsx
│   │   └── RecentActivity.jsx
│   ├── Charts/
│   │   ├── RevenueChart.jsx
│   │   ├── AttendanceChart.jsx
│   │   ├── StudentDistribution.jsx
│   │   └── FinancialOverview.jsx
│   ├── Students/
│   │   └── AddStudentDialog.jsx
│   ├── Financial/
│   │   ├── ProcessPaymentDialog.jsx
│   │   └── AddExpenseDialog.jsx
│   ├── Attendance/
│   │   └── MarkAttendanceDialog.jsx
│   └── Communication/
│       └── SendAnnouncementDialog.jsx
└── pages/
    └── Dashboard.jsx
```

---

## 🔌 API Endpoints Quick Reference

### Students
- `POST /api/students/getstudentdata/` - Get all students
- `POST /api/students/registerstudent` - Add student
- `POST /api/students/payfees/` - Process payment
- `POST /api/students/attendance` - Mark attendance

### Classes
- `POST /api/class/getclassdata/` - Get all classes

### Financial
- `POST /api/expenditure/` - Add expense
- `POST /api/expenditure/getexpenses` - Get expenses

### Communication
- `POST /api/announcements/` - Send announcement

---

## 🎨 Color Scheme

| Purpose | Color | Hex Code |
|--------|-------|----------|
| Primary | Blue | #1976d2 |
| Success | Green | #2e7d32 |
| Warning | Orange | #ed6c02 |
| Error | Red | #d32f2f |
| Info | Purple | #7b1fa2 |
| Secondary | Light Blue | #0288d1 |

---

## 📝 Form Fields Reference

### Add Student
- ✅ Last Name (required)
- ✅ Other Names (required)
- ✅ Gender (required)
- ✅ Date of Birth (required)
- ✅ Class (required)
- Parent Name
- Parent Phone
- Parent Email
- Address

### Process Payment
- ✅ Student (required)
- ✅ Amount (required)
- Payment Method
- Receipt Number

### Mark Attendance
- ✅ Class (required)
- ✅ Date (required)
- Student Status (Present/Absent)

---

## 🔄 Redux State Structure

```javascript
{
  students: [],      // All students
  teachers: [],      // All staff
  class: [],        // All classes
  expenses: [],     // All expenses
  schooldetails: [], // School info
  admin: {}         // Current admin user
}
```

---

## 🐛 Common Issues & Solutions

| Issue | Solution |
|-------|----------|
| Charts not showing | Check Redux data, verify chart data format |
| API calls failing | Verify API URL, check authentication token |
| Forms not submitting | Check required fields, verify validation |
| Data not updating | Refresh Redux state after operations |

---

## 📞 Support Resources

- **README.md** - Complete documentation
- **SETUP_GUIDE.md** - Installation guide
- **API_DOCUMENTATION.md** - API reference
- **FEATURES.md** - Feature list

---

## ⏱️ Common Tasks Time Estimates

| Task | Time |
|------|------|
| Add Student | 30 seconds |
| Process Payment | 20 seconds |
| Mark Attendance (Class) | 1-2 minutes |
| Add Expense | 30 seconds |
| Send Announcement | 1 minute |
| View Statistics | Instant |

---

## 🎯 Keyboard Shortcuts (Future)

- `Ctrl/Cmd + K` - Quick actions menu
- `Ctrl/Cmd + N` - Add new student
- `Ctrl/Cmd + P` - Process payment
- `Ctrl/Cmd + A` - Mark attendance
- `Esc` - Close dialog

---

## 📊 Data Calculation Formulas

### Total Revenue
```javascript
students.reduce((sum, student) => {
  return sum + student.finance[0].payment
    .reduce((pSum, p) => pSum + p.amountpaid, 0);
}, 0);
```

### Outstanding Fees
```javascript
students.reduce((sum, student) => {
  return sum + (student.finance[0].balance || 0);
}, 0);
```

### Net Income
```javascript
totalRevenue - totalExpenses;
```

### Attendance Rate
```javascript
(presentCount / totalCount) * 100;
```

---

**Last Updated**: 2025  
**Version**: 1.0.0
