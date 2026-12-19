import React, { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { WittRing } from '../math/wittRing';
import {
  certifyMultiplier,
  encodeLogCoord,
  equivLogCoord,
  runCompressedTrace,
  screenEdgePatch,
  TraceStep,
} from '../math/emergent';

type LabTab = 'trace' | 'cohomology' | 'cert';

export const EmergentLabsView: React.FC = () => {
  const [activeLab, setActiveLab] = useState<LabTab>('trace');
  const [n, setN] = useState<number>(8);
  const ring = useMemo(() => new WittRing(n), [n]);

  // Lab 1: O(1) CompressedTraceVerifier state
  const [rawFactors, setRawFactors] = useState<Array<{ val: string; exp: string }>>([
    { val: '5', exp: '3' },
    { val: '12', exp: '1' },
    { val: '19', exp: '2' },
  ]);
  const [claimedResidue, setClaimedResidue] = useState<string>('');

  const traceEval = useMemo(() => {
    const steps: TraceStep[] = rawFactors.map((item, idx) => {
      let v = 1n;
      let e = 1n;
      try {
        v = BigInt(item.val.trim() || '1');
      } catch {
        v = 1n;
      }
      try {
        e = BigInt(item.exp.trim() || '1');
        if (e < 0n) e = 0n;
      } catch {
        e = 1n;
      }
      const reduced = ring.reduce(v);
      const coord = encodeLogCoord(ring, reduced);
      return e === 1n
        ? { kind: 'mul', label: `Step ${idx + 1}`, rawValue: reduced, coord }
        : { kind: 'mulPow', label: `Step ${idx + 1}`, rawValue: reduced, coord, exp: e };
    });

    const result = runCompressedTrace(ring, steps);
    const targetVal = claimedResidue.trim()
      ? (() => {
          try {
            return ring.reduce(BigInt(claimedResidue.trim()));
          } catch {
            return null;
          }
        })()
      : result.exactProduct;

    const targetCoord = targetVal !== null ? encodeLogCoord(ring, targetVal) : null;
    const verified =
      targetCoord !== null ? equivLogCoord(ring, result.accumulator, targetCoord) : false;

    return { steps, result, targetVal, targetCoord, verified };
  }, [ring, rawFactors, claimedResidue]);

  // Lab 2: Kummer-Carry H^1 Pre-Screener state
  const [edges, setEdges] = useState<Array<{ a: string; b: string }>>([
    { a: '161', b: '82' },
    { a: '192', b: '63' },
    { a: '128', b: '128' },
  ]);

  const screeningResult = useMemo(() => {
    const parsed = edges.map((e) => {
      let a = 0n;
      let b = 0n;
      try {
        a = BigInt(e.a.trim() || '0');
      } catch {
        a = 0n;
      }
      try {
        b = BigInt(e.b.trim() || '0');
      } catch {
        b = 0n;
      }
      return { a, b };
    });
    return screenEdgePatch(ring, parsed);
  }, [ring, edges]);

  // Lab 3: Static Admission Certifier state
  const [multiplierRaw, setMultiplierRaw] = useState<string>('5');
  const certResult = useMemo(() => {
    let c = 1n;
    try {
      c = BigInt(multiplierRaw.trim() || '0');
    } catch {
      c = 0n;
    }
    return certifyMultiplier(ring, c);
  }, [ring, multiplierRaw]);

  return (
    <div className="space-y-6">
      {/* Lab Mode & Witt Level Bar */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-md max-w-full">
          <button
            type="button"
            onClick={() => setActiveLab('trace')}
            className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
              activeLab === 'trace'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            O(1) Trace Verifier
          </button>
          <button
            type="button"
            onClick={() => setActiveLab('cohomology')}
            className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
              activeLab === 'cohomology'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Kummer H¹ Pre-Screener
          </button>
          <button
            type="button"
            onClick={() => setActiveLab('cert')}
            className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
              activeLab === 'cert'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Static Admission Certifier
          </button>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-slate-600 whitespace-nowrap">Witt Level:</span>
          {[8, 16, 32, 64].map((lvl) => (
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

      {/* Lab 1: Trace Verifier */}
      {activeLab === 'trace' && (
        <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-5">
          <div className="flex flex-wrap items-baseline justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Homomorphic ComputationTrace Compression
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Compresses multiplicative derivations into additive (v₂, s, k) coordinates with
                quotient-exact equivalence at remainder width n − v.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setRawFactors((prev) => [...prev, { val: '7', exp: '1' }])}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              Add Step
            </button>
          </div>

          <div className="space-y-2">
            {rawFactors.map((item, idx) => {
              const step = traceEval.steps[idx];
              return (
                <div
                  key={idx}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center p-2.5 bg-slate-50 border border-slate-200 rounded"
                >
                  <div className="sm:col-span-2 text-xs font-medium text-slate-700 whitespace-nowrap">
                    Step {idx + 1}
                  </div>
                  <div className="sm:col-span-3 flex items-center gap-2">
                    <label htmlFor={`trace-val-${idx}`} className="text-xs text-slate-500 whitespace-nowrap shrink-0">
                      Factor
                    </label>
                    <input
                      id={`trace-val-${idx}`}
                      type="text"
                      value={item.val}
                      onChange={(e) => {
                        const next = [...rawFactors];
                        next[idx] = { ...next[idx], val: e.target.value };
                        setRawFactors(next);
                      }}
                      className="w-full px-2.5 py-1 font-mono text-xs bg-white border border-slate-200 rounded"
                    />
                  </div>
                  <div className="sm:col-span-3 flex items-center gap-2">
                    <label htmlFor={`trace-exp-${idx}`} className="text-xs text-slate-500 whitespace-nowrap shrink-0">
                      Power e
                    </label>
                    <input
                      id={`trace-exp-${idx}`}
                      type="text"
                      value={item.exp}
                      onChange={(e) => {
                        const next = [...rawFactors];
                        next[idx] = { ...next[idx], exp: e.target.value };
                        setRawFactors(next);
                      }}
                      className="w-full px-2.5 py-1 font-mono text-xs bg-white border border-slate-200 rounded"
                    />
                  </div>
                  <div className="sm:col-span-3 font-mono text-xs text-slate-700 tabular-nums">
                    ({step.coord.v}, {step.coord.s}, {step.coord.k.toString()})
                  </div>
                  <div className="sm:col-span-1 text-right">
                    <button
                      type="button"
                      aria-label={`Remove step ${idx + 1}`}
                      disabled={rawFactors.length <= 1}
                      onClick={() =>
                        setRawFactors((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="p-1.5 text-slate-500 hover:text-rose-600 disabled:opacity-30"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-4 border-t border-slate-100 grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-3 bg-slate-50 border border-slate-200 rounded">
              <div className="text-xs text-slate-500">Accumulated LogCoord (v, s, k)</div>
              <div className="mt-1 font-mono text-base font-semibold text-slate-900 tabular-nums">
                ({traceEval.result.accumulator.v}, {traceEval.result.accumulator.s},{' '}
                {traceEval.result.accumulator.k.toString()})
              </div>
              <div className="text-xs font-mono text-slate-500 mt-0.5">
                Quotient width r = {Math.max(0, n - traceEval.result.accumulator.v)} bits
              </div>
            </div>

            <div className="p-3 bg-slate-50 border border-slate-200 rounded">
              <div className="text-xs text-slate-500">Decoded vs Direct Product (mod 2^{n})</div>
              <div className="mt-1 font-mono text-base font-semibold text-slate-900 tabular-nums">
                {traceEval.result.evaluated.toString()}
              </div>
              <div className="text-xs font-mono text-slate-500 mt-0.5">
                Direct product: {traceEval.result.exactProduct.toString()}
              </div>
            </div>

            <div className="p-3 bg-slate-50 border border-slate-200 rounded space-y-1.5">
              <label htmlFor="claimed-residue" className="block text-xs text-slate-500">
                Claimed Residue Verification (blank = exact)
              </label>
              <input
                id="claimed-residue"
                type="text"
                placeholder={traceEval.result.exactProduct.toString()}
                value={claimedResidue}
                onChange={(e) => setClaimedResidue(e.target.value)}
                className="w-full px-2.5 py-1 font-mono text-xs bg-white border border-slate-200 rounded"
              />
              <div
                className={`text-xs font-mono font-semibold ${
                  traceEval.verified ? 'text-emerald-700' : 'text-rose-700'
                }`}
              >
                {traceEval.verified ? 'Verified (Quotient-Exact)' : 'Mismatch Rejected'}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Lab 2: Kummer H1 Pre-Screener */}
      {activeLab === 'cohomology' && (
        <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-5">
          <div className="flex flex-wrap items-baseline justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Kummer-Carry H¹ Cohomology Fast-Path Pre-Screener
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                When κ(a, b) = 0 across all constraint edges, modular addition equals F₂ⁿ XOR with
                no wrap-around, bypassing full sheaf cohomology.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setEdges([
                    { a: '161', b: '82' },
                    { a: '192', b: '63' },
                  ])
                }
                className="px-3 py-1.5 text-xs font-medium rounded border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 whitespace-nowrap shrink-0"
              >
                Load Linear Patch
              </button>
              <button
                type="button"
                onClick={() =>
                  setEdges([
                    { a: '16', b: '32' },
                    { a: '128', b: '128' },
                  ])
                }
                className="px-3 py-1.5 text-xs font-medium rounded border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 whitespace-nowrap shrink-0"
              >
                Load (128, 128) Trap
              </button>
              <button
                type="button"
                onClick={() => setEdges((prev) => [...prev, { a: '15', b: '16' }])}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                Add Edge
              </button>
            </div>
          </div>

          <div
            className={`p-4 rounded border ${
              screeningResult.decision === 'LinearF2Bypass'
                ? 'bg-emerald-50/70 border-emerald-200'
                : 'bg-amber-50/70 border-amber-200'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Routing Decision
                </div>
                <div className="font-mono text-base font-semibold text-slate-900 mt-0.5">
                  {screeningResult.decision === 'LinearF2Bypass'
                    ? 'LinearF2Bypass · Zero Carries (Bypass H¹ Solver)'
                    : `RequiresFullCohomology · ${screeningResult.totalCarries} Carry Obstruction(s)`}
                </div>
              </div>
              <div className="font-mono text-xs text-slate-700 text-right tabular-nums">
                <div>Edges screened: {screeningResult.edgesScreened}</div>
                <div>
                  {screeningResult.decision === 'LinearF2Bypass'
                    ? `XOR invariant: ${screeningResult.xorInvariant.toString()}`
                    : `First obstruction: edge #${(screeningResult.firstObstructionIndex ?? 0) + 1}${
                        screeningResult.overflowDetected ? ' · wrap-around overflow' : ''
                      }`}
                </div>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                  <th className="py-2 pr-3">Edge</th>
                  <th className="py-2 px-3">Operand a</th>
                  <th className="py-2 px-3">Operand b</th>
                  <th className="py-2 px-3 text-right">κ(a, b)</th>
                  <th className="py-2 px-3 text-right">(a+b) mod 2ⁿ</th>
                  <th className="py-2 px-3 text-right">a ⊕ b</th>
                  <th className="py-2 pl-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {edges.map((edge, idx) => {
                  const detail = screeningResult.edgeDetails[idx];
                  return (
                    <tr key={idx}>
                      <td className="py-2 pr-3 font-mono text-slate-500">#{idx + 1}</td>
                      <td className="py-2 px-3">
                        <input
                          aria-label={`Edge ${idx + 1} operand a`}
                          type="text"
                          value={edge.a}
                          onChange={(e) => {
                            const next = [...edges];
                            next[idx] = { ...next[idx], a: e.target.value };
                            setEdges(next);
                          }}
                          className="w-28 px-2 py-1 font-mono bg-slate-50 border border-slate-200 rounded"
                        />
                      </td>
                      <td className="py-2 px-3">
                        <input
                          aria-label={`Edge ${idx + 1} operand b`}
                          type="text"
                          value={edge.b}
                          onChange={(e) => {
                            const next = [...edges];
                            next[idx] = { ...next[idx], b: e.target.value };
                            setEdges(next);
                          }}
                          className="w-28 px-2 py-1 font-mono bg-slate-50 border border-slate-200 rounded"
                        />
                      </td>
                      <td
                        className={`py-2 px-3 text-right font-mono font-semibold tabular-nums ${
                          detail.carries > 0 ? 'text-amber-700' : 'text-emerald-700'
                        }`}
                      >
                        {detail.carries}
                        {detail.overflow ? ' (overflow)' : ''}
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-800">
                        {detail.modSum.toString()}
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-800">
                        {detail.xorSum.toString()}
                      </td>
                      <td className="py-2 pl-3 text-right">
                        <button
                          type="button"
                          aria-label={`Remove edge ${idx + 1}`}
                          disabled={edges.length <= 1}
                          onClick={() => setEdges((prev) => prev.filter((_, i) => i !== idx))}
                          className="p-1 text-slate-500 hover:text-rose-600 disabled:opacity-30"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Lab 3: Static Admission Certifier */}
      {activeLab === 'cert' && (
        <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-5">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Static Admission Termination &amp; Cycle Certifier
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Combines v₂(c) and ω₂(c) in O(1) at admission time to certify whether T_c(x) = c·x mod
              2ⁿ is nilpotent or strictly periodic without iterating the orbit.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
            <div className="md:col-span-4 space-y-1.5">
              <label htmlFor="cert-multiplier" className="block text-xs font-medium text-slate-700">
                Operator Multiplier c
              </label>
              <input
                id="cert-multiplier"
                type="text"
                value={multiplierRaw}
                onChange={(e) => setMultiplierRaw(e.target.value)}
                className="w-full px-3 py-2 font-mono text-sm bg-slate-50 border border-slate-200 rounded"
              />
            </div>
            <div className="md:col-span-8 flex flex-wrap gap-2">
              {[
                { label: 'c = 5 (Max odd cycle)', val: '5' },
                { label: 'c = 6 (Nilpotent v₂=1)', val: '6' },
                { label: 'c = 12 (Nilpotent v₂=2)', val: '12' },
                { label: 'c = 127 (Period 2)', val: '127' },
                { label: 'c = 129 (Period 2)', val: '129' },
              ].map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => setMultiplierRaw(p.val)}
                  className="px-3 py-1.5 text-xs font-medium rounded border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 whitespace-nowrap shrink-0"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
            <div className="p-4 bg-slate-50 border border-slate-200 rounded">
              <div className="text-xs text-slate-500">Admission Classification</div>
              <div className="mt-1 font-mono text-lg font-semibold text-slate-900">
                {certResult.kind}
              </div>
              <div className="text-xs text-slate-600 mt-1">
                {certResult.kind === 'Nilpotent'
                  ? `Ideal depth v₂(c) = ${certResult.valuation}`
                  : `Unit group order log ω₂(c) = ${certResult.orderLog}`}
              </div>
            </div>

            <div className="p-4 bg-slate-50 border border-slate-200 rounded">
              <div className="text-xs text-slate-500">
                {certResult.kind === 'Nilpotent'
                  ? 'Exact Termination Bound'
                  : 'Exact Multiplicative Period'}
              </div>
              <div className="mt-1 font-mono text-lg font-semibold text-blue-700 tabular-nums">
                {certResult.kind === 'Nilpotent'
                  ? `${certResult.exactSteps} step(s)`
                  : certResult.exactPeriod.toString()}
              </div>
              <div className="text-xs text-slate-600 mt-1">
                {certResult.kind === 'Nilpotent'
                  ? `c^${certResult.exactSteps} ≡ 0 (mod 2^${n})`
                  : `c^(2^${certResult.orderLog}) ≡ 1 (mod 2^${n})`}
              </div>
            </div>

            <div className="p-4 bg-slate-50 border border-slate-200 rounded">
              <div className="text-xs text-slate-500">Orbit Preview (c⁰, c¹, …)</div>
              <div className="mt-1 font-mono text-xs text-slate-800 break-all leading-relaxed tabular-nums">
                {certResult.orbitPreview.map((v) => v.toString()).join(' → ')}
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
