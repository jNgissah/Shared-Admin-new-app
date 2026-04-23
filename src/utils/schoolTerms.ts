/**
 * Normalize Redux `schooldetails` slice to a single school document (same rules as ProcessPayment).
 */
export function getSchoolDetailsObject(schooldetailsState: any): Record<string, any> | null {
  const sd = schooldetailsState;
  if (!sd) return null;
  if (sd.terms || sd.country || sd.schoolname) return sd;
  if (sd.data && !Array.isArray(sd.data)) return sd.data;
  if (sd.data && Array.isArray(sd.data)) return sd.data[0] || null;
  if (Array.isArray(sd)) return sd[0] || null;
  return null;
}

/** Stable value for API / finance (string term, or `name`, or `term_year`). */
export function getTermValue(term: any): string {
  if (typeof term === 'string') return term;
  if (typeof term === 'object' && term !== null) {
    if (term.name) return term.name;
    if (term.term && term.year) return `${term.term}_${term.year}`;
  }
  return String(term);
}

/** Human-readable label for pickers. */
export function getTermDisplay(term: any): string {
  if (!term) return 'No term';
  if (typeof term === 'string') return term;
  if (typeof term === 'object' && term !== null && term.name) {
    if (term.startMonth && term.startYear && term.endMonth && term.endYear) {
      const monthNames = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December',
      ];
      const startMonth = monthNames[term.startMonth - 1] || term.startMonth;
      const endMonth = monthNames[term.endMonth - 1] || term.endMonth;
      return `${term.name} (${startMonth} ${term.startYear} - ${endMonth} ${term.endYear})`;
    }
    return term.name;
  }
  if (typeof term === 'object' && term !== null && term.term && term.year) {
    return `${term.term} ${term.year}`;
  }
  return String(term);
}

export type TermOption = { value: string; display: string };

export function getAvailableTermOptions(school: Record<string, any> | null): TermOption[] {
  if (!school || !Array.isArray(school.terms)) return [];
  return school.terms.map((term: any) => ({
    value: getTermValue(term),
    display: getTermDisplay(term),
  }));
}

/** Latest term in the school list (typical default). */
export function getDefaultTermValue(school: Record<string, any> | null): string {
  if (!school || !Array.isArray(school.terms) || school.terms.length === 0) return '';
  const last = school.terms[school.terms.length - 1];
  return getTermValue(last);
}
