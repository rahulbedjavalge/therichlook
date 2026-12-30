import type { Client } from './admin';
import { dateIn, timeIn } from './format';
import type { Settings } from './salon';

/** Links that open the owner's own messaging apps with the reminder written out. */
export function reminderLinks(client: Client, startsAt: string, settings: Settings) {
  const message = settings.reminder_text
    .replaceAll('{name}', client.full_name.split(' ')[0] || 'there')
    .replaceAll('{day}', dateIn(startsAt, settings.timezone))
    .replaceAll('{time}', timeIn(startsAt, settings.timezone));
  const body = encodeURIComponent(message);
  const phone = client.phone.replace(/[^\d+]/g, '').replace(/^00/, '+');
  const links: { label: string; href: string }[] = [];
  // WhatsApp needs the country code. A local number would reach a stranger.
  if (phone.startsWith('+')) links.push({ label: 'WhatsApp', href: `https://wa.me/${phone.slice(1)}?text=${body}` });
  if (phone) links.push({ label: 'Text message', href: `sms:${phone}?&body=${body}` });
  if (client.email) {
    links.push({
      label: 'Email',
      href: `mailto:${encodeURIComponent(client.email)}?subject=${encodeURIComponent('Your appointment')}&body=${body}`,
    });
  }
  return links;
}
