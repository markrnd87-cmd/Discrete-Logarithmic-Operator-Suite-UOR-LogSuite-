# UOR-LogSuite Workbench

Deterministic, floating-point-free discrete logarithmic operator suite, exhaustive $R_8$ / $\mathrm{GF}(2^8)$ conformance verifier, 3-space ontology & Lean 4 proof explorer, and emergent computation labs built on the $n$-bit substrate $R_n = \mathbb{Z}/2^n\mathbb{Z}$ ($3 \le n \le 64$), $\mathbb{F}_2^n$, $\mathrm{GF}(2^n)$, and Cayley–Dickson algebras $A_n$.

Inspired by the 9th-century concept of *ardhaccheda* (counting halvings, $\log_2$), the suite eliminates IEEE-754 rounding drift and $4^n$ lookup tables by expressing ideal depth, multiplicative structure, carry non-linearity, finite-field indexing, and orbit periodicity as exact `BigInt` / bitwise operations.

---

## Table of Contents

- [Core Principles](#core-principles)
- [Discrete Logarithmic Operator Suite](#discrete-logarithmic-operator-suite)
- [Workspace Views](#workspace-views)
- [Pure Math & Emergent Modules](#pure-math--emergent-modules)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Verification & Conformance](#verification--conformance)
- [Ontology & Epistemic Scope](#ontology--epistemic-scope)
- [License](#license)

---

## Core Principles

- **Zero Floating-Point Drift**: All arithmetic in [`src/math/wittRing.ts`](src/math/wittRing.ts) and [`src/math/emergent.ts`](src/math/emergent.ts) uses exact arbitrary-precision `BigInt` masking over $\mathbb{Z}/2^n\mathbb{Z}$ for any Witt level $3 \le n \le 64$.
- **Zero Lookup-Table Overhead**: Operators such as the Cayley–Dickson sign-twist kernel $\gamma(i, j)$ and $O(n)$ incremental Hensel lifting evaluate directly from bit representations without materializing $4^n$ sign tables or $2^n$ precomputed logs.
- **3-Space UOR Architecture**: Operators map cleanly into the UOR-Foundation `Kernel`, `Bridge`, and `User` (emergent) spaces with explicit OWL 2 DL / JSON-LD class IRIs and Lean 4 theorem tracking.
- **Strict Epistemic Separation**: Exhaustive $R_8$ finite conformance checks, universal $\forall n \ge 3$ Lean 4 proof obligations, and speculative research conjectures (`H1`–`H5`) are separated across dedicated views.

---

## Discrete Logarithmic Operator Suite

All seven core operators plus the companion Cayley–Dickson kernel operate on the same $n$-bit `Datum` without copying bits:

| # | Operator | Symbol | Space / Module | Mechanism | Primary Conformance Invariant |
|---|---|---|---|---|---|
| `01` | **2-Adic Valuation (Ardhaccheda)** | $v_2(x)$ | `Bridge` · `bridge::observable` | Trailing-zero count (`ctz`) | $v_2(a \cdot b \bmod 2^n) = \min(n,\; v_2(a) + v_2(b))$ |
| `02` | **Floor Log / Doubling Tier** | $\tau(x) = \lfloor \log_2 x \rfloor$ | `Kernel` · `kernel::division` | Highest set bit index (`bitLength - 1`) | $2^{\tau(x)} \le x < 2^{\tau(x)+1}$ and $\tau(i \oplus j) \le \max(\tau(i), \tau(j))$ |
| `03` | **Unit Group Discrete Log** | $\mathrm{dlog}_5(u) \to (s, k)$ | `Kernel` · `kernel::op` | $O(n)$ bit-by-bit Hensel lift | $\mathrm{dlog}_5(u \cdot v) = (s_u \oplus s_v,\; (k_u + k_v) \bmod 2^{n-2})$ |
| `04` | **2-Adic Analytic Log & Exp** | $\ln_2(1+4x) \leftrightarrow \exp_2(4z)$ | `Kernel` · `kernel::op` | Left-shift-only power series ($k < n$) | $\ln_2(u \cdot v) \equiv \ln_2(u) + \ln_2(v) \pmod{2^n}$ for $u, v \equiv 1 \pmod 4$ |
| `05` | **Galois Field Discrete Log** | $\mathrm{dlog}_\alpha(x)$ | `Kernel` · `kernel::op` | Carryless $\mathrm{GF}(2^n)$ multiplication mod $P(X)$ | $\mathrm{dlog}_\alpha(a \otimes_P b) \equiv \mathrm{dlog}_\alpha(a) + \mathrm{dlog}_\alpha(b) \pmod{2^n - 1}$ |
| `06` | **Kummer Carry Valuation** | $\kappa(a, b)$ | `Kernel` · `kernel::carry` | $\mathrm{popcount}(a) + \mathrm{popcount}(b) - \mathrm{popcount}(a +_{\mathbb{Z}} b)$ | $\kappa(a, b) = 0 \iff (a +_{\mathbb{Z}} b < 2^n) \land ((a + b \bmod 2^n) = a \oplus b)$ |
| `07` | **Orbit-Order Log** | $\omega_2(u) = \log_2 \mathrm{ord}(u)$ | `Bridge` · `bridge::observable` | $v_2(u^2 - 1)$ valuation | $u^{2^{\omega_2(u)}} \equiv 1 \pmod{2^n}$ with minimality for $\omega_2(u) \ge 1$ |
| `CD` | **Cayley–Dickson Sign-Twist** | $\gamma(i, j) \in \{-1, +1\}$ | `Kernel` · `kernel::division` | $O(n)$ MSB peel loop | $e_i \cdot e_j = \gamma(i, j)\, e_{i \oplus j}$, $\gamma(0, i) = 1$, $\gamma(i, i) = -1$ ($i > 0$) |

### Implementation Details

- **Left-Shift-Only $p$-Adic Series (`padicLn` / `padicExp`)**: Writing $u = 1 + 4x$ and $y = 4z$ guarantees strictly positive bit shifts ($2k - v_2(k) \ge k + 1$ for $\ln_2$, and Legendre's identity $2k - v_2(k!) = k + \mathrm{popcount}(k)$ for $\exp_2$). Modular division by odd $k$ uses 6-step Newton–Raphson lifting (`modInvOdd`), eliminating right-shift truncation defects across all $3 \le n \le 64$.
- **Galois Field Primitivity Detection (`GF256`)**: Distinguishes primitive generators such as Reed–Solomon `0x11D / α = 0x02` and AES `0x11B / g = 0x03` (full order `255`) from irreducible non-primitive pairs such as `0x11B / α = 0x02` (order `51` subgroup).

---

## Workspace Views

The React application (`src/App.tsx`) provides five top-level sections:

1. **Overview (`src/components/OverviewPage.tsx`)**
   - Introduces the 3-space substrate diagram (`Bridge`, `Kernel`, `Emergent Capabilities`), key metrics (`3 ≤ n ≤ 64`, `0 ops` floating-point, `351,101` exhaustive checks, `0 bytes` table overhead), three core architectural principles, and per-operator engineering benefits with **Inspect in Workbench** preset jumps.
   - Tip: Append `?autostart=1` to the URL to open directly into the **Operators** workbench.

2. **Operators (`src/components/OperatorsWorkbench.tsx`)**
   - Interactive evaluator for any Witt level $3 \le n \le 64$ with decimal, hex (`0x`), and binary (`0b`) inputs, quick presets (`Units 5 & 21`, `Overflow 128 + 128`, `Zero-Divisors 12 & 48`, `64-Bit Boundary`), `GF(2^8)` polynomial/generator comparison, and an interactive $16 \times 16$ Cayley–Dickson sign-twist matrix.

3. **Conformance (`src/components/ConformanceView.tsx` & `src/components/SpecProofsView.tsx`)**
   - **Exhaustive $R_8$ Suite**: Executes `verifyR8Exhaustive()` live in-browser across `351,101` individual invariant and cross-operator checks.
   - **Ontology & Lean 4 Specs**: Displays the 8-class OWL 2 DL / JSON-LD registry (`src/data/artifacts.ts`), distinguishes `BitVec 8` finite checks from universal $\forall n \ge 3$ Lean 4 proofs (`proof:universalScope`), and lets you copy or download reference Phase 1–4 artifacts (`uor-log-suite/src/lib.rs`, `spec/uor.logsuite.jsonld`, `lean/UORLogSuite/BVDecideR8.lean`, `uor-log-emergent/src/lib.rs`).

4. **Emergent Labs (`src/components/EmergentLabsView.tsx`)**
   - **$O(1)$ Compressed Trace Verifier**: Encodes products and powers into `(v₂, s, k)` `LogCoord` vectors and checks equivalence quotient-exactly at remainder width $r = n - v$ (`equivLogCoord`).
   - **Kummer $H^1$ Cohomology Pre-Screener**: Evaluates carry counts $\kappa(a, b)$ across edge patches (`screenEdgePatch`), routing zero-carry patches (`total Carries = 0`) to `LinearF2Bypass` and catching modular wrap-around traps such as `(128, 128)` in $R_8$.
   - **Static Admission Certifier**: Predicts exact nilpotency steps ($\lceil n / v_2(c) \rceil$) or multiplicative cycle period ($2^{\omega_2(c)}$) for any multiplier $c \in R_n$ without unrolling orbits (`certifyMultiplier`).

5. **Speculation (`src/components/SpeculationPage.tsx`)**
   - **Probe 01 — Tri-View Addressing**: Inspects a single 8-bit datum simultaneously across ideal depth $v_2(x)$, doubling tier $\tau(x)$, $\mathrm{GF}(2^8)$ RS & AES phase, and unit coordinate $\mathrm{dlog}_5(x)$.
   - **Probe 02 — 2-Adic Semigroup Interpolation**: Evaluates $u^\alpha = \exp_2(\alpha \cdot \ln_2(u)) \bmod 256$ via `padicFracPow` and checks the exact semigroup identity $u^{\alpha+\beta} \equiv u^\alpha \cdot u^\beta \pmod{256}$.
   - **Probe 03 — Split-Signature Cayley–Dickson $A_3$**: Toggles doubling signature bits $\mu_k \in \{+1, -1\}$ (`cayleyDicksonSignWithSignature`) to observe basis squares $e_i^2$ transition from compact octonions to split-signature algebras with isotropic zero-divisors.
   - **Speculative Hypothesis & Falsification Register (`H1`–`H5`)**: Documents each open hypothesis, proposed mechanism, and explicit falsification gate.

---

## Pure Math & Emergent Modules

Pure domain logic is decoupled from React UI components so it can be audited and executed directly under Node.js:

- **`WittRing` (`src/math/wittRing.ts`)**
  - Core methods: `v2`, `doublingTier`, `unitDlog`, `unitExp`, `padicLn`, `padicExp`, `padicFracPow`, `gfMul`, `gfPow`, `gfExp`, `gfDlog`, `gfOrder`, `isPrimitiveGenerator`, `carryLog`, `orbitOrderLog`, `cayleyDicksonSign`, `cayleyDicksonSignWithSignature`, `modInvOdd`, `modPow`, and `verifyR8Exhaustive()`.
- **Emergent Prototypes (`src/math/emergent.ts`)**
  - Trace compression: `encodeLogCoord`, `evalLogCoord`, `mulLogCoord`, `powLogCoord`, `equivLogCoord`, `runCompressedTrace`.
  - Cohomology pre-screening: `screenEdgePatch`.
  - Static termination / cycle certificates: `certifyMultiplier`.

---

## Project Structure

```text
.
├── .env.example                    # Optional template env vars (not required by client math kernel)
├── index.html                      # HTML entry point & Google Fonts (Plus Jakarta Sans, IBM Plex Mono)
├── metadata.json                   # Applet metadata
├── package.json                    # Dependencies and npm scripts
├── tsconfig.json                   # TypeScript configuration
├── vite.config.ts                  # Vite + Tailwind v4 configuration
└── src/
    ├── App.tsx                     # Top-level navigation shell & conformance state
    ├── index.css                   # Tailwind CSS v4 entry & theme tokens
    ├── main.tsx                    # React 19 mount entry
    ├── data/
    │   └── artifacts.ts            # ONTOLOGY_REGISTRY & Phase 1–4 reference spec artifacts
    ├── math/
    │   ├── wittRing.ts             # Exact BigInt kernel (Tools 1–7, CD twist, verifyR8Exhaustive)
    │   ├── emergent.ts             # Phase 4 trace verifier, Kummer H1 screener, admission certifier
    │   └── wittRing.test.ts        # node:test verification suite
    └── components/
        ├── OverviewPage.tsx        # Front page: substrate diagram, principles, and tool benefits
        ├── OperatorsWorkbench.tsx  # Live 7-tool evaluator & 16x16 Cayley-Dickson matrix
        ├── ConformanceView.tsx     # Exhaustive R8 suite dashboard + spec sub-tab host
        ├── SpecProofsView.tsx      # Ontology registry table & downloadable Rust/JSON-LD/Lean 4 specs
        ├── EmergentLabsView.tsx    # Phase 4 interactive prototypes
        └── SpeculationPage.tsx     # Speculative probes & H1-H5 falsification register
```

---

## Getting Started

### Prerequisites

- **Node.js** `>= 20` (tested with `@types/node` v22 and `node:test`)
- **npm** (or compatible package manager)

### Install & Run Locally

```bash
npm install
npm run dev
```

The Vite development server starts on `http://localhost:3000`. The mathematical kernel and all five workbench views run entirely in-browser without requiring external API keys.

### Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start Vite dev server on port `3000` (`--host=0.0.0.0`) |
| `npm run build` | Build production bundle into `dist/` |
| `npm run preview` | Preview the production `dist/` bundle locally |
| `npm run lint` | Run TypeScript type checking (`tsc --noEmit`) |
| `npm run clean` | Remove `dist/` and `server.js` |
| `npx tsx --test src/math/wittRing.test.ts` | Run the Node.js unit & exhaustive conformance test suite |

---

## Verification & Conformance

### Automated Unit & Exhaustive Tests

Run the decoupled math suite directly via `tsx`:

```bash
npx tsx --test src/math/wittRing.test.ts
```

The test suite (`src/math/wittRing.test.ts`) verifies 7 test suites:

1. **Exhaustive $R_8$ & $\mathrm{GF}(2^8)$ Conformance (`351,101` total checks)**:
   - Tool 1 (`v2`): all `65,536` pairs $(a, b) \in R_8 \times R_8$
   - Tool 2 (`doublingTier`): bounds for $1..255$, `null` at `0`, and `65,025` nonzero XOR ultrametric pairs
   - Tool 3 (`unitDlog` / `unitExp`): all `16,384` odd unit pairs + full `(v₂, s, k)` reconstruction across $1..255$
   - Tool 4 (`padicLn` / `padicExp`): full bijection + `8,192` subgroup homomorphism pairs in $1 + 4R_8$ and $4R_8$
   - Tool 5 (`gfDlog` / `gfMul` / `gfExp`): `130,050` multiplicative pairs across `0x11D/0x02` and `0x11B/0x03`, plus explicit rejection of non-primitive `0x11B/0x02` (order `51`)
   - Tool 6 (`carryLog`): all `65,536` pairs vs ripple-carry reference and zero-overflow XOR equivalence
   - Tool 7 (`orbitOrderLog`): all `128` odd units for exact minimal period $2^{\omega_2(u)}$
   - Cross-operator coherence (`192` checks across Tools `1`/`3`/`7` and `3`/`4`) and `58` $A_3$ octonion checks
2. **Multi-Witt-Level Invariants**: Domain validation (`n < 3` / `n > 64` rejected) and exact identities across $n \in \{3..9, 16, 32, 64\}$.
3. **$\mathrm{GF}(2^8)$ Primitivity Classification**: Confirms `0x11D/0x02` and `0x11B/0x03` are primitive while `0x11B/0x02` has multiplicative order `51`.
4. **Quotient-Exact Trace Compression**: Verifies `runCompressedTrace` and `equivLogCoord` across $R_8$.
5. **Kummer $H^1$ Pre-Screener**: Verifies zero-carry `LinearF2Bypass` and overflow detection on `(128, 128)` in $R_8$.
6. **Static Admission Certifier**: Verifies exact nilpotency and periodicity certificates exhaustively at $n = 8$ and on boundary cases at $n = 64$.
7. **Speculative Algebra Laws**: Verifies semigroup law $u^{a+b} \equiv u^a \cdot u^b \pmod{256}$ for `padicFracPow` and identity/split-square behavior for `cayleyDicksonSignWithSignature`.

### Type Check & Production Build

```bash
npm run lint
npm run build
```

---

## Ontology & Epistemic Scope

In [`src/data/artifacts.ts`](src/data/artifacts.ts), each operator is indexed by its UOR-Foundation IRI and separated by proof scope:

- **`universalScope = true`** is reserved exclusively for properties tracked as universally proved across $\forall n \ge 3$ in Lean 4 (`ValuationObservable`, `DoublingTier`, `CarryValuation`).
- **Finite $R_8$ & Unit Checks**: Exhaustively verified across all inputs in $R_8$ (`BitVec 8` `decide`) and validated at target widths up to $n = 64$, while universal $\forall n \ge 3$ proofs for `UnitLogMorphism`, `PadicLogMorphism`, `GaloisLogMorphism`, `OrbitOrderObservable`, and general `CayleyDicksonSignTwist` remain queued.
- **Reference Artifacts**: Embedded Rust (`#![no_std]`), JSON-LD 1.1, and Lean 4 (`BVDecideR8.lean`) source snippets inside `src/data/artifacts.ts` are reference specifications inspectable and downloadable from the **Conformance → Ontology & Lean 4 Specs** tab; the executable implementation in this repository is TypeScript.

---

## License

Licensed under the **Apache License 2.0** (`SPDX-License-Identifier: Apache-2.0`).
