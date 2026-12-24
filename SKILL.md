# Clickshot implementation guide

## Product constraints
- Preserve the Clickshot brand and friendly photo-booth experience.
- Do not add pricing, plans, subscriptions, or paywalls to navigation or UI.
- Current approved implementation is guest/local-only. Do not add Supabase client calls, authentication, or storage until the owner approves the integration. The SQL in `supabase/schema.sql` is a proposal and must not be applied without approval.
- Keep camera permissions explicit and camera processing local. Never imply that a local preview URL is a public share link.

## Design system
- Use the existing charcoal/slate, off-white, cyan, and muted gold palette in `app/globals.css`.
- Keep typography to sans-serif UI and serif display headings. Keep mobile layouts first-class.
- Favor flex layouts for linear controls; use grid for booth panels and card collections.
- Use semantic controls, accessible names for icon buttons, visible focus states, and meaningful image descriptions.
- Every animation must be removed or reduced under `prefers-reduced-motion: reduce`.

## Booth behavior
- Camera access is requested only in Studio, stopped when leaving Studio, and never includes audio capture.
- Keep photo count bounded at four. Uploaded images remain local.
- Render exported strips through the canvas in `renderStrip`. Apply frame, filter, stickers, caption, and date there so the downloaded PNG matches the preview.
- Add new filters to the Studio filter controls and canvas filter mapping together. Add frame choices to the shared templates list and style their previews. Stickers must remain optional and removable.
- Keep captions length-limited. Revoke any object URLs if future upload handling creates them.
- Do not describe the current animated preview as a downloadable GIF; a real GIF encoder is not included.

## Supabase conventions for a future approved integration
- Use the approved project integration and env variables; never hardcode keys.
- Apply schema, RLS, and Storage policies before writing code that depends on them, and only after explicit owner approval.
- Keep `photo_strips` private by default; only public strips should be selectable without authentication. Scope authenticated CRUD to `auth.uid() = user_id`.
- Restrict object uploads to the authenticated owner's folder. Never put service-role credentials in browser code.

## Verification checklist
- Test Home, Studio, Templates, Gallery, Preview, and About at desktop and narrow mobile sizes.
- Verify camera denial still exposes photo upload, retake/delete works for each shot, and four-photo limit holds.
- Check keyboard capture and countdown cancellation, canvas export, browser-local save/delete, and reduced-motion preferences.
- Confirm no pricing UI exists and explain local-only sharing/storage until Supabase is approved.
