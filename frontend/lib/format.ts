export const money = (cents: number, currency: string) =>
  new Intl.NumberFormat('en', {
    style: 'currency',
    currency,
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
  }).format(cents / 100);

// Appointments are always shown in the salon's time zone, wherever the visitor is.
export const timeIn = (iso: string, timeZone: string) =>
  new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', minute: '2-digit' }).format(new Date(iso));

export const dateIn = (iso: string, timeZone: string) =>
  new Intl.DateTimeFormat('en-GB', {
    timeZone,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(iso));

/** The calendar day of a moment in the salon's time zone, as YYYY-MM-DD. */
export const dayIn = (moment: Date, timeZone: string) =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(moment);

export const addDays = (day: string, count: number) => {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + count);
  return date.toISOString().slice(0, 10);
};

export const weekdayOf = (day: string) => new Date(`${day}T00:00:00Z`).getUTCDay();

export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export const duration = (minutes: number) => {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return [hours && `${hours} h`, rest && `${rest} min`].filter(Boolean).join(' ');
};

/** Only paths on this site are accepted, so a link cannot send people elsewhere after login. */
export const safeNext = (next: string | null, fallback = '/dashboard') =>
  next && /^\/(?![/\\])/.test(next) ? next : fallback;

/** Minutes since midnight in the salon's time zone. */
export const minuteIn = (iso: string, timeZone: string) => {
  const [h, m] = timeIn(iso, timeZone).split(':').map(Number);
  return h * 60 + m;
};

export const clock = (minute: number) =>
  `${String(Math.floor(minute / 60)).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}`;

export const minutesOf = (time: string) => {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
};

/** The moment when clocks at the salon show this day and time. */
export const momentAt = (day: string, time: string, timeZone: string) => {
  const target = Date.parse(`${day}T${time.slice(0, 5)}:00Z`);
  let guess = target;
  // The second round corrects days on which the clocks change.
  for (let i = 0; i < 2; i++) {
    const at = new Date(guess);
    const shown = Date.parse(`${dayIn(at, timeZone)}T${timeIn(at.toISOString(), timeZone)}:00Z`);
    guess += target - shown;
  }
  return new Date(guess).toISOString();
};

export const longDay = (day: string) =>
  new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long' })
    .format(new Date(`${day}T00:00:00Z`));

export const shortDay = (day: string) =>
  new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short' })
    .format(new Date(`${day}T00:00:00Z`));

/** Monday of the week that contains the day. */
export const mondayOf = (day: string) => addDays(day, -((weekdayOf(day) + 6) % 7));
