# Salon database

Accounts, services, opening hours, offers and bookings live in Supabase. The website talks to it directly, so the
Express server in `backend/` is not used.

- `migrations/` holds the tables, the booking rules and who may see or change what. Apply them in order.
- `tests/booking_rules.sql` checks those rules and rolls everything back. The command is at the top of the file.

## Settings

Copy `frontend/.env.local.example` to `frontend/.env.local` and fill in the project URL and publishable key. The hosted
site needs the same two values.

In the Supabase dashboard, under Authentication:

- **URL Configuration:** set the Site URL to the website's address and add `https://<address>/**` to the redirect URLs.
- **Emails:** set up custom SMTP. Without it, Supabase only sends confirmation and password emails to members of the
  Supabase team, so customers cannot confirm a new account.

## The first staff account

Sign up on the website, then run this once in the SQL editor with that email address. Staff can add others on the staff
page.

```sql
update public.profiles set role = 'admin' where email = '...';
```
