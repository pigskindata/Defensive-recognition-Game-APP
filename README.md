# Defensive Recognition Game — Pigskin Data

Its own standalone app, built exactly like the QB and OL recognition
apps. Launch games: **Place the Secondary** and **Place the Front**.
Future games later.

## The games (still frames only, not video)

The coach uploads a still frame and marks where each defender in the
placed unit stood. The app erases that unit from the frame; the player
places dots where the unit should be and is scored against the true
spots.

- **Place the Front** — erases the front (DL + LBs); the secondary stays
  visible as context. Default 7 defenders to place. Seed from the end zone cut.
- **Place the Secondary** — erases the secondary and the backers (DBs +
  LBs); the defensive line stays visible. Default 8 defenders to place. Seed from the sideline image.

Coach marks true spots for the placed unit on the ORIGINAL frame; count
per question (default = marked unit size); the player must place exactly
that many dots. Scoring is nearest true spot within a tolerance radius
(default 0.045, about a step, coach-adjustable per question). Results
show placed vs true side by side with misses highlighted, plain coach
language.

**Reveal — the defenders reappear.** The results screen shows the
ORIGINAL frame with the defenders visible again, the player's placed dots
overlaid (green correct / red wrong) and the true spots marked (orange
target), so the player sees his dots against the real bodies. A toggle
flips back to the erased frame (what he placed on) for comparison.
Applies to practice results and the live host reveal.

## Tap-to-erase coach tool

In the coach setup screen, after uploading the original frame, the coach
taps each defender and the app paints the field back over the tapped
region by sampling the surrounding turf — the disc is filled from the
ring's turf colors matched by angle (sunny side stays sunny, shady side
stays shady), local grain blended in, and a yard line redrawn where the
ring showed one. The result shows immediately, with undo per tap and
reset to the original before saving. Erase is per-unit. The app stores
both images: original (true spots live here) and erased (what players
see). A coach can also upload an erased frame made elsewhere instead.

Honest limit, stated in the app and here: tap-to-erase is clean on open
field, rougher where bodies overlap or sit on a yard line. It is NOT
AI-grade erase and is never called that. The Pigskin done-for-you AI
erase remains the path for frames that need to look perfect.

## Shell (same as QB / OL)

Email login (no PIN), program access enforcement, Pigskin branding,
player provisioning, Invite Coach, Program Access, Admin Demo (demo
practice never saves), practice timed/learn modes and live host/join
rooms, same timing model. Answer-choice machinery is stripped entirely
(no choices anywhere in this app); the coach editor is marking-only.

## Data model

- `def_questions` — detail gains `defenderSpots` (normalized `{x, y}` on
  the ORIGINAL frame), `defenderCount`, `tolerance`, `erasedImagePath`;
  `imagePath` stays the original frame.
- `def_results` — `correct_count` is the FRACTION of the unit placed
  right (numeric 0..1): 5 of 7 stores 0.71. Perfect = 1, partial =
  strictly between 0 and 1, missed = 0.
- `def_player_usage` — coach usage view (perfect / partial / missed).
- Bucket `def-id-images`. App discriminator `'def'`.
- Scoring is the pure function `scorePlacedDots(placed, truth,
  tolerance)` — greedy nearest-neighbor, each true spot matched at most
  once; points `round(1000 * correct / total)`; `correct` saved as
  `correct/total` (0..1) so leaderboard math stays consistent.

## Files

- `index.html` — the whole app (QB pattern: the game at the root URL).
- `api/coach-usage.js` — coach usage endpoint (port of the OL one;
  partial credit = `0 < correct_count < 1`).
- `tests/test_scoring.mjs` — node unit tests for scoring, placement
  taps, tap-to-erase helpers, and reveal frame selection.
  Run: `node tests/test_scoring.mjs`
- `demo-assets/` — clearly-marked demo assets for seeding the two launch
  games (per-unit erased frames + split spots JSONs + README). See
  `demo-assets/README.md`. No demo question exists in the database yet.
- SQL lives in `~/workspace/migration/supabase/` (not in this repo):
  `def_schema.sql` (def tables + RLS + bucket + the `'def'` app-check
  extension) and `def_admin_demo_access_extension.sql` (follow-up: extends
  the QB/OL Pigskin-admin demo access with the def tables and bucket).

## Verification (Dec 8, 2026)

- `node tests/test_scoring.mjs`: 48 passed, 0 failed (scoring incl. the
  tolerance float edge, placement taps incl. count enforcement, erase
  helpers incl. line detection and angular profile, reveal frame
  selection for practice and live payload shapes).
- `node --check` on the extracted main script: clean.
- `node --check api/coach-usage.js`: clean; aggregate/mergeUsage
  verified on sample rows (perfect / partial / missed split).
- Per-unit erased demo frames verified by eye and by white-jersey pixel
  fraction: erased spots 0.0 white, kept unit identical to the original.
- Live-browser check NOT done from the build session — the parent runs
  it after the push. Vercel deploy status NOT checked from here
  (team-scope block).

## Still to do / follow-ups

- **Supabase**: apply `def_schema.sql` on `pigskin-varsity` (project
  setup), then `def_admin_demo_access_extension.sql` for the four Pigskin
  admins (Reed Davis, Aaron Gregory, Brayden Burkhardt, Kyle Thoma) to
  demo it. Admin Auth users + the onboarding SQL are still pending from
  the QB/OL build — same session, same four admins.
- **Vercel**: create the project on the business Vercel (the build
  session cannot — team-scope block). Both games live on the business
  Vercel.
- **Seed the demo questions** from `demo-assets/` once a coach/admin can
  sign in (see `demo-assets/README.md`).
- **Real coach frame**: erase quality on Tommy's real frames is still
  unproven. The demo frames prove the method on one frame only.
- **Open decision**: admin storage write policy is path-unrestricted in
  the demo-access SQL (the app builds the org-scoped path, but the
  policy itself does not constrain it) — tighten to per-org paths, or
  accept as-is? Tommy has not ruled.
