-- SAMPLE services, prices and hours, matching frontend/content/site.ts.
-- The salon replaces them on the staff page.

update public.salon_settings set currency = 'USD';

insert into public.services (slug, name, category, price_cents, duration_min, description, sort_order) values
  ('haircut-styling', 'Haircut and styling', 'Cut and styling', 5000, 60, 'Consultation, wash, cut and blow-dry.', 10),
  ('blow-dry', 'Blow-dry', 'Cut and styling', 3500, 45, 'Wash and a smooth, full or waved finish.', 20),
  ('beard-trim', 'Cut and beard trim', 'Cut and styling', 4500, 45, 'A tidy cut with the beard shaped to match.', 30),
  ('occasion-hair', 'Occasion hair', 'Cut and styling', 9000, 75, 'An updo or set waves for a wedding or an evening out.', 40),
  ('gloss', 'Gloss and tone', 'Colour', 6000, 45, 'Refreshes faded colour and adds shine.', 50),
  ('full-colour', 'Full colour', 'Colour', 11000, 120, 'One rich shade from root to tip, finished with a blow-dry.', 60),
  ('balayage', 'Balayage', 'Colour', 18000, 180, 'Hand-painted light that grows out softly.', 70),
  ('manicure', 'Manicure', 'Nails', 3000, 45, 'Shape, cuticle care, hand massage and polish.', 80),
  ('nail-art', 'Nail art', 'Nails', 4000, 60, 'Your design, or one we draw with you.', 90),
  ('pedicure', 'Pedicure', 'Nails', 4500, 60, 'Soak, smooth, shape and polish.', 100),
  ('facial', 'Signature facial', 'Skin and spa', 7500, 60, 'Cleanse, exfoliation, mask and massage.', 110),
  ('spa-massage', 'Spa and massage', 'Skin and spa', 8000, 60, 'A full-body massage at the pressure you like.', 120);

update public.business_hours set closed = weekday = 0, opens = '10:00', closes = '19:00';
update public.business_hours set closes = '20:00' where weekday in (4, 5);
update public.business_hours set opens = '09:00', closes = '18:00' where weekday = 6;
