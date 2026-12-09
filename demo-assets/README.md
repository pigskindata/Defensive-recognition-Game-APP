# Demo assets — Defensive recognition app

Clearly-marked demo assets for seeding the two launch games. Nothing in
here is a shipped question: no demo question exists in the database yet.
A coach or Pigskin admin must create each one in the app's coach editor
(upload the original frame, mark the spots, attach the erased frame,
publish). Do not paste these JSON files into the database.

## Film angle rule (Tommy, Dec 9, 2026)

Each game is seeded from its own film angle — this decides where the
players should be:

- **Place the Front — END ZONE cut.** The front (DL + LBs) is judged
  from the end zone angle. Do not seed a Front question from a sideline
  frame.
- **Place the Secondary — SIDELINE image.** The back end is judged from
  the sideline angle.

`OL_Play.png` is a SIDELINE frame, so it seeds the Secondary question
only. The Front demo question waits on a real end zone cut of a play.

## The frame

`OL_Play.png` (source: `~/workspace/goals/scouting-report-consulting-business/files/Chris_Screenshots/OL_Play.png`,
1280×688) — ULM offense vs Utah State, DIAMOND / SL, 2nd and 9. The
original frame is NOT copied into this repo; the coach uploads it when
seeding. The verified count is **11 white-jersey defenders, regulation
11**, counted in two independent passes (full frame + cropped bands).
The referee (striped shirt) and the sideline figures are not defenders.

## Files

| File | What it is |
| --- | --- |
| `place-the-front-demo-erased.png` | The frame with the FRONT erased (7 defenders gone, secondary stays). Seed for Place the Front. |
| `place-the-backend-demo-erased.png` | The frame with the BACK END erased (8 defenders gone — secondary + backers, DL stays). Seed for Place the Secondary. |
| `place-the-secondary-demo-erased.png` | The frame with the SECONDARY erased (4 defenders gone, front stays). Superseded by the back-end frame — kept for reference only. |
| `place-the-front-demo-spots.json` | True spots of the front 7 (3 down linemen + 4 linebackers, a 3-4 front). |
| `place-the-backend-demo-spots.json` | True spots of the back-end 8 (4 DBs + 4 LBs). Seed for Place the Secondary. |
| `place-the-secondary-demo-spots.json` | True spots of the secondary 4 (2 corners + 2 safeties). Superseded by the back-end set — kept for reference only. |
| `place-the-defense-demo-spots.json` | All 11 spots together (the verified count record). The all-unit erased frame it names lives in the OL app's `demo-assets/` — the per-unit frames above are the ones to seed from. |
| `make_per_unit_erases.py` | The script that produced the two erased frames. Deterministic — re-running it reproduces them byte for byte. |

## How the erases were made (and their honest limit)

An AI edit was tried first and failed verification: it removed only 3 of
7 front defenders and wrongly removed a secondary defender, and the
regenerated frame did not align with the original, so compositing was
impossible. The shipped frames were produced by `make_per_unit_erases.py`,
a deterministic port of the app's own tap-to-erase algorithm: each
defender is painted over with the surrounding turf — the disc is filled
from the ring's turf colors matched by angle (sunny side stays sunny,
shady side stays shady), local grain blended in, and a yard line redrawn
where the ring showed one. No blurred blobs, no grey boxes, no fake
removal; every pixel comes from the frame itself.

Verified: white-jersey pixel fraction at every erased spot is 0.0 (one
front spot reads 0.12 — that is the redrawn LOS yard line, not a
defender), and the kept unit's spots read exactly as the original. The
back-end frame verifies the same way: all 8 erased spots read 0.018
white or less, and the kept DL spots read as the original (diffs 0.026 /
0.003 / 0.000).

Known limits, stated plainly:

- The erased discs are faintly visible as slightly smoother patches of
  turf on close inspection, clearest where a sun/shade boundary crosses
  a disc. At the size a player sees the frame, they read as field.
- A couple of dark pixels (a shoe tip / pants edge) sit just outside one
  disc edge in the front frame. Not recognizable as a defender.
- A stance player's body can poke out of a single tap's disc — the front
  frame used a second tap at (0.50, 0.41) to cover the linebacker's torso.
  Coaches will hit the same thing in the app; tap again to cover it.
- This is NOT AI-grade erase. For a frame that has to look perfect, the
  Pigskin done-for-you AI erase remains the path.

## Seeding the demo questions

1. Sign in as a coach or Pigskin admin, open Create Question.
2. Upload `OL_Play.png` as the film screenshot.
3. Pick the game (Place the Front / Place the Secondary), set the
   defender count (7 / 8 — the Secondary is the back end: 4 DBs + 4 LBs),
   leave tolerance at 0.045.
4. Mark the spots from the matching `-demo-spots.json` on the original
   frame (spot numbers in the JSON order) — the Secondary uses
   `place-the-backend-demo-spots.json`.
5. Attach the matching `-demo-erased.png` — or tap-to-erase in the app
   instead (tap each defender in the unit; undo / reset before saving).
6. Status Published, Library LIVE. The play reaches players then.

## TODO

- Seed from a REAL coach frame: erase quality on Tommy's real frames is
  still unproven. These demo frames prove the method on one frame only.
  When Tommy sends a real play, build its questions from that frame and
  replace these demo assets as the seeded demo.
