/** Normalize Redux slices that use `{ data: [] }` or raw arrays. */

export function getStudentsArray(state: { students?: any } | null | undefined): any[] {
  const s = state?.students;
  if (!s) return [];
  if (Array.isArray(s)) return s;
  if (Array.isArray(s.data)) return s.data;
  return [];
}

export function getTeachersArray(state: { teachers?: any } | null | undefined): any[] {
  const t = state?.teachers;
  if (!t) return [];
  if (Array.isArray(t)) return t;
  if (Array.isArray(t.data)) return t.data;
  return [];
}

export function getExpensesArray(state: { expenses?: any } | null | undefined): any[] {
  const e = state?.expenses;
  if (!e) return [];
  if (Array.isArray(e)) return e;
  if (Array.isArray(e.data)) return e.data;
  return [];
}

export function getSchoolDetailsArray(state: { schooldetails?: any } | null | undefined): any[] {
  const d = state?.schooldetails;
  if (!d) return [];
  if (Array.isArray(d)) return d;
  if (Array.isArray(d.data)) return d.data;
  return [];
}

export function getSalesArray(state: { sales?: any } | null | undefined): any[] {
  const x = state?.sales;
  if (!x) return [];
  if (Array.isArray(x.sales)) return x.sales;
  if (Array.isArray(x)) return x;
  if (Array.isArray(x.data)) return x.data;
  return [];
}

/**
 * Expenditure collection can be a flat list of line documents or term documents with nested `expenses`.
 */
export function flattenExpenseLines(raw: any[]): any[] {
  if (!Array.isArray(raw)) return [];
  const out: any[] = [];
  for (const doc of raw) {
    if (doc == null) continue;
    if (Array.isArray(doc.expenses) && doc.expenses.length > 0) {
      doc.expenses.forEach((e: any) => {
        out.push({
          ...e,
          _parentTerm: doc.term,
          _parentId: doc._id,
        });
      });
    } else {
      out.push(doc);
    }
  }
  return out;
}
