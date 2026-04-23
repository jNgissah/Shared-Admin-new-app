/**
 * Daily canteen ledger: `student.canteen[]` (date-based), aligned with web `src/components/app.js` + `POST /paycanteen`.
 */
export function getCanteenLedgerStatusForDate(
  student: { canteen?: Array<{ date?: string; amount?: unknown; status?: string }> } | null | undefined,
  dateStr: string
): { paid: boolean; amount: number } {
  if (!student?.canteen?.length) {
    return { paid: false, amount: 0 };
  }
  const row = student.canteen.find((p) => p?.date === dateStr);
  if (!row) return { paid: false, amount: 0 };
  const st = (row.status || 'Paid') === 'Paid' || (row.status || '').toLowerCase() === 'paid';
  return {
    paid: st,
    amount: parseFloat(String(row.amount ?? 0)) || 0,
  };
}
