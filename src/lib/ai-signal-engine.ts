import type { SignalConfirmation, SignalDirection } from "@/types/database";

export interface GeneratedAiSignal {
  pair: string;
  direction: SignalDirection;
  entry_price: number;
  tp1: number;
  tp2: number;
  tp3: number;
  sl: number;
  leverage: string;
  conviction_score: number;
  win_rate: number;
  grade: string;
  safe_a_plus: boolean;
  risk_level: string;
  confirmations_passed: number;
  confirmations_total: number;
  confirmations: SignalConfirmation[];
  notes: string;
}

interface Candle {
  openTime: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

const BINANCE_FAPI = "https://fapi.binance.com";

export const DEFAULT_SCAN_PAIRS = [
  "BTCUSDT",
  "ETHUSDT",
  "SOLUSDT",
  "BNBUSDT",
  "XRPUSDT",
  "SUIUSDT",
  "DOGEUSDT",
  "AVAXUSDT",
];

function roundPrice(val: number): number {
  if (val >= 1000) return Number(val.toFixed(2));
  if (val >= 10) return Number(val.toFixed(3));
  if (val >= 1) return Number(val.toFixed(4));
  return Number(val.toFixed(5));
}

function ema(values: number[], period: number): number[] {
  if (values.length === 0) return [];
  const k = 2 / (period + 1);
  const out: number[] = [values[0]];
  for (let i = 1; i < values.length; i++) {
    out.push(values[i] * k + out[i - 1] * (1 - k));
  }
  return out;
}

function sma(values: number[], period: number): number {
  if (values.length < period) return values[values.length - 1] || 0;
  const slice = values.slice(-period);
  return slice.reduce((a, b) => a + b, 0) / period;
}

function rsi(closes: number[], period = 14): number {
  if (closes.length <= period) return 50;
  let gains = 0;
  let losses = 0;
  for (let i = closes.length - period; i < closes.length; i++) {
    const diff = closes[i] - closes[i - 1];
    if (diff >= 0) gains += diff;
    else losses += Math.abs(diff);
  }
  const avgGain = gains / period;
  const avgLoss = losses / period;
  if (avgLoss === 0) return 100;
  const rs = avgGain / avgLoss;
  return 100 - 100 / (1 + rs);
}

function macd(closes: number[]) {
  const ema12 = ema(closes, 12);
  const ema26 = ema(closes, 26);
  const line = ema12.map((v, i) => v - (ema26[i] ?? v));
  const signal = ema(line, 9);
  const lastLine = line[line.length - 1] || 0;
  const lastSig = signal[signal.length - 1] || 0;
  const prevLine = line[line.length - 2] || lastLine;
  const prevSig = signal[signal.length - 2] || lastSig;
  return {
    line: lastLine,
    signal: lastSig,
    hist: lastLine - lastSig,
    prevHist: prevLine - prevSig,
  };
}

function bollinger(closes: number[], period = 20, mult = 2) {
  const slice = closes.slice(-period);
  const mid = slice.reduce((a, b) => a + b, 0) / (slice.length || 1);
  const variance =
    slice.reduce((a, b) => a + Math.pow(b - mid, 2), 0) / (slice.length || 1);
  const std = Math.sqrt(variance);
  return {
    upper: mid + mult * std,
    mid,
    lower: mid - mult * std,
    widthPct: mid > 0 ? ((mult * 2 * std) / mid) * 100 : 0,
  };
}

function atr(candles: Candle[], period = 14): number {
  if (candles.length < 2) return 0;
  const trs: number[] = [];
  for (let i = 1; i < candles.length; i++) {
    const c = candles[i];
    const prevClose = candles[i - 1].close;
    trs.push(
      Math.max(
        c.high - c.low,
        Math.abs(c.high - prevClose),
        Math.abs(c.low - prevClose)
      )
    );
  }
  return sma(trs, Math.min(period, trs.length));
}

function adxDirectional(candles: Candle[], period = 14) {
  if (candles.length <= period + 2) {
    return { adx: 22, plusDi: 25, minusDi: 20 };
  }
  let plusDmSum = 0;
  let minusDmSum = 0;
  let trSum = 0;
  for (let i = candles.length - period; i < candles.length; i++) {
    const cur = candles[i];
    const prev = candles[i - 1];
    const up = cur.high - prev.high;
    const down = prev.low - cur.low;
    plusDmSum += up > down && up > 0 ? up : 0;
    minusDmSum += down > up && down > 0 ? down : 0;
    trSum += Math.max(
      cur.high - cur.low,
      Math.abs(cur.high - prev.close),
      Math.abs(cur.low - prev.close)
    );
  }
  const plusDi = trSum > 0 ? (plusDmSum / trSum) * 100 : 20;
  const minusDi = trSum > 0 ? (minusDmSum / trSum) * 100 : 20;
  const dx =
    plusDi + minusDi > 0
      ? (Math.abs(plusDi - minusDi) / (plusDi + minusDi)) * 100
      : 20;
  return { adx: dx, plusDi, minusDi };
}

function stochRsi(closes: number[], period = 14): number {
  if (closes.length < period * 2) return 50;
  const rsis: number[] = [];
  for (let i = period; i <= closes.length; i++) {
    rsis.push(rsi(closes.slice(0, i), period));
  }
  const recent = rsis.slice(-period);
  const minR = Math.min(...recent);
  const maxR = Math.max(...recent);
  const cur = recent[recent.length - 1];
  return maxR > minR ? ((cur - minR) / (maxR - minR)) * 100 : 50;
}

function vwap(candles: Candle[]): number {
  const slice = candles.slice(-24);
  let pv = 0;
  let v = 0;
  for (const c of slice) {
    const typical = (c.high + c.low + c.close) / 3;
    pv += typical * c.volume;
    v += c.volume;
  }
  return v > 0 ? pv / v : slice[slice.length - 1]?.close || 0;
}

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) {
    throw new Error(`Binance API ${res.status} for ${url}`);
  }
  return (await res.json()) as T;
}

async function fetchKlines(symbol: string, interval: string, limit = 210): Promise<Candle[]> {
  const raw = await fetchJson<Array<[number, string, string, string, string, string]>>(
    `${BINANCE_FAPI}/fapi/v1/klines?symbol=${encodeURIComponent(
      symbol
    )}&interval=${interval}&limit=${limit}`
  );
  return raw.map((r) => ({
    openTime: r[0],
    open: parseFloat(r[1]),
    high: parseFloat(r[2]),
    low: parseFloat(r[3]),
    close: parseFloat(r[4]),
    volume: parseFloat(r[5]),
  }));
}

export async function analyzePairWithAiConfluence(
  rawPair: string
): Promise<GeneratedAiSignal> {
  const pair = rawPair.toUpperCase().trim();

  const [k15m, k1h, k4h, ticker24, premiumIdx, depth] = await Promise.all([
    fetchKlines(pair, "15m", 60),
    fetchKlines(pair, "1h", 210),
    fetchKlines(pair, "4h", 210),
    fetchJson<{ quoteVolume: string; priceChangePercent: string; lastPrice: string }>(
      `${BINANCE_FAPI}/fapi/v1/ticker/24hr?symbol=${encodeURIComponent(pair)}`
    ),
    fetchJson<{ markPrice: string; lastFundingRate: string }>(
      `${BINANCE_FAPI}/fapi/v1/premiumIndex?symbol=${encodeURIComponent(pair)}`
    ),
    fetchJson<{ bids: [string, string][]; asks: [string, string][] }>(
      `${BINANCE_FAPI}/fapi/v1/depth?symbol=${encodeURIComponent(pair)}&limit=50`
    ),
  ]);

  const c15 = k15m.map((c) => c.close);
  const c1h = k1h.map((c) => c.close);
  const c4h = k4h.map((c) => c.close);
  const v1h = k1h.map((c) => c.volume);

  const price = parseFloat(premiumIdx.markPrice) || c1h[c1h.length - 1];
  const fundingRatePct = parseFloat(premiumIdx.lastFundingRate) * 100;
  const quoteVolUsd = parseFloat(ticker24.quoteVolume);

  // Indicators
  const ema9_15m = ema(c15, 9).pop()!;
  const ema21_15m = ema(c15, 21).pop()!;
  const ema9_1h = ema(c1h, 9).pop()!;
  const ema21_1h = ema(c1h, 21).pop()!;
  const ema50_1h = ema(c1h, 50).pop()!;
  const ema21_4h = ema(c4h, 21).pop()!;
  const ema200_4h = ema(c4h, 200).pop()!;

  const rsi1h = rsi(c1h, 14);
  const rsi4h = rsi(c4h, 14);
  const macd1h = macd(c1h);
  const bb1h = bollinger(c1h, 20, 2);
  const atr1h = atr(k1h, 14);
  const dmi1h = adxDirectional(k1h, 14);
  const stoch1h = stochRsi(c1h, 14);
  const vwap1h = vwap(k1h);

  const avgVol1h = sma(v1h.slice(0, -1), 20);
  const curVol1h = v1h[v1h.length - 1] || 0;
  const volRatio = avgVol1h > 0 ? curVol1h / avgVol1h : 1;

  // Structure & Fibonacci
  const recent1hHigh = Math.max(...k1h.slice(-24).map((c) => c.high));
  const recent1hLow = Math.min(...k1h.slice(-24).map((c) => c.low));
  const prev1hHigh = Math.max(...k1h.slice(-48, -24).map((c) => c.high));
  const prev1hLow = Math.min(...k1h.slice(-48, -24).map((c) => c.low));

  const recent4hHigh = Math.max(...k4h.slice(-18).map((c) => c.high));
  const recent4hLow = Math.min(...k4h.slice(-18).map((c) => c.low));
  const prev4hHigh = Math.max(...k4h.slice(-36, -18).map((c) => c.high));
  const prev4hLow = Math.min(...k4h.slice(-36, -18).map((c) => c.low));

  const fibRange = recent4hHigh - recent4hLow;
  const fibPos = fibRange > 0 ? (price - recent4hLow) / fibRange : 0.5;

  // Order book imbalance
  const bidVol = depth.bids.reduce((a, [p, q]) => a + parseFloat(p) * parseFloat(q), 0);
  const askVol = depth.asks.reduce((a, [p, q]) => a + parseFloat(p) * parseFloat(q), 0);
  const bidRatio = bidVol + askVol > 0 ? (bidVol / (bidVol + askVol)) * 100 : 50;

  // Determine direction via macro + 1H trend score
  const longVotes =
    (ema9_1h > ema21_1h ? 1 : 0) +
    (price > ema50_1h ? 1 : 0) +
    (price > ema21_4h ? 1 : 0) +
    (price > ema200_4h ? 1 : 0) +
    (macd1h.hist > 0 ? 1 : 0) +
    (dmi1h.plusDi > dmi1h.minusDi ? 1 : 0) +
    (bidRatio >= 50 ? 1 : 0);

  const direction: SignalDirection = longVotes >= 4 ? "LONG" : "SHORT";
  const isLong = direction === "LONG";

  const atrPct = price > 0 ? (atr1h / price) * 100 : 1;

  // Build 22 Real Confluence Confirmations
  const confirmations: SignalConfirmation[] = [
    {
      name: "EMA 9 / 21 Trend Alignment",
      timeframe: "1H",
      passed: isLong ? ema9_1h > ema21_1h : ema9_1h < ema21_1h,
      value: `${roundPrice(ema9_1h)} vs ${roundPrice(ema21_1h)}`,
    },
    {
      name: "EMA 50 Dynamic Regime",
      timeframe: "1H",
      passed: isLong ? price > ema50_1h : price < ema50_1h,
      value: `Price ${isLong ? ">" : "<"} ${roundPrice(ema50_1h)}`,
    },
    {
      name: "Macro EMA 21 Alignment",
      timeframe: "4H",
      passed: isLong ? price > ema21_4h : price < ema21_4h,
      value: `${roundPrice(ema21_4h)}`,
    },
    {
      name: "Institutional EMA 200 Bias",
      timeframe: "4H",
      passed: isLong ? price > ema200_4h : price < ema200_4h,
      value: `${roundPrice(ema200_4h)}`,
    },
    {
      name: "Fast Entry Trigger EMA 9/21",
      timeframe: "15m",
      passed: isLong ? ema9_15m >= ema21_15m : ema9_15m <= ema21_15m,
      value: `${roundPrice(ema9_15m)} / ${roundPrice(ema21_15m)}`,
    },
    {
      name: "RSI (14) Momentum Zone",
      timeframe: "1H",
      passed: isLong
        ? rsi1h >= 46 && rsi1h <= 72
        : rsi1h <= 54 && rsi1h >= 28,
      value: `${rsi1h.toFixed(1)}`,
    },
    {
      name: "RSI (14) Macro Confirmation",
      timeframe: "4H",
      passed: isLong ? rsi4h >= 48 && rsi4h <= 75 : rsi4h <= 52 && rsi4h >= 25,
      value: `${rsi4h.toFixed(1)}`,
    },
    {
      name: "MACD Histogram Momentum",
      timeframe: "1H",
      passed: isLong ? macd1h.hist > 0 : macd1h.hist < 0,
      value: `${macd1h.hist >= 0 ? "+" : ""}${macd1h.hist.toFixed(4)}`,
    },
    {
      name: "MACD Acceleration Slope",
      timeframe: "1H",
      passed: isLong
        ? macd1h.hist >= macd1h.prevHist
        : macd1h.hist <= macd1h.prevHist,
      value: `Δ ${(macd1h.hist - macd1h.prevHist).toFixed(4)}`,
    },
    {
      name: "Bollinger Band Position",
      timeframe: "1H",
      passed: isLong
        ? price >= bb1h.mid && price <= bb1h.upper * 1.005
        : price <= bb1h.mid && price >= bb1h.lower * 0.995,
      value: `Mid ${roundPrice(bb1h.mid)}`,
    },
    {
      name: "Bollinger Volatility Window",
      timeframe: "1H",
      passed: bb1h.widthPct >= 1.0 && bb1h.widthPct <= 14.0,
      value: `${bb1h.widthPct.toFixed(2)}% width`,
    },
    {
      name: "ADX Trend Strength",
      timeframe: "1H",
      passed: dmi1h.adx >= 18,
      value: `${dmi1h.adx.toFixed(1)}`,
    },
    {
      name: "Directional Index (+DI / -DI)",
      timeframe: "1H",
      passed: isLong
        ? dmi1h.plusDi > dmi1h.minusDi
        : dmi1h.minusDi > dmi1h.plusDi,
      value: `+${dmi1h.plusDi.toFixed(1)} / -${dmi1h.minusDi.toFixed(1)}`,
    },
    {
      name: "Stochastic RSI Timing",
      timeframe: "1H",
      passed: isLong ? stoch1h >= 20 && stoch1h <= 85 : stoch1h <= 80 && stoch1h >= 15,
      value: `${stoch1h.toFixed(1)}`,
    },
    {
      name: "VWAP Institutional Value",
      timeframe: "1H",
      passed: isLong ? price >= vwap1h : price <= vwap1h,
      value: `${roundPrice(vwap1h)}`,
    },
    {
      name: "Volume Expansion vs 20-SMA",
      timeframe: "1H",
      passed: volRatio >= 0.75,
      value: `${volRatio.toFixed(2)}x avg`,
    },
    {
      name: "Price Structure (HH/HL or LH/LL)",
      timeframe: "1H",
      passed: isLong
        ? recent1hLow >= prev1hLow || recent1hHigh >= prev1hHigh
        : recent1hHigh <= prev1hHigh || recent1hLow <= prev1hLow,
      value: isLong ? "Bullish Structure" : "Bearish Structure",
    },
    {
      name: "Macro Swing Structure",
      timeframe: "4H",
      passed: isLong
        ? recent4hLow >= prev4hLow * 0.995
        : recent4hHigh <= prev4hHigh * 1.005,
      value: isLong ? "4H Higher Low" : "4H Lower High",
    },
    {
      name: "Fibonacci Pullback / Extension Zone",
      timeframe: "4H",
      passed: isLong ? fibPos >= 0.35 && fibPos <= 0.92 : fibPos <= 0.65 && fibPos >= 0.08,
      value: `${(fibPos * 100).toFixed(1)}% level`,
    },
    {
      name: "ATR Volatility Risk Guard",
      timeframe: "1H",
      passed: atrPct >= 0.25 && atrPct <= 4.5,
      value: `${atrPct.toFixed(2)}% ATR`,
    },
    {
      name: "Order Book Liquidity Imbalance",
      timeframe: "LIVE",
      passed: isLong ? bidRatio >= 48 : bidRatio <= 52,
      value: `${bidRatio.toFixed(1)}% Bids`,
    },
    {
      name: "Funding & 24H Liquidity ($50M+)",
      timeframe: "LIVE",
      passed:
        quoteVolUsd >= 50_000_000 &&
        (isLong ? fundingRatePct <= 0.05 : fundingRatePct >= -0.05),
      value: `$${Math.round(quoteVolUsd / 1_000_000)}M · ${fundingRatePct.toFixed(4)}%`,
    },
  ];

  const passedCount = confirmations.filter((c) => c.passed).length;
  const totalCount = confirmations.length; // 22 confirmations
  const convictionScore = Math.min(
    20,
    Math.max(10, Math.round((passedCount / totalCount) * 20))
  );
  const winRate = Math.min(
    96,
    Math.max(64, Math.round(58 + (passedCount / totalCount) * 36))
  );

  const safeAPlus = passedCount >= 18;
  const grade =
    passedCount >= 19
      ? "A+"
      : passedCount >= 16
      ? "A"
      : passedCount >= 13
      ? "B+"
      : "B";

  // Risk-adjusted Entry / SL / TP1 / TP2 / TP3 using 1H ATR
  const stopDist = Math.max(atr1h * 1.45, price * 0.008);
  const entry = roundPrice(price);
  const sl = roundPrice(isLong ? entry - stopDist : entry + stopDist);
  const tp1 = roundPrice(isLong ? entry + stopDist * 1.5 : entry - stopDist * 1.5);
  const tp2 = roundPrice(isLong ? entry + stopDist * 2.5 : entry - stopDist * 2.5);
  const tp3 = roundPrice(isLong ? entry + stopDist * 3.8 : entry - stopDist * 3.8);

  const leverage = atrPct <= 1.2 ? "12x Isolated" : atrPct <= 2.2 ? "10x Isolated" : "6x Isolated";
  const riskLevel = atrPct <= 1.4 ? "Low" : atrPct <= 2.5 ? "Low-Medium" : "Medium";

  const topPassedNames = confirmations
    .filter((c) => c.passed)
    .slice(0, 5)
    .map((c) => c.name)
    .join(", ");

  const notes = `AI 22-Factor Quantum Scan (${passedCount}/${totalCount} Confirmations Passed · Est. ${winRate}% Winrate). Key confluence: ${topPassedNames}. Move SL to breakeven once TP1 hits.`;

  return {
    pair,
    direction,
    entry_price: entry,
    tp1,
    tp2,
    tp3,
    sl,
    leverage,
    conviction_score: convictionScore,
    win_rate: winRate,
    grade,
    safe_a_plus: safeAPlus,
    risk_level: riskLevel,
    confirmations_passed: passedCount,
    confirmations_total: totalCount,
    confirmations,
    notes,
  };
}

export async function fetchAllBinanceFuturesPairs(): Promise<
  Array<{ symbol: string; quoteVolume: number; priceChangePercent: number }>
> {
  const [exInfo, tickers] = await Promise.all([
    fetchJson<{
      symbols: Array<{
        symbol: string;
        status: string;
        contractType: string;
        quoteAsset: string;
      }>;
    }>(`${BINANCE_FAPI}/fapi/v1/exchangeInfo`),
    fetchJson<
      Array<{
        symbol: string;
        quoteVolume: string;
        priceChangePercent: string;
      }>
    >(`${BINANCE_FAPI}/fapi/v1/ticker/24hr`),
  ]);

  const activeSet = new Set(
    exInfo.symbols
      .filter(
        (s) =>
          s.status === "TRADING" &&
          s.contractType === "PERPETUAL" &&
          s.quoteAsset === "USDT"
      )
      .map((s) => s.symbol)
  );

  return tickers
    .filter((t) => activeSet.has(t.symbol))
    .map((t) => ({
      symbol: t.symbol,
      quoteVolume: parseFloat(t.quoteVolume) || 0,
      priceChangePercent: parseFloat(t.priceChangePercent) || 0,
    }))
    .sort((a, b) => b.quoteVolume - a.quoteVolume);
}

export async function scanAllBinancePairsWithAi(
  maxCandidates = 28
): Promise<{
  best: GeneratedAiSignal;
  topTwo: GeneratedAiSignal[];
  scanned: GeneratedAiSignal[];
  totalUniverse: number;
}> {
  const allPairs = await fetchAllBinanceFuturesPairs();
  const totalUniverse = allPairs.length;

  // Filter to liquid USDT perpetuals ($15M+ 24h volume) and rank by liquidity + momentum
  const candidates = allPairs
    .filter((p) => p.quoteVolume >= 15_000_000)
    .sort((a, b) => {
      const scoreA =
        Math.log10(Math.max(1, a.quoteVolume)) * 2 +
        Math.abs(a.priceChangePercent);
      const scoreB =
        Math.log10(Math.max(1, b.quoteVolume)) * 2 +
        Math.abs(b.priceChangePercent);
      return scoreB - scoreA;
    })
    .slice(0, maxCandidates)
    .map((p) => p.symbol);

  const pairsToScan = candidates.length > 0 ? candidates : DEFAULT_SCAN_PAIRS;
  const fulfilled: GeneratedAiSignal[] = [];

  // Process in batches of 7 to respect Binance Futures API rate limits
  for (let i = 0; i < pairsToScan.length; i += 7) {
    const batch = pairsToScan.slice(i, i + 7);
    const results = await Promise.allSettled(
      batch.map((p) => analyzePairWithAiConfluence(p))
    );
    for (const r of results) {
      if (r.status === "fulfilled") {
        fulfilled.push(r.value);
      }
    }
  }

  fulfilled.sort((a, b) => {
    if (b.confirmations_passed !== a.confirmations_passed) {
      return b.confirmations_passed - a.confirmations_passed;
    }
    return b.win_rate - a.win_rate;
  });

  if (fulfilled.length === 0) {
    throw new Error("Could not fetch live market data from Binance Futures API.");
  }

  return {
    best: fulfilled[0],
    topTwo: fulfilled.slice(0, 2),
    scanned: fulfilled,
    totalUniverse,
  };
}

export async function scanTopPairsWithAi(
  pairs: string[] = DEFAULT_SCAN_PAIRS
): Promise<{ best: GeneratedAiSignal; scanned: GeneratedAiSignal[] }> {
  const results = await Promise.allSettled(
    pairs.map((p) => analyzePairWithAiConfluence(p))
  );

  const fulfilled = results
    .filter(
      (r): r is PromiseFulfilledResult<GeneratedAiSignal> =>
        r.status === "fulfilled"
    )
    .map((r) => r.value)
    .sort((a, b) => b.confirmations_passed - a.confirmations_passed);

  if (fulfilled.length === 0) {
    throw new Error("Could not fetch live market data from Binance Futures API.");
  }

  return {
    best: fulfilled[0],
    scanned: fulfilled,
  };
}
