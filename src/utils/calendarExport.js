function pad2(n) {
  return String(n).padStart(2, '0');
}

function escapeIcsText(str) {
  return String(str || '')
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

/**
 * Downloads a standard .ics calendar event with a native phone alarm (VALARM)
 * so Android/iPhone rings at the exact scheduled time even when the browser is closed.
 */
export function downloadPhoneCalendarAlarm({ dateKey, title, notes = '', time = '09:00', minutesBefore = 0 }) {
  const [year, month, day] = dateKey.split('-').map(Number);
  const [hour, minute] = (time || '09:00').split(':').map(Number);

  const start = new Date(year, month - 1, day, hour || 9, minute || 0, 0);
  const end = new Date(start.getTime() + 30 * 60 * 1000);

  const fmtLocal = (dt) =>
    `${dt.getFullYear()}${pad2(dt.getMonth() + 1)}${pad2(dt.getDate())}T${pad2(dt.getHours())}${pad2(dt.getMinutes())}00`;

  const now = new Date();
  const dtStamp = `${now.getUTCFullYear()}${pad2(now.getUTCMonth() + 1)}${pad2(now.getUTCDate())}T${pad2(now.getUTCHours())}${pad2(now.getUTCMinutes())}${pad2(now.getUTCSeconds())}Z`;
  const uid = `snoopy-${Date.now()}@snoopy-agenda`;
  const trigger = `-PT${Math.max(0, Number(minutesBefore || 0))}M`;

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Snoopy Agenda//Recordatorio//ES',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART:${fmtLocal(start)}`,
    `DTEND:${fmtLocal(end)}`,
    `SUMMARY:${escapeIcsText(`🐾 ${title}`)}`,
    notes ? `DESCRIPTION:${escapeIcsText(notes)}` : null,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeIcsText(`Recordatorio Snoopy: ${title}`)}`,
    `TRIGGER:${trigger}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].filter(Boolean);

  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `snoopy-${dateKey}-${pad2(hour || 9)}${pad2(minute || 0)}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
