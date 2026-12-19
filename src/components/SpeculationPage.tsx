import React, { useMemo, useState } from 'react';
import { GF256, WittRing } from '../math/wittRing';

interface SpeculationHypothesis {
  id: string;
  title: string;
  horizon: string;
  epistemicStatus: 'Experimental Prototype' | 'Open Conjecture' | 'Roadmap Extension';
  hypothesis: string;
  mechanism: string;
  falsificationGate: string;
}

const HYPOTHESES: SpeculationHypothesis[] = [
  {
    id: 'H1',
    title: 'Tri-View Content Addressing on Unaltered n-Bit Datums',
    horizon: 'Storage & Content-Addressed Routing',
    epistemicStatus: 'Experimental Prototype',
    hypothesis:
      'Any n-bit payload can be indexed simultaneously in three orthogonal algebraic topologies—Ring Ideal Depth v₂(x), Projective/CD Shell τ(x), and Cyclic GF(2ⁿ) Phase dlog_α(x)—without duplicating payload bits or rewriting hashes.',
    mechanism:
      'Routing tables store the 3-tuple coordinate (v₂, τ, dlog_α) alongside the raw Datum. Queries can pivot from multiplicative divisibility (Rₙ ideals) to XOR-subspace proximity (PG(n−1, 2)) to cyclic Reed–Solomon syndrome distance in O(1) index lookups.',
    falsificationGate:
      'Falsified if collision distributions across real binary payloads collapse into degenerate clusters where (v₂, τ, dlog_α) lacks discriminative entropy over raw hashing.',
  },
  {
    id: 'H2',
    title: 'Cohomological Carry-Depth Bound for H¹ Gluing Obstructions',
    horizon: 'Sheaf Cohomology & Constraint Solvers',
    epistemicStatus: 'Open Conjecture',
    hypothesis:
      'Across a constraint patch of modular additions, the rank of the non-linear H¹ gluing obstruction is bounded above by the Kummer carry count Σ κ(aᵢ, bᵢ) and localized strictly to bit positions flagged by carry_bit_mask.',
    mechanism:
      'Because κ(a, b) = 0 isolates the strictly 𝔽₂ⁿ-linear sub-complex, restricting Gaussian elimination over 𝔽₂ to carry-free patches and running sheaf gluing solely on carry-bearing bit slices could turn worst-case exponential constraint resolution into bit-width-sparse solving.',
    falsificationGate:
      'Refuted if minimal unsatisfiable constraint patches exist with O(1) carries across O(n) bits whose H¹ rank scales super-linearly with Σ κ.',
  },
  {
    id: 'H3',
    title: 'Float-Free 2-Adic Continuous Dynamics for Deterministic Consensus',
    horizon: 'Control Systems & State Interpolation',
    epistemicStatus: 'Experimental Prototype',
    hypothesis:
      'Pairing padic_ln and padic_exp gives exact fractional powers u^α = exp₂(α · ln₂(u)) mod 2ⁿ inside 1 + 4Rₙ, enabling deterministic exponential smoothing and geodesic interpolation across heterogeneous CPUs with zero floating-point divergence.',
    mechanism:
      'Since (1 + 4Rₙ, ·) ≅ (4Rₙ, +), scalar multiplication by α ∈ Rₙ in log space lifts directly to continuous-like multiplicative trajectories mod 2ⁿ while preserving the exact semigroup law u^(α+β) ≡ u^α · u^β (mod 2ⁿ).',
    falsificationGate:
      'Falsified for a control domain if 2-adic metric proximity (divisibility by 2ᵏ) conflicts with Euclidean stability requirements unless coupled with a projective order-preserving embedding.',
  },
  {
    id: 'H4',
    title: 'Split-Signature Cayley–Dickson Algebras (μₖ ∈ {+1, −1}) for Zero-Divisor Routing',
    horizon: 'Hypercomplex Algebra & Coding Theory',
    epistemicStatus: 'Open Conjecture',
    hypothesis:
      'Toggling signature bits μₖ inside the O(n) Cayley–Dickson twist kernel γ_μ(i, j) lets a single bitwise loop traverse Euclidean, Split-Quaternion, and Split-Octonion zero-divisor manifolds as algebraic error-locating graphs.',
    mechanism:
      'Standard doubling sets μₖ = +1 at every level. Flipping μₖ = −1 reverses only the (p, q) = (1, 1) quadrant sign at bit level k, converting definite norms into isotropic split signatures in O(n) bitwise instructions.',
    falsificationGate:
      'Requires Lean 4 proof of generalized Moufang / alternative identities on μ-twisted A₃ and constructive classification of zero-divisor pairs (x · y = 0, x ≠ 0, y ≠ 0).',
  },
  {
    id: 'H5',
    title: 'Table-Free Sub-Linear Pohlig–Hellman for GF(2¹⁶) and GF(2³²)',
    horizon: 'High-Width Finite Field Logarithms',
    epistemicStatus: 'Roadmap Extension',
    hypothesis:
      'Because 2¹⁶ − 1 = 3·5·17·257 and 2³² − 1 = 3·5·17·257·65537 factor completely into small Fermat primes, gf_dlog can scale from O(2ⁿ) scan to O(√p_max) ≈ 256 iterations at n = 32 without lookup tables.',
    mechanism:
      'Projecting α^e = x into each prime-order cyclic subgroup of order q ∈ {3, 5, 17, 257, 65537} via gf_pow and solving small subgroup logs with Pollard-rho + CRT reconstruction preserves zero heap allocation inside #![no_std].',
    falsificationGate:
      'Falsified at n = 64 only in terms of constant-time latency bound: 2⁶⁴ − 1 contains prime factor 6700417 (√p ≈ 2588), which remains feasible without tables if bounded-iteration Pollard-rho converges deterministically.',
  },
];

export const SpeculationPage: React.FC = () => {
  // Interactive Probe 1: Tri-View Coordinate Inspector
  const [triInput, setTriInput] = useState<string>('173');
  const r8 = useMemo(() => new WittRing(8), []);

  const triView = useMemo(() => {
    let x = 0n;
    try {
      x = r8.reduce(BigInt(triInput.trim() || '0'));
    } catch {
      x = 0n;
    }
    const v2 = r8.v2(x);
    const tau = r8.doublingTier(x);
    const gfRs = r8.gfDlog(x, GF256.POLY_RS_PRIMITIVE, GF256.GEN_RS_PRIMITIVE);
    const gfAes = r8.gfDlog(x, GF256.POLY_AES_IRREDUCIBLE, GF256.GEN_AES_PRIMITIVE);
    const unitCoord = r8.unitDlog(x);
    return { x, v2, tau, gfRs, gfAes, unitCoord };
  }, [r8, triInput]);

  // Interactive Probe 2: 2-Adic Fractional Power u^alpha Explorer
  const [baseU, setBaseU] = useState<string>('5');
  const [alphaStr, setAlphaStr] = useState<string>('3');
  const [betaStr, setBetaStr] = useState<string>('7');

  const fracPowEval = useMemo(() => {
    let u = 5n;
    let alpha = 3n;
    let beta = 7n;
    try {
      u = r8.reduce(BigInt(baseU.trim() || '5'));
    } catch {
      u = 5n;
    }
    try {
      alpha = r8.reduce(BigInt(alphaStr.trim() || '0'));
    } catch {
      alpha = 0n;
    }
    try {
      beta = r8.reduce(BigInt(betaStr.trim() || '0'));
    } catch {
      beta = 0n;
    }
    const lnU = r8.padicLn(u);
    const uAlpha = r8.padicFracPow(u, alpha);
    const uBeta = r8.padicFracPow(u, beta);
    const uSum = r8.padicFracPow(u, alpha + beta);
    const prod =
      uAlpha !== null && uBeta !== null ? r8.reduce(uAlpha * uBeta) : null;
    const semigroupHolds = uSum !== null && prod !== null && uSum === prod;
    return { u, alpha, beta, lnU, uAlpha, uBeta, uSum, prod, semigroupHolds };
  }, [r8, baseU, alphaStr, betaStr]);

  // Interactive Probe 3: Generalized Cayley-Dickson Signature mu_k
  const [muBits, setMuBits] = useState<[boolean, boolean, boolean]>([false, false, false]);
  const r3 = useMemo(() => new WittRing(3), []);

  const cdSignatureEval = useMemo(() => {
    const muMask =
      (muBits[0] ? 1n : 0n) | (muBits[1] ? 2n : 0n) | (muBits[2] ? 4n : 0n);
    const squares: Array<{ i: number; sign: -1 | 1 }> = [];
    for (let i = 0; i < 8; i++) {
      squares.push({
        i,
        sign: r3.cayleyDicksonSignWithSignature(BigInt(i), BigInt(i), muMask),
      });
    }
    const plusOneSquares = squares.filter((s) => s.i > 0 && s.sign === 1).length;
    return { muMask, squares, plusOneSquares };
  }, [r3, muBits]);

  return (
    <div className="space-y-8">
      {/* Epistemic Boundary Banner */}
      <section className="bg-white border border-slate-200 rounded-lg p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <div className="text-xs font-mono font-semibold text-amber-700">
              Speculative Research · Conjectures &amp; Unverified Extensions
            </div>
            <h2 className="text-xl font-bold tracking-tight text-slate-900">
              Where UOR-LogSuite Could Go Next
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Unlike the verified Phase 1–4 kernel and exhaustive R₈ conformance checks, the models
              below are active engineering speculations and open mathematical conjectures. Each item
              explicitly states its hypothesis, computational mechanism, and what evidence would
              falsify it.
            </p>
          </div>
          <div className="text-xs font-mono text-slate-500">
            5 Research Horizons · 3 Live Probes
          </div>
        </div>
      </section>

      {/* Live Speculative Probes */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Probe 1: Tri-View Content Addressing */}
        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <div>
            <div className="text-xs font-mono text-blue-700">Probe 01 · Tri-View Addressing</div>
            <h3 className="text-sm font-semibold text-slate-900 mt-1">
              Simultaneous 3-Metric Datum Index (R₈)
            </h3>
          </div>
          <div>
            <label htmlFor="spec-tri-input" className="block text-xs text-slate-600 mb-1">
              8-bit Datum x (0..255)
            </label>
            <input
              id="spec-tri-input"
              type="text"
              value={triInput}
              onChange={(e) => setTriInput(e.target.value)}
              className="w-full px-3 py-1.5 font-mono text-sm bg-slate-50 border border-slate-200 rounded"
            />
          </div>
          <dl className="space-y-2 text-xs font-mono border-t border-slate-100 pt-3">
            <div className="flex justify-between">
              <dt className="text-slate-500">Ring Ideal Depth v₂(x)</dt>
              <dd className="text-slate-900 font-semibold">{triView.v2}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Projective / CD Shell τ(x)</dt>
              <dd className="text-slate-900 font-semibold">{triView.tau ?? 'none'}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">GF(2⁸) RS Phase (0x11D)</dt>
              <dd className="text-slate-900 font-semibold">
                {triView.gfRs !== null ? triView.gfRs.toString() : '0 (none)'}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">GF(2⁸) AES Phase (0x11B)</dt>
              <dd className="text-slate-900 font-semibold">
                {triView.gfAes !== null ? triView.gfAes.toString() : '0 (none)'}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Unit Log dlog₅(x)</dt>
              <dd className="text-slate-900 font-semibold">
                {triView.unitCoord ? `(${triView.unitCoord.s}, ${triView.unitCoord.k})` : 'non-unit'}
              </dd>
            </div>
          </dl>
        </div>

        {/* Probe 2: 2-Adic Fractional Power Dynamics */}
        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <div>
            <div className="text-xs font-mono text-blue-700">Probe 02 · Float-Free Dynamics</div>
            <h3 className="text-sm font-semibold text-slate-900 mt-1">
              2-Adic Semigroup Interpolation u^α (mod 256)
            </h3>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label htmlFor="spec-u" className="block text-xs text-slate-600 mb-1">
                u ≡ 1 (4)
              </label>
              <input
                id="spec-u"
                type="text"
                value={baseU}
                onChange={(e) => setBaseU(e.target.value)}
                className="w-full px-2.5 py-1.5 font-mono text-xs bg-slate-50 border border-slate-200 rounded"
              />
            </div>
            <div>
              <label htmlFor="spec-alpha" className="block text-xs text-slate-600 mb-1">
                Scalar α
              </label>
              <input
                id="spec-alpha"
                type="text"
                value={alphaStr}
                onChange={(e) => setAlphaStr(e.target.value)}
                className="w-full px-2.5 py-1.5 font-mono text-xs bg-slate-50 border border-slate-200 rounded"
              />
            </div>
            <div>
              <label htmlFor="spec-beta" className="block text-xs text-slate-600 mb-1">
                Scalar β
              </label>
              <input
                id="spec-beta"
                type="text"
                value={betaStr}
                onChange={(e) => setBetaStr(e.target.value)}
                className="w-full px-2.5 py-1.5 font-mono text-xs bg-slate-50 border border-slate-200 rounded"
              />
            </div>
          </div>
          {fracPowEval.lnU === null ? (
            <p className="text-xs text-amber-700 font-mono">
              u must satisfy u ≡ 1 (mod 4) to lie in the analytic domain 1 + 4R₈.
            </p>
          ) : (
            <dl className="space-y-2 text-xs font-mono border-t border-slate-100 pt-3">
              <div className="flex justify-between">
                <dt className="text-slate-500">ln₂(u)</dt>
                <dd className="text-slate-900 font-semibold">{fracPowEval.lnU.toString()}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">exp₂(α·ln₂(u))</dt>
                <dd className="text-slate-900 font-semibold">{fracPowEval.uAlpha?.toString()}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">exp₂(β·ln₂(u))</dt>
                <dd className="text-slate-900 font-semibold">{fracPowEval.uBeta?.toString()}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">u^(α+β) vs u^α·u^β</dt>
                <dd className="text-emerald-700 font-semibold">
                  {fracPowEval.uSum?.toString()} = {fracPowEval.prod?.toString()} (
                  {fracPowEval.semigroupHolds ? 'Exact' : 'Mismatch'})
                </dd>
              </div>
            </dl>
          )}
        </div>

        {/* Probe 3: Generalized Cayley-Dickson Signature mu_k */}
        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <div>
            <div className="text-xs font-mono text-blue-700">Probe 03 · Split Algebras A₃</div>
            <h3 className="text-sm font-semibold text-slate-900 mt-1">
              Generalized CD Signature μₖ ∈ {'{+1, −1}'}
            </h3>
          </div>
          <div className="flex items-center gap-2">
            {[0, 1, 2].map((lvl) => (
              <button
                key={lvl}
                type="button"
                aria-pressed={muBits[lvl]}
                onClick={() => {
                  const next: [boolean, boolean, boolean] = [...muBits] as [
                    boolean,
                    boolean,
                    boolean
                  ];
                  next[lvl] = !next[lvl];
                  setMuBits(next);
                }}
                className={`flex-1 py-1.5 text-xs font-mono rounded border whitespace-nowrap ${
                  muBits[lvl]
                    ? 'bg-blue-700 text-white border-blue-700 font-semibold'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                μ_{lvl} = {muBits[lvl] ? '−1' : '+1'}
              </button>
            ))}
          </div>
          <div className="border-t border-slate-100 pt-3 space-y-2 text-xs font-mono">
            <div className="grid grid-cols-4 gap-1.5">
              {cdSignatureEval.squares.map((sq) => (
                <div
                  key={sq.i}
                  className="px-2 py-1 bg-slate-50 border border-slate-200 rounded flex justify-between"
                >
                  <span className="text-slate-500">e_{sq.i}²</span>
                  <span className={sq.sign > 0 ? 'text-blue-700 font-semibold' : 'text-slate-900'}>
                    {sq.sign > 0 ? '+1' : '−1'}
                  </span>
                </div>
              ))}
            </div>
            <div className="text-slate-600">
              {cdSignatureEval.plusOneSquares === 0
                ? 'Standard compact Octonion division algebra (all imaginary eᵢ² = −1).'
                : `Split signature: ${cdSignatureEval.plusOneSquares} imaginary basis units square to +1 (isotropic zero-divisors present).`}
            </div>
          </div>
        </div>
      </section>

      {/* Structured Hypothesis Register */}
      <section className="bg-white border border-slate-200 rounded-lg p-6">
        <div className="pb-4 border-b border-slate-200">
          <h3 className="text-base font-semibold text-slate-900">
            Speculative Hypothesis &amp; Falsification Register
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            Each speculative thesis explicitly pairs its potential capability upside with the theorem
            or benchmark required to prove or refute it.
          </p>
        </div>

        <div className="divide-y divide-slate-100">
          {HYPOTHESES.map((item) => (
            <article key={item.id} className="py-5 space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div className="flex items-baseline gap-2.5">
                  <span className="font-mono text-xs font-semibold text-blue-700">{item.id}.</span>
                  <h4 className="text-sm font-semibold text-slate-900">{item.title}</h4>
                </div>
                <div className="text-xs font-mono text-slate-500">
                  {item.horizon} · {item.epistemicStatus}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs leading-relaxed">
                <div>
                  <div className="font-semibold text-slate-800 mb-1">Hypothesis</div>
                  <p className="text-slate-600">{item.hypothesis}</p>
                </div>
                <div>
                  <div className="font-semibold text-slate-800 mb-1">Proposed Mechanism</div>
                  <p className="text-slate-600">{item.mechanism}</p>
                </div>
                <div>
                  <div className="font-semibold text-slate-800 mb-1">Falsification Gate</div>
                  <p className="text-slate-600">{item.falsificationGate}</p>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
};
