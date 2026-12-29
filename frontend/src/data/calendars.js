import btechFirstYear from '../../../calendar-data/btech/first-year/trimester-2026-27.json';
import btechSecondRegular from '../../../calendar-data/btech/second-year/btech/regular-2026-27.json';
import btechSecondLateral from '../../../calendar-data/btech/second-year/btech/lateral-entry-2026-27.json';
import btechSecondTrimester from '../../../calendar-data/btech/second-year/try-semester/trimester-2026-27.json';
import btechThirdFourth from '../../../calendar-data/btech/third-year/regular-2026-27.json';
import mtechFirstYear from '../../../calendar-data/mtech/first-year/trimester-2026-27.json';
import mtechSecondYear from '../../../calendar-data/mtech/second-year/regular-2026-27.json';
import holidays2027 from '../../../calendar-data/holidays-2027.json';

export const OFFICIAL_CALENDARS = [
  btechFirstYear,
  btechSecondRegular,
  btechSecondLateral,
  btechSecondTrimester,
  btechThirdFourth,
  mtechFirstYear,
  mtechSecondYear
];

export const CATEGORY_STYLES = {
  COMMENCEMENT: { label: 'Commencement', badge: 'bg-emerald-100 text-emerald-800 border-emerald-200', dot: 'bg-emerald-500' },
  COMPLETION: { label: 'Completion', badge: 'bg-slate-200 text-slate-800 border-slate-300', dot: 'bg-slate-600' },
  EXAMINATION: { label: 'Examination', badge: 'bg-rose-100 text-rose-800 border-rose-200', dot: 'bg-rose-600' },
  REGISTRATION: { label: 'Registration', badge: 'bg-blue-100 text-blue-800 border-blue-200', dot: 'bg-blue-600' },
  DEADLINE: { label: 'Deadline', badge: 'bg-amber-100 text-amber-800 border-amber-200', dot: 'bg-amber-500' },
  ASSIGNMENT: { label: 'Project Review', badge: 'bg-violet-100 text-violet-800 border-violet-200', dot: 'bg-violet-600' },
  HOLIDAY: { label: 'Holiday', badge: 'bg-teal-100 text-teal-800 border-teal-200', dot: 'bg-teal-500' },
  ACADEMIC_EVENT: { label: 'Academic Event', badge: 'bg-indigo-100 text-indigo-800 border-indigo-200', dot: 'bg-indigo-600' }
};

export function flattenEvents(calendar) {
  if (!calendar) return [];
  const base = (calendar.semesters || []).flatMap((sem) =>
    (sem.events || []).map((ev, idx) => ({
      ...ev,
      id: `${calendar.id}-${sem.code}-${idx}`,
      semesterCode: sem.code,
      semesterName: sem.name,
      calendarId: calendar.id,
      calendarTitle: calendar.title
    }))
  );
  const hols = holidays2027.map((h, idx) => ({
    ...h,
    id: `${calendar.id}-hol-2027-${idx}`,
    semesterCode: 'HOLIDAY-2027',
    semesterName: 'Public Holidays 2027',
    calendarId: calendar.id,
    calendarTitle: calendar.title
  }));
  return [...base, ...hols];
}
