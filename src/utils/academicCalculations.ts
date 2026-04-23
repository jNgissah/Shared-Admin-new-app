export interface AcademicMetrics {
  // Whole School Level
  gradeDistribution: { name: string; value: number; color: string }[];
  overallAverage: number;
  totalStudents: number;
  studentsWithRecords: number;
  
  // Class Level
  classPerformance: {
    class: string;
    averageScore: number;
    studentCount: number;
    totalStudents: number;
  }[];
  
  // Subject Level
  subjectPerformance: {
    name: string;
    average: number;
    count: number;
    scores: number[];
  }[];
  
  // Student Level
  topPerformers: {
    studentId: string;
    studentName: string;
    className: string;
    averageScore: number;
    position: string;
  }[];
  
  bottomPerformers: {
    studentId: string;
    studentName: string;
    className: string;
    averageScore: number;
    position: string;
  }[];
}

export const calculateAcademicMetrics = (
  students: any[],
  schooldetails: any[] = [],
  startDate: Date | null = null,
  endDate: Date | null = null
): AcademicMetrics => {
  // Get current term from school details
  const currentTerm = schooldetails?.[0]?.terms && schooldetails[0].terms.length > 0
    ? schooldetails[0].terms[schooldetails[0].terms.length - 1]
    : null;

  // Helper function to match term
  const matchesTerm = (termId: any, termToMatch: any): boolean => {
    if (!termToMatch || !termId) return false;
    if (typeof termId === 'string' && typeof termToMatch === 'string') {
      return termId === termToMatch;
    }
    if (typeof termToMatch === 'object' && termToMatch.name) {
      return termId === termToMatch.name || termId === JSON.stringify(termToMatch);
    }
    return false;
  };

  // Collect all grades and performance data
  const allGrades: string[] = [];
  const subjectPerformance: { [key: string]: { name: string; total: number; count: number; scores: number[] } } = {};
  const classPerformanceData: { [key: string]: { class: string; total: number; count: number; students: number } } = {};
  const studentPerformances: any[] = [];
  let overallTotalScore = 0;
  let overallCount = 0;

  students.forEach(student => {
    if (!student.academics2 || !Array.isArray(student.academics2)) return;

    // Find academic record for current term or latest term
    let academicRecord = null;
    if (currentTerm) {
      academicRecord = student.academics2.find((record: any) => 
        matchesTerm(record.termId, currentTerm)
      );
    }
    
    // If no match for current term, use the latest record
    if (!academicRecord && student.academics2.length > 0) {
      academicRecord = student.academics2[student.academics2.length - 1];
    }

    if (!academicRecord || !academicRecord.subjects) return;

    let studentTotalScore = 0;
    let subjectCount = 0;

    // Process each subject
    academicRecord.subjects.forEach((subject: any) => {
      const totalScore = parseFloat(subject.totalScore) || 0;
      const grade = subject.grade || subject.gradeType || 'N/A';
      const subjectName = subject.subjectName || subject.subject || subject.subjectId || 'Unknown';

      // Collect grade
      if (grade !== 'N/A' && grade) {
        allGrades.push(grade);
      }

      // Track subject performance
      if (!subjectPerformance[subjectName]) {
        subjectPerformance[subjectName] = {
          name: subjectName,
          total: 0,
          count: 0,
          scores: []
        };
      }
      subjectPerformance[subjectName].total += totalScore;
      subjectPerformance[subjectName].count += 1;
      subjectPerformance[subjectName].scores.push(totalScore);

      // Accumulate for student average
      studentTotalScore += totalScore;
      subjectCount += 1;
    });

    // Calculate student average
    const studentAverage = subjectCount > 0 ? studentTotalScore / subjectCount : 0;

    // Track class performance
    const className = student.class_ || 'Unknown';
    if (!classPerformanceData[className]) {
      classPerformanceData[className] = {
        class: className,
        total: 0,
        count: 0,
        students: 0
      };
    }
    classPerformanceData[className].total += studentAverage;
    classPerformanceData[className].count += 1;
    classPerformanceData[className].students = students.filter((s: any) => s.class_ === className).length;

    // Accumulate for overall average
    overallTotalScore += studentAverage;
    overallCount += 1;

    // Store student performance
    if (subjectCount > 0) {
      studentPerformances.push({
        studentId: student.ID || student.id,
        studentName: `${student.lastname || ''} ${student.othernames || ''}`.trim(),
        className: className,
        averageScore: studentAverage,
        totalScore: studentTotalScore,
        subjectCount: subjectCount,
        position: academicRecord.aggregateResults?.overallPosition || 'N/A'
      });
    }
  });

  // Calculate grade distribution
  const gradeCounts: { [key: string]: number } = {
    'A': 0, 'B': 0, 'C': 0, 'D': 0, 'E': 0, 'F': 0
  };

  allGrades.forEach(grade => {
    const gradeUpper = String(grade).toUpperCase().trim();
    if (gradeCounts.hasOwnProperty(gradeUpper)) {
      gradeCounts[gradeUpper] += 1;
    } else if (gradeUpper.includes('A') || gradeUpper === 'EXCELLENT') {
      gradeCounts['A'] += 1;
    } else if (gradeUpper.includes('B') || gradeUpper === 'VERY GOOD') {
      gradeCounts['B'] += 1;
    } else if (gradeUpper.includes('C') || gradeUpper === 'GOOD') {
      gradeCounts['C'] += 1;
    } else if (gradeUpper.includes('D') || gradeUpper === 'CREDIT') {
      gradeCounts['D'] += 1;
    } else if (gradeUpper.includes('E') || gradeUpper === 'PASS') {
      gradeCounts['E'] += 1;
    } else if (gradeUpper.includes('F') || gradeUpper === 'FAIL') {
      gradeCounts['F'] += 1;
    }
  });

  const gradeDistribution = [
    { name: 'A', value: gradeCounts['A'], color: '#00C49F' },
    { name: 'B', value: gradeCounts['B'], color: '#0088FE' },
    { name: 'C', value: gradeCounts['C'], color: '#FFBB28' },
    { name: 'D', value: gradeCounts['D'], color: '#FF8042' },
    { name: 'E', value: gradeCounts['E'], color: '#FF6B6B' },
    { name: 'F', value: gradeCounts['F'], color: '#FF0000' }
  ].filter(item => item.value > 0);

  // Calculate subject averages
  const subjectPerformanceArray = Object.values(subjectPerformance).map(subj => ({
    ...subj,
    average: subj.count > 0 ? subj.total / subj.count : 0
  })).sort((a, b) => b.average - a.average);

  // Calculate class averages
  const classPerformance = Object.values(classPerformanceData).map(cls => ({
    ...cls,
    averageScore: cls.count > 0 ? cls.total / cls.count : 0
  })).sort((a, b) => b.averageScore - a.averageScore);

  // Top and bottom performers
  const sortedStudents = [...studentPerformances].sort((a, b) => b.averageScore - a.averageScore);
  const topPerformers = sortedStudents.slice(0, 10);
  const bottomPerformers = sortedStudents.slice(-10).reverse();

  return {
    gradeDistribution,
    overallAverage: overallCount > 0 ? overallTotalScore / overallCount : 0,
    totalStudents: students.length,
    studentsWithRecords: studentPerformances.length,
    classPerformance,
    subjectPerformance: subjectPerformanceArray,
    topPerformers,
    bottomPerformers
  };
};
