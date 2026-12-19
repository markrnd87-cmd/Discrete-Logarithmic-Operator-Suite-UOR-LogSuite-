import React, { useEffect, useMemo, useState } from 'react';
import { GF256, WittRing } from '../math/wittRing';

export interface WorkbenchPresetSignal {
  n: number;
  a: bigint;
  b: bigint;
  seq: number;
}

interface Preset {
  label: string;
  n: number;
  a: bigint;
  b: bigint;
}

const PRESETS: Preset[] = [
  { label: 'Units 5 & 21 (R₈)', n: 8, a: 5n, b: 21n },
  { label: 'Overflow 128 + 128 (R₈)', n: 8, a: 128n, b: 128n },
  { label: 'Zero-Divisors 12 & 48 (R₈)', n: 8, a: 12n, b: 48n },
  { label: '64-Bit Boundary (R₆₄)', n: 64, a: 0x5a5a5a5a5a5a5a5dn, b: 0x123456789abcdef1n },
];

type GfConfigKey = 'rs_11d_02' | 'aes_11b_03' | 'aes_11b_02';

const GF_CONFIGS: Record<
  GfConfigKey,
  { label: string; poly: bigint; gen: bigint; note: string }
> = {
  rs_11d_02: {
    label: '0x11D / α = 0x02 (RS Primitive)',
    poly: GF256.POLY_RS_PRIMITIVE,
    gen: GF256.GEN_RS_PRIMITIVE,
    note: 'Primitive polynomial · full order 255',
  },
  aes_11b_03: {
    label: '0x11B / g = 0x03 (AES Primitive)',
    poly: GF256.POLY_AES_IRREDUCIBLE,
    gen: GF256.GEN_AES_PRIMITIVE,
    note: 'Irreducible polynomial · g = X + 1 generates order 255',
  },
  aes_11b_02: {
    label: '0x11B / α = 0x02 (Order-51 Trap)',
    poly: GF256.POLY_AES_IRREDUCIBLE,
    gen: 0x02n,
    note: 'Irreducible, non-primitive · α = X has order 51 (< 255)',
  },
};

function parseBigIntInput(raw: string, mask: bigint): bigint | null {
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed) return 0n;
  try {
    let val: bigint;
    if (trimmed.startsWith('0x')) {
      val = BigInt(trimmed);
    } else if (trimmed.startsWith('0b')) {
      val = BigInt(trimmed);
    } else {
      val = BigInt(trimmed);
    }
    if (val < 0n) return null;
    return val & mask;
  } catch {
    return null;
  }
}

function formatHex(v: bigint, n: number): string {
  const hexDigits = Math.ceil(n / 4);
  return '0x' + v.toString(16).toUpperCase().padStart(hexDigits, '0');
}

function formatBin(v: bigint, n: number): string {
  if (n <= 16) return v.toString(2).padStart(n, '0');
  const full = v.toString(2).padStart(n, '0');
  return `${full.slice(0, 8)}…${full.slice(-8)}`;
}

interface OperatorsWorkbenchProps {
  presetSignal?: WorkbenchPresetSignal | null;
}

export const OperatorsWorkbench: React.FC<OperatorsWorkbenchProps> = ({ presetSignal }) => {
  const [n, setN] = useState<number>(presetSignal?.n ?? 8);
  const [rawA, setRawA] = useState<string>(
    presetSignal ? (presetSignal.a > 999999n ? '0x' + presetSignal.a.toString(16) : presetSignal.a.toString()) : '5'
  );
  const [rawB, setRawB] = useState<string>(
    presetSignal ? (presetSignal.b > 999999n ? '0x' + presetSignal.b.toString(16) : presetSignal.b.toString()) : '21'
  );
  const [gfKey, setGfKey] = useState<GfConfigKey>('rs_11d_02');
  const [heatmapMode, setHeatmapMode] = useState<'carry' | 'cd'>('carry');
  const [hoveredCell, setHoveredCell] = useState<{ i: number; j: number; val: number } | null>(
    null
  );

  useEffect(() => {
    if (!presetSignal) return;
    setN(presetSignal.n);
    setRawA(
      presetSignal.a > 999999n ? '0x' + presetSignal.a.toString(16) : presetSignal.a.toString()
    );
    setRawB(
      presetSignal.b > 999999n ? '0x' + presetSignal.b.toString(16) : presetSignal.b.toString()
    );
  }, [presetSignal]);

  const ring = useMemo(() => new WittRing(n), [n]);
  const mask = ring.mask();

  const aVal = useMemo(() => parseBigIntInput(rawA, mask) ?? 0n, [rawA, mask]);
  const bVal = useMemo(() => parseBigIntInput(rawB, mask) ?? 0n, [rawB, mask]);
  const aInvalid = useMemo(() => parseBigIntInput(rawA, mask) === null, [rawA, mask]);
  const bInvalid = useMemo(() => parseBigIntInput(rawB, mask) === null, [rawB, mask]);

  const gfCfg = GF_CONFIGS[gfKey];

  const evalResults = useMemo(() => {
    const prod = ring.reduce(aVal * bVal);
    const modSum = ring.reduce(aVal + bVal);
    const xorSum = aVal ^ bVal;
    const exactSum = aVal + bVal;

    const v2A = ring.v2(aVal);
    const v2B = ring.v2(bVal);
    const v2Prod = ring.v2(prod);
    const lg1Holds = v2Prod === Math.min(n, v2A + v2B);

    const tierA = ring.doublingTier(aVal);
    const tierB = ring.doublingTier(bVal);
    const tierXor = ring.doublingTier(xorSum);
    const lg2Holds =
      aVal === bVal ||
      tierA === null ||
      tierB === null ||
      (tierXor !== null && tierXor <= Math.max(tierA, tierB));

    const udA = ring.unitDlog(aVal);
    const udB = ring.unitDlog(bVal);
    const udProd = ring.unitDlog(prod);
    const kMod = 1n << BigInt(n - 2);
    const lg3Holds =
      udA !== null && udB !== null && udProd !== null
        ? udProd.s === (udA.s ^ udB.s) && udProd.k === ((udA.k + udB.k) & (kMod - 1n))
        : null;

    const lnA = ring.padicLn(aVal);
    const lnB = ring.padicLn(bVal);
    const lnProd = ring.padicLn(prod);
    const expLnA = lnA !== null ? ring.padicExp(lnA) : null;
    const lg4Holds =
      lnA !== null && lnB !== null && lnProd !== null
        ? lnProd === ring.reduce(lnA + lnB) && expLnA === aVal
        : null;

    // GF(2^n) tools evaluated at current Witt level (poly reduced to low n bits)
    const gfPoly = n === 8 ? gfCfg.poly : (0x1b & Number(mask)) | 1;
    const gfGen = n === 8 ? gfCfg.gen : 0x02n;
    const gfProd = ring.gfMul(aVal, bVal, BigInt(gfPoly));
    const gfOrd = n <= 12 ? ring.gfOrder(BigInt(gfPoly), gfGen) : null;
    const gfA = n <= 12 ? ring.gfDlog(aVal, BigInt(gfPoly), gfGen) : null;
    const gfB = n <= 12 ? ring.gfDlog(bVal, BigInt(gfPoly), gfGen) : null;
    const gfP = n <= 12 ? ring.gfDlog(gfProd, BigInt(gfPoly), gfGen) : null;
    const lg5Holds =
      gfA !== null && gfB !== null && gfP !== null
        ? gfP === (gfA + gfB) % mask
        : null;

    const kappa = ring.carryLog(aVal, bVal);
    const noOverflowXor = exactSum < ring.modulus() && modSum === xorSum;
    const lg6Holds = (kappa === 0) === noOverflowXor;

    const omegaA = ring.orbitOrderLog(aVal);
    const omegaB = ring.orbitOrderLog(bVal);
    const lg7Holds =
      omegaA !== null ? ring.modPow(aVal, 1n << BigInt(omegaA)) === 1n : null;

    const cdSign = ring.cayleyDicksonSign(aVal, bVal);
    const cdAnti =
      aVal === 0n || bVal === 0n || aVal === bVal
        ? true
        : cdSign === -ring.cayleyDicksonSign(bVal, aVal);

    return {
      prod,
      modSum,
      xorSum,
      exactSum,
      v2A,
      v2B,
      v2Prod,
      lg1Holds,
      tierA,
      tierB,
      tierXor,
      lg2Holds,
      udA,
      udB,
      udProd,
      lg3Holds,
      lnA,
      lnB,
      lnProd,
      expLnA,
      lg4Holds,
      gfProd,
      gfOrd,
      gfA,
      gfB,
      gfP,
      lg5Holds,
      kappa,
      noOverflowXor,
      lg6Holds,
      omegaA,
      omegaB,
      lg7Holds,
      cdSign,
      cdAnti,
    };
  }, [ring, n, aVal, bVal, gfCfg, mask]);

  const heatmapGrid = useMemo(() => {
    const dim = 16;
    const cells: number[][] = [];
    for (let i = 0; i < dim; i++) {
      const row: number[] = [];
      for (let j = 0; j < dim; j++) {
        if (heatmapMode === 'carry') {
          row.push(ring.carryLog(BigInt(i), BigInt(j)));
        } else {
          row.push(ring.cayleyDicksonSign(BigInt(i), BigInt(j)));
        }
      }
      cells.push(row);
    }
    return cells;
  }, [ring, heatmapMode]);

  const applyPreset = (p: Preset) => {
    setN(p.n);
    setRawA(p.a > 999999n ? '0x' + p.a.toString(16) : p.a.toString());
    setRawB(p.b > 999999n ? '0x' + p.b.toString(16) : p.b.toString());
  };

  const toggleBit = (which: 'a' | 'b', bitIdx: number) => {
    const current = which === 'a' ? aVal : bVal;
    const next = current ^ (1n << BigInt(bitIdx));
    const formatted = n > 16 ? '0x' + next.toString(16) : next.toString();
    if (which === 'a') setRawA(formatted);
    else setRawB(formatted);
  };

  const bitStripCount = Math.min(n, 8);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Control & Parameter Column */}
      <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-lg p-5 space-y-5">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Substrate Parameters</h2>
          <p className="text-xs text-slate-500 mt-1">
            Exact BigInt arithmetic over Rₙ = ℤ/2ⁿℤ with zero floating-point drift.
          </p>
        </div>

        {/* Witt Level Slider + Quick Presets */}
        <div className="space-y-2 pt-2 border-t border-slate-100">
          <div className="flex items-center justify-between">
            <label htmlFor="witt-level-range" className="text-xs font-medium text-slate-700">
              Witt Level (n)
            </label>
            <span className="font-mono text-sm font-semibold text-blue-700 tabular-nums">
              n = {n} · 2^{n}
            </span>
          </div>
          <input
            id="witt-level-range"
            type="range"
            min={3}
            max={64}
            value={n}
            onChange={(e) => setN(Number(e.target.value))}
            className="w-full accent-blue-700 cursor-pointer"
          />
          <div className="flex flex-wrap gap-1.5">
            {[3, 4, 8, 16, 32, 64].map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setN(lvl)}
                className={`px-2.5 py-1 text-xs font-mono rounded border transition-colors whitespace-nowrap shrink-0 ${
                  n === lvl
                    ? 'bg-blue-700 text-white border-blue-700'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                n={lvl}
              </button>
            ))}
          </div>
        </div>

        {/* Operand A & B */}
        <div className="space-y-4 pt-2 border-t border-slate-100">
          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="operand-a" className="text-xs font-medium text-slate-700">
                Operand a (dec or 0x hex)
              </label>
              <span className="font-mono text-xs text-slate-500 tabular-nums">
                {formatHex(aVal, n)}
              </span>
            </div>
            <input
              id="operand-a"
              type="text"
              value={rawA}
              onChange={(e) => setRawA(e.target.value)}
              className={`w-full px-3 py-2 font-mono text-sm rounded border bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-600/20 ${
                aInvalid ? 'border-rose-400 text-rose-800' : 'border-slate-200 text-slate-900'
              }`}
            />
            {aInvalid && (
              <p className="text-xs text-rose-600 mt-1">Enter a non-negative integer or 0x hex value.</p>
            )}
            <div className="mt-2 flex items-center gap-1" aria-label="Low 8 bits of operand a">
              {Array.from({ length: bitStripCount }).map((_, idx) => {
                const bit = bitStripCount - 1 - idx;
                const on = ((aVal >> BigInt(bit)) & 1n) === 1n;
                return (
                  <button
                    key={bit}
                    type="button"
                    onClick={() => toggleBit('a', bit)}
                    title={`Toggle bit ${bit} of a`}
                    className={`flex-1 py-1 text-xs font-mono rounded border transition-colors ${
                      on
                        ? 'bg-blue-700 text-white border-blue-700'
                        : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {on ? '1' : '0'}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="operand-b" className="text-xs font-medium text-slate-700">
                Operand b (dec or 0x hex)
              </label>
              <span className="font-mono text-xs text-slate-500 tabular-nums">
                {formatHex(bVal, n)}
              </span>
            </div>
            <input
              id="operand-b"
              type="text"
              value={rawB}
              onChange={(e) => setRawB(e.target.value)}
              className={`w-full px-3 py-2 font-mono text-sm rounded border bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-600/20 ${
                bInvalid ? 'border-rose-400 text-rose-800' : 'border-slate-200 text-slate-900'
              }`}
            />
            {bInvalid && (
              <p className="text-xs text-rose-600 mt-1">Enter a non-negative integer or 0x hex value.</p>
            )}
            <div className="mt-2 flex items-center gap-1" aria-label="Low 8 bits of operand b">
              {Array.from({ length: bitStripCount }).map((_, idx) => {
                const bit = bitStripCount - 1 - idx;
                const on = ((bVal >> BigInt(bit)) & 1n) === 1n;
                return (
                  <button
                    key={bit}
                    type="button"
                    onClick={() => toggleBit('b', bit)}
                    title={`Toggle bit ${bit} of b`}
                    className={`flex-1 py-1 text-xs font-mono rounded border transition-colors ${
                      on
                        ? 'bg-cyan-700 text-white border-cyan-700'
                        : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {on ? '1' : '0'}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* GF(2^8) Polynomial Selection */}
        <div className="space-y-1.5 pt-2 border-t border-slate-100">
          <label htmlFor="gf-poly-select" className="block text-xs font-medium text-slate-700">
            GF(2⁸) Polynomial & Generator
          </label>
          <select
            id="gf-poly-select"
            value={gfKey}
            onChange={(e) => setGfKey(e.target.value as GfConfigKey)}
            className="w-full px-3 py-2 text-xs font-mono rounded border border-slate-200 bg-slate-50 text-slate-900"
          >
            {(Object.keys(GF_CONFIGS) as GfConfigKey[]).map((key) => (
              <option key={key} value={key}>
                {GF_CONFIGS[key].label}
              </option>
            ))}
          </select>
          <p className="text-xs text-slate-500">{gfCfg.note}</p>
        </div>

        {/* Presets */}
        <div className="space-y-2 pt-2 border-t border-slate-100">
          <span className="block text-xs font-medium text-slate-700">Diagnostic Presets</span>
          <div className="grid grid-cols-1 gap-1.5">
            {PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => applyPreset(p)}
                className="text-left px-3 py-2 text-xs font-medium rounded border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 transition-colors"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      </aside>

      {/* Main Viewport: Operator Evaluation Table + Heatmap */}
      <div className="lg:col-span-8 space-y-6">
        {/* Ring & Bit-Vector Summary Bar */}
        <section className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                7-Operator Evaluation over ℤ/2^{n}ℤ
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                a = {aVal.toString()} ({formatBin(aVal, n)}) · b = {bVal.toString()} (
                {formatBin(bVal, n)})
              </p>
            </div>
            <div className="text-right font-mono text-xs text-slate-600 tabular-nums">
              <div>(a · b) mod 2^{n} = {evalResults.prod.toString()}</div>
              <div>(a + b) mod 2^{n} = {evalResults.modSum.toString()} · a ⊕ b = {evalResults.xorSum.toString()}</div>
            </div>
          </div>

          {/* 7-Tool + CD Evaluation Table */}
          <div className="overflow-x-auto mt-3">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                  <th className="py-2 pr-3">Operator</th>
                  <th className="py-2 px-3">Space / Module</th>
                  <th className="py-2 px-3">f(a)</th>
                  <th className="py-2 px-3">f(b)</th>
                  <th className="py-2 px-3">Combined / Image</th>
                  <th className="py-2 pl-3 text-right">Invariant</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                <tr className="hover:bg-slate-50/80">
                  <td className="py-2.5 pr-3">
                    <div className="font-medium text-slate-900">01. 2-Adic Valuation</div>
                    <div className="font-mono text-slate-500">v₂(x)</div>
                  </td>
                  <td className="py-2.5 px-3 text-slate-600">Bridge · observable</td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-slate-900">
                    {evalResults.v2A}
                  </td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-slate-900">
                    {evalResults.v2B}
                  </td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-slate-700">
                    v₂(a·b) = {evalResults.v2Prod}
                  </td>
                  <td className="py-2.5 pl-3 text-right font-mono text-emerald-700">
                    {evalResults.lg1Holds ? 'Pass (LG_1)' : 'Fail'}
                  </td>
                </tr>

                <tr className="hover:bg-slate-50/80">
                  <td className="py-2.5 pr-3">
                    <div className="font-medium text-slate-900">02. Doubling Tier</div>
                    <div className="font-mono text-slate-500">τ(x) = ⌊log₂ x⌋</div>
                  </td>
                  <td className="py-2.5 px-3 text-slate-600">Kernel · division</td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-slate-900">
                    {evalResults.tierA ?? 'none'}
                  </td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-slate-900">
                    {evalResults.tierB ?? 'none'}
                  </td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-slate-700">
                    τ(a⊕b) = {evalResults.tierXor ?? 'none'}
                  </td>
                  <td className="py-2.5 pl-3 text-right font-mono text-emerald-700">
                    {evalResults.lg2Holds ? 'Pass (LG_2)' : 'Fail'}
                  </td>
                </tr>

                <tr className="hover:bg-slate-50/80">
                  <td className="py-2.5 pr-3">
                    <div className="font-medium text-slate-900">03. Unit Discrete Log</div>
                    <div className="font-mono text-slate-500">dlog₅(u) → (s, k)</div>
                  </td>
                  <td className="py-2.5 px-3 text-slate-600">Kernel · op</td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-slate-900">
                    {evalResults.udA ? `(${evalResults.udA.s}, ${evalResults.udA.k})` : 'non-unit'}
                  </td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-slate-900">
                    {evalResults.udB ? `(${evalResults.udB.s}, ${evalResults.udB.k})` : 'non-unit'}
                  </td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-slate-700">
                    {evalResults.udProd
                      ? `(${evalResults.udProd.s}, ${evalResults.udProd.k})`
                      : 'non-unit'}
                  </td>
                  <td className="py-2.5 pl-3 text-right font-mono">
                    {evalResults.lg3Holds === null ? (
                      <span className="text-slate-500">Out of domain</span>
                    ) : evalResults.lg3Holds ? (
                      <span className="text-emerald-700">Pass (LG_3)</span>
                    ) : (
                      <span className="text-rose-700">Fail</span>
                    )}
                  </td>
                </tr>

                <tr className="hover:bg-slate-50/80">
                  <td className="py-2.5 pr-3">
                    <div className="font-medium text-slate-900">04. 2-Adic Analytic Log</div>
                    <div className="font-mono text-slate-500">ln₂(u) ↔ exp₂(y)</div>
                  </td>
                  <td className="py-2.5 px-3 text-slate-600">Kernel · op</td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-slate-900">
                    {evalResults.lnA !== null ? evalResults.lnA.toString() : 'u ≢ 1 (4)'}
                  </td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-slate-900">
                    {evalResults.lnB !== null ? evalResults.lnB.toString() : 'u ≢ 1 (4)'}
                  </td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-slate-700">
                    {evalResults.lnProd !== null
                      ? `ln₂(ab)=${evalResults.lnProd} · exp₂(ln₂a)=${evalResults.expLnA}`
                      : '—'}
                  </td>
                  <td className="py-2.5 pl-3 text-right font-mono">
                    {evalResults.lg4Holds === null ? (
                      <span className="text-slate-500">Out of domain</span>
                    ) : evalResults.lg4Holds ? (
                      <span className="text-emerald-700">Pass (LG_4/8)</span>
                    ) : (
                      <span className="text-rose-700">Fail</span>
                    )}
                  </td>
                </tr>

                <tr className="hover:bg-slate-50/80">
                  <td className="py-2.5 pr-3">
                    <div className="font-medium text-slate-900">05. Galois Field Log</div>
                    <div className="font-mono text-slate-500">dlog_α(x) in GF(2ⁿ)</div>
                  </td>
                  <td className="py-2.5 px-3 text-slate-600">Kernel · op</td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-slate-900">
                    {n > 12 ? 'n ≤ 12 scan' : evalResults.gfA !== null ? evalResults.gfA.toString() : 'outside <g>'}
                  </td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-slate-900">
                    {n > 12 ? 'n ≤ 12 scan' : evalResults.gfB !== null ? evalResults.gfB.toString() : 'outside <g>'}
                  </td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-slate-700">
                    a⊗b = {formatHex(evalResults.gfProd, n)}
                    {evalResults.gfOrd !== null ? ` · ord=${evalResults.gfOrd}` : ''}
                  </td>
                  <td className="py-2.5 pl-3 text-right font-mono">
                    {n > 12 ? (
                      <span className="text-slate-500">Bounded</span>
                    ) : evalResults.lg5Holds === null ? (
                      <span className="text-amber-700">Non-gen / 0</span>
                    ) : evalResults.lg5Holds ? (
                      <span className="text-emerald-700">Pass (LG_5)</span>
                    ) : (
                      <span className="text-rose-700">Fail</span>
                    )}
                  </td>
                </tr>

                <tr className="hover:bg-slate-50/80">
                  <td className="py-2.5 pr-3">
                    <div className="font-medium text-slate-900">06. Kummer Carry Log</div>
                    <div className="font-mono text-slate-500">κ(a, b)</div>
                  </td>
                  <td className="py-2.5 px-3 text-slate-600">Kernel · carry</td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-slate-700" colSpan={2}>
                    κ(a, b) = {evalResults.kappa} carries
                  </td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-slate-700">
                    {evalResults.noOverflowXor ? 'Strict F₂ⁿ XOR' : 'Non-linear carry'}
                  </td>
                  <td className="py-2.5 pl-3 text-right font-mono text-emerald-700">
                    {evalResults.lg6Holds ? 'Pass (LG_6)' : 'Fail'}
                  </td>
                </tr>

                <tr className="hover:bg-slate-50/80">
                  <td className="py-2.5 pr-3">
                    <div className="font-medium text-slate-900">07. Orbit-Order Log</div>
                    <div className="font-mono text-slate-500">ω₂(u) = log₂ ord(u)</div>
                  </td>
                  <td className="py-2.5 px-3 text-slate-600">Bridge · observable</td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-slate-900">
                    {evalResults.omegaA !== null ? `${evalResults.omegaA} (2^${evalResults.omegaA})` : 'non-unit'}
                  </td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-slate-900">
                    {evalResults.omegaB !== null ? `${evalResults.omegaB} (2^${evalResults.omegaB})` : 'non-unit'}
                  </td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-slate-700">
                    {evalResults.omegaA !== null
                      ? `ord(a) = ${(1n << BigInt(evalResults.omegaA)).toString()}`
                      : 'Nilpotent ideal'}
                  </td>
                  <td className="py-2.5 pl-3 text-right font-mono">
                    {evalResults.lg7Holds === null ? (
                      <span className="text-slate-500">Out of domain</span>
                    ) : evalResults.lg7Holds ? (
                      <span className="text-emerald-700">Pass (LG_7)</span>
                    ) : (
                      <span className="text-rose-700">Fail</span>
                    )}
                  </td>
                </tr>

                <tr className="hover:bg-slate-50/80">
                  <td className="py-2.5 pr-3">
                    <div className="font-medium text-slate-900">CD. Sign-Twist Kernel</div>
                    <div className="font-mono text-slate-500">γ(a, b) ∈ {'{-1, +1}'}</div>
                  </td>
                  <td className="py-2.5 px-3 text-slate-600">Kernel · division</td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-slate-700" colSpan={2}>
                    γ(a, b) = {evalResults.cdSign > 0 ? '+1' : '-1'}
                  </td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-slate-700">
                    e_a · e_b = {evalResults.cdSign > 0 ? '+' : '-'}e_{(aVal ^ bVal).toString()}
                  </td>
                  <td className="py-2.5 pl-3 text-right font-mono text-emerald-700">
                    {evalResults.cdAnti ? 'Pass (LG_CD)' : 'Fail'}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* Interactive 16x16 Heatmap Matrix */}
        <section className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                16 × 16 Discrete Structure Matrix
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {heatmapMode === 'carry'
                  ? 'Kummer carry valuation κ(i, j) across low 4-bit residues (0..15).'
                  : 'Cayley-Dickson sedenion sign cocycle γ(i, j) ∈ {-1, +1} across basis indices e₀..e₁₅.'}
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md">
              <button
                type="button"
                onClick={() => setHeatmapMode('carry')}
                className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                  heatmapMode === 'carry'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Kummer Carry κ(i,j)
              </button>
              <button
                type="button"
                onClick={() => setHeatmapMode('cd')}
                className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                  heatmapMode === 'cd'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                CD Sign γ(i,j)
              </button>
            </div>
          </div>

          <div className="flex flex-col md:flex-row gap-5 items-start">
            <div className="max-w-full overflow-x-auto">
              <div
                className="grid gap-0.5 bg-slate-200 p-0.5 rounded border border-slate-200 select-none w-max"
                style={{ gridTemplateColumns: 'repeat(16, minmax(0, 1fr))' }}
                role="grid"
                aria-label="16 by 16 algebraic matrix"
              >
              {heatmapGrid.map((row, i) =>
                row.map((val, j) => {
                  let cellClass = 'bg-slate-50 text-slate-500';
                  if (heatmapMode === 'carry') {
                    if (val === 0) cellClass = 'bg-white text-slate-400';
                    else if (val === 1) cellClass = 'bg-cyan-100 text-cyan-900';
                    else if (val === 2) cellClass = 'bg-cyan-300 text-cyan-950';
                    else if (val === 3) cellClass = 'bg-blue-500 text-white';
                    else cellClass = 'bg-blue-800 text-white';
                  } else {
                    cellClass =
                      val === 1
                        ? 'bg-slate-100 text-slate-700'
                        : 'bg-blue-700 text-white';
                  }
                  return (
                    <button
                      key={`${i}-${j}`}
                      type="button"
                      onMouseEnter={() => setHoveredCell({ i, j, val })}
                      onClick={() => {
                        setRawA(i.toString());
                        setRawB(j.toString());
                      }}
                      title={`(${i}, ${j}) -> ${val}`}
                      className={`w-6 h-6 sm:w-7 sm:h-7 flex items-center justify-center font-mono text-[10px] leading-none transition-transform hover:scale-110 ${cellClass}`}
                    >
                      {heatmapMode === 'cd' ? (val === 1 ? '+' : '−') : val}
                    </button>
                  );
                })
              )}
              </div>
            </div>

            <div className="flex-1 min-w-[200px] space-y-3 text-xs">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded">
                <div className="font-medium text-slate-700 mb-1">Active Probe</div>
                {hoveredCell ? (
                  <div className="font-mono space-y-1 text-slate-900 tabular-nums">
                    <div>
                      Index: (i={hoveredCell.i}, j={hoveredCell.j})
                    </div>
                    <div>
                      {heatmapMode === 'carry'
                        ? `κ(i, j) = ${hoveredCell.val} binary carries`
                        : `γ(i, j) = ${hoveredCell.val > 0 ? '+1' : '-1'} · e_${hoveredCell.i ^ hoveredCell.j}`}
                    </div>
                    <div className="text-slate-500">Click any cell to load (i, j) into operands</div>
                  </div>
                ) : (
                  <div className="text-slate-500">
                    Hover or click any matrix cell to inspect exact coordinates and load them into
                    operands a and b.
                  </div>
                )}
              </div>

              <div className="text-slate-600 space-y-1">
                <div className="font-medium text-slate-700">Legend</div>
                {heatmapMode === 'carry' ? (
                  <div className="grid grid-cols-2 gap-1.5 font-mono text-[11px]">
                    <span>0 · F₂ⁿ XOR-linear</span>
                    <span>1 · Single carry</span>
                    <span>2 · Two carries</span>
                    <span>3+ · Deep carry cascade</span>
                  </div>
                ) : (
                  <div className="space-y-1 font-mono text-[11px]">
                    <div>+ · Positive basis twist (+e_&#123;i⊕j&#125;)</div>
                    <div>− · Negative basis twist (−e_&#123;i⊕j&#125;)</div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
