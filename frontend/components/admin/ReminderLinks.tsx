import type { Visit } from '@/lib/admin';
import { markReminded } from '@/lib/admin';
import { dateIn, timeIn } from '@/lib/format';
import { reminderLinks } from '@/lib/reminders';
import { useSalon } from './context';

export default function ReminderLinks({ visit, onSent }: { visit: Visit; onSent: () => void }) {
  const { settings } = useSalon();
  if (!visit.client) return null;
  const links = reminderLinks(visit.client, visit.starts_at, settings);
  if (!links.length) return <span className="text-sm text-mute">No phone or email saved</span>;
  return (
    <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
      {links.map(({ label, href }) => (
        <a
          key={label}
          href={href}
          target="_blank"
          rel="noreferrer"
          className="link inline-flex min-h-[44px] items-center"
          onClick={() => markReminded(visit.id).then(onSent, () => undefined)}
        >
          {label}
        </a>
      ))}
      {visit.reminded_at && (
        <span className="text-sm text-mute">
          Opened {dateIn(visit.reminded_at, settings.timezone)}, {timeIn(visit.reminded_at, settings.timezone)}
        </span>
      )}
    </span>
  );
}
