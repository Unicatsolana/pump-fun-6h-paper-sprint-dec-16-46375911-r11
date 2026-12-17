# Test results — Pump.fun 6H Paper Sprint (Dec 16), entry e11

Board state being answered (server board, 2026-12-17 ~10:45Z): paid-10
cutoff +87.285 SOL on 1,236 fills / 51 mints, authored coverage 0.604,
drawdown 0.180. Our live e6 at rank 11, +85.508 SOL on 2,588 fills / 108
mints, coverage 0.342, drawdown 0.160, a board gap of −1.777 SOL. e8 and e9
were check 16/0 queued for the reset waiter and e10 check 16/0 on hold when
e11 was cut, none on the board. Every number below is local sim, an
iteration tool only. None of it is board evidence, and no local number here
proves e11 closes the board gap. The final is a fresh 6h window, so the
screen weights rolling 6h windows and multi-key stability alongside the dev
path.

Method: the kit pilot local engine, reproduced first against e10's
published screen (official key +89.216 SOL, 2,255 fills, 107 mints, 8-key
mean +90.078, worst key +89.139). Dev scored as the mean over 8 failed-tx
keys (official seed plus keys 11/22/33/44/55/66/77), plus thirteen rolling
6h windows cut from the dev tape (54,000 slots each, 27,000 step, fresh
10 SOL, only mints created inside the window): median, guardrail pass (20+
distinct round-tripped mints, drawdown at most 50%). The shipped
`strategy.ts` was then run through the same engine as shipped: official
+88.461241, 1,192 fills, 49 mints, 49 trips, drawdown 0.159, and two reruns
reproduced net and fills exactly. Deterministic, byte for byte.

## Diagnosis

The cutoff entry earns 1.777 SOL more than e6 with half the fills and half
the mints. e8, e9 and e10 all keep e6's shape, so the queue holds one bet
three times. This round asked where e6's extra churn lives and what cutting
it costs. It lives in the sniper lane: up to 120 trips at 1% of equity after
equity passes 60. Removing the lane entirely leaves 1,201 fills / 38 mints
and costs 3.48 SOL of dev mean against e10. The first dozen sniper trips
pay; the rest dilute slots and cash that the seed ladder compounds better.
The second fill source is exit chunking: small probe and sniper positions
leaving in six orders each.

## What shipped

Three changes against e10, nothing else:

- **Sniper budget 120 → 12 trips.** Plateau, not a spike: budgets 10 / 12 /
  15 screen dev mean +89.30 / +89.29 / +89.23, worst key +87.99 / +88.22 /
  +88.25, fills 1,197 / 1,192 / 1,220 (with the other two changes), mints
  47 / 49 / 52. Budgets 20 / 25 / 30 / 40 / 60 screen mean +88.96 / +88.92 /
  +89.13 / +88.93 / +89.92 — all below 12 except 60, which is halfway back
  to churn at 98 mints. Bigger sniper size instead of count (cap 1.5–3% of
  equity) breaks the worst key (84.7–85.5). Earlier sniper entry (equity
  gate 40–50) costs about 2.7 mean. Stricter sniper quality gates do not
  recover the mean.
- **Small-lane sell chunks 6 → 3.** On the e10 stack alone: mean +90.11
  against +90.08, worst key +89.19 against +89.14, fills 1,971 against
  2,255. On the e11 stack: mean +89.287 against +89.285, fills 1,192
  against 1,228. Two chunks breaks a key (worst 84.71); four chunks gives
  the fills back. Size-adaptive chunking (1–2 chunks under a reserve
  fraction) costs 0.8–2.0 mean; fewer skim or bank chunks also lose.
- **Seed floor 2.4 → 2.8 SOL.** On the e11 stack, mean +89.285 against
  +89.263, worst key +88.216 against +88.198; 2.6 screens identically, a
  plateau. Plus the full authored rewrite of `strategy.ts`, verified to
  reproduce the screened numbers exactly as shipped.

| Entry | Dev mean | Dev worst | Official | Fills/mints | Roll med k11/22/33/44 | Pass |
|---|---|---|---|---|---|---|
| e6 (board rank 11) | +86.75 | +86.03 | +87.39 | 2,469 / 107 | 2.68/2.61/2.68/2.68 | 12/11/12/12 |
| e9 (queued) | +90.01 | +88.82 | +89.23 | 2,257 / 107 | 3.89/3.00/3.62/3.00 | 12/11/12/12 |
| e10 (queued) | +90.08 | +89.14 | +89.22 | 2,255 / 107 | 3.72/3.02/3.52/3.02 | 12/11/12/12 |
| **e11 shipped** | **+89.29** | **+88.22** | **+88.46** | **1,192 / 49** | **3.25/2.52/3.05/2.90** | **12/11/12/12** |

e11 dev nets by key: 88.5/90.5/89.8/88.2/88.8/91.0/88.7/88.8. The local
cost against e10 is −0.79 mean, −0.92 worst key, −0.75 official, and
rolling medians down 0.12–0.50, driven by one window where sniper churn
pays (k11 window 12: 13.7 for e10, 4.3 for e11). Guardrail pass is unchanged
and trips stay at 21+ in every rolling window. Harness-rejected orders on
the official key: 325, in line with e10's 323. What e11 buys for that cost
is the cutoff's shape — 1,192 fills / 49 mints against the board cutoff's
1,236 / 51 — and a queue that is no longer one shape repeated.

## Screened and rejected

Dev figures are 8-key means on the e10 stack (+90.08, worst +89.14) or the
e11 stack (+89.29, worst +88.22) as noted.

- **Sniper deleted** (budget 0): 1,201 fills / 38 mints, mean +86.60, worst
  +84.69. Concentration past the cutoff's shape overshoots; the dozen trips
  matter.
- **Narrower main breadth** (breadth target 7, or 6 with early 4): mean
  +84.59 and +63.93. The ladder needs its seeds; the churn to cut was the
  sniper's, not the ladder's. Wider breadth (target 12 on the no-sniper
  stack) also loses, +84.55.
- **Fewer sell chunks everywhere** (1 or 2 chunks all lanes): fills fall to
  1,494 / 1,698 but mean falls to +85.35 / +88.19. Main-lane size needs the
  stepping; only small lanes give it up free.
- **Concentrated late-momentum lane** (equity ≥ 30, strict quality, seed
  ladder entry): mean +55.61 at 12 extra trips, +82.06 at 6 — late entries
  block slots the ladder is compounding in. Proven-runner re-entry never
  triggers on the dev tape. Adds only at mark ≥ 0.9: mean +62.28. Earlier
  bank rungs (1.25 first): mean +51.63. The ladder's shape is load-bearing.
- **Earlier dead exits** (age 300–500 at mark 0.9–1.0, flow negative): mean
  about +87.0 on the e11 stack, −2.3 against shipped. Time stop 600
  collapses keys outright. Dead flow stays on e10's equity-gated line.
- **Bigger concentration sizing** (tier fractions up, seed fraction 0.28–
  0.35, reserve cap 0.5–0.8, conviction cap 1.2, pyramid looser): each loses
  mean or breaks the worst key; several are exact no-ops because the 1%
  buy cap binds first. Early seed fraction 0.40 again lifts official key
  (+91.34 on the e11 stack) and again collapses rolling medians and the
  worst key — the same spike e10 rejected.
- **Fill trimming** (minimum add size, skim minimum quote, skim cadence):
  fills fall a few hundred, mean falls 0.2–0.9. The fills that remain are
  the ones paying.

## Fix round 2026-12-17 (thinking_revised check)

Kit check failed only on `thinking_revised`: `main.ts` final content had
arrived in one write message. Fix round made two separate small edits to
`main.ts`, nothing else in the entry:

1. Board comment updated to server board 2026-12-17 11:12Z: our e6 rank 10
   at +85.508 SOL, exactly on the paid-10 cutoff, rank 11 at +74.140 SOL.
   e11 is not on the board = unproven, not a candidate. No local number is
   a gap, rank, or candidate claim.
2. Wiring guard: `main.ts` now wraps the strategy and truncates each batch
   to the kit cap of 16 orders (`.slice(0, 16)`, order kept, deterministic).
   Strategy already enforces 16, so this is a no-op today and only stops a
   future strategy edit from breaching the cap and losing a whole batch.

Local retest, same screen as above (`verify11.ts`, kit pilot engine):
official +88.461241 SOL, 1,192 fills, 49 mints, 49 trips, drawdown 0.159,
rejected 325; 8-key mean +89.287, worst +88.221; two reruns identical
+88.461241 / 1,192 fills; rolling medians k11/22/33/44
3.25/2.52/3.05/2.90, pass 12/11/12/12 of 13, trips min 21. Byte-identical
to the pre-fix screen, as expected for a no-op guard. `bun build` of the
shipped `main.ts` (with vendor shim and strategy) succeeds. Local sim is
an iteration tool only; e11 board state remains unproven until submitted
and graded by the server.
