# Half the fills, size in the ladder — Pump.fun 6H Paper Sprint (Dec 16), entry e11

[![make.fun · u-bryanphan-pump-fun-6h-paper-sprint-dec-16-46375911](https://make.fun/badge/u-bryanphan-pump-fun-6h-paper-sprint-dec-16-46375911.svg)](https://make.fun/bounty/u-bryanphan-pump-fun-6h-paper-sprint-dec-16-46375911?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-pump-fun-6h-paper-sprint-dec-16-46375911)
[![rank](https://make.fun/badge/u-bryanphan-pump-fun-6h-paper-sprint-dec-16-46375911/Unicatsolana/pump-fun-6h-paper-sprint-dec-16-46375911-r11/rank.svg)](https://make.fun/bounty/u-bryanphan-pump-fun-6h-paper-sprint-dec-16-46375911/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-pump-fun-6h-paper-sprint-dec-16-46375911)
[![reward](https://make.fun/badge/u-bryanphan-pump-fun-6h-paper-sprint-dec-16-46375911/Unicatsolana/pump-fun-6h-paper-sprint-dec-16-46375911-r11/reward.svg)](https://make.fun/bounty/u-bryanphan-pump-fun-6h-paper-sprint-dec-16-46375911?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-pump-fun-6h-paper-sprint-dec-16-46375911)

A deterministic paper-trading bot for the `pumpfun-replay` harness: 10 SOL of
paper capital, at most 5 open positions, buys capped at 1% of a coin's real
SOL reserve per batch, 2-slot fill latency, scored on net PnL over a fresh 6h
window.

On the server board at build time (2026-12-17 ~10:45Z) the paid-10 cutoff
stood at +87.285 SOL on 1,236 fills / 51 mints with authored coverage 0.604.
Our live e6 sat at rank 11, +85.508 SOL on 2,588 fills / 108 mints, coverage
0.342 — a gap of −1.777 SOL, outside the paid places. The cutoff earns more
with half the fills and half the mints. e8, e9 and e10 were built and queued
but not yet on the board, and all three keep e6's shape. e11 is the
concentrated cut:

- **Sniper budget of 12 trips for the whole run**, down from 120. The sniper
  lane — tiny 1%-of-equity trips once equity passes 60 — is where the extra
  thousand fills and fifty extra mints come from. Capping it brings the local
  shape to 1,192 fills / 49 mints, next to the cutoff's 1,236 / 51, and the
  slots and cash stay with the seed ladder and momentum lane. Removing the
  lane entirely screened worse; a dozen trips still pay, a hundred dilute.
  Budgets of 10, 12 and 15 screen within 0.07 SOL mean of each other.
- **Small-lane exits sell in 3 chunks, not 6.** Probe and sniper positions
  are small; six orders to leave one buys nothing. Main-lane exits keep 3
  chunks under 30 SOL equity and 6 above, where size justifies stepping into
  the curve.
- **Seed floor 2.8 SOL**, up from 2.4. Momentum entries and the cost-target
  floor carry more size from the first fill, in the ladder that already
  proved it wants size. The 2.6–2.8 band screens identically.
- **The strategy is written fresh in the session that built this entry.**
  e6's authored coverage was 0.342 against the cutoff's 0.604; carrying a
  copied strategy forward is how it got there.

Inherited from e10: breadth seeds at 2% of equity, the dead-flow exit
tightening to −3.0 SOL once equity reaches 30, partial banks selling 48% at
mark 1.5/2/3/5/8x cost, sell slippage capped at 3,000 bps, a winner pyramid
gated at a 2.2x best mark, skim on proven positions, adds into pullbacks
with live flow.

Local sim only, not board evidence, and the cost is stated plainly: dev
8-key mean +89.29 SOL, worst key +88.22, official key +88.46, against e10's
+90.08 / +89.14 / +89.22. Rolling 6h medians 3.25/2.52/3.05/2.90 against
e10's 3.72/3.02/3.52/3.02, guardrail pass 12/11/12/12 of 13 for both. The
churn e11 cuts does earn on the long dev tape. e11 bets that the board's
shape is the signal — and gives the queue a real alternative to three
near-identical churn entries. `TEST_RESULTS.md` carries the screen,
`STRATEGY.md` the mechanism, `AUDIT.md` the cutoff audit.
