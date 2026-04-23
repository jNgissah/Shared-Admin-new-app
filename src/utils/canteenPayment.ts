import { isCanteenPaymentDes, normalizeDes, parseAmountPaid } from './paymentClassification';
import { getClassFeesByClassname, getOtherChargesSumForClass } from './classFees';

/** Term key used for matching `student.finance[].term` to the selected term (keeps in sync with ProcessPayment). */
export function getTermValueForFinance(term: any): string {
  if (typeof term === 'string') return term;
  if (term && typeof term === 'object') {
    if (term.name) return term.name;
    if (term.term && term.year) return `${term.term}_${term.year}`;
  }
  return String(term);
}

function termMatchesRecord(f: any, selectedTerm: string): boolean {
  const key = typeof f?.term === 'object' && f.term !== null ? getTermValueForFinance(f.term) : String(f?.term ?? '');
  return key === selectedTerm || String(f.term) === selectedTerm;
}

export function findTermFinanceRecord(student: any, selectedTerm: string): any | null {
  if (!student?.finance?.length) return null;
  return student.finance.find((f: any) => termMatchesRecord(f, selectedTerm)) || null;
}

/** Outstanding term balance (same rules as `studentFinancials` in ProcessPayment). */
export function computeTermBalanceForStudent(
  student: any,
  selectedTerm: string,
  classes: any[] | null | undefined
): number {
  const termFinance = findTermFinanceRecord(student, selectedTerm);
  const baseClass = getClassFeesByClassname(classes, student.class_);
  const otherChargesConfig = getOtherChargesSumForClass(classes, student.class_);

  if (!termFinance) {
    const fin = student.finance;
    const lastBal =
      Array.isArray(fin) && fin.length > 0 ? parseFloat(String(fin[fin.length - 1].balance)) || 0 : 0;
    const opening = baseClass + otherChargesConfig + lastBal;
    return Math.max(0, opening);
  }

  const totalFees = parseFloat(String(termFinance.totalfees)) || 0;
  const arrears = parseFloat(String(termFinance.Arrears)) || 0;
  const rawOther = termFinance.othercharges;
  const otherCharges = typeof rawOther === 'object' && rawOther !== null ? 0 : parseFloat(String(rawOther)) || 0;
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
  return balance;
}

/**
 * Canteen fee options for Process Payment, aligned with shared admin `tablecanteen.js`
 * Pay Fees: charge descriptions come from class `othercharges` (same as school fee dialog).
 * Any description classified as canteen (e.g. contains "canteen") is listed; default is "Canteen".
 */

function getClassOtherChargeList(classes: any[] | null | undefined, className: string | undefined | null): any[] {
  if (!className || !Array.isArray(classes)) return [];
  const c = classes.find((x: any) => x && x.classname === className);
  if (!c?.othercharges?.[0]) return [];
  const first = c.othercharges[0];
  return Array.isArray(first) ? first : Object.values(first as object);
}

/** Canteen tab only: class-configured canteen charge labels (e.g. "Canteen", "Canteen top-up"). */
export function getCanteenChargeDescriptionsForClass(
  classes: any[] | null | undefined,
  className: string | undefined | null
): string[] {
  const row = getClassOtherChargeList(classes, className);
  const out: string[] = [];
  for (const ch of row) {
    if (ch?.description && isCanteenPaymentDes(ch.description) && !out.includes(ch.description)) {
      out.push(String(ch.description));
    }
  }
  if (out.length > 0) return out;
  return ['Canteen'];
}

/** Amount from class `othercharges` for one description (shared admin class fee row). */
export function getClassChargeAmountByDescription(
  classes: any[] | null | undefined,
  className: string | undefined | null,
  description: string
): number {
  const list = getClassOtherChargeList(classes, className);
  const want = normalizeDes(description).toLowerCase();
  for (const ch of list) {
    if (ch?.description && normalizeDes(ch.description).toLowerCase() === want) {
      return parseFloat(String(ch.amount)) || 0;
    }
  }
  return 0;
}

/**
 * Sums `amountpaid` for finance payment lines in this term that are canteen and match
 * the selected charge label (so "Canteen" vs "Canteen / meals" stay separate if configured).
 */
export function sumCanteenPaidForDescription(
  termFinance: { payment?: any[] } | null,
  selectedCharge: string
): number {
  if (!termFinance?.payment?.length) return 0;
  const want = normalizeDes(selectedCharge).toLowerCase();
  return termFinance.payment.reduce((sum: number, p: any) => {
    if (!isCanteenPaymentDes(p.des)) return sum;
    if (normalizeDes(p.des).toLowerCase() !== want) return sum;
    return sum + parseAmountPaid(p);
  }, 0);
}

export type CanteenLineSummary = {
  /** Class fee row amount for this charge, or 0 if not in class. */
  cap: number;
  /** Paid in this term toward this exact canteen label. */
  canteenPaid: number;
  /** Remaining for this canteen line (cap - paid) when cap > 0. */
  canteenRemaining: number;
  /** Do not pay more than this (min term balance, canteen remaining if capped). */
  maxPay: number;
  /** Overall term balance (payfees constraint). */
  termBalance: number;
};

/**
 * Canteen tab financial summary. When class has no canteen amount row, max pay follows overall term balance
 * (same as shared admin: payfees still uses full term `balance`).
 */
export function buildCanteenLineSummary(
  termFinance: { payment?: any[]; balance?: unknown } | null,
  className: string | undefined,
  selectedCharge: string,
  classes: any[] | null | undefined,
  termBalance: number
): CanteenLineSummary {
  const cap = getClassChargeAmountByDescription(classes, className, selectedCharge);
  const canteenPaid = sumCanteenPaidForDescription(termFinance, selectedCharge);
  const canteenRemaining = cap > 0 ? Math.max(0, cap - canteenPaid) : termBalance;
  const maxPay =
    cap > 0 ? Math.min(Math.max(0, termBalance), canteenRemaining) : Math.max(0, termBalance);

  return {
    cap,
    canteenPaid,
    canteenRemaining: cap > 0 ? Math.max(0, cap - canteenPaid) : 0,
    maxPay,
    termBalance: Math.max(0, termBalance),
  };
}

export function getCanteenMaxPayForStudent(
  student: any,
  selectedTerm: string,
  selectedCharge: string,
  classes: any[] | null | undefined
): number {
  const termFinance = findTermFinanceRecord(student, selectedTerm);
  const termBalance = computeTermBalanceForStudent(student, selectedTerm, classes);
  return buildCanteenLineSummary(
    termFinance,
    student.class_,
    selectedCharge,
    classes,
    termBalance
  ).maxPay;
}
