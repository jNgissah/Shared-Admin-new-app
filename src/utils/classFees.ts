/**
 * Class fee helpers aligned with the legacy web app (`tableclass.js` / `tableschoolfees.js`).
 */

function normalizeClassList(raw: unknown): any[] {
  if (raw == null) return [];
  if (Array.isArray(raw)) {
    if (raw.length === 1 && Array.isArray((raw as any)[0])) return (raw as any)[0] as any[];
    return raw as any[];
  }
  const w = raw as { data?: any };
  if (w.data && Array.isArray(w.data)) return w.data;
  return [];
}

export function getClassFeesByClassname(classes: any[] | unknown, classname: string | undefined | null): number {
  const list = normalizeClassList(classes);
  if (classname == null || classname === '') return 0;
  const c = list.find((bug: any) => bug && bug.classname === classname);
  const f = c?.classfees;
  if (f == null || f === '') return 0;
  const n = parseFloat(String(f));
  return Number.isFinite(n) ? n : 0;
}

/** Sums per-class "other" charges (same as tableschoolfees: charge[0][i].amount). */
export function getOtherChargesSumForClass(classes: any[] | unknown, classname: string | undefined | null): number {
  const list = normalizeClassList(classes);
  if (classname == null || classname === '') return 0;
  const c = list.find((bug: any) => bug && bug.classname === classname);
  const charge = c?.othercharges;
  if (charge == null || !Array.isArray(charge) || charge.length === 0) return 0;
  const first = charge[0];
  if (Array.isArray(first)) {
    return first.reduce((sum: number, item: any) => sum + (parseFloat(String(item?.amount)) || 0), 0);
  }
  if (typeof first === 'object' && first !== null) {
    let total = 0;
    for (const k of Object.keys(first)) {
      const v = (first as Record<string, any>)[k];
      if (v && typeof v === 'object' && v.amount != null) {
        total += parseFloat(String(v.amount)) || 0;
      }
    }
    return total;
  }
  return 0;
}
