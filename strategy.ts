// Pump.fun 6H Paper Sprint (Dec 16), entry e11: the
// concentrated cut.
//
// Server board, 2026-12-17 ~10:45Z (the numbers this
// entry answers): the paid-10 cutoff is +87.285 SOL
// on 1,236 fills / 51 mints, authored coverage 0.604,
// drawdown 0.180. Our live e6 is rank 11 at +85.508
// SOL on 2,588 fills / 108 mints, coverage 0.342,
// drawdown 0.160 -- a board gap of -1.777 SOL, outside
// the paid places. The cutoff entry earns more than
// e6 with half the fills and half the mints. e8, e9
// and e10 are built and queued, none on the board, so
// none of them is proven; all three keep e6's shape
// (about 2,255 local fills / 107 mints). e11 is the
// other shape, built so the queue holds a real
// alternative instead of a fourth copy of the same
// churn: a hard budget on the small-lane churn, the
// capital left in the main ladder, and this file
// written fresh in the building session for authored
// coverage.
//
// What changes against e10, screened on the kit dev
// tape over 8 failed-tx keys plus 13 rolling 6h
// windows (local sim, iteration tool only, never
// board evidence; TEST_RESULTS.md has every number):
//
//   1. Sniper budget 120 trips -> 12. The sniper lane
//      is where e6's extra thousand fills and fifty
//      extra mints come from: tiny 1%-of-equity trips
//      after equity passes 60. Capping the lane at 12
//      trips total brings the local shape to 1,192
//      fills / 49 mints, next to the cutoff's 1,236 /
//      51, and the slots and cash stay with the seed
//      ladder and momentum lane. Removing the lane
//      entirely screened worse (38 mints, mean -3.48
//      against e10): a dozen sniper trips still pay,
//      a hundred dilute. The budget is a plateau --
//      10, 12 and 15 trips screen within 0.07 mean of
//      each other -- not a spike.
//   2. Small-lane exits sell in 3 chunks, not 6.
//      Probe and sniper positions are small; stepping
//      their exits into the curve in six orders buys
//      nothing and multiplies fills. Three chunks
//      screened mean-neutral-to-positive on both the
//      e10 stack and this one and removes fills.
//      Main-lane exits keep 3 chunks under 30 SOL
//      equity and 6 above, where size justifies it.
//   3. Seed floor 2.4 -> 2.8 SOL. The momentum entry
//      and the cost-target floor carry slightly more
//      size from the first fill, concentration where
//      the ladder already proved it wants size. The
//      2.6-2.8 band screens identically.
//
// Inherited from e10 unchanged: breadth seeds at 2%
// of equity, dead-flow exit tightening to -3.0 SOL
// once equity reaches 30 (under 85% of peak price;
// -3.5 below 30), partial banks selling 48% at mark
// 1.5/2/3/5/8x cost, sell slippage capped at 3,000
// bps, winner pyramid gated at a 2.2x best mark,
// skim above a 1.8x mark, cost tiers latching at
// best mark 1.32/2/3/4.5, probes promoting to the
// seed ladder at 1.3x, guardrail target 21 trips.
//
// Honest local cost, stated in AUDIT.md too: on the
// dev screen e11's mean and worst key sit below
// e10's, and its rolling 6h medians sit below e10's,
// because the sniper churn it cuts does earn on the
// long dev tape and in one rolling window. e11 is
// not a claim that concentration beats e10 locally.
// It is the cutoff-shaped entry: if the board's
// shape is the signal -- half the fills, half the
// mints, more PnL -- this is the entry that matches
// it, and the parent decides submission order under
// Force_Last with e8/e9/e10 already queued.
//
// Harness terms: 10 SOL paper capital, at most 5
// open positions, buys capped at 1% of a coin's real
// reserve per batch, at most 16 orders per batch,
// 2-slot fill latency, guardrails of 20 round-tripped
// coins and max drawdown at most 50%. Decisions read
// batch slots and events only: no clock, environment,
// randomness or network, so two executions replay
// byte for byte.

import type { Batch, BotState, OrderInput } from './vendor/makefun-bot.ts';

const LAMPORTS = 1e9;
const LONG_AGO = -1e9;

// Lanes: a mint keeps the lane it entered on, except
// probes and snipers that prove themselves promote
// into the seed ladder.
const LANE_MOMENTUM = 1;
const LANE_SEED = 2;
const LANE_PROBE = 3;
const LANE_SNIPER = 4;

// The concentration budget: twelve sniper trips for
// the whole run, against e10's hundred and twenty.
const SNIPER_TRIP_BUDGET = 12;
const SEED_FLOOR_SOL = 2.8;
const SMALL_LANE_SELL_CHUNKS = 3;

interface Coin {
  bornSlot: number;
  launchPrice: number;
  tradeCount: number;
  buyCount: number;
  buyers: Set<string>;
  // Signed SOL flow, decayed with a 250-slot half life.
  flowSol: number;
  flowSlot: number;
  peakPrice: number;
  lastTradeSlot: number;
  enteredSlot: number;
  lastBuySlot: number;
  lastSkimSlot: number;
  exitedSlot: number;
  heldBefore: boolean;
  lane: number;
  bestMark: number;
  bankedRungs: Set<number>;
  conviction: number;
  // Price history, kept only far enough back for the
  // 200-slot return lookback.
  prices: { slot: number; price: number }[];
  pricesFrom: number;
}

function newCoin(slot: number): Coin {
  return {
    bornSlot: slot, launchPrice: 0, tradeCount: 0, buyCount: 0,
    buyers: new Set(), flowSol: 0, flowSlot: slot, peakPrice: 0,
    lastTradeSlot: slot, enteredSlot: -1, lastBuySlot: LONG_AGO,
    lastSkimSlot: LONG_AGO, exitedSlot: LONG_AGO, heldBefore: false,
    lane: 0, bestMark: 0, bankedRungs: new Set(), conviction: 1,
    prices: [], pricesFrom: 0,
  };
}

// Price now against the newest recorded price at or
// before `slot - horizon`. -9 when the coin has no
// price that old yet.
function returnOver(coin: Coin, slot: number, horizon: number, price: number): number {
  const target = slot - horizon;
  let lo = coin.pricesFrom;
  let hi = coin.prices.length - 1;
  let found = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (coin.prices[mid]!.slot <= target) { found = mid; lo = mid + 1; }
    else hi = mid - 1;
  }
  if (found < 0) return -9;
  const base = coin.prices[found]!.price;
  return base > 0 ? price / base - 1 : -9;
}

export function createStrategy() {
  const coins = new Map<string, Coin>();
  const tripped = new Set<string>();
  const probeTripped = new Set<string>();
  const sniperTripped = new Set<string>();
  let peakEquity = 10;
  let firstSlot = -1;

  const coinOf = (mint: string, slot: number): Coin => {
    let coin = coins.get(mint);
    if (!coin) { coin = newCoin(slot); coins.set(mint, coin); }
    return coin;
  };

  return (state: BotState, batch: Batch): OrderInput[] => {
    const slot = batch.slot;
    if (firstSlot < 0) firstSlot = slot;
    const orders: OrderInput[] = [];
    const txFee = Number(state.txFeeLamports()) / LAMPORTS;

    // Fold the batch into per-coin memory.
    const tradedNow: string[] = [];
    for (const event of batch.events) {
      const coin = coinOf(event.mint, slot);
      if (event.event === 'CreateEvent') {
        coin.bornSlot = slot;
        const tokens = Number(BigInt(event.virtual_token_reserves));
        coin.launchPrice = tokens > 0
          ? Number(BigInt(event.virtual_quote_reserves)) / tokens : 0;
        continue;
      }
      if (event.event !== 'TradeEvent') continue;
      tradedNow.push(event.mint);
      const amount = Number(BigInt(event.quote_amount)) / LAMPORTS;
      const decay = Math.pow(0.5, (slot - coin.flowSlot) / 250);
      coin.flowSol = coin.flowSol * decay + (event.is_buy ? amount : -amount);
      coin.flowSlot = slot;
      coin.tradeCount += 1;
      if (event.is_buy) { coin.buyCount += 1; coin.buyers.add(event.user); }
      coin.lastTradeSlot = slot;
      const tokens = Number(BigInt(event.virtual_token_reserves));
      const price = tokens > 0
        ? Number(BigInt(event.virtual_quote_reserves)) / tokens : 0;
      if (price > coin.peakPrice) coin.peakPrice = price;
      coin.prices.push({ slot, price });
      while (coin.pricesFrom < coin.prices.length &&
             coin.prices[coin.pricesFrom]!.slot < slot - 400) {
        coin.pricesFrom += 1;
      }
      if (coin.pricesFrom > 512) {
        coin.prices.splice(0, coin.pricesFrom);
        coin.pricesFrom = 0;
      }
    }
    // A sell fill that leaves no position closes a
    // round trip against its lane's budget.
    for (const fill of batch.fills) {
      if (fill.side === 'sell' && fill.status === 'filled' &&
          !state.positions.has(fill.mint)) {
        tripped.add(fill.mint);
        const lane = coins.get(fill.mint)?.lane;
        if (lane === LANE_PROBE) probeTripped.add(fill.mint);
        if (lane === LANE_SNIPER) sniperTripped.add(fill.mint);
      }
    }

    const priceOf = (mint: string): number => {
      const curve = state.curves.get(mint);
      if (!curve || curve.virtual_token_reserves === 0n) return 0;
      return Number(curve.virtual_quote_reserves) /
        Number(curve.virtual_token_reserves);
    };
    const reserveOf = (mint: string): number => {
      const curve = state.curves.get(mint);
      return curve ? Number(curve.real_quote_reserves) / LAMPORTS : 0;
    };
    // What selling `tokens` returns right now, fees
    // approximated at 1.25% all-in.
    const sellQuote = (mint: string, tokens: bigint): number => {
      const curve = state.curves.get(mint);
      if (!curve) return 0;
      const virtualQuote = Number(curve.virtual_quote_reserves) / LAMPORTS;
      const virtualTokens = Number(curve.virtual_token_reserves);
      const count = Number(tokens);
      if (virtualTokens <= 0 || count <= 0) return 0;
      return ((count * virtualQuote) / (virtualTokens + count)) * 0.9875;
    };
    // Largest sale staying under 92% of real reserve,
    // so one exit never drains the curve.
    const sellable = (mint: string, tokens: bigint): bigint => {
      const curve = state.curves.get(mint);
      if (!curve) return tokens;
      const virtualQuote = Number(curve.virtual_quote_reserves) / LAMPORTS;
      const virtualTokens = Number(curve.virtual_token_reserves);
      const capQuote = 0.92 * (Number(curve.real_quote_reserves) / LAMPORTS);
      if (virtualQuote <= capQuote) return tokens;
      const maxTokens = (capQuote * virtualTokens) / (virtualQuote - capQuote);
      return maxTokens >= Number(tokens)
        ? tokens : BigInt(Math.max(0, Math.floor(maxTokens)));
    };
    const flowNow = (coin: Coin): number =>
      coin.flowSol * Math.pow(0.5, (slot - coin.flowSlot) / 250);

    // Equity marks positions at sell quote. The
    // drawdown brake shrinks new size after a fall
    // from peak. The early regime -- small equity, or
    // roughly the first 9 hours of slots, which covers
    // a fresh 6h final -- seeds a narrower breadth
    // goal, a larger seed fraction and a tighter stop.
    let equity = Number(state.cash) / LAMPORTS;
    for (const [mint, holding] of state.positions) {
      equity += sellQuote(mint, holding.token_amount);
    }
    if (equity > peakEquity) peakEquity = equity;
    const drawdown = peakEquity > 0 ? 1 - equity / peakEquity : 0;
    const brake = drawdown > 0.32 ? 0.2 : drawdown > 0.2 ? 0.4 : 1;
    const early = equity < 21 || slot - firstSlot <= 33585;
    const breadthGoal = early ? 5 : 10;
    const stopMult = early ? 0.66 : 0.62;
    const seedFrac = early ? 0.36 : 0.25;
    // Dead-flow line: -3.5 SOL while the account is
    // still building, -3.0 once it has compounded
    // past 30 SOL and a dead slot costs more.
    const flowExitLine = equity >= 30 ? -3.0 : -3.5;

    let free = Number(state.freeCashLamports()) / LAMPORTS;
    const pendingBuy = new Map<string, number>();
    const pendingSell = new Set<string>();
    for (const pending of state.pending.values()) {
      if (pending.order.side === 'buy') {
        pendingBuy.set(
          pending.order.mint,
          (pendingBuy.get(pending.order.mint) ?? 0) +
            Number(BigInt(pending.order.quote_lamports)) / LAMPORTS,
        );
      } else pendingSell.add(pending.order.mint);
    }
    const committed = new Set<string>([
      ...state.positions.keys(), ...pendingBuy.keys(),
    ]);

    // Sell in equal chunks, stepping into the curve
    // instead of crossing it in one order. Main-lane
    // exits use 3 chunks while equity is small and 6
    // once it compounds past 30 SOL. Small-lane exits
    // (probe, sniper) always use 3: the positions are
    // small, and six orders to leave one buys nothing.
    // Sells cap slippage at 3,000 bps; a fill crossing
    // a collapsing curve worse than that is refused
    // and retried next batch.
    const queueSell = (mint: string, tokens: bigint): boolean => {
      if (tokens <= 0n || orders.length >= 16) return false;
      const amount = sellable(mint, tokens);
      if (amount <= 0n) return false;
      const lane = coins.get(mint)?.lane ?? 0;
      const wantChunks = lane >= LANE_PROBE
        ? SMALL_LANE_SELL_CHUNKS
        : equity >= 30 ? 6 : 3;
      const chunks = Math.max(1, Math.min(wantChunks, 16 - orders.length));
      let left = amount;
      for (let i = 0; i < chunks && left > 0n; i++) {
        const part = i === chunks - 1 ? left : amount / BigInt(chunks);
        if (part <= 0n) break;
        orders.push({
          side: 'sell', mint, token_amount: part, max_slippage_bps: 3000,
        });
        left -= part;
      }
      pendingSell.add(mint);
      return true;
    };

    const queueBuy = (mint: string, wantSol: number, lane = 0): boolean => {
      if (orders.length >= 16) return false;
      const cap = Number(state.maxBuyLamports(mint)) / LAMPORTS;
      const amount = Math.min(wantSol, cap, free - txFee);
      if (amount < 0.03) return false;
      orders.push({
        side: 'buy', mint,
        quote_lamports: BigInt(Math.floor(amount * LAMPORTS)),
        max_slippage_bps: 10_000,
      });
      free -= amount + txFee;
      const coin = coinOf(mint, slot);
      coin.lastBuySlot = slot;
      if (!committed.has(mint)) {
        // Conviction is read off entry flow once, then
        // latched: strong flow sizes the whole ladder
        // up, weak flow sizes it down.
        const flow = flowNow(coin);
        coin.conviction = Math.max(0.7, Math.min(1.3, 1 + 0.3 * (flow / 8 - 1)));
        coin.enteredSlot = slot;
        coin.bestMark = 0;
        coin.bankedRungs.clear();
        if (lane !== 0) coin.lane = lane;
      }
      coin.heldBefore = true;
      committed.add(mint);
      return true;
    };

    // Manage open positions first: exits, banks,
    // skims, then adds toward the cost target.
    const tierMarks = [1.32, 2.0, 3.0, 4.5];
    const tierFracs = [0.12, 0.35, 0.9, 1.8];
    const bankMarks = [1.5, 2, 3, 5, 8];
    for (const [mint, holding] of state.positions) {
      const coin = coinOf(mint, slot);
      const curve = state.curves.get(mint);
      if (!curve || curve.complete) continue;
      const price = priceOf(mint);
      const cost = Number(holding.cost_lamports) / LAMPORTS;
      const mark = sellQuote(mint, holding.token_amount);
      const markMult = cost > 0 ? mark / cost : 0;
      if (markMult > coin.bestMark) coin.bestMark = markMult;
      const avgPrice = holding.token_amount > 0n
        ? (cost * LAMPORTS) / Number(holding.token_amount) : 0;
      const reserve = reserveOf(mint);
      const flow = flowNow(coin);

      // A small-lane position that proves itself joins
      // the seed ladder, so its cost target compounds
      // while the leg is live instead of banking small.
      if (coin.lane === LANE_PROBE && markMult >= 1.3) coin.lane = LANE_SEED;
      if (coin.lane === LANE_SNIPER && markMult >= 1.8) coin.lane = LANE_SEED;

      const trailHit =
        coin.bestMark >= 1.8 && coin.peakPrice > 0 &&
        price <= coin.peakPrice * 0.75;
      const smallLaneExit =
        (coin.lane === LANE_PROBE &&
          (markMult >= 1.06 ||
            mark <= cost * 0.9 ||
            (coin.enteredSlot > 0 && slot - coin.enteredSlot > 140))) ||
        (coin.lane === LANE_SNIPER &&
          (markMult >= 1.08 ||
            mark <= cost * 0.7 ||
            (coin.enteredSlot > 0 && slot - coin.enteredSlot > 120)));
      const shouldExit =
        smallLaneExit ||
        mark <= cost * stopMult ||
        trailHit ||
        reserve < 1.2 ||
        (flow < flowExitLine && price < coin.peakPrice * 0.85) ||
        slot - coin.lastTradeSlot > 3000 ||
        (coin.enteredSlot > 0 && slot - coin.enteredSlot > 800 &&
          mark < cost * 1.05);
      if (shouldExit) {
        if (!pendingSell.has(mint) && reserve >= 0.005 &&
            queueSell(mint, holding.token_amount)) {
          coin.exitedSlot = slot;
          coin.enteredSlot = -1;
        }
        continue;
      }

      if (!pendingSell.has(mint)) {
        let bankedNow = false;
        for (let i = 0; i < bankMarks.length; i++) {
          if (markMult >= bankMarks[i]! && !coin.bankedRungs.has(i)) {
            const part = BigInt(Math.floor(Number(holding.token_amount) * 0.48));
            if (part > 0n && queueSell(mint, part)) {
              coin.bankedRungs.add(i);
              coin.lastSkimSlot = slot;
              bankedNow = true;
            }
            break;
          }
        }
        if (!bankedNow && markMult >= 1.8 &&
            mark >= cost * 1.1 && slot - coin.lastSkimSlot >= 4) {
          const part = BigInt(Math.floor(Number(holding.token_amount) * 0.2));
          if (part > 0n && sellQuote(mint, part) > 0.02 &&
              queueSell(mint, part)) {
            coin.lastSkimSlot = slot;
          }
        }
      }

      // Cost target: an equity fraction latched on the
      // best mark so far, conviction-scaled while
      // equity is small, capped against the coin's
      // real reserve so the exit stays sellable.
      // Small lanes stay small until they promote.
      let targetFrac = seedFrac;
      for (let i = 0; i < tierMarks.length; i++) {
        if (coin.bestMark >= tierMarks[i]!) targetFrac = tierFracs[i]!;
      }
      let target = Math.max(SEED_FLOOR_SOL, targetFrac * brake * equity);
      const fade = Math.max(0, Math.min(1, (30 - equity) / 15));
      target *= 1 + (coin.conviction - 1) * fade;
      if (coin.lane === LANE_PROBE) {
        target = Math.min(target, Math.max(0.05, 0.03 * equity));
      }
      if (coin.lane === LANE_SNIPER) {
        target = Math.min(target, Math.max(0.03, 0.01 * equity));
      }
      target = Math.min(target, 0.45 * reserve);
      const inFlight = pendingBuy.get(mint) ?? 0;
      const gap = target - cost - inFlight;
      // Adds average into pullbacks with live flow
      // only: price at most 1.4x average cost, at
      // least 0.7x peak, decayed flow at least 2 SOL.
      const dipAdd =
        flow >= 2 &&
        (avgPrice === 0 || price <= avgPrice * 1.4) &&
        (coin.peakPrice === 0 || price >= coin.peakPrice * 0.7);
      // Winner pyramid: a proven runner (best mark at
      // least 2.2x cost) still within 10% of its peak
      // with strong live flow may add into strength,
      // one 35%-of-gap step per slot.
      const pyramidAdd =
        !dipAdd &&
        coin.bestMark >= 2.2 &&
        flow >= 4 &&
        (avgPrice === 0 || price <= avgPrice * 2.2) &&
        (coin.peakPrice === 0 || price >= coin.peakPrice * 0.9);
      if (
        gap > 0 &&
        slot - coin.lastBuySlot >= 1 &&
        (dipAdd || pyramidAdd) &&
        (!early || returnOver(coin, slot, 50, price) >= -0.2) &&
        free > equity * 0.03
      ) {
        queueBuy(mint, pyramidAdd ? gap * 0.35 : gap);
      }
    }

    // New entries from coins that traded this batch.
    // Lanes are tried in order and scored inside their
    // band, so the best candidate in the batch wins a
    // slot. Re-entry is momentum only, after a
    // cooldown; the other lanes never re-enter a coin
    // already held. The sniper lane stops for good
    // once its twelve-trip budget is spent.
    const seen = new Set<string>();
    const candidates: { mint: string; score: number; lane: number }[] = [];
    let committedMain = 0;
    for (const mint of committed) {
      if ((coins.get(mint)?.lane ?? 0) < LANE_PROBE) committedMain++;
    }
    const quality = (flow: number, reserve: number): number =>
      Math.min(0.4, Math.max(0, flow) / 40 + reserve / 400);
    const seedTrips = tripped.size - probeTripped.size - sniperTripped.size;
    for (const mint of tradedNow) {
      if (seen.has(mint) || committed.has(mint)) continue;
      seen.add(mint);
      const coin = coins.get(mint)!;
      const curve = state.curves.get(mint);
      if (!curve || curve.complete) continue;
      const reserve = reserveOf(mint);
      const price = priceOf(mint);
      const flow = flowNow(coin);
      const momentum =
        reserve >= 4 && reserve <= 60 &&
        coin.tradeCount >= 15 &&
        coin.buyers.size >= 10 &&
        coin.tradeCount > 0 && coin.buyCount / coin.tradeCount >= 0.5 &&
        flow >= 0.8 &&
        slot - coin.bornSlot <= 3000 &&
        (coin.launchPrice === 0 || price >= coin.launchPrice) &&
        (coin.peakPrice === 0 ||
          (price <= coin.peakPrice * 0.92 && price >= coin.peakPrice * 0.85)) &&
        returnOver(coin, slot, 200, price) >= 1.2 &&
        slot - coin.exitedSlot > 400;
      if (momentum) {
        candidates.push({
          mint, score: flow * Math.sqrt(reserve), lane: LANE_MOMENTUM,
        });
      } else if (
        seedTrips + committedMain < breadthGoal &&
        !coin.heldBefore &&
        reserve >= 4 && reserve <= 60 &&
        coin.tradeCount >= 15 &&
        coin.buyers.size >= 10 &&
        flow >= 2.5 &&
        slot - coin.bornSlot <= 3000
      ) {
        candidates.push({
          mint, score: -0.9 + quality(flow, reserve), lane: LANE_SEED,
        });
      } else if (
        tripped.size + committed.size < 21 &&
        committed.size < 3 &&
        !coin.heldBefore &&
        reserve >= 4 && reserve <= 60 &&
        coin.tradeCount >= 15 &&
        coin.buyers.size >= 10 &&
        flow >= 1 &&
        slot - coin.bornSlot <= 3000
      ) {
        candidates.push({
          mint, score: -2 + quality(flow, reserve), lane: LANE_PROBE,
        });
      } else if (
        sniperTripped.size + committed.size < SNIPER_TRIP_BUDGET &&
        equity >= 60 &&
        committed.size < 5 &&
        !coin.heldBefore &&
        reserve >= 0.5 && reserve <= 6 &&
        coin.tradeCount >= 3 &&
        coin.buyers.size >= 3 &&
        flow >= 0.2 &&
        slot - coin.bornSlot <= 600
      ) {
        candidates.push({
          mint, score: -3 + quality(flow, reserve), lane: LANE_SNIPER,
        });
      }
    }
    candidates.sort((a, b) => b.score - a.score);
    for (const candidate of candidates) {
      if (committed.size >= 5) break;
      if (free <= equity * 0.03) break;
      // Breadth seeds at 2% of equity: sized to
      // compound from the first fill, bounded if the
      // coin dies. Probes and snipers stay small;
      // momentum enters at the seed floor or better.
      const want =
        candidate.lane === LANE_SNIPER ? Math.max(0.03, 0.01 * equity)
        : candidate.lane === LANE_PROBE ? Math.max(0.05, 0.03 * equity)
        : candidate.lane === LANE_SEED ? Math.max(0.05, 0.02 * equity)
        : Math.max(SEED_FLOOR_SOL, seedFrac * brake * equity);
      queueBuy(candidate.mint, want, candidate.lane);
    }

    return orders;
  };
}
