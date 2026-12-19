/**
 * Exact, deterministic BigInt implementation of the UOR-LogSuite kernel over
 * R_n = Z/2^nZ (3 <= n <= 64), F_2^n, GF(2^n), and Cayley-Dickson A_n.
 * Zero IEEE-754 floating-point arithmetic.
 */

export const GF256 = {
  POLY_RS_PRIMITIVE: 0x11dn,
  GEN_RS_PRIMITIVE: 0x02n,
  POLY_AES_IRREDUCIBLE: 0x11bn,
  GEN_AES_PRIMITIVE: 0x03n,
} as const;

export interface UnitDlogResult {
  s: 0 | 1;
  k: bigint;
}

export interface ConformanceReport {
  wittLevel: number;
  elapsedMs: number;
  tool1PairsChecked: number;
  tool2PairsChecked: number;
  tool3UnitPairsChecked: number;
  tool4SubgroupPairsChecked: number;
  tool5GfPairsChecked: number;
  tool6CarryPairsChecked: number;
  tool7UnitsChecked: number;
  crossChecksPassed: number;
  cdChecksPassed: number;
  nonPrimitiveRejected: boolean;
  passed: boolean;
  failureMessage: string | null;
}

function popcountBigInt(x: bigint): number {
  let v = x;
  let count = 0;
  while (v > 0n) {
    count += Number(v & 1n);
    v >>= 1n;
  }
  return count;
}

function ctzBigInt(x: bigint): number {
  if (x === 0n) return 0;
  let v = x;
  let tz = 0;
  while ((v & 1n) === 0n) {
    v >>= 1n;
    tz++;
  }
  return tz;
}

function bitLengthBigInt(x: bigint): number {
  if (x === 0n) return 0;
  let v = x;
  let len = 0;
  while (v > 0n) {
    v >>= 1n;
    len++;
  }
  return len;
}

export class WittRing {
  public readonly n: number;
  private readonly _mask: bigint;
  private readonly _modulus: bigint;

  constructor(n: number) {
    if (!Number.isInteger(n) || n < 3 || n > 64) {
      throw new RangeError(`WittLevel n must be an integer in [3, 64], got ${n}`);
    }
    this.n = n;
    this._modulus = 1n << BigInt(n);
    this._mask = this._modulus - 1n;
  }

  public mask(): bigint {
    return this._mask;
  }

  public modulus(): bigint {
    return this._modulus;
  }

  public reduce(x: bigint): bigint {
    return x & this._mask;
  }

  /** Multiplicative inverse of odd `a` modulo 2^n via 6-step Newton-Raphson lifting. */
  public modInvOdd(a: bigint): bigint {
    const aOdd = a & this._mask;
    if ((aOdd & 1n) === 0n) {
      throw new Error(`modInvOdd requires odd input, got ${aOdd}`);
    }
    let x = 1n;
    for (let i = 0; i < 6; i++) {
      x = (x * ((2n - ((aOdd * x) & this._mask)) & this._mask)) & this._mask;
    }
    return x;
  }

  /** Modular exponentiation base^exp mod 2^n. */
  public modPow(base: bigint, exp: bigint): bigint {
    let b = base & this._mask;
    let e = exp;
    let res = 1n;
    while (e > 0n) {
      if ((e & 1n) === 1n) {
        res = (res * b) & this._mask;
      }
      b = (b * b) & this._mask;
      e >>= 1n;
    }
    return res;
  }

  /** Tool 1 (bridge::observable): 2-adic valuation v_2(x), returning n for x == 0 mod 2^n. */
  public v2(x: bigint): number {
    const v = x & this._mask;
    return v === 0n ? this.n : ctzBigInt(v);
  }

  /** Tool 2 (kernel::division): Floor log_2 / Cayley-Dickson doubling tier tau(x). */
  public doublingTier(x: bigint): number | null {
    const v = x & this._mask;
    return v === 0n ? null : bitLengthBigInt(v) - 1;
  }

  /** Tool 3 (kernel::op): True O(n) incremental Hensel lift R_n^x -> (s, k). */
  public unitDlog(u: bigint): UnitDlogResult | null {
    let curU = u & this._mask;
    if ((curU & 1n) === 0n) return null;

    const s: 0 | 1 = (curU & 3n) === 3n ? 1 : 0;
    if (s === 1) {
      curU = (this._modulus - curU) & this._mask;
    }

    let k = 0n;
    let cur = 1n;
    let pow5 = 5n & this._mask;
    for (let bit = 0; bit < this.n - 2; bit++) {
      const checkBit = 1n << BigInt(bit + 2);
      if (((cur ^ curU) & checkBit) !== 0n) {
        k |= 1n << BigInt(bit);
        cur = (cur * pow5) & this._mask;
      }
      pow5 = (pow5 * pow5) & this._mask;
    }
    return { s, k };
  }

  /** Exact inverse of unitDlog: (-1)^s * 5^k mod 2^n. */
  public unitExp(s: 0 | 1, k: bigint): bigint {
    const p = this.modPow(5n, k);
    return s === 1 ? (this._modulus - p) & this._mask : p;
  }

  /**
   * Tool 4 (kernel::op): Left-shift-only 2-adic analytic logarithm ln_2(1 + 4x) mod 2^n.
   * Factor u = 1 + 4x so every term has strictly positive left shift (2k - v_2(k)) >= k + 1.
   */
  public padicLn(u: bigint): bigint | null {
    const val = u & this._mask;
    if ((val & 3n) !== 1n) return null;

    const x = ((val - 1n) & this._mask) >> 2n;
    let acc = 0n;
    let xPow = x;

    for (let k = 1; k < this.n; k++) {
      const kBig = BigInt(k);
      const v2k = ctzBigInt(kBig);
      const shift = 2 * k - v2k;
      if (shift < this.n) {
        const kOdd = kBig >> BigInt(v2k);
        const term = ((xPow * this.modInvOdd(kOdd)) << BigInt(shift)) & this._mask;
        if ((k & 1) === 1) {
          acc = (acc + term) & this._mask;
        } else {
          acc = (acc - term + this._modulus) & this._mask;
        }
      }
      xPow = (xPow * x) & this._mask;
      if (xPow === 0n) break;
    }
    return acc;
  }

  /**
   * Exact inverse of padicLn: left-shift-only 2-adic exponential exp_2(4z) mod 2^n
   * via Legendre's identity 2k - v_2(k!) = k + popcount(k).
   */
  public padicExp(y: bigint): bigint | null {
    const val = y & this._mask;
    if ((val & 3n) !== 0n) return null;

    const z = val >> 2n;
    let acc = 1n;
    let zPow = z;
    let invFactOdd = 1n;

    for (let k = 1; k < this.n; k++) {
      const kBig = BigInt(k);
      const v2k = ctzBigInt(kBig);
      const kOdd = kBig >> BigInt(v2k);
      invFactOdd = (invFactOdd * this.modInvOdd(kOdd)) & this._mask;

      const shift = k + popcountBigInt(kBig);
      if (shift < this.n) {
        const term = ((zPow * invFactOdd) << BigInt(shift)) & this._mask;
        acc = (acc + term) & this._mask;
      }
      zPow = (zPow * z) & this._mask;
      if (zPow === 0n) break;
    }
    return acc;
  }

  /** Carryless multiplication in GF(2^n) modulo `poly`. */
  public gfMul(a: bigint, b: bigint, poly: bigint): bigint {
    let curA = a & this._mask;
    let curB = b & this._mask;
    const polyLow = poly & this._mask;
    const topBit = 1n << BigInt(this.n - 1);
    let acc = 0n;

    for (let i = 0; i < this.n; i++) {
      if ((curB & 1n) !== 0n) {
        acc ^= curA;
      }
      const carry = (curA & topBit) !== 0n;
      curA = (curA << 1n) & this._mask;
      if (carry) {
        curA ^= polyLow;
      }
      curB >>= 1n;
    }
    return acc;
  }

  /** Modular exponentiation in GF(2^n) modulo `poly`. */
  public gfPow(base: bigint, exp: bigint, poly: bigint): bigint {
    let b = base & this._mask;
    let e = exp;
    let res = 1n;
    while (e > 0n) {
      if ((e & 1n) === 1n) {
        res = this.gfMul(res, b, poly);
      }
      b = this.gfMul(b, b, poly);
      e >>= 1n;
    }
    return res;
  }

  /** Exponential map e -> generator^e in GF(2^n)^x modulo `poly`. */
  public gfExp(exp: bigint, poly: bigint, generator: bigint): bigint {
    return this.gfPow(generator, exp % this._mask, poly);
  }

  /** Tool 5 (kernel::op): Galois field discrete log x -> e where generator^e = x. */
  public gfDlog(x: bigint, poly: bigint, generator: bigint): bigint | null {
    const target = x & this._mask;
    const gen = generator & this._mask;
    if (target === 0n || gen <= 1n) return null;

    // Guard against huge scan at large Witt levels in interactive UI
    const limit = this.n <= 16 ? Number(this._mask) : 65536;
    let cur = 1n;
    for (let e = 0; e < limit; e++) {
      if (cur === target) return BigInt(e);
      cur = this.gfMul(cur, gen, poly);
      if (cur === 1n) return null;
    }
    return null;
  }

  /** Multiplicative order of `generator` in GF(2^n)^x (bounded for n <= 16). */
  public gfOrder(poly: bigint, generator: bigint): bigint | null {
    const gen = generator & this._mask;
    if (gen === 0n) return null;
    if (gen === 1n) return 1n;
    const limit = this.n <= 16 ? Number(this._mask) : 65536;
    let cur = gen;
    for (let e = 1; e <= limit; e++) {
      if (cur === 1n) return BigInt(e);
      cur = this.gfMul(cur, gen, poly);
    }
    return null;
  }

  public isPrimitiveGenerator(poly: bigint, generator: bigint): boolean {
    return this.gfOrder(poly, generator) === this._mask;
  }

  /** Tool 6 (kernel::carry): Kummer carry valuation kappa(a, b). */
  public carryLog(a: bigint, b: bigint): number {
    const aa = a & this._mask;
    const bb = b & this._mask;
    const exactSum = aa + bb; // BigInt never wraps
    return popcountBigInt(aa) + popcountBigInt(bb) - popcountBigInt(exactSum);
  }

  /** Tool 7 (bridge::observable): Binary log of multiplicative order omega_2(u). */
  public orbitOrderLog(u: bigint): number | null {
    const val = u & this._mask;
    if ((val & 1n) === 0n) return null;
    if (val === 1n) return 0;
    if (val === this._mask) return 1;
    const diff = (val * val - 1n + this._modulus) & this._mask;
    const v = this.v2(diff);
    return Math.max(0, this.n - v) + 1;
  }

  /** Companion kernel: Cayley-Dickson basis sign-twist gamma(i, j) in {-1, +1}. */
  public cayleyDicksonSign(i: bigint, j: bigint): -1 | 1 {
    return this.cayleyDicksonSignWithSignature(i, j, 0n);
  }

  /**
   * Generalized Cayley-Dickson sign-twist with signature bitmask `muMask`
   * (bit k = 1 sets mu_k = -1 split doubling; bit k = 0 uses standard mu_k = +1).
   */
  public cayleyDicksonSignWithSignature(i: bigint, j: bigint, muMask: bigint): -1 | 1 {
    let curI = i & this._mask;
    let curJ = j & this._mask;
    let sign: -1 | 1 = 1;
    for (let k = this.n - 1; k >= 0; k--) {
      const bit = 1n << BigInt(k);
      const mask = bit - 1n;
      const p = ((curI >> BigInt(k)) & 1n) !== 0n;
      const q = ((curJ >> BigInt(k)) & 1n) !== 0n;
      const ip = curI & mask;
      const jp = curJ & mask;
      const jpNonZero = jp !== 0n;
      let flip = p && q !== jpNonZero;
      if (p && q && ((muMask >> BigInt(k)) & 1n) === 1n) {
        flip = !flip;
      }
      if (flip) {
        sign = sign === 1 ? -1 : 1;
      }
      if (q) {
        curI = jp;
        curJ = ip;
      } else {
        curI = ip;
        curJ = jp;
      }
    }
    return sign;
  }

  /**
   * 2-adic fractional/scalar power u^alpha = exp_2(alpha * ln_2(u)) mod 2^n
   * for any u == 1 (mod 4) and scalar alpha in R_n.
   */
  public padicFracPow(u: bigint, alpha: bigint): bigint | null {
    const lnU = this.padicLn(u);
    if (lnU === null) return null;
    const scaled = (lnU * (alpha & this._mask)) & this._mask;
    return this.padicExp(scaled);
  }
}

/**
 * Exhaustive R_8 = Z/256Z and GF(2^8) conformance verifier matching Phase 1.
 */
export function verifyR8Exhaustive(): ConformanceReport {
  const start = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const r = new WittRing(8);
  const m = r.mask();
  const modulus = 256;

  const fail = (msg: string): ConformanceReport => ({
    wittLevel: 8,
    elapsedMs: Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - start),
    tool1PairsChecked: 0,
    tool2PairsChecked: 0,
    tool3UnitPairsChecked: 0,
    tool4SubgroupPairsChecked: 0,
    tool5GfPairsChecked: 0,
    tool6CarryPairsChecked: 0,
    tool7UnitsChecked: 0,
    crossChecksPassed: 0,
    cdChecksPassed: 0,
    nonPrimitiveRejected: false,
    passed: false,
    failureMessage: msg,
  });

  // Tool 1: v2(a*b mod 256) == min(8, v2(a) + v2(b))
  let tool1Pairs = 0;
  for (let a = 0; a < modulus; a++) {
    const ba = BigInt(a);
    const va = r.v2(ba);
    for (let b = 0; b < modulus; b++) {
      const bb = BigInt(b);
      const got = r.v2((ba * bb) & m);
      const exp = Math.min(8, va + r.v2(bb));
      if (got !== exp) return fail(`Tool 1 failed at (${a}, ${b}): got ${got}, expected ${exp}`);
      tool1Pairs++;
    }
  }

  // Tool 2: doublingTier bounds and XOR ultrametric
  if (r.doublingTier(0n) !== null) return fail('Tool 2 failed: doublingTier(0) must be null');
  const tiers = new Int32Array(modulus);
  for (let x = 1; x < modulus; x++) {
    const t = r.doublingTier(BigInt(x));
    if (t === null || 1 << t > x || x >= 1 << (t + 1)) {
      return fail(`Tool 2 bounds failed at x=${x}`);
    }
    tiers[x] = t;
  }
  let tool2Pairs = 0;
  for (let i = 1; i < modulus; i++) {
    for (let j = 1; j < modulus; j++) {
      if (i !== j && tiers[i ^ j] > Math.max(tiers[i], tiers[j])) {
        return fail(`Tool 2 ultrametric failed at (${i}, ${j})`);
      }
      tool2Pairs++;
    }
  }

  // Tool 3: unitDlog isomorphism + (v2, s, k) reconstruction
  const dlogS = new Uint8Array(modulus);
  const dlogK = new Int32Array(modulus);
  for (let even = 0; even < modulus; even += 2) {
    if (r.unitDlog(BigInt(even)) !== null) return fail(`Tool 3 domain failed at even=${even}`);
  }
  for (let u = 1; u < modulus; u += 2) {
    const res = r.unitDlog(BigInt(u));
    if (!res || r.unitExp(res.s, res.k) !== BigInt(u)) {
      return fail(`Tool 3 roundtrip failed at u=${u}`);
    }
    dlogS[u] = res.s;
    dlogK[u] = Number(res.k);
  }
  let tool3Pairs = 0;
  for (let u = 1; u < modulus; u += 2) {
    for (let v = 1; v < modulus; v += 2) {
      const prod = (u * v) & 255;
      if (dlogS[prod] !== (dlogS[u] ^ dlogS[v]) || dlogK[prod] !== ((dlogK[u] + dlogK[v]) & 63)) {
        return fail(`Tool 3 homomorphism failed at (${u}, ${v})`);
      }
      tool3Pairs++;
    }
  }
  for (let x = 1; x < modulus; x++) {
    const v = r.v2(BigInt(x));
    const oddPart = x >> v;
    const recon = (Number(r.unitExp(dlogS[oddPart] as 0 | 1, BigInt(dlogK[oddPart]))) << v) & 255;
    if (recon !== x) return fail(`Tool 3 coordinate reconstruction failed at x=${x}`);
  }

  // Tool 4: padicLn / padicExp bijection & homomorphism
  const lnMap = new Int32Array(modulus);
  const expMap = new Int32Array(modulus);
  for (let x = 0; x < modulus; x++) {
    if ((x & 3) !== 1 && r.padicLn(BigInt(x)) !== null) return fail(`Tool 4 ln domain failed at ${x}`);
    if ((x & 3) !== 0 && r.padicExp(BigInt(x)) !== null) return fail(`Tool 4 exp domain failed at ${x}`);
  }
  for (let u = 1; u < modulus; u += 4) {
    const lu = r.padicLn(BigInt(u));
    if (lu === null || r.padicExp(lu) !== BigInt(u)) return fail(`Tool 4 exp(ln(${u})) failed`);
    lnMap[u] = Number(lu);
  }
  for (let y = 0; y < modulus; y += 4) {
    const ey = r.padicExp(BigInt(y));
    if (ey === null || r.padicLn(ey) !== BigInt(y)) return fail(`Tool 4 ln(exp(${y})) failed`);
    expMap[y] = Number(ey);
  }
  let tool4Pairs = 0;
  for (let u = 1; u < modulus; u += 4) {
    for (let v = 1; v < modulus; v += 4) {
      if (lnMap[(u * v) & 255] !== ((lnMap[u] + lnMap[v]) & 255)) {
        return fail(`Tool 4 ln homomorphism failed at (${u}, ${v})`);
      }
      tool4Pairs++;
    }
  }
  for (let y = 0; y < modulus; y += 4) {
    for (let z = 0; z < modulus; z += 4) {
      if (expMap[(y + z) & 255] !== ((expMap[y] * expMap[z]) & 255)) {
        return fail(`Tool 4 exp homomorphism failed at (${y}, ${z})`);
      }
      tool4Pairs++;
    }
  }

  // Tool 5: GF(2^8) (0x11D, 0x02) and (0x11B, 0x03) + non-primitivity check on (0x11B, 0x02)
  const nonPrimitiveRejected =
    !r.isPrimitiveGenerator(GF256.POLY_AES_IRREDUCIBLE, 0x02n) &&
    r.gfOrder(GF256.POLY_AES_IRREDUCIBLE, 0x02n) === 51n;
  if (!nonPrimitiveRejected) return fail('Tool 5 failed to detect non-primitive 0x02 on 0x11B');

  let tool5Pairs = 0;
  const gfConfigs = [
    [GF256.POLY_RS_PRIMITIVE, GF256.GEN_RS_PRIMITIVE],
    [GF256.POLY_AES_IRREDUCIBLE, GF256.GEN_AES_PRIMITIVE],
  ] as const;

  for (const [poly, gen] of gfConfigs) {
    if (!r.isPrimitiveGenerator(poly, gen)) return fail(`Tool 5 generator not primitive for ${poly}`);
    if (r.gfDlog(0n, poly, gen) !== null) return fail('Tool 5 gfDlog(0) must be null');
    const dlogs = new Int32Array(modulus);
    for (let x = 1; x < modulus; x++) {
      const e = r.gfDlog(BigInt(x), poly, gen);
      if (e === null || r.gfExp(e, poly, gen) !== BigInt(x)) {
        return fail(`Tool 5 gfDlog roundtrip failed at x=${x}`);
      }
      dlogs[x] = Number(e);
    }
    for (let a = 1; a < modulus; a++) {
      for (let b = 1; b < modulus; b++) {
        const prod = Number(r.gfMul(BigInt(a), BigInt(b), poly));
        if (dlogs[prod] !== (dlogs[a] + dlogs[b]) % 255) {
          return fail(`Tool 5 homomorphism failed at (${a}, ${b})`);
        }
        tool5Pairs++;
      }
    }
  }

  // Tool 6: Kummer carry valuation
  let tool6Pairs = 0;
  for (let a = 0; a < modulus; a++) {
    for (let b = 0; b < modulus; b++) {
      const got = r.carryLog(BigInt(a), BigInt(b));
      let carry = 0;
      let expected = 0;
      for (let bit = 0; bit < 8; bit++) {
        const s = ((a >> bit) & 1) + ((b >> bit) & 1) + carry;
        carry = s >= 2 ? 1 : 0;
        expected += carry;
      }
      if (got !== expected) return fail(`Tool 6 mismatch at (${a}, ${b})`);
      const linearNoOverflow = a + b < 256 && ((a + b) & 255) === (a ^ b);
      if ((got === 0) !== linearNoOverflow) return fail(`Tool 6 zero-carry invariant failed at (${a}, ${b})`);
      tool6Pairs++;
    }
  }

  // Tool 7 & cross-operator coherence
  let tool7Units = 0;
  let crossChecks = 0;
  const ln5 = lnMap[5];
  for (let u = 1; u < modulus; u += 2) {
    const w = r.orbitOrderLog(BigInt(u));
    if (w === null) return fail(`Tool 7 returned null for odd unit ${u}`);
    if (r.modPow(BigInt(u), 1n << BigInt(w)) !== 1n) return fail(`Tool 7 period failed at u=${u}`);
    if (w >= 1 && r.modPow(BigInt(u), 1n << BigInt(w - 1)) === 1n) {
      return fail(`Tool 7 minimality failed at u=${u}`);
    }
    tool7Units++;

    const ordS = dlogS[u];
    const k = dlogK[u];
    const ordK = k === 0 ? 0 : r.n - 2 - ctzBigInt(BigInt(k));
    if (w !== Math.max(ordS, ordK)) return fail(`Cross-check Tools 1/3/7 failed at u=${u}`);
    crossChecks++;

    if ((u & 3) === 1) {
      if (lnMap[u] !== ((k * ln5) & 255)) return fail(`Cross-check Tools 3/4 failed at u=${u}`);
      crossChecks++;
    }
  }

  // Cayley-Dickson A_3 octonion checks
  const cd3 = new WittRing(3);
  let cdChecks = 0;
  for (let i = 0; i < 8; i++) {
    const bi = BigInt(i);
    if (cd3.cayleyDicksonSign(0n, bi) !== 1 || cd3.cayleyDicksonSign(bi, 0n) !== 1) {
      return fail(`CD A_3 unit failed at i=${i}`);
    }
    cdChecks++;
    const expSq = i === 0 ? 1 : -1;
    if (cd3.cayleyDicksonSign(bi, bi) !== expSq) return fail(`CD A_3 square failed at i=${i}`);
    cdChecks++;
    for (let j = 1; j < 8; j++) {
      if (i >= 1 && i !== j) {
        if (cd3.cayleyDicksonSign(bi, BigInt(j)) !== -cd3.cayleyDicksonSign(BigInt(j), bi)) {
          return fail(`CD A_3 anti-commutativity failed at (${i}, ${j})`);
        }
        cdChecks++;
      }
    }
  }

  return {
    wittLevel: 8,
    elapsedMs: Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - start),
    tool1PairsChecked: tool1Pairs,
    tool2PairsChecked: tool2Pairs,
    tool3UnitPairsChecked: tool3Pairs,
    tool4SubgroupPairsChecked: tool4Pairs,
    tool5GfPairsChecked: tool5Pairs,
    tool6CarryPairsChecked: tool6Pairs,
    tool7UnitsChecked: tool7Units,
    crossChecksPassed: crossChecks,
    cdChecksPassed: cdChecks,
    nonPrimitiveRejected,
    passed: true,
    failureMessage: null,
  };
}
