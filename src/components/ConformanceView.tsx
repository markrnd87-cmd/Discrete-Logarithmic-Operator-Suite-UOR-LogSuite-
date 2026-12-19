import React, { useState } from 'react';
import { CheckCircle2, AlertTriangle, Play } from 'lucide-react';
import { ConformanceReport } from '../math/wittRing';
import { SpecProofsView } from './SpecProofsView';

interface ConformanceViewProps {
  report: ConformanceReport | null;
  running: boolean;
  onRunSuite: () => void;
}

export const ConformanceView: React.FC<ConformanceViewProps> = ({
  report,
  running,
  onRunSuite,
}) => {
  const [subTab, setSubTab] = useState<'suite' | 'spec'>('suite');
  const rows = report
    ? [
        {
          tool: '01. 2-Adic Valuation (v₂)',
          scope: 'All pairs (a, b) ∈ R₈ × R₈',
          invariant: 'v₂(a · b mod 256) = min(8, v₂(a) + v₂(b))',
          count: report.tool1PairsChecked,
          ok: report.passed,
        },
        {
          tool: '02. Doubling Tier (τ)',
          scope: 'Bounds + all nonzero XOR pairs in R₈',
          invariant: '2^τ(x) ≤ x < 2^(τ(x)+1) and τ(i ⊕ j) ≤ max(τ(i), τ(j))',
          count: report.tool2PairsChecked,
          ok: report.passed,
        },
        {
          tool: '03. Unit Group Discrete Log (dlog₅)',
          scope: 'All 128 × 128 odd unit pairs + 255 (v₂, s, k) reconstructions',
          invariant: 'dlog₅(u · v) = (sᵤ ⊕ sᵥ, (kᵤ + kᵥ) mod 64)',
          count: report.tool3UnitPairsChecked,
          ok: report.passed,
        },
        {
          tool: '04. 2-Adic Analytic Log & Exp (ln₂ ↔ exp₂)',
          scope: 'All 64 × 64 pairs in 1+4R₈ and 4R₈ + full bijection',
          invariant: 'ln₂(u · v) ≡ ln₂(u) + ln₂(v) and exp₂(ln₂(u)) = u',
          count: report.tool4SubgroupPairsChecked,
          ok: report.passed,
        },
        {
          tool: '05. Galois Field Discrete Log (GF(2⁸))',
          scope: '0x11D/0x02 & 0x11B/0x03 (255² pairs each) + 0x11B/0x02 order-51 trap',
          invariant: 'dlog_α(a ⊗_P b) ≡ dlog_α(a) + dlog_α(b) (mod 255)',
          count: report.tool5GfPairsChecked,
          ok: report.passed && report.nonPrimitiveRejected,
        },
        {
          tool: '06. Kummer Carry Valuation (κ)',
          scope: 'All 256 × 256 pairs vs ripple-carry reference',
          invariant: 'κ(a, b) = 0 ⇔ (a +_ℤ b < 256) ∧ ((a + b mod 256) = a ⊕ b)',
          count: report.tool6CarryPairsChecked,
          ok: report.passed,
        },
        {
          tool: '07. Orbit-Order Log (ω₂) & Cross-Checks',
          scope: 'All 128 odd units + Tools 1↔3↔7 & Tools 3↔4 coherence',
          invariant: 'u^(2^ω₂(u)) ≡ 1 (mod 256) minimal + ln₂(u) ≡ k·ln₂(5)',
          count: report.tool7UnitsChecked + report.crossChecksPassed,
          ok: report.passed,
        },
        {
          tool: 'CD. Cayley-Dickson A₃ Sign-Twist',
          scope: 'Octonion basis e₀..e₇ identity, squaring, anti-commutativity',
          invariant: 'γ(0, i) = 1, γ(i, i) = -1, γ(i, j) = -γ(j, i)',
          count: report.cdChecksPassed,
          ok: report.passed,
        },
      ]
    : [];

  const totalAssertions = rows.reduce((sum, r) => sum + r.count, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white border border-slate-200 rounded-lg p-3">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md">
          <button
            type="button"
            onClick={() => setSubTab('suite')}
            className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
              subTab === 'suite'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Exhaustive R₈ Suite
          </button>
          <button
            type="button"
            onClick={() => setSubTab('spec')}
            className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
              subTab === 'spec'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Ontology &amp; Lean 4 Specs
          </button>
        </div>
        <span className="text-xs font-mono text-slate-500">
          Phase 1 Conformance · Phase 2 OWL/JSON-LD · Phase 3 Lean 4
        </span>
      </div>

      {subTab === 'spec' ? (
        <SpecProofsView />
      ) : (
        <>
      <section className="bg-white border border-slate-200 rounded-lg p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Exhaustive R₈ = ℤ/256ℤ &amp; GF(2⁸) Conformance Suite
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Executes exhaustive algebraic verification in-browser across all 256 × 256 ring pairs
              and both GF(2⁸) configurations (<code className="font-mono text-slate-700">0x11D/0x02</code> and{' '}
              <code className="font-mono text-slate-700">0x11B/0x03</code>).
            </p>
          </div>
          <button
            type="button"
            onClick={onRunSuite}
            disabled={running}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-md bg-blue-700 text-white hover:bg-blue-800 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
          >
            <Play className="w-3.5 h-3.5" aria-hidden="true" />
            {running ? 'Running Sweep...' : 'Run Exhaustive Verification'}
          </button>
        </div>

        {report ? (
          <div className="mt-5 pt-5 border-t border-slate-100 space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded">
                <div className="text-xs text-slate-500">Verification Status</div>
                <div className="mt-1 flex items-center gap-1.5 font-mono text-sm font-semibold">
                  {report.passed ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                      <span className="text-emerald-700">All Passed</span>
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="w-4 h-4 text-rose-600" aria-hidden="true" />
                      <span className="text-rose-700">Failed</span>
                    </>
                  )}
                </div>
              </div>

              <div className="p-3 bg-slate-50 border border-slate-200 rounded">
                <div className="text-xs text-slate-500">Total Assertions</div>
                <div className="mt-1 font-mono text-lg font-semibold text-slate-900 tabular-nums">
                  {totalAssertions.toLocaleString()}
                </div>
              </div>

              <div className="p-3 bg-slate-50 border border-slate-200 rounded">
                <div className="text-xs text-slate-500">Execution Time</div>
                <div className="mt-1 font-mono text-lg font-semibold text-slate-900 tabular-nums">
                  {report.elapsedMs} ms
                </div>
              </div>

              <div className="p-3 bg-slate-50 border border-slate-200 rounded">
                <div className="text-xs text-slate-500">0x11B / 0x02 Order-51 Trap</div>
                <div className="mt-1 font-mono text-sm font-semibold text-slate-900">
                  {report.nonPrimitiveRejected ? 'Rejected (ord = 51)' : 'Not caught'}
                </div>
              </div>
            </div>

            {report.failureMessage && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded text-xs font-mono text-rose-800">
                {report.failureMessage}
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                    <th className="py-2 pr-3">Operator / Check</th>
                    <th className="py-2 px-3">Coverage Scope</th>
                    <th className="py-2 px-3">Formal Invariant</th>
                    <th className="py-2 px-3 text-right">Checks</th>
                    <th className="py-2 pl-3 text-right">Result</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {rows.map((row) => (
                    <tr key={row.tool} className="hover:bg-slate-50/70">
                      <td className="py-2.5 pr-3 font-medium text-slate-900">{row.tool}</td>
                      <td className="py-2.5 px-3 text-slate-600">{row.scope}</td>
                      <td className="py-2.5 px-3 font-mono text-slate-700">{row.invariant}</td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-900">
                        {row.count.toLocaleString()}
                      </td>
                      <td className="py-2.5 pl-3 text-right font-mono font-medium">
                        {row.ok ? (
                          <span className="text-emerald-700">Pass</span>
                        ) : (
                          <span className="text-rose-700">Fail</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="mt-5 pt-5 border-t border-slate-100 text-center py-8">
            <p className="text-sm text-slate-600">
              No exhaustive sweep has been run in this session yet.
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Click &ldquo;Run Exhaustive Verification&rdquo; to verify all 350,000+ invariants across R₈ and GF(2⁸).
            </p>
          </div>
        )}
      </section>

      {/* Pre-Conformance Audit Fixes */}
      <section className="bg-white border border-slate-200 rounded-lg p-5">
        <h3 className="text-sm font-semibold text-slate-900">
          Pre-Conformance Mathematical Audit Fixes
        </h3>
        <div className="mt-3 grid grid-cols-1 md:grid-cols-3 gap-5 text-xs text-slate-600">
          <div className="space-y-1.5">
            <div className="font-semibold text-slate-900">1. padic_ln Left-Shift Reformulation</div>
            <p>
              Factoring u = 1 + 4x turns each series term into 2^(2k − v₂(k)) · xᵏ · (k_odd)⁻¹ mod 2ⁿ.
              Because 2k − v₂(k) ≥ k + 1, shifts are strictly left-only, eliminating the 1,920 mod-256
              truncation failures present in right-shift drafts at n = 8.
            </p>
          </div>
          <div className="space-y-1.5">
            <div className="font-semibold text-slate-900">2. GF(2⁸) Polynomial Primitivity Split</div>
            <p>
              0x11D (Reed–Solomon) is primitive with α = 0x02 (order 255). AES polynomial 0x11B is
              irreducible but non-primitive: α = 0x02 generates only a subgroup of order 51, while
              g = 0x03 (X + 1) generates the full cyclic group.
            </p>
          </div>
          <div className="space-y-1.5">
            <div className="font-semibold text-slate-900">3. True O(n) Lift &amp; n = 64 Safety</div>
            <p>
              unit_dlog lifts incrementally via running 5^(2^bit) powers instead of O(n²) repeated
              mod_pow. Masks use u64::MAX &gt;&gt; (64 − n) and carry_log uses non-wrapping u128 sums
              to remain overflow-safe up to Witt level n = 64.
            </p>
          </div>
        </div>
      </section>
        </>
      )}
    </div>
  );
};
