export interface OntologyEntry {
  index: string;
  operator: string;
  symbol: string;
  classIri: string;
  space: 'Kernel' | 'Bridge';
  modulePath: string;
  identityId: string;
  proofId: string;
  invariantExpr: string;
  r8Status: string;
  leanUniversalStatus: 'Proved' | 'Unit Proved' | 'Queued';
  universalScope: boolean;
}

export const ONTOLOGY_REGISTRY: OntologyEntry[] = [
  {
    index: '01',
    operator: '2-Adic Valuation (Ardhaccheda)',
    symbol: 'v₂(x)',
    classIri: 'observable:ValuationObservable',
    space: 'Bridge',
    modulePath: 'bridge::observable',
    identityId: 'op:lg_1',
    proofId: 'proof:prf_lg_1',
    invariantExpr: 'v₂(a · b mod 2ⁿ) = min(n, v₂(a) + v₂(b))',
    r8Status: 'decide (65,536 pairs)',
    leanUniversalStatus: 'Proved',
    universalScope: true,
  },
  {
    index: '02',
    operator: 'Floor Log / Doubling Tier',
    symbol: 'τ(x)',
    classIri: 'division:DoublingTier',
    space: 'Kernel',
    modulePath: 'kernel::division',
    identityId: 'op:lg_2',
    proofId: 'proof:prf_lg_2',
    invariantExpr: '2^τ(x) ≤ x < 2^(τ(x)+1) and τ(i ⊕ j) ≤ max(τ(i), τ(j))',
    r8Status: 'decide (bounds + XOR)',
    leanUniversalStatus: 'Proved',
    universalScope: true,
  },
  {
    index: '03',
    operator: 'Unit Group Discrete Log',
    symbol: 'dlog₅(u)',
    classIri: 'op:UnitLogMorphism',
    space: 'Kernel',
    modulePath: 'kernel::op',
    identityId: 'op:lg_3',
    proofId: 'proof:prf_lg_3',
    invariantExpr: 'dlog₅(u · v) = (sᵤ ⊕ sᵥ, (kᵤ + kᵥ) mod 2^(n-2))',
    r8Status: 'decide (16,384 unit pairs)',
    leanUniversalStatus: 'Queued',
    universalScope: false,
  },
  {
    index: '04',
    operator: '2-Adic Analytic Log & Exp',
    symbol: 'ln₂(1+4x)',
    classIri: 'op:PadicLogMorphism',
    space: 'Kernel',
    modulePath: 'kernel::op',
    identityId: 'op:lg_4 / op:lg_8',
    proofId: 'proof:prf_lg_4 / proof:prf_lg_8',
    invariantExpr: 'ln₂(u · v) ≡ ln₂(u) + ln₂(v) (mod 2ⁿ) and exp₂(ln₂(u)) = u',
    r8Status: 'decide (bijection + hom)',
    leanUniversalStatus: 'Queued',
    universalScope: false,
  },
  {
    index: '05',
    operator: 'Galois Field Discrete Log',
    symbol: 'dlog_α(x)',
    classIri: 'op:GaloisLogMorphism',
    space: 'Kernel',
    modulePath: 'kernel::op',
    identityId: 'op:lg_5',
    proofId: 'proof:prf_lg_5',
    invariantExpr: 'dlog_α(a ⊗_P b) ≡ dlog_α(a) + dlog_α(b) (mod 2ⁿ - 1)',
    r8Status: 'decide (0x11D & 0x11B)',
    leanUniversalStatus: 'Queued',
    universalScope: false,
  },
  {
    index: '06',
    operator: 'Kummer Carry Valuation',
    symbol: 'κ(a, b)',
    classIri: 'carry:CarryValuation',
    space: 'Kernel',
    modulePath: 'kernel::carry',
    identityId: 'op:lg_6',
    proofId: 'proof:prf_lg_6',
    invariantExpr: 'κ(a, b) = 0 ⇔ (a +_ℤ b < 2ⁿ) ∧ ((a + b mod 2ⁿ) = a ⊕ b)',
    r8Status: 'bv_decide (8 & 64-bit)',
    leanUniversalStatus: 'Proved',
    universalScope: true,
  },
  {
    index: '07',
    operator: 'Orbit-Order Log',
    symbol: 'ω₂(u)',
    classIri: 'observable:OrbitOrderObservable',
    space: 'Bridge',
    modulePath: 'bridge::observable',
    identityId: 'op:lg_7',
    proofId: 'proof:prf_lg_7',
    invariantExpr: 'u^(2^ω₂(u)) ≡ 1 (mod 2ⁿ) and minimal for ω₂(u) ≥ 1',
    r8Status: 'decide (128 units)',
    leanUniversalStatus: 'Queued',
    universalScope: false,
  },
  {
    index: 'CD',
    operator: 'Cayley-Dickson Sign-Twist',
    symbol: 'γ(i, j)',
    classIri: 'division:CayleyDicksonSignTwist',
    space: 'Kernel',
    modulePath: 'kernel::division',
    identityId: 'op:lg_cd',
    proofId: 'proof:prf_lg_cd',
    invariantExpr: 'eᵢ · eⱼ = γ(i, j) e_{i ⊕ j}, γ(0, i) = 1, γ(i, i) = -1 (i > 0)',
    r8Status: 'decide (A₃ Octonions)',
    leanUniversalStatus: 'Unit Proved',
    universalScope: false,
  },
];

export interface SpecArtifact {
  id: string;
  phase: string;
  filename: string;
  language: string;
  summary: string;
  content: string;
}

export const SPEC_ARTIFACTS: SpecArtifact[] = [
  {
    id: 'rust-kernel',
    phase: 'Phase 1',
    filename: 'uor-log-suite/src/lib.rs',
    language: 'rust',
    summary: 'Hardened #![no_std] WittRing kernel with left-shift-only padic_ln/padic_exp, O(n) Hensel unit_dlog, parameterized gf_dlog, and 3 <= n <= 64 overflow safety.',
    content: `#![no_std]

pub mod gf256 {
    pub const POLY_RS_PRIMITIVE: u64 = 0x11D;
    pub const GEN_RS_PRIMITIVE: u64 = 0x02;
    pub const POLY_AES_IRREDUCIBLE: u64 = 0x11B;
    pub const GEN_AES_PRIMITIVE: u64 = 0x03;
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct WittRing {
    pub n: u32,
}

impl WittRing {
    #[inline]
    pub const fn new(n: u32) -> Option<Self> {
        if n >= 3 && n <= 64 { Some(Self { n }) } else { None }
    }

    #[inline]
    pub const fn mask(&self) -> u64 {
        u64::MAX >> (64 - self.n)
    }

    #[inline]
    pub fn padic_ln(&self, u: u64) -> Option<u64> {
        let m = self.mask();
        let u = u & m;
        if (u & 3) != 1 { return None; }
        let x = (u.wrapping_sub(1) & m) >> 2;
        let mut acc = 0u64;
        let mut x_pow = x;
        for k in 1u64..(self.n as u64) {
            let v2_k = k.trailing_zeros() as u64;
            let shift = (2 * k) - v2_k;
            if shift < self.n as u64 {
                let term = (x_pow.wrapping_mul(self.mod_inv_odd(k >> v2_k)) << shift) & m;
                acc = if (k & 1) == 1 { acc.wrapping_add(term) } else { acc.wrapping_sub(term) } & m;
            }
            x_pow = x_pow.wrapping_mul(x) & m;
            if x_pow == 0 { break; }
        }
        Some(acc)
    }

    #[inline]
    pub fn padic_exp(&self, y: u64) -> Option<u64> {
        let m = self.mask();
        let y = y & m;
        if (y & 3) != 0 { return None; }
        let z = y >> 2;
        let mut acc = 1u64;
        let mut z_pow = z;
        let mut inv_fact_odd = 1u64;
        for k in 1u64..(self.n as u64) {
            let v2_k = k.trailing_zeros();
            inv_fact_odd = inv_fact_odd.wrapping_mul(self.mod_inv_odd(k >> v2_k)) & m;
            let shift = k + (k.count_ones() as u64);
            if shift < self.n as u64 {
                acc = acc.wrapping_add((z_pow.wrapping_mul(inv_fact_odd) << shift) & m) & m;
            }
            z_pow = z_pow.wrapping_mul(z) & m;
            if z_pow == 0 { break; }
        }
        Some(acc)
    }
}`,
  },
  {
    id: 'owl-jsonld',
    phase: 'Phase 2',
    filename: 'spec/uor.logsuite.jsonld',
    language: 'json',
    summary: 'OWL 2 DL / JSON-LD 1.1 ontology extension defining the 8 classes, 15 functional properties, 9 op:Identity theorems, and 9 proof:Proof witnesses.',
    content: `{
  "@context": {
    "owl": "http://www.w3.org/2002/07/owl#",
    "rdfs": "http://www.w3.org/2000/01/rdf-schema#",
    "xsd": "http://www.w3.org/2001/XMLSchema#",
    "op": "https://uor.foundation/op/",
    "division": "https://uor.foundation/division/",
    "carry": "https://uor.foundation/carry/",
    "observable": "https://uor.foundation/observable/",
    "proof": "https://uor.foundation/proof/"
  },
  "@graph": [
    {
      "@id": "https://uor.foundation/extensions/logsuite",
      "@type": "owl:Ontology",
      "rdfs:label": "UOR Discrete Logarithmic Operator Suite (UOR-LogSuite)",
      "owl:versionInfo": "0.5.2-logsuite.1"
    },
    {
      "@id": "observable:ValuationObservable",
      "@type": "owl:Class",
      "rdfs:subClassOf": { "@id": "observable:MetricObservable" }
    },
    {
      "@id": "division:DoublingTier",
      "@type": "owl:Class",
      "rdfs:subClassOf": { "@id": "schema:Term" }
    },
    {
      "@id": "op:UnitLogMorphism",
      "@type": "owl:Class",
      "rdfs:subClassOf": { "@id": "op:UnaryOp" }
    },
    {
      "@id": "op:PadicLogMorphism",
      "@type": "owl:Class",
      "rdfs:subClassOf": { "@id": "op:UnaryOp" }
    },
    {
      "@id": "op:GaloisLogMorphism",
      "@type": "owl:Class",
      "rdfs:subClassOf": { "@id": "op:UnaryOp" }
    },
    {
      "@id": "carry:CarryValuation",
      "@type": "owl:Class",
      "rdfs:subClassOf": [{ "@id": "carry:CarryDepthObservable" }, { "@id": "op:BinaryOp" }]
    },
    {
      "@id": "observable:OrbitOrderObservable",
      "@type": "owl:Class",
      "rdfs:subClassOf": { "@id": "observable:StratumObservable" }
    }
  ]
}`,
  },
  {
    id: 'lean-universal',
    phase: 'Phase 3',
    filename: 'lean/UORLogSuite/BVDecideR8.lean',
    language: 'lean4',
    summary: 'SAT/LRAT bv_decide theorems (BitVec 8 & 64) paired with kernel decide certificates for op:lg_1..op:lg_8 and op:lg_cd plus universal Mathlib theorems.',
    content: `import Std.Tactic.BVDecide
import UORLogSuite.Defs

namespace UORLogSuite.R8

theorem bv64_carry_free_iff_xor_no_overflow (a b : BitVec 64) :
    (a &&& b = 0#64) ↔ (¬ BitVec.uaddOverflow a b ∧ a + b = a ^^^ b) := by
  bv_decide

theorem bv64_one_mod_four_mul_closed (u v : BitVec 64)
    (hu : u &&& 3#64 = 1#64) (hv : v &&& 3#64 = 1#64) :
    (u * v) &&& 3#64 = 1#64 := by
  bv_decide

theorem lg1_r8 : ∀ a b : BitVec 8, v2 (a * b) = min 8 (v2 a + v2 b) := by
  decide

theorem lg6_r8 :
    ∀ a b : BitVec 8,
      (carryLog a b = 0) ↔ (a.toNat + b.toNat < 256 ∧ a + b = a ^^^ b) := by
  decide

end UORLogSuite.R8`,
  },
  {
    id: 'emergent-crate',
    phase: 'Phase 4',
    filename: 'uor-log-emergent/src/lib.rs',
    language: 'rust',
    summary: 'Quotient-exact O(1) CompressedTraceVerifier, Kummer H1 fast-path pre-screener, and O(1) static admission nilpotency/period certifier.',
    content: `#[inline]
pub fn equiv_in_ring(a: &LogCoord, b: &LogCoord, ring: &WittRing) -> bool {
    if a.v >= ring.n || b.v >= ring.n {
        return a.v >= ring.n && b.v >= ring.n;
    }
    if a.v != b.v {
        return false;
    }
    let rem = ring.n - a.v;
    if rem == 1 {
        true
    } else if rem == 2 {
        a.s == b.s
    } else {
        let q_mask = (1u64 << (rem - 2)) - 1;
        a.s == b.s && (a.k & q_mask) == (b.k & q_mask)
    }
}`,
  },
];
