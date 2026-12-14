/**
 * Pure scheduling, conflict detection, and RFC 5545 .ics export utilities for ClassGrid.
 */

export const DAYS = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

const DAY_TO_ICS = {
  Senin: { code: 'MO', offset: 0 },
  Selasa: { code: 'TU', offset: 1 },
  Rabu: { code: 'WE', offset: 2 },
  Kamis: { code: 'TH', offset: 3 },
  Jumat: { code: 'FR', offset: 4 },
  Sabtu: { code: 'SA', offset: 5 },
};

/**
 * Convert "HH:MM" to minutes since midnight.
 * @param {string} timeStr
 * @returns {number}
 */
export function timeToMinutes(timeStr) {
  const [h, m] = String(timeStr || '00:00').split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

/**
 * Check if two courses overlap in time on the same day.
 */
export function coursesOverlap(a, b) {
  if (a.day !== b.day) return false;
  const aStart = timeToMinutes(a.start);
  const aEnd = timeToMinutes(a.end);
  const bStart = timeToMinutes(b.start);
  const bEnd = timeToMinutes(b.end);
  return aStart < bEnd && bStart < aEnd;
}

/**
 * Find all conflicting course pairs and the set of conflicting course IDs.
 * @param {object[]} courses
 * @returns {{ pairs: Array<[object, object]>, conflictIds: Set<string> }}
 */
export function findConflicts(courses = []) {
  const pairs = [];
  const conflictIds = new Set();
  for (let i = 0; i < courses.length; i++) {
    for (let j = i + 1; j < courses.length; j++) {
      if (coursesOverlap(courses[i], courses[j])) {
        pairs.push([courses[i], courses[j]]);
        conflictIds.add(courses[i].id);
        conflictIds.add(courses[j].id);
      }
    }
  }
  return { pairs, conflictIds };
}

/**
 * Calculate total SKS.
 * @param {object[]} courses
 * @returns {number}
 */
export function totalSKS(courses = []) {
  return courses.reduce((sum, c) => sum + (Number(c.sks) || 0), 0);
}

function formatICSDateTime(date, timeStr) {
  const [h, m] = String(timeStr).split(':').map((n) => String(n).padStart(2, '0'));
  const y = date.getFullYear();
  const mo = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}${mo}${d}T${h}${m}00`;
}

/**
 * Generate a standard iCalendar (.ics) string for a 16-week semester.
 * @param {object[]} courses
 * @param {Date} [referenceMonday]
 * @returns {string}
 */
export function generateICS(courses = [], referenceMonday = new Date(2026, 8, 7)) {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//ClassGrid//Jadwal KRS Mahasiswa//ID',
    'CALSCALE:GREGORIAN',
  ];

  courses.forEach((c) => {
    const info = DAY_TO_ICS[c.day] || DAY_TO_ICS.Senin;
    const eventDate = new Date(referenceMonday);
    eventDate.setDate(referenceMonday.getDate() + info.offset);

    const summary = c.code ? `[${c.code}] ${c.name}` : c.name;
    lines.push(
      'BEGIN:VEVENT',
      `UID:${c.id || Math.random().toString(36).slice(2)}@classgrid.local`,
      `SUMMARY:${summary}`,
      `DTSTART:${formatICSDateTime(eventDate, c.start)}`,
      `DTEND:${formatICSDateTime(eventDate, c.end)}`,
      `RRULE:FREQ=WEEKLY;BYDAY=${info.code};COUNT=16`,
      ...(c.room ? [`LOCATION:${c.room}`] : []),
      `DESCRIPTION:${c.sks || 0} SKS`,
      'END:VEVENT'
    );
  });

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export function getSampleCourses() {
  return [
    { id: 'c1', code: 'IF201', name: 'Struktur Data', sks: 3, day: 'Senin', start: '08:00', end: '10:30', room: 'Lab R.301', color: '#2563eb' },
    { id: 'c2', code: 'IF204', name: 'Basis Data', sks: 3, day: 'Selasa', start: '10:00', end: '12:30', room: 'R.204', color: '#059669' },
    { id: 'c3', code: 'IF208', name: 'Pemrograman Web', sks: 3, day: 'Rabu', start: '13:00', end: '15:30', room: 'Lab R.102', color: '#7c3aed' },
    { id: 'c4', code: 'IF210', name: 'Jaringan Komputer', sks: 3, day: 'Kamis', start: '09:00', end: '11:30', room: 'R.401', color: '#ea580c' },
    { id: 'c5', code: 'KU102', name: 'Statistika & Probabilitas', sks: 2, day: 'Jumat', start: '08:00', end: '09:40', room: 'R.105', color: '#0891b2' },
  ];
}
