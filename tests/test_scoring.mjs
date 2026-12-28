// Defensive recognition — scoring unit tests (node, no browser).
// Extracts the pure functions scorePlacedDots + placementTap from
// index.html and checks them. Run: node tests/test_scoring.mjs
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const html = readFileSync(path.join(root, 'index.html'), 'utf8');

function extractFunction(src, name) {
  const start = src.indexOf(`function ${name}(`);
  if (start < 0) throw new Error(`function ${name} not found in index.html`);
  // Slice to the next top-level "function " or top-level UPPER_CASE const,
  // or the end of the script block.
  const rest = src.slice(start);
  const m = rest.match(/\n(?:function [A-Za-z_$][\w$]*\(|const [A-Z][A-Z0-9_]*\s*=)/);
  const end = m ? m.index : rest.length;
  return rest.slice(0, end);
}

function extractConst(src, name) {
  const m = src.match(new RegExp(`const ${name}=[^;]+;`));
  if (!m) throw new Error(`const ${name} not found in index.html`);
  return m[0];
}

const code =
  extractConst(html, 'ERASE_RADIUS_FRAC') + '\n' +
  extractConst(html, 'ERASE_UNDO_MAX') + '\n' +
  extractConst(html, 'ERASE_GRAIN_CHANCE') + '\n' +
  extractFunction(html, 'scorePlacedDots') + '\n' +
  extractFunction(html, 'normalizePosition') + '\n' +
  extractConst(html, 'POSITION_GROUPS') + '\n' +
  extractFunction(html, 'positionMatchesOwn') + '\n' +
  extractFunction(html, 'alignmentPlan') + '\n' +
  extractFunction(html, 'scoreAlignmentTags') + '\n' +
  extractFunction(html, 'alignmentResultText') + '\n' +
  extractFunction(html, 'placementTap') + '\n' +
  extractFunction(html, 'eraseDiscRadius') + '\n' +
  extractFunction(html, 'eraseIsTurf') + '\n' +
  extractFunction(html, 'eraseIsWhite') + '\n' +
  extractFunction(html, 'eraseRingAverage') + '\n' +
  extractFunction(html, 'eraseLineAngle') + '\n' +
  extractFunction(html, 'eraseAngularProfile') + '\n' +
  extractFunction(html, 'eraseProfileColor') + '\n' +
  extractFunction(html, 'eraseProfileGrid') + '\n' +
  extractFunction(html, 'eraseGridColor') + '\n' +
  extractFunction(html, 'eraseStackPush') + '\n' +
  extractFunction(html, 'eraseStackPop') + '\n' +
  extractFunction(html, 'revealFrameSrc') + '\n' +
  '\n;globalThis.__scorePlacedDots = scorePlacedDots; globalThis.__alignmentPlan = alignmentPlan; globalThis.__scoreAlignmentTags = scoreAlignmentTags; globalThis.__alignmentResultText = alignmentResultText; globalThis.__placementTap = placementTap; globalThis.__eraseDiscRadius = eraseDiscRadius; globalThis.__eraseIsTurf = eraseIsTurf; globalThis.__eraseIsWhite = eraseIsWhite; globalThis.__eraseRingAverage = eraseRingAverage; globalThis.__eraseLineAngle = eraseLineAngle; globalThis.__eraseAngularProfile = eraseAngularProfile; globalThis.__eraseProfileColor = eraseProfileColor; globalThis.__eraseProfileGrid = eraseProfileGrid; globalThis.__eraseGridColor = eraseGridColor; globalThis.__eraseStackPush = eraseStackPush; globalThis.__eraseStackPop = eraseStackPop; globalThis.__revealFrameSrc = revealFrameSrc;\n';
(0, eval)(code);
const scorePlacedDots = globalThis.__scorePlacedDots;
const alignmentPlan = globalThis.__alignmentPlan;
const scoreAlignmentTags = globalThis.__scoreAlignmentTags;
const alignmentResultText = globalThis.__alignmentResultText;
const placementTap = globalThis.__placementTap;
const eraseDiscRadius = globalThis.__eraseDiscRadius;
const eraseIsTurf = globalThis.__eraseIsTurf;
const eraseIsWhite = globalThis.__eraseIsWhite;
const eraseRingAverage = globalThis.__eraseRingAverage;
const eraseLineAngle = globalThis.__eraseLineAngle;
const eraseAngularProfile = globalThis.__eraseAngularProfile;
const eraseProfileColor = globalThis.__eraseProfileColor;
const eraseProfileGrid = globalThis.__eraseProfileGrid;
const eraseGridColor = globalThis.__eraseGridColor;
const eraseStackPush = globalThis.__eraseStackPush;
const eraseStackPop = globalThis.__eraseStackPop;
const revealFrameSrc = globalThis.__revealFrameSrc;

let pass = 0, fail = 0;
function check(name, cond, extra = '') {
  if (cond) { pass++; console.log(`  PASS ${name}`); }
  else { fail++; console.log(`  FAIL ${name} ${extra}`); }
}
function pts(score) { return Math.round(1000 * (score.total ? score.correct / score.total : 0)); }

// Fake wrap (1000x1000) + click event for placementTap.
const wrap = { getBoundingClientRect: () => ({ left: 0, top: 0, width: 1000, height: 1000 }) };
const click = (x, y) => ({ clientX: x, clientY: y });

console.log('scorePlacedDots');
{
  // Perfect placement: 7 of 7, 1000 pts.
  const truth = [{ x: 0.2, y: 0.3 }, { x: 0.4, y: 0.3 }, { x: 0.6, y: 0.3 }];
  const placed = [{ x: 0.2, y: 0.3 }, { x: 0.4, y: 0.3 }, { x: 0.6, y: 0.3 }];
  const s = scorePlacedDots(placed, truth, 0.045);
  check('perfect 3/3', s.correct === 3 && s.total === 3, JSON.stringify(s));
  check('perfect = 1000 pts', pts(s) === 1000);
}
{
  // Tolerance edge: exactly at radius = hit; just outside = miss.
  const truth = [{ x: 0.5, y: 0.5 }];
  const atEdge = scorePlacedDots([{ x: 0.5 + 0.045, y: 0.5 }], truth, 0.045);
  check('exactly at tolerance = hit', atEdge.correct === 1, JSON.stringify(atEdge));
  const outside = scorePlacedDots([{ x: 0.5 + 0.046, y: 0.5 }], truth, 0.045);
  check('just outside tolerance = miss', outside.correct === 0, JSON.stringify(outside));
}
{
  // Duplicate dots on one true spot: only one counts.
  const truth = [{ x: 0.5, y: 0.5 }];
  const s = scorePlacedDots([{ x: 0.5, y: 0.5 }, { x: 0.501, y: 0.5 }], truth, 0.045);
  check('duplicate dots count once', s.correct === 1, JSON.stringify(s));
}
{
  // Greedy matching: two placed dots near one true spot -> one hit, one miss.
  const truth = [{ x: 0.5, y: 0.5 }, { x: 0.8, y: 0.8 }];
  const placed = [{ x: 0.5, y: 0.5 }, { x: 0.51, y: 0.5 }, { x: 0.8, y: 0.8 }];
  const s = scorePlacedDots(placed, truth, 0.045);
  check('greedy: 2 of 3 placed, 2 true spots -> 2 correct', s.correct === 2 && s.total === 2, JSON.stringify(s));
}
{
  // Empty placement: 0 of N.
  const truth = [{ x: 0.2, y: 0.3 }, { x: 0.4, y: 0.3 }];
  const s = scorePlacedDots([], truth, 0.045);
  check('empty = 0 correct', s.correct === 0 && s.total === 2, JSON.stringify(s));
  check('empty = 0 pts', pts(s) === 0);
}
{
  // Partial: 2 of 3 right -> 667 pts.
  const truth = [{ x: 0.2, y: 0.3 }, { x: 0.4, y: 0.3 }, { x: 0.6, y: 0.3 }];
  const placed = [{ x: 0.2, y: 0.3 }, { x: 0.4, y: 0.3 }, { x: 0.9, y: 0.9 }];
  const s = scorePlacedDots(placed, truth, 0.045);
  check('partial 2/3', s.correct === 2, JSON.stringify(s));
  check('partial = 667 pts', pts(s) === 667, `got ${pts(s)}`);
}
{
  // Zero tolerance: only exact spots count.
  const truth = [{ x: 0.5, y: 0.5 }];
  const s = scorePlacedDots([{ x: 0.5001, y: 0.5 }], truth, 0);
  check('zero tolerance misses near-miss', s.correct === 0, JSON.stringify(s));
}

console.log('placementTap (count enforcement)');
{
  // Wrong count blocked: no dot added once count is reached.
  let dots = [], sel = -1;
  for (let i = 0; i < 3; i++) {
    const r = placementTap(dots, sel, wrap, click(100 + i * 100, 100), 3);
    dots = r.dots; sel = r.selected;
  }
  check('3 dots placed at count 3', dots.length === 3, JSON.stringify(dots));
  const r = placementTap(dots, sel, wrap, click(900, 900), 3);
  check('4th dot rejected at count', r.dots.length === 3 && !r.changed, JSON.stringify(r));
}
{
  // Tap a placed dot selects it; tap elsewhere moves it; tap again removes it.
  let dots = [{ x: 0.2, y: 0.2 }], sel = -1;
  let r = placementTap(dots, sel, wrap, click(200, 200), 3);
  check('tap placed dot selects it', r.selected === 0 && r.dots.length === 1, JSON.stringify(r));
  r = placementTap(r.dots, r.selected, wrap, click(500, 500), 3);
  check('tap elsewhere moves selected dot', r.dots[0].x === 0.5 && r.dots[0].y === 0.5 && r.selected === -1, JSON.stringify(r));
  r = placementTap(r.dots, -1, wrap, click(500, 500), 3);
  check('tap selected dot again selects it', r.selected === 0, JSON.stringify(r));
  r = placementTap(r.dots, r.selected, wrap, click(500, 500), 3);
  check('tap selected dot a second time removes it', r.dots.length === 0 && r.selected === -1, JSON.stringify(r));
}

console.log('tap-to-erase (pure helpers)');
{
  // Disc radius scales with frame width, never below 10px.
  check('erase radius at 1280w', eraseDiscRadius(1280) === Math.max(10, Math.round(1280 * 0.05)), `got ${eraseDiscRadius(1280)}`);
  check('erase radius floors at 10', eraseDiscRadius(100) === 10, `got ${eraseDiscRadius(100)}`);
  check('erase radius at 0 width floors at 10', eraseDiscRadius(0) === 10);
}
{
  // Turf filter: green-dominant only; jersey white, line white, dark
  // pants and shoes are all excluded from the fill and grain pool.
  check('turf accepts grass green', eraseIsTurf([60, 140, 70]) === true);
  check('turf rejects jersey white', eraseIsTurf([240, 240, 240]) === false);
  check('turf rejects dark pants', eraseIsTurf([30, 32, 40]) === false);
  check('turf rejects navy', eraseIsTurf([20, 40, 90]) === false);
  check('white accepts line white', eraseIsWhite([240, 240, 240]) === true);
  check('white rejects grass green', eraseIsWhite([60, 140, 70]) === false);
}
{
  // Line detection: white samples in two clusters ~180 apart = a line.
  // Angles 30 and 210 degrees (plus jitter) with white colors.
  const lineSamples = [];
  for (const deg of [28, 30, 32, 208, 210, 212, 29, 211]) {
    lineSamples.push({ a: (deg * Math.PI) / 180, rgb: [235, 235, 235] });
  }
  for (const deg of [90, 150, 270]) {
    lineSamples.push({ a: (deg * Math.PI) / 180, rgb: [60, 140, 70] });
  }
  const line = eraseLineAngle(lineSamples);
  check('line detected at 30 degrees', line !== null && Math.abs(((line.angle * 180) / Math.PI + 180) % 180 - 30) < 5, JSON.stringify(line));
  check('line color is the white average', line !== null && line.color[0] > 200 && line.color[1] > 200, JSON.stringify(line));
  // Scattered whites (no line) -> null.
  const scattered = [10, 70, 130, 190, 250, 310, 45, 200].map((deg) => ({ a: (deg * Math.PI) / 180, rgb: [235, 235, 235] }));
  check('scattered whites give no line', eraseLineAngle(scattered) === null);
  // Too few whites -> null.
  check('too few whites give no line', eraseLineAngle([{ a: 0.5, rgb: [235, 235, 235] }]) === null);
}
{
  // Angular profile: sunny side vs shady side stay distinct; the Gaussian
  // smooths instead of wedging.
  const samples = [];
  for (let i = 0; i < 96; i++) {
    const a = (i / 96) * Math.PI * 2;
    // Sunny (bright yellow-green) on the right half, shady (dark green) left.
    const sunny = Math.cos(a) > 0;
    samples.push({ a, rgb: sunny ? [170, 200, 90] : [50, 110, 60] });
  }
  const profile = eraseAngularProfile(samples);
  check('profile keeps both sides', profile.angles.length >= 10 && profile.colors.length === profile.angles.length);
  const sunnySide = eraseProfileColor(profile, 0);
  const shadySide = eraseProfileColor(profile, Math.PI);
  check('sunny side stays bright', sunnySide[1] > 170, JSON.stringify(sunnySide));
  check('shady side stays dark', shadySide[1] < 130, JSON.stringify(shadySide));
  check('profile colors differ by side', JSON.stringify(sunnySide) !== JSON.stringify(shadySide));
  const grid = eraseProfileGrid(profile, 72);
  check('profile grid has 72 entries', grid.length === 72);
  check('grid color matches profile at 0', JSON.stringify(eraseGridColor(grid, 0)) === JSON.stringify(eraseProfileColor(profile, 0)));
  check('grid color at PI matches profile', JSON.stringify(eraseGridColor(grid, Math.PI)) === JSON.stringify(eraseProfileColor(profile, Math.PI)));
  // Fallback when too few turf samples: angles empty, fallback is the mean.
  const thin = eraseAngularProfile([{ a: 0, rgb: [235, 235, 235] }, { a: 1, rgb: [30, 30, 30] }]);
  check('thin profile falls back to average', thin.angles.length === 0 && JSON.stringify(eraseProfileColor(thin, 0)) === JSON.stringify(eraseRingAverage([[235, 235, 235], [30, 30, 30]])));
}
{
  // Ring average: plain mean of the samples.
  check('ring average of samples', JSON.stringify(eraseRingAverage([[100, 150, 50], [110, 140, 60]])) === JSON.stringify([105, 145, 55]), JSON.stringify(eraseRingAverage([[100, 150, 50], [110, 140, 60]])));
  check('ring average empty falls back to green', JSON.stringify(eraseRingAverage([])) === JSON.stringify([0, 128, 0]));
}
{
  // Undo stack: push caps at 30, pop returns last-in, empty pops null.
  let stack = [];
  for (let i = 0; i < 31; i++) eraseStackPush(stack, `frame-${i}`);
  check('undo stack caps at 30', stack.length === 30 && stack[0] === 'frame-1' && stack[29] === 'frame-30', `len ${stack.length} first ${stack[0]}`);
  check('undo pop returns last tap', eraseStackPop(stack) === 'frame-30' && stack.length === 29);
  check('undo pop empty returns null', eraseStackPop([]) === null);
}

console.log('revealFrameSrc');
{
  // Practice question shape: image is the original, erasedImage is erased.
  const q = { image: 'orig.jpg', erasedImage: 'erased.jpg' };
  check('practice reveal shows original', revealFrameSrc(q, false) === 'orig.jpg');
  check('practice toggle shows erased', revealFrameSrc(q, true) === 'erased.jpg');
  // Live payload shape: image is the erased frame, originalImage is original.
  const live = { image: 'erased.jpg', originalImage: 'orig.jpg' };
  check('live reveal shows original', revealFrameSrc(live, false) === 'orig.jpg');
  check('live toggle shows erased', revealFrameSrc(live, true) === 'erased.jpg');
  // No erased frame anywhere: both views fall back to the original.
  const bare = { image: 'orig.jpg' };
  check('no erased frame falls back to original', revealFrameSrc(bare, true) === 'orig.jpg' && revealFrameSrc(bare, false) === 'orig.jpg');
}


console.log('alignment tagging (own position last)');
{
  const q={category:'place_the_secondary',tolerance:0.045,
    defenderSpots:[{x:.1,y:.2},{x:.3,y:.3},{x:.5,y:.25},{x:.9,y:.2}],
    spotLabels:['LCB','MIKE','FS','RCB']};
  const plan=alignmentPlan(q,'CB');
  check('own spots ordered last', JSON.stringify(plan.order)==='[1,2,0,3]', JSON.stringify(plan.order));
  // Tag teammates right, both corners wrong.
  const placed=[{x:.3,y:.3},{x:.5,y:.25},{x:.5,y:.6},{x:.5,y:.6}];
  const sc=scoreAlignmentTags(placed,q,'CB');
  check('teammates separated', sc.teammatesCorrect===2&&sc.teammatesTotal===2);
  check('own missed flagged', sc.ownCorrect===false&&sc.ownTotal===2);
  check('result text calls out own', alignmentResultText(sc).includes('YOUR alignment'));
  const perfect=scoreAlignmentTags([{x:.3,y:.3},{x:.5,y:.25},{x:.9,y:.2},{x:.1,y:.2}],q,'LCB');
  check('exact side label own last single', perfect.ownTotal===1&&perfect.ownCorrect===true&&perfect.correct===4);
  check('unlabeled legacy returns null', scoreAlignmentTags(placed,{...q,spotLabels:['','','','']},'CB')===null);
  check('front mode untouched', alignmentPlan({...q,category:'place_the_front'},'CB')===null);
}
console.log(`\n${pass} passed, ${fail} failed (incl. alignment)`);
if (fail) process.exit(1);
