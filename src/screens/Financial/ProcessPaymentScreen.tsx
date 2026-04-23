import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  Modal,
  Platform,
  ToastAndroid,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSelector, useDispatch } from 'react-redux';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import axiosInstance from '../../services/api';
import { API_CONFIG } from '../../utils/constants';
import { formatCurrency } from '../../utils/helpers';
import store, { fetchBulkData } from '../../redux/store';
import { getClassFeesByClassname, getOtherChargesSumForClass } from '../../utils/classFees';
import {
  isSchoolFeesPayment,
  isCanteenPaymentDes,
  isOtherChargePayment,
} from '../../utils/paymentClassification';
import {
  getCanteenChargeDescriptionsForClass,
  buildCanteenLineSummary,
  getCanteenMaxPayForStudent,
  computeTermBalanceForStudent,
  getTermValueForFinance,
} from '../../utils/canteenPayment';

type PaymentTab = 'school_fees' | 'canteen' | 'other_charges' | 'salaries';

function getStudentsArrayFromStore(): any[] {
  const st = (store.getState() as any).students;
  if (!st) return [];
  if (Array.isArray(st)) return st;
  if (st.data && Array.isArray(st.data)) return st.data;
  return [];
}

function getTeachersArrayFromStore(): any[] {
  const t = (store.getState() as any).teachers;
  if (!t) return [];
  if (Array.isArray(t)) return t;
  if (t.data && Array.isArray(t.data)) return t.data;
  return [];
}

function computeTeacherNetPay(finance: any[] | undefined | null): number {
  if (!finance?.[0]) return 0;
  const f = finance[0];
  const base = parseFloat(String(f.basesalary)) || 0;
  const bonuses = Array.isArray(f.salarybonuses)
    ? f.salarybonuses.reduce((s: number, b: any) => s + (parseFloat(String(b?.amount)) || 0), 0)
    : 0;
  const deductions = Array.isArray(f.deductions)
    ? f.deductions.reduce((s: number, b: any) => s + (parseFloat(String(b?.amount)) || 0), 0)
    : 0;
  return Math.max(0, base + bonuses - deductions);
}

async function getSchoolIdFromSession(adminSchoolId: string | undefined | null): Promise<string | null> {
  if (adminSchoolId) return String(adminSchoolId);
  try {
    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
      const raw = localStorage.getItem('user_sis');
      if (!raw) return null;
      return JSON.parse(raw).schoolID ?? null;
    }
    const raw = await AsyncStorage.getItem('user_sis');
    if (!raw) return null;
    return JSON.parse(raw).schoolID ?? null;
  } catch {
    return null;
  }
}

interface Student {
  _id: string;
  ID: string;
  lastname: string;
  othernames: string;
  class_: string;
  finance?: Array<{
    term: string;
    totalfees: number;
    balance: number;
    payment: Array<{
      date: string;
      amountpaid: number;
      des: string;
    }>;
  }>;
  motherlastname?: string;
  motherothernames?: string;
  mothercontact?: string;
  fatherlastname?: string;
  fatherothername?: string;
  fathercontact?: string;
  guardianlastname?: string;
  guardianothername?: string;
  guardiancontact?: string;
}

const PAYMENT_TABS: { id: PaymentTab; label: string }[] = [
  { id: 'school_fees', label: 'School fees' },
  { id: 'canteen', label: 'Canteen fees' },
  { id: 'other_charges', label: 'Other charges' },
  { id: 'salaries', label: 'Salaries' },
];

export default function ProcessPaymentScreen({ navigation, route }: any) {
  const dispatch = useDispatch();
  const studentsState = useSelector((state: any) => state.students);
  const teachersState = useSelector((state: any) => state.teachers);
  const classesState = useSelector((state: any) => state.class);
  const schooldetailsState = useSelector((state: any) => state.schooldetails);
  const admin = useSelector((state: any) => state.admin || {});

  // Normalize classes to always be an array
  const classes = useMemo(() => {
    if (!classesState) return [];
    if (Array.isArray(classesState)) return classesState;
    if (classesState.data && Array.isArray(classesState.data)) return classesState.data;
    return [];
  }, [classesState]);

  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [selectedTerm, setSelectedTerm] = useState<string>('');
  const [selectedCharge, setSelectedCharge] = useState<string>('School Fees');
  const [amountPaid, setAmountPaid] = useState<string>('');
  const [paidBy, setPaidBy] = useState<'Mother' | 'Father' | 'Others'>('Mother');
  const [paidByName, setPaidByName] = useState<string>('');
  const [paidByContact, setPaidByContact] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState('');
  const [showStudentPicker, setShowStudentPicker] = useState(false);
  const [showTermPicker, setShowTermPicker] = useState(false);
  const [showChargePicker, setShowChargePicker] = useState(false);
  /** Canteen tab: one amount applied per selected student, then payfees for each. */
  const [canteenSelectedIds, setCanteenSelectedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  /** Short-lived success copy shown after any successful payment; data is refreshed first. */
  const [successBanner, setSuccessBanner] = useState<string | null>(null);
  const [paymentTab, setPaymentTab] = useState<PaymentTab>('school_fees');
  const [selectedTeacher, setSelectedTeacher] = useState<any | null>(null);
  const [showTeacherPicker, setShowTeacherPicker] = useState(false);
  const [teacherSearchTerm, setTeacherSearchTerm] = useState('');
  const [payMonth, setPayMonth] = useState(() => format(new Date(), 'MMMM yyyy'));
  const [salaryAmount, setSalaryAmount] = useState('');

  const teachers = useMemo(() => {
    if (!teachersState) return [];
    if (Array.isArray(teachersState)) return teachersState;
    if (teachersState.data && Array.isArray(teachersState.data)) return teachersState.data;
    return [];
  }, [teachersState]);

  // Normalize students to always be an array
  const students = useMemo(() => {
    if (!studentsState) return [];
    if (Array.isArray(studentsState)) return studentsState;
    if (studentsState.data && Array.isArray(studentsState.data)) return studentsState.data;
    return [];
  }, [studentsState]);

  const canteenBatchStudents = useMemo(() => {
    if (!canteenSelectedIds.length) return [] as Student[];
    return canteenSelectedIds
      .map((id) => students.find((s: any) => s._id === id))
      .filter(Boolean) as Student[];
  }, [canteenSelectedIds, students]);

  const prevTabRef = useRef<PaymentTab | null>(null);
  useEffect(() => {
    if (paymentTab !== 'canteen') {
      setCanteenSelectedIds([]);
    }
  }, [paymentTab]);

  useEffect(() => {
    if (prevTabRef.current !== 'canteen' && paymentTab === 'canteen' && canteenSelectedIds.length === 0 && selectedStudent?._id) {
      setCanteenSelectedIds([selectedStudent._id]);
    }
    prevTabRef.current = paymentTab;
  }, [paymentTab, canteenSelectedIds.length, selectedStudent?._id]);

  const studentForFinances = useMemo((): Student | null => {
    if (paymentTab === 'canteen') {
      return canteenBatchStudents[0] ?? null;
    }
    return selectedStudent;
  }, [paymentTab, canteenBatchStudents, selectedStudent]);

  const payerForContacts = useMemo((): Student | null => {
    if (paymentTab === 'canteen' && canteenBatchStudents[0]) {
      return canteenBatchStudents[0];
    }
    return selectedStudent;
  }, [paymentTab, canteenBatchStudents, selectedStudent]);

  // Preselect student when opened with `student` in params (e.g. from student details)
  const paramStudentId = route?.params?.student?._id as string | undefined;
  useEffect(() => {
    if (!paramStudentId) return;
    setSelectedStudent((prev) => {
      if (prev && prev._id !== paramStudentId) return prev;
      const fromStore = students.find((st: any) => st._id === paramStudentId);
      const s = route?.params?.student as Student | undefined;
      return (fromStore || s || null) as Student | null;
    });
  }, [paramStudentId, students, route?.params?.student]);

  // Normalize schooldetails so we always have a single school object or null
  const schooldetails = useMemo(() => {
    const sd = schooldetailsState;
    if (!sd) return null;

    // If slice is already a single school object with terms
    if (sd.terms || sd.country || sd.schoolname) {
      return sd;
    }

    // If slice is { data: { ...school } }
    if (sd.data && !Array.isArray(sd.data)) {
      return sd.data;
    }

    // If slice is { data: [ ...schools ] }
    if (sd.data && Array.isArray(sd.data)) {
      return sd.data[0] || null;
    }

    // If slice is an array of schools
    if (Array.isArray(sd)) {
      return sd[0] || null;
    }

    return null;
  }, [schooldetailsState]);

  // Get country from school details
  const schoolCountry = useMemo(() => {
    if (schooldetails && schooldetails.country) {
      return schooldetails.country;
    }
    return 'GH'; // Default to Ghana
  }, [schooldetails]);

  // Helper function to get term display (handles both string and object formats)
  const getTermDisplay = (term: any): string => {
    if (!term) return 'No term';
    
    // If it's a string, return as is
    if (typeof term === 'string') {
      return term;
    }
    
    // If it's an object with name property
    if (typeof term === 'object' && term !== null && term.name) {
      // Format with dates if available
      if (term.startMonth && term.startYear && term.endMonth && term.endYear) {
        const monthNames = [
          'January', 'February', 'March', 'April', 'May', 'June',
          'July', 'August', 'September', 'October', 'November', 'December'
        ];
        const startMonth = monthNames[term.startMonth - 1] || term.startMonth;
        const endMonth = monthNames[term.endMonth - 1] || term.endMonth;
        return `${term.name} (${startMonth} ${term.startYear} - ${endMonth} ${term.endYear})`;
      }
      return term.name;
    }
    
    // Handle legacy format with term and year properties
    if (typeof term === 'object' && term !== null && term.term && term.year) {
      return `${term.term} ${term.year}`;
    }
    
    return String(term);
  };

  // Helper function to get term value for comparison
  const getTermValue = (term: any): string => {
    if (typeof term === 'string') {
      return term;
    }
    if (typeof term === 'object' && term !== null) {
      if (term.name) {
        return term.name;
      }
      if (term.term && term.year) {
        return `${term.term}_${term.year}`;
      }
    }
    return String(term);
  };

  // When opening from student details, default the term to the latest school term
  const currentTermValueMemo = useMemo(() => {
    if (schooldetails && Array.isArray(schooldetails.terms) && schooldetails.terms.length > 0) {
      const lastTerm = schooldetails.terms[schooldetails.terms.length - 1];
      return getTermValue(lastTerm);
    }
    return '';
  }, [schooldetails]);
  useEffect(() => {
    if (!paramStudentId || !currentTermValueMemo) return;
    setSelectedTerm((t) => (t ? t : currentTermValueMemo));
  }, [paramStudentId, currentTermValueMemo]);

  // Get current term - properly handle both formats
  const getCurrentTerm = (): string => {
    if (schooldetails && Array.isArray(schooldetails.terms) && schooldetails.terms.length > 0) {
      const lastTerm = schooldetails.terms[schooldetails.terms.length - 1];
      return getTermValue(lastTerm);
    }
    return '';
  };

  // Get available terms - properly handle both formats
  const availableTerms = useMemo(() => {
    if (schooldetails && Array.isArray(schooldetails.terms)) {
      return schooldetails.terms.map((term: any) => ({
        value: getTermValue(term),
        display: getTermDisplay(term),
        originalTerm: term, // Keep original for reference
      }));
    }
    return [];
  }, [schooldetails]);

  // Get current term value as a memoized value
  const currentTermValue = useMemo(() => getCurrentTerm(), [schooldetails]);

  // Auto-select current term when component mounts or when terms change (only if no term is selected)
  useEffect(() => {
    if (availableTerms.length > 0 && !selectedTerm) {
      if (currentTermValue) {
        setSelectedTerm(currentTermValue);
      } else {
        // If no current term, select the last term (most recent)
        setSelectedTerm(availableTerms[availableTerms.length - 1].value);
      }
    }
  }, [availableTerms.length, currentTermValue]); // Only trigger when terms count or current term changes

  // Get available charges for selected student's class
  const availableCharges = useMemo(() => {
    const charges = ['School Fees'];
    if (studentForFinances && Array.isArray(classes)) {
      const studentClass = classes.find((c: any) => c.classname === studentForFinances.class_);
      if (studentClass && studentClass.othercharges && studentClass.othercharges[0]) {
        if (Array.isArray(studentClass.othercharges[0])) {
          studentClass.othercharges[0].forEach((charge: any) => {
            if (charge.description && !charges.includes(charge.description)) {
              charges.push(charge.description);
            }
          });
        }
      }
    }
    return charges;
  }, [studentForFinances, classes]);

  /**
   * Canteen tab: same source as shared admin `tablecanteen.js` Pay Fees — class `othercharges`
   * rows whose description is canteen (e.g. contains "canteen"), else default "Canteen".
   */
  const canteenChargeOptions = useMemo(() => {
    if (paymentTab === 'canteen' && canteenBatchStudents.length > 0) {
      const set = new Set<string>();
      for (const s of canteenBatchStudents) {
        for (const d of getCanteenChargeDescriptionsForClass(classes, s.class_)) {
          set.add(d);
        }
      }
      if (set.size > 0) return Array.from(set);
    }
    return getCanteenChargeDescriptionsForClass(
      classes,
      studentForFinances?.class_ ?? selectedStudent?.class_
    );
  }, [paymentTab, canteenBatchStudents, classes, studentForFinances?.class_, selectedStudent?.class_]);

  /** Charge descriptions allowed for the active student-payment tab. */
  const chargesForTab = useMemo(() => {
    if (paymentTab === 'canteen') return canteenChargeOptions;
    if (!availableCharges.length) return availableCharges;
    if (paymentTab === 'school_fees') {
      return availableCharges.filter((c) => isSchoolFeesPayment(c));
    }
    if (paymentTab === 'other_charges') {
      return availableCharges.filter((c) => isOtherChargePayment(c) && !isCanteenPaymentDes(c));
    }
    return availableCharges;
  }, [availableCharges, paymentTab, canteenChargeOptions]);

  useEffect(() => {
    if (paymentTab === 'salaries' || !chargesForTab.length) return;
    if (!chargesForTab.includes(selectedCharge)) {
      setSelectedCharge(chargesForTab[0]);
    }
  }, [paymentTab, chargesForTab, selectedCharge]);

  const filteredTeachers = useMemo(() => {
    if (!Array.isArray(teachers) || !teachers.length) return [] as any[];
    if (!teacherSearchTerm.trim()) return teachers.slice(0, 40);
    const q = teacherSearchTerm.toLowerCase();
    return teachers
      .filter(
        (t: any) =>
          `${t.othernames || ''} ${t.lastname || ''}`.toLowerCase().includes(q) ||
          String(t.ID || '').toLowerCase().includes(q) ||
          String(t.position || '').toLowerCase().includes(q)
      )
      .slice(0, 40);
  }, [teachers, teacherSearchTerm]);

  const teacherNetPay = useMemo(
    () => computeTeacherNetPay(selectedTeacher?.finance),
    [selectedTeacher]
  );

  // Filter students for search
  const filteredStudents = useMemo(() => {
    if (!Array.isArray(students)) return [];
    const cap = paymentTab === 'canteen' ? 100 : 10;

    if (!searchTerm) return students.slice(0, cap);

    const searchLower = searchTerm.toLowerCase();
    return (students as Student[]).filter(student =>
      student.lastname?.toLowerCase().includes(searchLower) ||
      student.othernames?.toLowerCase().includes(searchLower) ||
      student.ID?.toLowerCase().includes(searchLower)
    ).slice(0, cap);
  }, [students, searchTerm, paymentTab]);

  const hasFeeStudentSelection = paymentTab === 'canteen' ? canteenSelectedIds.length > 0 : !!selectedStudent;

  const financeForSelectedTerm = useMemo(() => {
    if (!studentForFinances?.finance?.length || !selectedTerm) return null;
    return (
      studentForFinances.finance.find((f: any) => {
        const key =
          typeof f.term === 'object' && f.term !== null ? getTermValue(f.term) : String(f.term ?? '');
        return key === selectedTerm || String(f.term) === selectedTerm;
      }) || null
    );
  }, [studentForFinances, selectedTerm]);

  // Calculate student balance and fees (aligned with web `tableschoolfees.js` payfees)
  const studentFinancials = useMemo(() => {
    if (!studentForFinances || !selectedTerm) {
      return { totalFees: 0, amountPaid: 0, balance: 0, payments: [], arrears: 0, otherCharges: 0 };
    }

    const baseClass = getClassFeesByClassname(classes, studentForFinances.class_);
    const otherChargesConfig = getOtherChargesSumForClass(classes, studentForFinances.class_);
    const termFinance = financeForSelectedTerm;

    if (!termFinance) {
      const fin = studentForFinances.finance;
      const lastBal =
        Array.isArray(fin) && fin.length > 0
          ? parseFloat(String(fin[fin.length - 1].balance)) || 0
          : 0;
      // First payment in a new term: amount due = class school fees + class add-ons + debt carried from last term record
      const opening = baseClass + otherChargesConfig + lastBal;
      return {
        totalFees: Math.max(0, opening),
        amountPaid: 0,
        balance: Math.max(0, opening),
        payments: [],
        arrears: 0,
        otherCharges: otherChargesConfig,
      };
    }

    const totalFees = parseFloat(String((termFinance as any).totalfees)) || 0;
    const arrears = parseFloat(String((termFinance as any).Arrears)) || 0;
    const rawOther = (termFinance as any).othercharges;
    const otherCharges = typeof rawOther === 'object' && rawOther !== null
      ? 0
      : parseFloat(String(rawOther)) || 0;
    const totalFeesDue = totalFees + arrears + otherCharges;

    const payments = Array.isArray(termFinance.payment) ? termFinance.payment : [];

    const totalPaid = payments.reduce((sum: number, p: any) => {
      if (p.des === 'Discount') return sum;
      return sum + (parseFloat(p.amountpaid) || 0);
    }, 0);

    const balance =
      termFinance.balance != null
        ? parseFloat(String(termFinance.balance))
        : totalFeesDue - totalPaid;

    return {
      totalFees: totalFeesDue,
      amountPaid: totalPaid,
      balance,
      payments: payments.filter((p: any) => p.des !== 'Discount'),
      arrears,
      otherCharges,
    };
  }, [studentForFinances, selectedTerm, classes, financeForSelectedTerm]);

  /** Canteen tab: per-line cap from class + paid toward this label (shared admin canteen fee model). */
  const canteenLineSummary = useMemo(() => {
    if (paymentTab !== 'canteen' || !studentForFinances || !selectedTerm) return null;
    return buildCanteenLineSummary(
      financeForSelectedTerm,
      studentForFinances.class_,
      selectedCharge,
      classes,
      studentFinancials.balance
    );
  }, [
    paymentTab,
    studentForFinances,
    selectedTerm,
    selectedCharge,
    classes,
    financeForSelectedTerm,
    studentFinancials.balance,
  ]);

  /** Max amount user can pay in this flow (canteen tab respects canteen line + term balance; batch = lowest headroom). */
  const effectivePayCap = useMemo(() => {
    if (paymentTab === 'canteen' && selectedTerm && selectedCharge) {
      const list =
        canteenBatchStudents.length > 0
          ? canteenBatchStudents
          : selectedStudent
            ? [selectedStudent]
            : [];
      if (list.length === 0) return 0;
      return Math.min(
        ...list.map((s) => getCanteenMaxPayForStudent(s, selectedTerm, selectedCharge, classes))
      );
    }
    return studentFinancials.balance;
  }, [paymentTab, canteenBatchStudents, selectedStudent, selectedTerm, selectedCharge, classes, studentFinancials.balance]);

  // Get payer information - memoized to avoid multiple calls (contact fallbacks match web tableschoolfees)
  const payerInfo = useMemo(() => {
    if (paidBy === 'Mother' && payerForContacts) {
      return {
        name: `${payerForContacts.motherlastname || ''} ${payerForContacts.motherothernames || ''}`.trim() || 'Mother',
        contact: payerForContacts.mothercontact || payerForContacts.fathercontact || '',
      };
    }
    if (paidBy === 'Father' && payerForContacts) {
      return {
        name: `${payerForContacts.fatherlastname || ''} ${payerForContacts.fatherothername || ''}`.trim() || 'Father',
        contact: payerForContacts.fathercontact || payerForContacts.mothercontact || '',
      };
    }
    return {
      name: paidByName,
      contact: paidByContact,
    };
  }, [paidBy, payerForContacts, paidByName, paidByContact]);

  // Helper function for backward compatibility (used in processPayment)
  const getPayerInfo = () => payerInfo;

  /** Refresh students, teachers, classes, and related slices after a successful payment. */
  const refreshAllData = async (): Promise<boolean> => {
    const schoolID = await getSchoolIdFromSession(admin.schoolID);
    if (!schoolID) return false;
    try {
      const result = await dispatch(fetchBulkData(schoolID) as any);
      return fetchBulkData.fulfilled.match(result);
    } catch (e) {
      console.error('refreshAllData', e);
      return false;
    }
  };

  /** After payment: refresh is already done; update UI from Redux and stay on this screen (no navigation). */
  const showPaymentSuccess = (summaryMessage: string, resetForm: () => void) => {
    if (Platform.OS === 'android') {
      ToastAndroid.show(summaryMessage, ToastAndroid.LONG);
    }
    setSuccessBanner(summaryMessage);
    resetForm();
    setTimeout(() => setSuccessBanner(null), 4500);
  };

  const processSalaryPayment = async () => {
    if (!selectedTeacher?._id) {
      Alert.alert('Error', 'Please select a staff member');
      return;
    }
    const amount = parseFloat(salaryAmount);
    if (!amount || amount <= 0) {
      Alert.alert('Error', 'Please enter a valid amount');
      return;
    }
    if (!payMonth?.trim()) {
      Alert.alert('Error', 'Please enter the pay month (e.g. April 2026)');
      return;
    }
    if (teacherNetPay > 0 && amount - teacherNetPay > 0.01) {
      Alert.alert(
        'Error',
        `Amount cannot exceed net salary for this period (${getCurrencySymbol()}${teacherNetPay.toFixed(2)})`
      );
      return;
    }

    setLoading(true);
    try {
      const sessionSchoolId = await getSchoolIdFromSession(admin.schoolID);
      if (!sessionSchoolId) {
        throw new Error('School session not found. Please log in again.');
      }
      const f0 = selectedTeacher.finance?.[0] || {
        basesalary: 0,
        salarybonuses: [] as any[],
        deductions: [] as any[],
        payment: [] as any[],
      };
      const currentDate = new Date().toISOString().split('T')[0];
      const currentTime = new Date().toTimeString().split(' ')[0];
      const newPay = {
        amount,
        paymonth: payMonth.trim(),
        deductions: f0.deductions,
        bonuses: f0.salarybonuses,
        date: currentDate,
        time: currentTime,
        id: new Date().getTime().toString(),
      };
      const salaryPayload = {
        basesalary: f0.basesalary,
        salarybonuses: f0.salarybonuses,
        deductions: f0.deductions,
        payment: [...(Array.isArray(f0.payment) ? f0.payment : []), newPay],
      };
      const response = await axiosInstance.post(API_CONFIG.ENDPOINTS.TEACHERS.UPDATE_SALARY, {
        id: selectedTeacher._id,
        salary: salaryPayload,
        schoolID: sessionSchoolId,
        status: 'Active',
      });
      if (response.status === 200) {
        const sym =
          (Array.isArray(schooldetails) ? schooldetails[0]?.currency : (schooldetails as any)?.currency) ||
          admin?.currency ||
          '₵';
        const name = `${selectedTeacher.othernames || ''} ${selectedTeacher.lastname || ''}`.trim();
        const summary = `Salary payment saved: ${sym}${amount.toFixed(2)}${name ? ` · ${name}` : ''}. Data updated.`;

        const refreshed = await refreshAllData();
        if (!refreshed) {
          Alert.alert(
            'Payment saved',
            'Could not refresh data from the server. Pull to refresh on the home screen.'
          );
        } else {
          showPaymentSuccess(summary, () => {
            setSalaryAmount('');
            const id = selectedTeacher._id;
            const fresh = getTeachersArrayFromStore().find((t: any) => t._id === id);
            if (fresh) setSelectedTeacher(fresh);
            else {
              setSelectedTeacher(null);
              setPayMonth(format(new Date(), 'MMMM yyyy'));
            }
          });
        }
      }
    } catch (error: any) {
      const errorMessage =
        error.response?.data?.message || error.response?.data?.error || error.message || 'Failed to record salary';
      Alert.alert('Payment failed', String(errorMessage));
    } finally {
      setLoading(false);
    }
  };

  // Process school / canteen / other student fee payment (POST /api/students/payfees/)
  const processPayment = async () => {
    if (paymentTab === 'salaries') {
      return;
    }
    if (chargesForTab.length === 0) {
      Alert.alert('Error', 'No charge types for this tab. Check class setup or try another tab.');
      return;
    }

    const payTargets: Student[] =
      paymentTab === 'canteen'
        ? canteenBatchStudents
        : selectedStudent
          ? [selectedStudent]
          : [];
    if (payTargets.length === 0) {
      Alert.alert('Error', paymentTab === 'canteen' ? 'Please select at least one student' : 'Please select a student');
      return;
    }

    if (!selectedTerm || selectedTerm === 'none') {
      Alert.alert('Error', 'Please select a term');
      return;
    }

    if (!selectedCharge || selectedCharge === 'none') {
      Alert.alert('Error', 'Please select a charge description');
      return;
    }

    const amount = parseFloat(amountPaid);
    if (!amount || amount <= 0) {
      Alert.alert('Error', 'Please enter a valid amount');
      return;
    }

    if (paymentTab === 'canteen' && amount > effectivePayCap) {
      Alert.alert(
        'Error',
        `Amount per student cannot exceed ${getCurrencySymbol()}${effectivePayCap.toFixed(2)} (lowest headroom in this group for this canteen charge and term).`
      );
      return;
    }
    if (paymentTab !== 'canteen' && amount > studentFinancials.balance) {
      Alert.alert(
        'Error',
        `Amount cannot exceed outstanding balance ${getCurrencySymbol()}${studentFinancials.balance.toFixed(2)}.`
      );
      return;
    }

    if (paidBy === 'Others' && (!paidByName || !paidByContact)) {
      Alert.alert('Error', 'Please enter payer name and contact');
      return;
    }

    setLoading(true);

    let lastPaymentData: Record<string, any> | null = null;

    const postPayfeesForStudent = async (payStudent: Student): Promise<void> => {
      const currentDate = new Date().toISOString().split('T')[0];
      const currentTime = new Date().toTimeString().split(' ')[0];
      const receiver = admin.lastname && admin.othernames
        ? `${admin.lastname.toUpperCase()} ${admin.othernames.toUpperCase()}`
        : 'Main Administrator';

      const pInfo = getPayerInfo();
      const termBalance = computeTermBalanceForStudent(payStudent, selectedTerm, classes);
      const newBalance = termBalance - amount;

      const termMatches = (f: any) => {
        const key =
          typeof f.term === 'object' && f.term !== null ? getTermValueForFinance(f.term) : String(f.term ?? '');
        return key === selectedTerm || String(f.term) === selectedTerm;
      };

      const sessionSchoolId = await getSchoolIdFromSession(admin.schoolID);
      if (!sessionSchoolId) {
        throw new Error('School session not found. Please log in again.');
      }

      const paymentData: Record<string, any> = {
        id: payStudent._id,
        ID: (payStudent as any).ID ?? (payStudent as any).id,
        lastname: payStudent.lastname,
        othername: payStudent.othernames,
        class: payStudent.class_,
        term: selectedTerm,
        amountpaid: amount,
        balance: newBalance,
        descriptioner: selectedCharge,
        guardianlastname: pInfo.name,
        guardiancontact: pInfo.contact,
        othercontact: '',
        paidby: paidBy === 'Others' ? paidByName : paidBy,
        receiver,
        date: currentDate,
        time: currentTime,
        schoolID: sessionSchoolId,
        smsname: (schooldetails as any)?.smsname || admin.smsname || 'School',
        smsID: (schooldetails as any)?.smsID ?? admin.smsID ?? '',
      };

      const termFinance = payStudent.finance?.find((f: any) => termMatches(f));
      let updatedFinance: Record<string, any>;

      if (!termFinance) {
        const baseClass = getClassFeesByClassname(classes, payStudent.class_);
        const otherC = getOtherChargesSumForClass(classes, payStudent.class_);
        const fees = payStudent.finance || [];
        const lastBal =
          Array.isArray(fees) && fees.length > 0
            ? parseFloat(String(fees[fees.length - 1].balance)) || 0
            : 0;
        const opening = baseClass + otherC + lastBal;
        const balAfter = opening - amount;

        updatedFinance = {
          term: selectedTerm,
          totalfees: baseClass,
          othercharges: otherC,
          balance: balAfter,
          Arrears: 0,
          breakdown: {},
          payment: [
            {
              date: currentDate,
              time: currentTime,
              receiver,
              des: selectedCharge,
              paidby: paidBy === 'Others' ? paidByName : paidBy,
              amountpaid: amount,
              balance: balAfter,
            },
          ],
        };
      } else {
        updatedFinance = {
          ...termFinance,
          balance: newBalance,
          payment: [
            ...(termFinance.payment || []),
            {
              date: currentDate,
              time: currentTime,
              receiver,
              des: selectedCharge,
              paidby: paidBy === 'Others' ? paidByName : paidBy,
              amountpaid: amount,
              balance: newBalance,
            },
          ],
        };
      }

      paymentData.data = [
        ...(payStudent.finance?.filter((f: any) => !termMatches(f)) || []),
        updatedFinance,
      ];

      lastPaymentData = paymentData;
      const response = await axiosInstance.post(API_CONFIG.ENDPOINTS.STUDENTS.PAY_FEES, paymentData);
      if (response.status !== 200) {
        throw new Error('Unexpected response from server');
      }
    };

    try {
      for (const st of payTargets) {
        await postPayfeesForStudent(st);
      }

      const sym = getCurrencySymbol();
      const n = payTargets.length;
      const tabLabel =
        paymentTab === 'canteen'
          ? 'Canteen'
          : paymentTab === 'other_charges'
            ? 'Other charges'
            : 'School fees';
      const names = payTargets
        .map((s) => `${s.othernames || ''} ${s.lastname || ''}`.trim() || 'Student')
        .join(', ');
      const summary =
        n > 1 && paymentTab === 'canteen'
          ? `${tabLabel} payment saved: ${sym}${amount.toFixed(2)} per student, ${n} students (${names}). Data updated.`
          : `${tabLabel} payment saved: ${sym}${amount.toFixed(2)}${names ? ` · ${names}` : ''}. Data updated.`;

      const refreshed = await refreshAllData();
      if (!refreshed) {
        Alert.alert('Payment saved', 'Could not refresh data from the server. Pull to refresh on the home screen.');
      } else {
        showPaymentSuccess(summary, () => {
          setAmountPaid('');
          setPaidByName('');
          setPaidByContact('');
          const all = getStudentsArrayFromStore();
          if (paymentTab === 'canteen' && canteenSelectedIds.length) {
            const byId: Record<string, any> = {};
            all.forEach((s: any) => {
              if (s?._id) byId[s._id] = s;
            });
            setCanteenSelectedIds(canteenSelectedIds.filter((id) => byId[id]));
            const firstFresh = canteenSelectedIds[0] ? byId[canteenSelectedIds[0]] : null;
            if (firstFresh) setSelectedStudent(firstFresh);
          } else {
            const id = payTargets[0]._id;
            const fresh = all.find((s: any) => s._id === id);
            if (fresh) setSelectedStudent(fresh);
          }
        });
      }
    } catch (error: any) {
      console.error('Error processing payment:', error);
      console.error('Payment data that was sent:', JSON.stringify(lastPaymentData ?? {}, null, 2));

      let errorMessage = 'Failed to process payment. Please try again.';

      if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error.response?.data?.error) {
        errorMessage = error.response.data.error;
      } else if (error.message) {
        errorMessage = error.message;
      }

      Alert.alert('Payment Failed', errorMessage);
    } finally {
      setLoading(false);
    }
  };

  // Currency symbol: school details may be a single object or a row array
  const getCurrencySymbol = () => {
    const sd: any = schooldetails;
    if (sd) {
      if (Array.isArray(sd) && sd[0]?.currency) return sd[0].currency;
      if (sd.currency) return sd.currency;
    }
    if (admin?.currency) return admin.currency;
    return '₵';
  };

  return (
    <SafeAreaView className="flex-1 bg-gray-50">
      {/* Header */}
      <View className="px-4 py-4 border-b border-gray-200 bg-white">
        <View className="flex-row items-center mb-4">
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            className="mr-4 p-2 -ml-2"
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="arrow-back" size={28} color="#0ea5e9" />
          </TouchableOpacity>
          <Text className="text-2xl font-bold text-gray-900">Process Payment</Text>
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="px-2 pb-2"
          contentContainerStyle={{ paddingHorizontal: 8, alignItems: 'center' }}
        >
          {PAYMENT_TABS.map((t) => {
            const active = paymentTab === t.id;
            return (
              <TouchableOpacity
                key={t.id}
                onPress={() => setPaymentTab(t.id)}
                className={`px-4 py-2 mr-2 rounded-full border ${
                  active ? 'bg-primary-600 border-primary-600' : 'bg-white border-gray-200'
                }`}
                activeOpacity={0.7}
              >
                <Text className={`text-sm font-semibold ${active ? 'text-white' : 'text-gray-700'}`}>
                  {t.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {successBanner && (
        <View className="mx-4 mt-0 mb-1 px-4 py-3 bg-green-600 rounded-b-xl">
          <View className="flex-row items-center justify-center">
            <Ionicons name="checkmark-circle" size={20} color="#fff" style={{ marginRight: 8 }} />
            <Text className="text-white text-sm font-semibold text-center flex-1">{successBanner}</Text>
          </View>
        </View>
      )}

      <ScrollView className="flex-1">
        <View className="px-4 py-6">
          {paymentTab === 'salaries' ? (
            <>
              <Card className="mb-4">
                <Text className="text-sm font-medium text-gray-700 mb-2">Select staff *</Text>
                <TouchableOpacity
                  className="bg-gray-100 rounded-lg px-4 py-3 border border-gray-300"
                  onPress={() => setShowTeacherPicker(true)}
                >
                  {selectedTeacher ? (
                    <View className="flex-row items-center justify-between">
                      <View className="flex-1">
                        <Text className="text-gray-900 font-medium">
                          {`${selectedTeacher.othernames || ''} ${selectedTeacher.lastname || ''}`.trim()}
                        </Text>
                        <Text className="text-gray-600 text-sm mt-1" numberOfLines={1}>
                          {`ID: ${selectedTeacher.ID || 'N/A'} • ${selectedTeacher.positiondescription || selectedTeacher.position || 'Staff'}`}
                        </Text>
                      </View>
                      <Ionicons name="chevron-down" size={20} color="#6B7280" />
                    </View>
                  ) : (
                    <View className="flex-row items-center justify-between">
                      <Text className="text-gray-500">Tap to select staff</Text>
                      <Ionicons name="chevron-down" size={20} color="#6B7280" />
                    </View>
                  )}
                </TouchableOpacity>
                {selectedTeacher && (
                  <View className="mt-4 pt-4 border-t border-gray-200">
                    <Text className="text-sm font-medium text-gray-700 mb-2">Net salary (reference)</Text>
                    <Text className="text-lg font-bold text-gray-900">
                      {getCurrencySymbol()} {teacherNetPay.toFixed(2)}
                    </Text>
                    {teacherNetPay === 0 && (
                      <Text className="text-amber-700 text-xs mt-2">
                        Base pay or finance data may be missing on this profile; you can still enter a payment
                        amount.
                      </Text>
                    )}
                  </View>
                )}
              </Card>
              <Card className="mb-4">
                <Text className="text-sm font-medium text-gray-700 mb-2">Pay month *</Text>
                <TextInput
                  className="bg-gray-100 rounded-lg px-4 py-3 border border-gray-300 text-gray-900"
                  value={payMonth}
                  onChangeText={setPayMonth}
                  placeholder="e.g. April 2026"
                  placeholderTextColor="#9CA3AF"
                />
              </Card>
              <Card className="mb-4">
                <Text className="text-sm font-medium text-gray-700 mb-2">Amount *</Text>
                <View className="flex-row items-center bg-gray-100 rounded-lg px-4 py-3 border border-gray-300">
                  <Text className="text-gray-700 font-medium mr-2">{getCurrencySymbol()}</Text>
                  <TextInput
                    className="flex-1 text-gray-900 text-lg"
                    placeholder="0.00"
                    value={salaryAmount}
                    onChangeText={setSalaryAmount}
                    keyboardType="decimal-pad"
                    placeholderTextColor="#9CA3AF"
                  />
                </View>
                {selectedTeacher && teacherNetPay > 0 && (
                  <TouchableOpacity className="mt-2" onPress={() => setSalaryAmount(teacherNetPay.toFixed(2))}>
                    <Text className="text-primary-600 text-sm font-medium">
                      Pay full net ({getCurrencySymbol()}
                      {teacherNetPay.toFixed(2)})
                    </Text>
                  </TouchableOpacity>
                )}
              </Card>
              <Button
                title={loading ? 'Processing...' : 'Record salary payment'}
                onPress={processSalaryPayment}
                variant="primary"
                size="large"
                loading={loading}
                disabled={loading || !selectedTeacher || !salaryAmount || !payMonth?.trim()}
                className="mt-4"
              />
            </>
          ) : (
            <>
          {paymentTab === 'other_charges' && chargesForTab.length === 0 && (
            <Card className="mb-4 bg-amber-50 border border-amber-200">
              <Text className="text-amber-900 text-sm">
                No &quot;other&quot; charge lines are set up for this class, or all configured lines are
                treated as school or canteen. Configure per-class charges in the main app, or use the School
                fees or Canteen tab.
              </Text>
            </Card>
          )}
          {paymentTab === 'canteen' && (
            <Card className="mb-4 bg-sky-50 border border-sky-200">
              <Text className="text-sky-900 text-sm leading-5">
                Same as the web Canteen fees flow: use the class canteen line (other charges), post against
                the term with {' '}
                <Text className="font-semibold">POST /api/students/payfees</Text> (description = canteen) so
                it appears on canteen reports. You can select <Text className="font-semibold">multiple</Text>{' '}
                students and enter <Text className="font-semibold">one amount per student</Text>; we submit
                one payment for each. Max per student is the lowest limit among the group for this term and
                charge.
              </Text>
            </Card>
          )}
          {/* Student Selection */}
          <Card className="mb-4">
            <Text className="text-sm font-medium text-gray-700 mb-2">
              {paymentTab === 'canteen' ? 'Select students (canteen) *' : 'Select Student *'}
            </Text>
            <TouchableOpacity
              className="bg-gray-100 rounded-lg px-4 py-3 border border-gray-300"
              onPress={() => setShowStudentPicker(true)}
            >
              {paymentTab === 'canteen' ? (
                canteenBatchStudents.length > 0 ? (
                  <View className="flex-row items-start justify-between">
                    <View className="flex-1 pr-2">
                      <Text className="text-gray-900 font-medium">
                        {canteenBatchStudents.length} selected
                      </Text>
                      {canteenBatchStudents.map((s) => (
                        <Text key={s._id} className="text-gray-600 text-sm mt-1" numberOfLines={1}>
                          {`• ${`${s.othernames || ''} ${s.lastname || ''}`.trim() || '—'} — ${s.class_ || 'Class'}`}
                        </Text>
                      ))}
                    </View>
                    <Ionicons name="chevron-down" size={20} color="#6B7280" />
                  </View>
                ) : (
                  <View className="flex-row items-center justify-between">
                    <Text className="text-gray-500">Tap to select one or more students</Text>
                    <Ionicons name="chevron-down" size={20} color="#6B7280" />
                  </View>
                )
              ) : selectedStudent ? (
                <View className="flex-row items-center justify-between">
                  <View className="flex-1">
                    <Text className="text-gray-900 font-medium">
                      {`${selectedStudent.othernames || ''} ${selectedStudent.lastname || ''}`.trim()}
                    </Text>
                    <Text className="text-gray-600 text-sm mt-1">
                      {`ID: ${selectedStudent.ID || 'N/A'} • Class: ${selectedStudent.class_ || 'N/A'}`}
                    </Text>
                  </View>
                  <Ionicons name="chevron-down" size={20} color="#6B7280" />
                </View>
              ) : (
                <View className="flex-row items-center justify-between">
                  <Text className="text-gray-500">Tap to select student</Text>
                  <Ionicons name="chevron-down" size={20} color="#6B7280" />
                </View>
              )}
            </TouchableOpacity>

            {/* Student Financial Summary */}
            {hasFeeStudentSelection && selectedTerm && (
              <View className="mt-4 pt-4 border-t border-gray-200">
                <Text className="text-sm font-medium text-gray-700 mb-3">
                  {paymentTab === 'canteen' ? 'Canteen (this term)' : 'Financial Summary'}
                </Text>
                {paymentTab === 'canteen' && canteenLineSummary ? (
                  <>
                    {canteenBatchStudents.length > 1 && (
                      <Text className="text-gray-500 text-xs mb-3">
                        One amount is applied to each of the {canteenBatchStudents.length} students. The max
                        below is the lowest per-student headroom in this group.
                      </Text>
                    )}
                    {canteenLineSummary.cap > 0 && (
                      <>
                        <View className="flex-row justify-between mb-2">
                          <Text className="text-gray-600">Canteen (class line):</Text>
                          <Text className="text-gray-900 font-semibold">
                            {`${getCurrencySymbol()} ${canteenLineSummary.cap.toFixed(2)}`}
                          </Text>
                        </View>
                        <View className="flex-row justify-between mb-2">
                          <Text className="text-gray-600">Paid (this charge):</Text>
                          <Text className="text-success-600 font-semibold">
                            {`${getCurrencySymbol()} ${canteenLineSummary.canteenPaid.toFixed(2)}`}
                          </Text>
                        </View>
                        <View className="flex-row justify-between mb-2">
                          <Text className="text-gray-600">Left on this charge:</Text>
                          <Text className="text-gray-900">
                            {`${getCurrencySymbol()} ${Math.max(0, canteenLineSummary.canteenRemaining).toFixed(2)}`}
                          </Text>
                        </View>
                      </>
                    )}
                    <View className="flex-row justify-between mb-2">
                      <Text className="text-gray-600">Term balance (all):</Text>
                      <Text
                        className={`font-semibold ${
                          studentFinancials.balance > 0 ? 'text-danger-600' : 'text-success-600'
                        }`}
                      >
                        {`${getCurrencySymbol()} ${studentFinancials.balance.toFixed(2)}`}
                      </Text>
                    </View>
                    <View className="flex-row justify-between">
                      <Text className="text-gray-600">You can pay now (max):</Text>
                      <Text className="text-primary-700 font-bold">
                        {`${getCurrencySymbol()} ${effectivePayCap.toFixed(2)}`}
                      </Text>
                    </View>
                  </>
                ) : (
                  <>
                    <View className="flex-row justify-between mb-2">
                      <Text className="text-gray-600">Total Fees:</Text>
                      <Text className="text-gray-900 font-semibold">
                        {`${getCurrencySymbol()} ${studentFinancials.totalFees.toFixed(2)}`}
                      </Text>
                    </View>
                    <View className="flex-row justify-between mb-2">
                      <Text className="text-gray-600">Amount Paid:</Text>
                      <Text className="text-success-600 font-semibold">
                        {`${getCurrencySymbol()} ${studentFinancials.amountPaid.toFixed(2)}`}
                      </Text>
                    </View>
                    <View className="flex-row justify-between">
                      <Text className="text-gray-600">Outstanding Balance:</Text>
                      <Text
                        className={`font-semibold ${
                          studentFinancials.balance > 0 ? 'text-danger-600' : 'text-success-600'
                        }`}
                      >
                        {`${getCurrencySymbol()} ${studentFinancials.balance.toFixed(2)}`}
                      </Text>
                    </View>
                  </>
                )}
              </View>
            )}
          </Card>

          {/* Term Selection */}
          <Card className="mb-4">
            <Text className="text-sm font-medium text-gray-700 mb-2">Select Term *</Text>
            <TouchableOpacity
              className="bg-gray-100 rounded-lg px-4 py-3 border border-gray-300"
              onPress={() => setShowTermPicker(true)}
            >
              {selectedTerm ? (
                <View className="flex-row items-center justify-between">
                  <View className="flex-row items-center flex-1">
                    <Text className="text-gray-900 font-medium">
                      {availableTerms.find((t: { value: string; display: string }) => t.value === selectedTerm)?.display || selectedTerm}
                    </Text>
                    {selectedTerm === getCurrentTerm() && (
                      <View className="ml-2 bg-primary-100 px-2 py-0.5 rounded">
                        <Text className="text-[10px] font-medium text-primary-600">Current</Text>
                      </View>
                    )}
                  </View>
                  <Ionicons name="chevron-down" size={20} color="#6B7280" />
                </View>
              ) : (
                <View className="flex-row items-center justify-between">
                  <Text className="text-gray-500">Tap to select term</Text>
                  <Ionicons name="chevron-down" size={20} color="#6B7280" />
                </View>
              )}
            </TouchableOpacity>
          </Card>

          {/* Charge Description */}
          <Card className="mb-4">
            <Text className="text-sm font-medium text-gray-700 mb-2">
              {paymentTab === 'canteen' ? 'Canteen charge *' : 'Charge Description *'}
            </Text>
            <TouchableOpacity
              className="bg-gray-100 rounded-lg px-4 py-3 border border-gray-300"
              onPress={() => setShowChargePicker(true)}
            >
              <View className="flex-row items-center justify-between">
                <Text className="text-gray-900 font-medium">{selectedCharge}</Text>
                <Ionicons name="chevron-down" size={20} color="#6B7280" />
              </View>
            </TouchableOpacity>
          </Card>

          {/* Amount Paid */}
          <Card className="mb-4">
            <Text className="text-sm font-medium text-gray-700 mb-2">Amount Paid *</Text>
            <View className="flex-row items-center bg-gray-100 rounded-lg px-4 py-3 border border-gray-300">
              <Text className="text-gray-700 font-medium mr-2">{getCurrencySymbol()}</Text>
              <TextInput
                className="flex-1 text-gray-900 text-lg"
                placeholder="0.00"
                value={amountPaid}
                onChangeText={setAmountPaid}
                keyboardType="decimal-pad"
                placeholderTextColor="#9CA3AF"
              />
            </View>
            {hasFeeStudentSelection && selectedTerm && effectivePayCap > 0 && (
              <TouchableOpacity
                className="mt-2"
                onPress={() => setAmountPaid(effectivePayCap.toFixed(2))}
              >
                <Text className="text-primary-600 text-sm font-medium">
                  {paymentTab === 'canteen' ? 'Pay max per student (canteen / term) ' : 'Pay Full Amount '}
                  ({getCurrencySymbol()}
                  {effectivePayCap.toFixed(2)})
                </Text>
              </TouchableOpacity>
            )}
            {amountPaid && hasFeeStudentSelection && selectedTerm && (
              <View className="mt-3 pt-3 border-t border-gray-200">
                <Text className="text-xs text-gray-600 mb-1">
                  {paymentTab === 'canteen' && canteenBatchStudents.length > 1
                    ? 'New term balance (first selected, after this amount each):'
                    : 'New Balance After Payment:'}
                </Text>
                <Text className={`text-lg font-bold ${
                  (studentFinancials.balance - parseFloat(amountPaid || '0')) > 0
                    ? 'text-danger-600'
                    : 'text-success-600'
                }`}>
                  {`${getCurrencySymbol()} ${(studentFinancials.balance - parseFloat(amountPaid || '0')).toFixed(2)}`}
                </Text>
                {paymentTab === 'canteen' && canteenBatchStudents.length > 1 && (
                  <Text className="text-xs text-gray-500 mt-1">
                    Total if all pay this amount: {getCurrencySymbol()}
                    {(
                      parseFloat(amountPaid || '0') * canteenBatchStudents.length
                    ).toFixed(2)}
                  </Text>
                )}
              </View>
            )}
          </Card>

          {/* Paid By */}
          <Card className="mb-4">
            <Text className="text-sm font-medium text-gray-700 mb-3">Paid By *</Text>
            <View className="flex-row mb-3">
              <TouchableOpacity
                className={`flex-1 rounded-lg px-4 py-3 border mr-2 ${
                  paidBy === 'Mother' ? 'bg-primary-600 border-primary-600' : 'bg-gray-100 border-gray-300'
                }`}
                onPress={() => {
                  setPaidBy('Mother');
                  setPaidByName('');
                  setPaidByContact('');
                }}
              >
                <Text className={`text-center font-medium ${
                  paidBy === 'Mother' ? 'text-white' : 'text-gray-700'
                }`}>
                  Mother
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                className={`flex-1 rounded-lg px-4 py-3 border mr-2 ${
                  paidBy === 'Father' ? 'bg-primary-600 border-primary-600' : 'bg-gray-100 border-gray-300'
                }`}
                onPress={() => {
                  setPaidBy('Father');
                  setPaidByName('');
                  setPaidByContact('');
                }}
              >
                <Text className={`text-center font-medium ${
                  paidBy === 'Father' ? 'text-white' : 'text-gray-700'
                }`}>
                  Father
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                className={`flex-1 rounded-lg px-4 py-3 border ${
                  paidBy === 'Others' ? 'bg-primary-600 border-primary-600' : 'bg-gray-100 border-gray-300'
                }`}
                onPress={() => setPaidBy('Others')}
              >
                <Text className={`text-center font-medium ${
                  paidBy === 'Others' ? 'text-white' : 'text-gray-700'
                }`}>
                  Others
                </Text>
              </TouchableOpacity>
            </View>

            {/* Always show payer details section */}
            <View className="mt-3 pt-3 border-t border-gray-200">
              <Text className="text-xs text-gray-600 mb-2 font-medium">Payer Details:</Text>
              
              {paidBy === 'Others' ? (
                <>
                  <View className="mb-3">
                    <Text className="text-sm font-medium text-gray-700 mb-2">Payer Name *</Text>
                    <TextInput
                      className="bg-gray-100 rounded-lg px-4 py-3 border border-gray-300"
                      placeholder="Enter payer name"
                      value={paidByName}
                      onChangeText={setPaidByName}
                      placeholderTextColor="#9CA3AF"
                    />
                  </View>
                  <View>
                    <Text className="text-sm font-medium text-gray-700 mb-2">Payer Contact *</Text>
                    <TextInput
                      className="bg-gray-100 rounded-lg px-4 py-3 border border-gray-300"
                      placeholder="Enter contact number"
                      value={paidByContact}
                      onChangeText={setPaidByContact}
                      keyboardType="phone-pad"
                      placeholderTextColor="#9CA3AF"
                    />
                  </View>
                </>
              ) : payerForContacts ? (
                <View>
                  <View className="mb-2">
                    <Text className="text-xs text-gray-600 mb-1">Name:</Text>
                    <Text className="text-gray-900 font-medium">
                      {payerInfo.name || 'Not available'}
                    </Text>
                  </View>
                  {payerInfo.contact ? (
                    <View>
                      <Text className="text-xs text-gray-600 mb-1">Contact:</Text>
                      <Text className="text-gray-900 font-medium">{payerInfo.contact}</Text>
                    </View>
                  ) : (
                    <Text className="text-gray-500 text-sm italic">Contact information not available</Text>
                  )}
                  {paymentTab === 'canteen' && canteenBatchStudents.length > 1 && (
                    <Text className="text-gray-500 text-xs mt-2">
                      Mother / Father contact uses the first selected student. Use &quot;Others&quot; to type a
                      custom payer.
                    </Text>
                  )}
                </View>
              ) : (
                <View>
                  <Text className="text-gray-500 text-sm">
                    {paymentTab === 'canteen' ? 'Select students to view payer information' : 'Select a student to view payer information'}
                  </Text>
                </View>
              )}
            </View>
          </Card>

          {/* Submit Button */}
          <Button
            title={loading ? 'Processing...' : 'Process payment'}
            onPress={processPayment}
            variant="primary"
            size="large"
            loading={loading}
            disabled={
              loading ||
              !hasFeeStudentSelection ||
              !selectedTerm ||
              !amountPaid ||
              chargesForTab.length === 0 ||
              effectivePayCap <= 0
            }
            className="mt-4"
          />
            </>
          )}
        </View>
      </ScrollView>

      {/* Student Picker Modal */}
      <Modal
        visible={showStudentPicker}
        transparent
        animationType="slide"
        onRequestClose={() => setShowStudentPicker(false)}
      >
        <View className="flex-1 justify-end bg-black/50">
          <View className="bg-white rounded-t-3xl p-6 max-h-[80%]">
            <View className="flex-row items-center justify-between mb-4">
              <View className="flex-1 pr-2">
                <Text className="text-xl font-bold text-gray-900">
                  {paymentTab === 'canteen' ? 'Select students' : 'Select Student'}
                </Text>
                {paymentTab === 'canteen' && (
                  <Text className="text-gray-500 text-sm mt-1">Tap a row to add or remove. Tap Done when ready.</Text>
                )}
              </View>
              <TouchableOpacity onPress={() => setShowStudentPicker(false)}>
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>

            <View className="bg-gray-100 rounded-lg px-4 py-3 mb-4 flex-row items-center">
              <Ionicons name="search" size={20} color="#6B7280" />
              <TextInput
                className="flex-1 ml-3 text-gray-900"
                placeholder="Search by name or ID..."
                value={searchTerm}
                onChangeText={setSearchTerm}
                placeholderTextColor="#9CA3AF"
              />
            </View>

            <ScrollView>
              {filteredStudents.length === 0 ? (
                <View className="py-8 items-center">
                  <Ionicons name="people-outline" size={48} color="#9CA3AF" />
                  <Text className="text-gray-500 mt-4 text-center">
                    {searchTerm ? 'No students found matching your search' : 'No students available'}
                  </Text>
                </View>
              ) : (
                filteredStudents.map((student: Student) => {
                  const canteenPicked = paymentTab === 'canteen' && canteenSelectedIds.includes(student._id);
                  const schoolPicked = paymentTab !== 'canteen' && selectedStudent?._id === student._id;
                  return (
                    <TouchableOpacity
                      key={student._id}
                      className={`p-4 rounded-lg mb-2 flex-row items-center ${
                        canteenPicked || schoolPicked ? 'bg-primary-100' : 'bg-gray-50'
                      }`}
                      onPress={() => {
                        if (paymentTab === 'canteen') {
                          setCanteenSelectedIds((ids) => {
                            if (ids.includes(student._id)) return ids.filter((id) => id !== student._id);
                            return [...ids, student._id];
                          });
                        } else {
                          setSelectedStudent(student);
                          setSelectedTerm(getCurrentTerm());
                          setShowStudentPicker(false);
                          setSearchTerm('');
                        }
                      }}
                    >
                      {paymentTab === 'canteen' && (
                        <Ionicons
                          name={canteenPicked ? 'checkmark-circle' : 'ellipse-outline'}
                          size={22}
                          color={canteenPicked ? '#10B981' : '#9CA3AF'}
                          style={{ marginRight: 10 }}
                        />
                      )}
                      <View className="flex-1">
                        <Text className="text-gray-900 font-semibold">
                          {`${student.othernames || ''} ${student.lastname || ''}`.trim()}
                        </Text>
                        <Text className="text-gray-600 text-sm mt-1">
                          {`ID: ${student.ID || 'N/A'} • Class: ${student.class_ || 'N/A'}`}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  );
                })
              )}
            </ScrollView>
            {paymentTab === 'canteen' && (
              <Button
                title="Done"
                onPress={() => {
                  if (canteenSelectedIds.length) {
                    const first = (students as Student[]).find((s) => s._id === canteenSelectedIds[0]);
                    if (first) setSelectedStudent(first);
                  }
                  setShowStudentPicker(false);
                  setSearchTerm('');
                }}
                variant="primary"
                className="mt-4"
              />
            )}
          </View>
        </View>
      </Modal>

      {/* Term Picker Modal */}
      <Modal
        visible={showTermPicker}
        transparent
        animationType="slide"
        onRequestClose={() => setShowTermPicker(false)}
      >
        <View className="flex-1 justify-end bg-black/50">
          <View className="bg-white rounded-t-3xl p-6">
            <View className="flex-row items-center justify-between mb-4">
              <Text className="text-xl font-bold text-gray-900">Select Term</Text>
              <TouchableOpacity onPress={() => setShowTermPicker(false)}>
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>

            <ScrollView>
              {availableTerms.length === 0 ? (
                <View className="py-8 items-center">
                  <Ionicons name="calendar-outline" size={48} color="#9CA3AF" />
                  <Text className="text-gray-500 mt-4 text-center">No terms available</Text>
                </View>
              ) : (
                availableTerms.map((term: { value: string; display: string }) => (
                  <TouchableOpacity
                    key={term.value}
                    className={`p-4 rounded-lg mb-2 ${
                      selectedTerm === term.value ? 'bg-primary-100' : 'bg-gray-50'
                    }`}
                    onPress={() => {
                      setSelectedTerm(term.value);
                      setShowTermPicker(false);
                    }}
                  >
                    <View className="flex-row items-center">
                      <Text className="text-gray-900 font-semibold">{term.display}</Text>
                      {term.value === getCurrentTerm() && (
                        <View className="ml-2 bg-primary-100 px-2 py-1 rounded">
                          <Text className="text-xs text-primary-600 font-medium">Current</Text>
                        </View>
                      )}
                    </View>
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Charge Picker Modal */}
      <Modal
        visible={showChargePicker}
        transparent
        animationType="slide"
        onRequestClose={() => setShowChargePicker(false)}
      >
        <View className="flex-1 justify-end bg-black/50">
          <View className="bg-white rounded-t-3xl p-6">
            <View className="flex-row items-center justify-between mb-4">
              <Text className="text-xl font-bold text-gray-900">Select Charge</Text>
              <TouchableOpacity onPress={() => setShowChargePicker(false)}>
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>

            <ScrollView>
              {chargesForTab.length === 0 ? (
                <View className="py-8 items-center px-4">
                  <Ionicons name="receipt-outline" size={48} color="#9CA3AF" />
                  <Text className="text-gray-500 mt-4 text-center">
                    No charges for this tab. Configure class-level charges in the main app, or use another tab.
                  </Text>
                </View>
              ) : (
                chargesForTab.map((charge) => (
                  <TouchableOpacity
                    key={charge}
                    className={`p-4 rounded-lg mb-2 ${
                      selectedCharge === charge ? 'bg-primary-100' : 'bg-gray-50'
                    }`}
                    onPress={() => {
                      setSelectedCharge(charge);
                      setShowChargePicker(false);
                    }}
                  >
                    <Text className="text-gray-900 font-semibold">{charge}</Text>
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Teacher Picker (salaries tab) */}
      <Modal
        visible={showTeacherPicker}
        transparent
        animationType="slide"
        onRequestClose={() => setShowTeacherPicker(false)}
      >
        <View className="flex-1 justify-end bg-black/50">
          <View className="bg-white rounded-t-3xl p-6 max-h-[80%]">
            <View className="flex-row items-center justify-between mb-4">
              <Text className="text-xl font-bold text-gray-900">Select staff</Text>
              <TouchableOpacity onPress={() => setShowTeacherPicker(false)}>
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>
            <View className="bg-gray-100 rounded-lg px-4 py-3 mb-4 flex-row items-center">
              <Ionicons name="search" size={20} color="#6B7280" />
              <TextInput
                className="flex-1 ml-3 text-gray-900"
                placeholder="Search by name or ID..."
                value={teacherSearchTerm}
                onChangeText={setTeacherSearchTerm}
                placeholderTextColor="#9CA3AF"
              />
            </View>
            <ScrollView>
              {filteredTeachers.length === 0 ? (
                <View className="py-8 items-center">
                  <Ionicons name="people-outline" size={48} color="#9CA3AF" />
                  <Text className="text-gray-500 mt-4 text-center">
                    {teacherSearchTerm ? 'No staff found' : 'No staff loaded. Pull to refresh on the dashboard.'}
                  </Text>
                </View>
              ) : (
                filteredTeachers.map((t: any) => (
                  <TouchableOpacity
                    key={t._id}
                    className={`p-4 rounded-lg mb-2 ${
                      selectedTeacher?._id === t._id ? 'bg-primary-100' : 'bg-gray-50'
                    }`}
                    onPress={() => {
                      setSelectedTeacher(t);
                      setShowTeacherPicker(false);
                      setTeacherSearchTerm('');
                    }}
                  >
                    <Text className="text-gray-900 font-semibold">
                      {`${t.othernames || ''} ${t.lastname || ''}`.trim()}
                    </Text>
                    <Text className="text-gray-600 text-sm mt-1">
                      {`ID: ${t.ID || 'N/A'}`}
                    </Text>
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
