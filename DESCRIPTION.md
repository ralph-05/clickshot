# Clickshot

Clickshot is a responsive virtual photo booth for taking up to four webcam photos or uploading images, styling them as a photo strip, then downloading or keeping the result in the current browser.

## User flow

1. Start a booth from Home or choose a template.
2. Allow camera access or upload photos; switch between front and rear cameras on supported devices. Review or retake individual shots, or enable Auto-snap to keep each capture without review. Choose portrait (2:3, 1200×1800 px) or landscape (3:2, 1800×1200 px) orientation for any frame. Each photo slot reflows to match, with cover-fit centered cropping; borders, gutters, and overlays scale consistently. These dimensions print exactly at 4×6 inches at 300 DPI (or 6×4 landscape). A4 and Letter paper have different aspect ratios, so use fit-to-page for letterboxing rather than fill/crop. Pick a filter, stickers, caption, and date stamp. For one- to four-photo grids, choose an Ivory, Noir, Gilded, Rose, Bayya Family Xmas, Candy Cane Christmas, Winter Wonderland, or New Year 2027 mat and border finish.
3. Choose a one-, two-, three-, or four-photo grid, preview the strip, download a PNG, save it to the Clickshot Gallery, or use the phone share menu to save it to Photos.
4. Share through the browser share sheet or copy the preview link.

## Technology

- Next.js App Router scaffold with React, TypeScript, and Tailwind CSS (the existing project scaffold is Next.js, not Vite).
- Browser camera via `getUserMedia` and photo processing via HTML canvas.
- Supabase Auth provides email/password accounts. Guest strips remain in `localStorage`; signed-in galleries sync strip images to private Supabase Storage and metadata to Postgres.
- Guests may browse public pages, but the studio, preview, and personal gallery require a signed-in account.

## Structure

- `app/page.tsx` — client-side Clickshot views and booth interactions.
- `app/globals.css` — responsive design, design tokens, animation, and reduced-motion behavior.
- `app/layout.tsx` — application metadata and root layout.
- `supabase/schema.sql` — table, storage bucket, and owner-only row-level security policies required for gallery sync.
- `SKILL.md` — durable implementation and design instructions.

## Privacy and storage

Camera access is requested only when entering Studio; original captures are processed in the browser. Guest strips stay in this browser. Signing in imports guest strips into that account; new saved strips then sync privately to that account's Supabase gallery. A QR/share preview remains a local preview link, not a hosted public strip. The QR image uses a third-party QR image endpoint and encodes only the current preview URL.

## Supabase Auth configuration

Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in `.env.local`. When Confirm email is enabled in Supabase Dashboard > Authentication > Sign In / Providers > Email, new users are prompted to confirm their address before signing in, and can request another confirmation email from the sign-up form. Disable Confirm email only if immediate sign-in after registration is preferred. Keep Allow anonymous sign-ins disabled; protected app routes reject anonymous sessions.

To let a confirmation link work when it is opened on a different device, update the Supabase **Confirm signup** email template to use the email token directly: `<a href="{{ .RedirectTo }}&amp;token_hash={{ .TokenHash }}&amp;type=email">Confirm your email</a>`. The app verifies this token at `/auth/callback` without relying on the signup browser's PKCE storage. Add each development or deployed callback origin to Supabase Dashboard > Authentication > URL Configuration > Redirect URLs. For phone testing on a local network, open the app on the phone using the laptop's LAN address and allow that exact callback origin (for example, `http://192.168.56.1:3000/auth/callback`). A deployed site should use its normal HTTPS domain on both devices.

Run `supabase/schema.sql` in the Supabase SQL Editor to create the `photo_strips` table, private `photo-booth-strips` bucket, and owner-only access policies required for sync. The app keeps local guest copies if cloud sync fails and shows a retry action in My Gallery.
