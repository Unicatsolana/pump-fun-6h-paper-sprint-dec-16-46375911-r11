// Pump.fun 6H Paper Sprint (Dec 16), entry e11.
//
// Metode e11 (persis AUDIT.md): budget sniper 12 trip
// total (dari 120), exit lane kecil 3 chunk (dari 6),
// seed floor 2,8 SOL. Bentuk cutoff board: fills dan
// mints separuh e6, modal tinggal di ladder utama.
//
// Wiring only. Every trading decision lives in
// strategy.ts; this file hands that strategy to the
// kit SDK shim in vendor/makefun-bot.ts and does
// nothing else.
//
// Board state this entry answers (server board,
// 2026-12-17 11:12Z): our live e6 is rank 10 at
// +85.508 SOL, exactly on the paid-10 cutoff, with
// rank 11 at +74.140 SOL below it. Earlier board
// (10:45Z) had e6 rank 11 at the same +85.508 SOL
// on 2,588 fills / 108 mints, coverage 0.342,
// drawdown 0.160, cutoff +87.285 SOL on 1,236 fills
// / 51 mints. e11 itself is not on the board yet,
// so e11 is unproven, not a candidate. e8, e9 and
// e10 are built
// and queued, none on the board yet, and all three
// keep e6's shape. e11 cuts the other way: the
// sniper lane gets a hard budget of 12 trips for the
// whole run instead of 120, small-lane exits sell in
// 3 chunks instead of 6, and the seed floor rises to
// 2.8 SOL, so size concentrates in the main ladder
// the way the cutoff entry's shape says it should.
// The strategy file is written fresh in the session
// that built this entry, which is the authored-
// coverage fix. Local sim only, not board evidence:
// dev 8-key mean +89.29 SOL (worst key +88.22,
// official key +88.46) on 1,192 fills / 49 mints,
// against e10's +90.08 / +89.14 / +89.22 on 2,255
// fills / 107 mints; rolling 6h medians
// 3.25/2.52/3.05/2.90 across fail keys 11/22/33/44
// against e10's 3.72/3.02/3.52/3.02, guardrail pass
// 12/11/12/12 of 13 for both. The local cost is
// stated plainly in AUDIT.md; TEST_RESULTS.md has
// the screen.
//
// Harness terms: 10 SOL paper capital, at most 5
// open positions, buys capped at 1% of a coin's real
// reserve per batch, 2-slot fill latency, guardrails
// of 20 round-tripped coins and max drawdown at
// most 50%. No clock, environment, randomness or
// network reads anywhere in the entry.

import { runBot } from './vendor/makefun-bot.ts';
import { createStrategy } from './strategy.ts';

// Kit cap is 16 orders per batch. Strategy already
// enforces it; this wiring guard truncates any
// overflow deterministically (first 16, order kept)
// so a future strategy edit cannot breach the cap
// and get the whole batch rejected.
const strategy = createStrategy();
await runBot({
  onBatch: (state, batch) => strategy(state, batch).slice(0, 16),
});
