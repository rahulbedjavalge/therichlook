-- SAMPLE unisex menu and portfolio, matching frontend/content/site.ts.
-- The salon replaces them in the admin. Contact details stay empty until the
-- salon enters them; the site shows its sample ones until then.

insert into public.service_categories (slug, name, intro, sort_order) values
  ('hair', 'Cuts and styling', 'Every cut starts with a conversation about how you wear your hair on an ordinary day.', 10),
  ('grooming', 'Beard and shave', 'Clean lines, warm towels and a beard that suits your face.', 20),
  ('colour', 'Colour', 'Mixed for your skin tone and planned around how often you want to come back.', 30),
  ('treatments', 'Hair treatments', 'For hair that is dry, frizzy or tired, and for the scalp underneath it.', 40),
  ('skin', 'Skin and massage', 'Unhurried treatments, chosen for your skin on the day.', 50),
  ('brows', 'Brows and waxing', 'Quick, tidy and gentle, for any face and any gender.', 60),
  ('nails', 'Hands and feet', 'Careful preparation, a clean shape and a finish that lasts. Polish is optional.', 70),
  ('makeup', 'Makeup and bridal', 'Soft or bold, tested beforehand when the day matters.', 80),
  ('packages', 'Packages', 'Several services in one visit, for less than booking them one by one.', 90)
on conflict (slug) do update
set name = excluded.name, intro = excluded.intro, sort_order = excluded.sort_order;

insert into public.services
  (slug, category_slug, name, audience, price_cents, price_from, duration_min, description, sort_order)
values
  ('mens-cut', 'hair', 'Men’s haircut', 'men', 3500, false, 45, 'Clipper, scissor or skin fade, with a wash and finish.', 10),
  ('womens-cut', 'hair', 'Women’s cut and blow-dry', 'women', 6000, false, 60, 'Consultation, wash, cut and finish.', 20),
  ('kids-cut', 'hair', 'Children’s cut', 'everyone', 2000, false, 30, 'For anyone aged 12 and under.', 30),
  ('blow-dry', 'hair', 'Wash and blow-dry', 'everyone', 3500, false, 45, 'A smooth, full or waved finish.', 40),
  ('fringe-trim', 'hair', 'Fringe or neck tidy', 'everyone', 1500, false, 15, 'Keeps a cut sharp between visits.', 50),
  ('occasion-hair', 'hair', 'Occasion hair', 'everyone', 9000, true, 75, 'An updo or set waves for a wedding or an evening out.', 60),
  ('beard-shape', 'grooming', 'Beard trim and shape', 'men', 2000, false, 20, 'Trimmed to length, with clean cheek and neck lines.', 70),
  ('hot-towel-shave', 'grooming', 'Hot towel shave', 'men', 3500, false, 30, 'Warm towels, a close shave and a cooling balm.', 80),
  ('cut-and-beard', 'grooming', 'Haircut and beard', 'men', 5000, false, 60, 'A cut with the beard shaped to match.', 90),
  ('grey-blend', 'grooming', 'Beard or grey blending', 'men', 4000, false, 45, 'Softens grey without an obvious line as it grows.', 100),
  ('root-touch-up', 'colour', 'Root touch-up', 'everyone', 6500, false, 90, 'Covers regrowth and matches your current shade.', 110),
  ('full-colour', 'colour', 'Full colour', 'everyone', 11000, true, 120, 'One rich shade from root to tip, finished with a blow-dry.', 120),
  ('highlights', 'colour', 'Highlights', 'everyone', 13000, true, 150, 'Fine foils through the top or the whole head.', 130),
  ('balayage', 'colour', 'Balayage', 'everyone', 18000, true, 180, 'Hand-painted light that grows out softly.', 140),
  ('gloss', 'colour', 'Gloss and tone', 'everyone', 6000, false, 45, 'Refreshes faded colour and adds shine.', 150),
  ('patch-test', 'colour', 'Colour patch test', 'everyone', 0, false, 15, 'A small allergy test, needed at least 48 hours before colour.', 160),
  ('deep-conditioning', 'treatments', 'Deep conditioning', 'everyone', 4000, false, 30, 'A rich mask for dry or coloured hair.', 170),
  ('scalp-care', 'treatments', 'Scalp treatment', 'everyone', 4500, false, 45, 'Exfoliation and massage for a dry or oily scalp.', 180),
  ('bond-repair', 'treatments', 'Bond repair', 'everyone', 5000, false, 45, 'Strengthens hair after bleach or heat.', 190),
  ('keratin', 'treatments', 'Keratin smoothing', 'everyone', 20000, true, 210, 'Reduces frizz for months. Not suitable during pregnancy.', 200),
  ('express-facial', 'skin', 'Express facial', 'everyone', 4500, false, 30, 'Cleanse, exfoliation and moisture on a lunch break.', 210),
  ('facial', 'skin', 'Signature facial', 'everyone', 7500, false, 60, 'Cleanse, exfoliation, mask and massage.', 220),
  ('head-shoulders-massage', 'skin', 'Head, neck and shoulders', 'everyone', 4000, false, 30, 'A seated massage for desk-tired muscles.', 230),
  ('spa-massage', 'skin', 'Full-body massage', 'everyone', 8000, false, 60, 'At the pressure you like.', 240),
  ('threading', 'brows', 'Brow shaping', 'everyone', 1500, false, 15, 'Threaded, waxed or tweezed to suit your face.', 250),
  ('brow-tint', 'brows', 'Brow tint', 'everyone', 2000, false, 20, 'Adds depth to fair or greying brows.', 260),
  ('wax-face', 'brows', 'Face waxing', 'everyone', 2000, true, 20, 'Lip, chin, cheeks, nose or ears.', 270),
  ('wax-body', 'brows', 'Arm or leg waxing', 'everyone', 3500, true, 45, 'Half or full, with a soothing finish.', 280),
  ('wax-back-chest', 'brows', 'Back or chest waxing', 'men', 4500, false, 45, 'Shoulders included.', 290),
  ('manicure', 'nails', 'Manicure', 'everyone', 3000, false, 45, 'Shape, cuticle care and hand massage, with or without polish.', 300),
  ('gel-manicure', 'nails', 'Gel manicure', 'everyone', 4500, false, 60, 'A high-shine colour that stays put for longer.', 310),
  ('nail-art', 'nails', 'Nail art', 'everyone', 4000, true, 60, 'Your design, or one we draw with you.', 320),
  ('pedicure', 'nails', 'Pedicure', 'everyone', 4500, false, 60, 'Soak, smooth and shape, with or without polish.', 330),
  ('event-makeup', 'makeup', 'Event makeup', 'everyone', 7000, false, 60, 'From barely there to full evening.', 340),
  ('bridal-trial', 'makeup', 'Bridal trial', 'everyone', 12000, false, 90, 'Hair and makeup, tested before the day.', 350),
  ('bridal', 'makeup', 'Bridal hair and makeup', 'everyone', 28000, true, 180, 'The finished look on your wedding day.', 360),
  ('gentlemans-hour', 'packages', 'Cut, shave and express facial', 'men', 9900, false, 105, 'A sharp cut, a hot towel shave and thirty minutes for your skin.', 370),
  ('full-refresh', 'packages', 'Cut, gloss and manicure', 'women', 13000, false, 150, 'New shape, fresh shine and tidy hands in one visit.', 380),
  ('spa-afternoon', 'packages', 'Massage, facial and pedicure', 'everyone', 17500, false, 180, 'Three hours with nothing else to do.', 390),
  ('groom-day', 'packages', 'Groom’s package', 'men', 15500, false, 180, 'Cut, hot towel shave, signature facial and manicure, before the wedding.', 400)
on conflict (slug) do update
set category_slug = excluded.category_slug, name = excluded.name, audience = excluded.audience,
    price_cents = excluded.price_cents, price_from = excluded.price_from, duration_min = excluded.duration_min,
    description = excluded.description, sort_order = excluded.sort_order;

-- Replaced by the cuts above.
delete from public.services where slug in ('haircut-styling', 'beard-trim');

-- Sample categories from the first menu that nothing uses any more.
delete from public.service_categories c
where c.slug in ('cut-and-styling', 'skin-and-spa')
  and not exists (select 1 from public.services s where s.category_slug = c.slug);

insert into public.staff_services (staff_id, service_id)
select m.id, s.id from public.staff_members m cross join public.services s
on conflict do nothing;

insert into public.portfolio_items (title, kind, note, service_slug, image_url, alt, sort_order) values
  ('Honey balayage', 'Colour', 'Dark at the root, warm gold through the ends.', 'balayage', '/images/studies/balayage.webp', 'Loose waves fading from dark brown to honey blonde', 10),
  ('Skin fade', 'Cuts', 'Full on top, melting to bare skin at the neck.', 'mens-cut', '/images/studies/fade.webp', 'Close view of dark hair fading down to bare skin', 20),
  ('Copper gloss', 'Colour', 'A single warm shade, sealed for shine.', 'full-colour', '/images/studies/copper.webp', 'Long, glossy copper hair', 30),
  ('Blunt bob', 'Cuts', 'One clean line, made to swing.', 'womens-cut', '/images/studies/bob.webp', 'A sleek, dark, bluntly cut bob', 40),
  ('Raven waves', 'Styling', 'Brushed out for a soft bend and a cool shine.', 'blow-dry', '/images/studies/raven.webp', 'Long black waves against deep red', 50),
  ('Silver sweep', 'Styling', 'Natural grey, kept long and combed back.', 'mens-cut', '/images/studies/silver.webp', 'Silver grey hair swept back in smooth sections', 60),
  ('Chestnut chignon', 'Styling', 'Coiled low and pinned to last the evening.', 'occasion-hair', '/images/studies/chignon.webp', 'Chestnut hair coiled into a low bun', 70),
  ('Lacquer set', 'Nails', 'Five high-shine shades, one rounded shape.', 'nail-art', '/images/studies/nails.webp', 'Five nails in red, wine, pink, terracotta and near-black polish', 80),
  ('Feathered brow', 'Brows', 'Shaped along its natural line.', 'threading', '/images/studies/brow.webp', 'A dark, softly feathered eyebrow', 90),
  ('Rose melt', 'Colour', 'Berry at the top, blush at the tips.', 'balayage', '/images/studies/rose.webp', 'Waves fading from berry to pale pink', 100),
  ('Pearl blonde', 'Colour', 'Pale and creamy, never brassy.', 'highlights', '/images/studies/platinum.webp', 'Long pale blonde waves against dark plum', 110);
