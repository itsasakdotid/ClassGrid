import test from 'node:test';
import assert from 'node:assert/strict';
import {
  timeToMinutes,
  coursesOverlap,
  findConflicts,
  totalSKS,
  generateICS,
} from '../src/utils/schedule.js';

test('timeToMinutes converts HH:MM accurately', () => {
  assert.equal(timeToMinutes('08:30'), 510);
  assert.equal(timeToMinutes('13:00'), 780);
});

test('coursesOverlap detects overlapping schedules on the same day', () => {
  const a = { id: '1', day: 'Senin', start: '08:00', end: '10:00' };
  const b = { id: '2', day: 'Senin', start: '09:30', end: '11:00' };
  const c = { id: '3', day: 'Senin', start: '10:00', end: '12:00' };
  const d = { id: '4', day: 'Selasa', start: '08:30', end: '09:30' };

  assert.equal(coursesOverlap(a, b), true);
  assert.equal(coursesOverlap(a, c), false);
  assert.equal(coursesOverlap(a, d), false);
});

test('findConflicts and totalSKS compute schedule metrics', () => {
  const list = [
    { id: '1', name: 'A', sks: 3, day: 'Senin', start: '08:00', end: '10:00' },
    { id: '2', name: 'B', sks: 2, day: 'Senin', start: '09:00', end: '11:00' },
  ];
  const { pairs, conflictIds } = findConflicts(list);
  assert.equal(pairs.length, 1);
  assert.equal(conflictIds.has('1'), true);
  assert.equal(totalSKS(list), 5);
});

test('generateICS produces valid VCALENDAR with VEVENT', () => {
  const ics = generateICS([
    { id: 'c1', code: 'IF201', name: 'Struktur Data', sks: 3, day: 'Senin', start: '08:00', end: '10:00', room: 'R.301' },
  ]);
  assert.match(ics, /BEGIN:VCALENDAR/);
  assert.match(ics, /SUMMARY:\[IF201\] Struktur Data/);
  assert.match(ics, /RRULE:FREQ=WEEKLY;BYDAY=MO;COUNT=16/);
  assert.match(ics, /END:VCALENDAR/);
});
