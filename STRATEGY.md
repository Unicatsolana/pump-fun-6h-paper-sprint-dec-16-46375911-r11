# Strategy — Pump.fun 6H Paper Sprint (Dec 16), entry e11

Board being answered (server board, 2026-12-17 ~10:45Z): the paid-10 cutoff
at +87.285 SOL on 1,236 fills / 51 mints, authored coverage 0.604, drawdown
0.180. Our live e6 at rank 11, +85.508 SOL on 2,588 fills / 108 mints,
coverage 0.342, drawdown 0.160 — a board gap of −1.777 SOL. e8, e9 and e10
were built and queued when e11 was cut, none on the board, and all three
keep e6's shape at roughly 2,255 local fills over 107 mints. e11 is the
concentrated alternative.

## The three changes against e10

**Sniper budget 120 trips → 12.** The sniper lane buys tiny 1%-of-equity
trips once equity passes 60 SOL, up to 120 of them. That lane is where e6's
extra thousand fills and fifty extra mints live. A hard budget of twelve
trips for the whole run brings the local shape to 1,192 fills / 49 mints,
next to the cutoff's 1,236 / 51, and leaves the slots and cash with the seed
ladder and the momentum lane, where proven runners compound through the cost
tiers and the 2.2x winner pyramid. Deleting the lane entirely screened worse
(38 mints, dev mean −3.48 against e10): the first dozen sniper trips pay,
the next hundred dilute. Budgets of 10, 12 and 15 screen within 0.07 SOL
mean of each other; 25, 30, 40 and 60 all screen below 12.

**Small-lane exits in 3 chunks, not 6.** Probe and sniper positions are
small. Stepping their exits into the curve in six orders buys no price and
multiplies fills; three chunks screened mean-neutral-to-positive on both the
e10 stack and this one. Main-lane exits keep 3 chunks under 30 SOL equity
and 6 above, where position size justifies the stepping. Size-adaptive
chunking, fewer skim chunks and fewer bank chunks all screened below.

**Seed floor 2.4 → 2.8 SOL.** Momentum entries and the cost-target floor
carry more size from the first fill — concentration in the ladder that
already proved it wants size, instead of assembling the position slot by
slot. The 2.6–2.8 band screens identically.

**Authored rewrite.** e6's authored coverage was 0.342 against the cutoff's
0.604. Coverage is not score and the kit minimum is 0, but carrying a copied
strategy forward entry after entry is how it got there. e11's `strategy.ts`
is written in full in the session that built this entry, dead parameter
surface dropped, and verified against the screen: the shipped file
reproduces the screened numbers exactly.

## What did not change, and the honest cost

The dead-flow exit stays as e10 shipped it: under 85% of peak price, exit
when decayed flow passes −3.5 SOL while equity is under 30, −3.0 at or above
30. Earlier dead exits (age 300–500 slots at mark 0.9–1.0) screened about
2.2 SOL of mean worse. A concentrated late-momentum lane, proven-runner
re-entry, adds only at positive marks, earlier bank rungs, wider reserve
caps, bigger tier fractions and a looser pyramid all collapsed or did
nothing on this screen. `TEST_RESULTS.md` has the numbers.

The cost, plainly: e11's local dev mean (+89.29), worst key (+88.22) and
rolling 6h medians (3.25/2.52/3.05/2.90) all sit below e10's (+90.08,
+89.14, 3.72/3.02/3.52/3.02), because the sniper churn it cuts earns on the
long dev tape and in one rolling window. e11 does not claim to beat e10
locally. It matches the shape that holds the cutoff on the server board,
and it gives the submission queue a genuinely different entry next to three
churn-shaped ones. Submission order under Force_Last is the parent's call.

The inherited engine: four lanes (momentum pullback with cooldown re-entry,
seed ladder, guardrail probes, budgeted sniper), breadth seeds at 2% of
equity, partial banks selling 48% at mark 1.5/2/3/5/8x cost, sell slippage
capped at 3,000 bps, winner pyramid gated at a 2.2x best mark near the peak
with strong flow, first cost tier latching at bestMark 1.32, probes stopping
at 0.9x cost with 140 slots to promote at 1.3x, cost targets capped at 0.45x
real reserve, skim above a 1.8x mark, guardrail target 21 round trips.

## Terms

10 SOL paper capital, at most 5 open positions, buys capped at 1% of a
coin's real reserve per batch, at most 16 orders per batch, 2-slot fill
latency, guardrails of 20 round-tripped coins and max drawdown at most 50%.
Decisions read batch slots and events only: no clock, environment,
randomness or network. Two executions replay byte for byte.
