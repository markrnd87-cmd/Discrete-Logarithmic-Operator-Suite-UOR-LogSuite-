import React from 'react';
import { ArrowRight } from 'lucide-react';

export interface WorkbenchJumpTarget {
  n: number;
  a: bigint;
  b: bigint;
}

interface OverviewPageProps {
  onOpenWorkbench: (preset?: WorkbenchJumpTarget) => void;
  onOpenConformance: () => void;
  onOpenLabs: () => void;
  onOpenSpeculation: () => void;
}

interface ToolBenefitItem {
  num: string;
  name: string;
  symbol: string;
  space: string;
  hardwareOp: string;
  benefitTitle: string;
  benefitSummary: string;
  exampleNote: string;
  preset: WorkbenchJumpTarget;
}

const TOOL_BENEFITS: ToolBenefitItem[] = [
  {
    num: '01',
    name: '2-Adic Valuation (Ardhaccheda)',
    symbol: 'v₂(x)',
    space: 'Bridge · observable::ValuationObservable',
    hardwareOp: 'ctz(x) (count trailing zeros)',
    benefitTitle: 'Instant O(1) separation of invertible units from nilpotent ideals',
    benefitSummary:
      'Classifies any n-bit element in a single instruction: v₂(x) = 0 certifies membership in the unit group Rₙ×, while v₂(x) = k > 0 measures exact ideal depth inside 2ᵏRₙ without trial division.',
    exampleNote: 'Try a = 12 (v₂ = 2), b = 48 (v₂ = 4) → v₂(12·48 mod 256) = 6.',
    preset: { n: 8, a: 12n, b: 48n },
  },
  {
    num: '02',
    name: 'Floor Log / Doubling Tier',
    symbol: 'τ(x) = ⌊log₂ x⌋',
    space: 'Kernel · division::DoublingTier',
    hardwareOp: 'n − 1 − clz(x) (highest set bit)',
    benefitTitle: 'Zero-branch routing to minimal Witt level and Cayley–Dickson shell',
    benefitSummary:
      'Maps any nonzero datum directly to the smallest Cayley–Dickson algebra A_{τ(x)+1} and projective space PG(n−1, 2) able to hold it, preserving the XOR ultrametric τ(i ⊕ j) ≤ max(τ(i), τ(j)).',
    exampleNote: 'Try a = 5 (τ = 2), b = 21 (τ = 4) → τ(5 ⊕ 21) = 4.',
    preset: { n: 8, a: 5n, b: 21n },
  },
  {
    num: '03',
    name: 'Unit Group Discrete Log',
    symbol: 'dlog₅(u) → (s, k)',
    space: 'Kernel · op::UnitLogMorphism',
    hardwareOp: 'O(n) incremental Hensel lift',
    benefitTitle: 'Linearizes all odd-unit multiplication into 2-component vector addition',
    benefitSummary:
      'Converts multiplicative compositions modulo 2ⁿ into (sᵤ ⊕ sᵥ, (kᵤ + kᵥ) mod 2ⁿ⁻²). Paired with v₂(x), every nonzero integer in Rₙ receives a canonical coordinate (v₂, s, k) for O(1) trace verification.',
    exampleNote: 'Try a = 5 (0, 1), b = 21 (0, 45) → product (0, 46).',
    preset: { n: 8, a: 5n, b: 21n },
  },
  {
    num: '04',
    name: '2-Adic Analytic Log & Exp',
    symbol: 'ln₂(1 + 4x) ↔ exp₂(4z)',
    space: 'Kernel · op::PadicLogMorphism',
    hardwareOp: 'Left-shift-only power series (k < n)',
    benefitTitle: 'Exact, table-free fractional powers and float-free interpolation in Rₙ',
    benefitSummary:
      'Establishes an arithmetic group isomorphism (1 + 4Rₙ, ·) ≅ (4Rₙ, +) using purely left-shifted terms 2^(2k−v₂(k))·xᵏ·(k_odd)⁻¹ mod 2ⁿ, avoiding IEEE-754 rounding drift across hardware targets.',
    exampleNote: 'Try a = 5, b = 21 (both ≡ 1 mod 4) → exp₂(ln₂(5)) = 5.',
    preset: { n: 8, a: 5n, b: 21n },
  },
  {
    num: '05',
    name: 'Galois Field Discrete Log',
    symbol: 'dlog_α(x) in GF(2ⁿ)',
    space: 'Kernel · op::GaloisLogMorphism',
    hardwareOp: 'Carryless GF multiplication mod P(X)',
    benefitTitle: 'Carryless cyclic indexing, Zech addition, and Reed–Solomon coding on the same bits',
    benefitSummary:
      'Reinterprets the exact same n-bit Datum inside GF(2ⁿ)× without copying bits, supporting both Reed–Solomon primitive polynomials (0x11D / α = 0x02) and AES irreducible fields (0x11B / g = 0x03).',
    exampleNote: 'Try GF(2⁸) with 0x11D/0x02 vs 0x11B/0x02 (order-51 subgroup trap).',
    preset: { n: 8, a: 173n, b: 45n },
  },
  {
    num: '06',
    name: 'Kummer Carry Valuation',
    symbol: 'κ(a, b)',
    space: 'Kernel · carry::CarryValuation',
    hardwareOp: 'Three popcount instructions',
    benefitTitle: 'Exact 2-cocycle certifying when modular addition collapses to linear 𝔽₂ⁿ XOR',
    benefitSummary:
      'Counts exact binary carries via popcount(a) + popcount(b) − popcount(a +_ℤ b). When κ(a, b) = 0 across a constraint patch, addition has zero wrap-around and bypasses full H¹ sheaf cohomology checks.',
    exampleNote: 'Compare (161, 82) [κ = 0] against wrap-around trap (128, 128) [κ = 1].',
    preset: { n: 8, a: 128n, b: 128n },
  },
  {
    num: '07',
    name: 'Orbit-Order Log',
    symbol: 'ω₂(u) = log₂ ord(u)',
    space: 'Bridge · observable::OrbitOrderObservable',
    hardwareOp: 'One multiply, one subtract, one ctz',
    benefitTitle: 'O(1) static prediction of multiplicative cycle lengths at admission time',
    benefitSummary:
      'Computes the exact period 2^ω₂(u) of any odd unit directly from v₂(u² − 1) without iterating the orbit. Combined with v₂, it certifies operator nilpotency vs periodicity before execution.',
    exampleNote: 'Try a = 127 (ω₂ = 1, period 2) vs a = 5 (ω₂ = 6, period 64).',
    preset: { n: 8, a: 127n, b: 5n },
  },
  {
    num: 'CD',
    name: 'Cayley–Dickson Sign-Twist Kernel',
    symbol: 'γ(i, j) ∈ {−1, +1}',
    space: 'Kernel · division::CayleyDicksonSignTwist',
    hardwareOp: 'O(n) MSB peel loop',
    benefitTitle: 'Eliminates 4ⁿ sign lookup tables for quaternions, octonions, and sedenions',
    benefitSummary:
      'Computes eᵢ · eⱼ = γ(i, j) e_{i⊕j} directly from basis bit indices in log₂(dim Aₙ) steps, keeping hypercomplex algebra multiplication deterministic and zero-allocation inside no_std kernels.',
    exampleNote: 'Inspect A₃ octonion anti-commutativity in the 16×16 matrix.',
    preset: { n: 3, a: 3n, b: 5n },
  },
];

export const OverviewPage: React.FC<OverviewPageProps> = ({
  onOpenWorkbench,
  onOpenConformance,
  onOpenLabs,
  onOpenSpeculation,
}) => {
  return (
    <div className="space-y-10">
      {/* Hero Section */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 sm:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="text-xs font-mono text-blue-700 font-semibold tracking-wide">
                UOR-Foundation · Rₙ = ℤ/2ⁿℤ · 𝔽₂ⁿ · GF(2ⁿ) · Aₙ
              </div>
              <h2
                className="font-bold tracking-tight text-slate-900 leading-[1.1]"
                style={{ fontSize: 'clamp(1.85rem, 3.4vw, 2.75rem)', textWrap: 'balance' }}
              >
                Exact discrete logarithmic operators with zero floating-point drift.
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl">
                Inspired by the 9th-century concept of <em>ardhaccheda</em> (counting halvings, log₂),
                UOR-LogSuite replaces IEEE-754 approximations and 4ⁿ lookup tables with seven
                bit-exact integer operators over ℤ/2ⁿℤ (3 ≤ n ≤ 64), unified across Kernel, Bridge,
                and User spaces.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={() => onOpenWorkbench()}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-md hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
              >
                Open Operator Workbench
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={onOpenConformance}
                className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-md hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
              >
                Inspect R₈ Conformance
              </button>
              <button
                type="button"
                onClick={onOpenSpeculation}
                className="text-sm font-medium text-blue-700 hover:text-blue-900 underline underline-offset-4 whitespace-nowrap shrink-0"
              >
                Explore Speculation &amp; Conjectures
              </button>
            </div>
          </div>

          {/* Right Architectural Map (Inline Technical SVG Diagram) */}
          <div className="lg:col-span-5 bg-slate-50 border border-slate-200 rounded-lg p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-slate-500 pb-3 border-b border-slate-200">
              <span className="font-semibold text-slate-800">3-Space Algebraic Substrate</span>
              <span className="font-mono">no_std · BitVec n</span>
            </div>
            <svg
              viewBox="0 0 500 226"
              className="w-full h-auto my-3"
              role="img"
              aria-label="UOR-LogSuite 3-space substrate diagram connecting Kernel, Bridge, and User spaces"
            >
              {/* Bridge Layer */}
              <rect x="10" y="12" width="480" height="56" rx="6" fill="#FFFFFF" stroke="#CBD5E1" />
              <text x="24" y="33" fontSize="11" fontWeight="600" fill="#1E293B">
                Bridge Space (Observables &amp; Proofs)
              </text>
              <text x="24" y="52" fontSize="10" fontFamily="IBM Plex Mono, monospace" fill="#475569">
                v₂(x) Valuation · ω₂(u) OrbitOrder · op:lg_1..lg_8
              </text>

              {/* Kernel Layer */}
              <rect x="10" y="82" width="480" height="72" rx="6" fill="#EFF6FF" stroke="#93C5FD" />
              <text x="24" y="103" fontSize="11" fontWeight="600" fill="#1E3A8A">
                Kernel Space (Exact Bitwise Morphisms)
              </text>
              <text x="24" y="122" fontSize="10" fontFamily="IBM Plex Mono, monospace" fill="#1D4ED8">
                τ(x) · dlog₅(u) · ln₂/exp₂ · dlog_α(x) · κ(a,b) · γ(i,j)
              </text>
              <text x="24" y="140" fontSize="9.5" fontFamily="IBM Plex Mono, monospace" fill="#3B82F6">
                ctz · clz · Hensel lift · p-adic · carryless GF(2ⁿ) · popcount
              </text>

              {/* User / Emergent Layer */}
              <rect x="10" y="168" width="480" height="46" rx="6" fill="#FFFFFF" stroke="#CBD5E1" />
              <text x="24" y="187" fontSize="11" fontWeight="600" fill="#1E293B">
                Emergent Capabilities
              </text>
              <text x="24" y="203" fontSize="10" fontFamily="IBM Plex Mono, monospace" fill="#475569">
                O(1) Trace Compression · Kummer H¹ Bypass · Admission Certs
              </text>
            </svg>
            <div className="text-xs text-slate-500 pt-2 border-t border-slate-200 flex items-center justify-between">
              <span>Bit-identical across x86, ARM, WASM, Lean 4</span>
              <button
                type="button"
                onClick={onOpenLabs}
                className="font-medium text-blue-700 hover:underline whitespace-nowrap shrink-0"
              >
                Open Emergent Labs →
              </button>
            </div>
          </div>
        </div>

        {/* Quantified Substrate Strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-8 pt-6 border-t border-slate-100">
          <div>
            <div className="text-xs text-slate-500">Witt Level Range</div>
            <div className="font-mono text-xl font-semibold text-slate-900 mt-0.5 tabular-nums">
              3 ≤ n ≤ 64
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Floating-Point Operations</div>
            <div className="font-mono text-xl font-semibold text-slate-900 mt-0.5 tabular-nums">
              0 ops
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Exhaustive R₈ &amp; GF(2⁸) Checks</div>
            <div className="font-mono text-xl font-semibold text-blue-700 mt-0.5 tabular-nums">
              351,101
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Lookup Table Overhead</div>
            <div className="font-mono text-xl font-semibold text-slate-900 mt-0.5 tabular-nums">
              0 bytes
            </div>
          </div>
        </div>
      </section>

      {/* Problem -> Mechanism -> Outcome (3 Core Structural Principles) */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-2">
          <div className="text-xs font-mono text-slate-500">01 · Determinism</div>
          <h3 className="text-base font-semibold text-slate-900">No IEEE-754 Rounding Drift</h3>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            Standard logarithms fail bit-level reproducibility across hardware rounding modes and
            exceed 53-bit mantissa precision at 64-bit Witt levels. Every UOR-LogSuite operator runs
            purely in exact integer and bitwise arithmetic.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-2">
          <div className="text-xs font-mono text-slate-500">02 · Zero Table Memory</div>
          <h3 className="text-base font-semibold text-slate-900">O(n) Cayley–Dickson Alignment</h3>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            Materializing multiplication sign tables for Cayley–Dickson algebras Aₙ costs 4ⁿ entries.
            Peeling MSB coordinates at each doubling tier evaluates γ(i, j) in O(log₂ dim Aₙ)
            bitwise steps with zero heap allocation.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-2">
          <div className="text-xs font-mono text-slate-500">03 · Formal Traceability</div>
          <h3 className="text-base font-semibold text-slate-900">Proof-Carrying Integration</h3>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            Every operator maps to an OWL 2 DL class IRI, a machine-checked R₈ conformance test, and
            a Lean 4 theorem over BitVec n—keeping exhaustive finite checks strictly distinct from
            universal ∀ n ≥ 3 proofs.
          </p>
        </div>
      </section>

      {/* Benefits of Each Log Tool */}
      <section className="bg-white border border-slate-200 rounded-lg p-6">
        <div className="pb-4 border-b border-slate-200 flex flex-wrap items-baseline justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Benefits &amp; Engineering Role of Each Operator
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Together, the seven operators decompose multiplicative, projective, Galois, carry, and
              periodic structure on the exact same n-bit Datum without copying bits.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenWorkbench()}
            className="text-xs font-semibold text-blue-700 hover:text-blue-900 whitespace-nowrap shrink-0"
          >
            Evaluate All 7 Live →
          </button>
        </div>

        <div className="divide-y divide-slate-100">
          {TOOL_BENEFITS.map((tool) => (
            <article
              key={tool.num}
              className="py-5 grid grid-cols-1 lg:grid-cols-12 gap-4 items-start"
            >
              <div className="lg:col-span-4 space-y-1">
                <div className="flex items-baseline gap-2.5">
                  <span className="font-mono text-xs font-semibold text-blue-700">
                    {tool.num}.
                  </span>
                  <h3 className="text-sm font-semibold text-slate-900">{tool.name}</h3>
                </div>
                <div className="font-mono text-xs text-slate-700 pl-6">{tool.symbol}</div>
                <div className="text-xs text-slate-500 pl-6">
                  {tool.space} · {tool.hardwareOp}
                </div>
              </div>

              <div className="lg:col-span-6 space-y-1.5">
                <div className="text-sm font-medium text-slate-900">{tool.benefitTitle}</div>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {tool.benefitSummary}
                </p>
                <div className="font-mono text-xs text-slate-500">{tool.exampleNote}</div>
              </div>

              <div className="lg:col-span-2 lg:text-right">
                <button
                  type="button"
                  onClick={() => onOpenWorkbench(tool.preset)}
                  className="px-3 py-1.5 text-xs font-medium rounded border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 transition-colors whitespace-nowrap shrink-0"
                >
                  Inspect in Workbench
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
};
