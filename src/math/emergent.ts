import { WittRing } from './wittRing';

// =============================================================================
// 1. O(1) Homomorphic ComputationTrace Verifier
// =============================================================================

export interface LogCoord {
  v: number;
  s: 0 | 1;
  k: bigint;
}

export type TraceStep =
  | { kind: 'mul'; label: string; rawValue: bigint; coord: LogCoord }
  | { kind: 'mulPow'; label: string; rawValue: bigint; coord: LogCoord; exp: bigint };

export function encodeLogCoord(ring: WittRing, x: bigint): LogCoord {
  const val = ring.reduce(x);
  if (val === 0n) {
    return { v: ring.n, s: 0, k: 0n };
  }
  const v = ring.v2(val);
  const oddPart = val >> BigInt(v);
  const dlog = ring.unitDlog(oddPart)!;
  return { v, s: dlog.s, k: dlog.k };
}

export function evalLogCoord(ring: WittRing, coord: LogCoord): bigint {
  if (coord.v >= ring.n) return 0n;
  return ring.reduce(ring.unitExp(coord.s, coord.k) << BigInt(coord.v));
}

export function mulLogCoord(ring: WittRing, a: LogCoord, b: LogCoord): LogCoord {
  const vSum = a.v + b.v;
  if (vSum >= ring.n) return { v: ring.n, s: 0, k: 0n };
  const kMask = (1n << BigInt(ring.n - 2)) - 1n;
  return {
    v: vSum,
    s: (a.s ^ b.s) as 0 | 1,
    k: (a.k + b.k) & kMask,
  };
}

export function powLogCoord(ring: WittRing, a: LogCoord, exp: bigint): LogCoord {
  if (exp === 0n) return { v: 0, s: 0, k: 0n };
  if (a.v >= ring.n) return { v: ring.n, s: 0, k: 0n };
  const vScaled = BigInt(a.v) * exp;
  if (vScaled >= BigInt(ring.n)) return { v: ring.n, s: 0, k: 0n };
  const kMask = (1n << BigInt(ring.n - 2)) - 1n;
  return {
    v: Number(vScaled),
    s: (a.s & Number(exp & 1n)) as 0 | 1,
    k: (a.k * exp) & kMask,
  };
}

/** Exact O(1) quotient-level equivalence check at remainder width r = n - v. */
export function equivLogCoord(ring: WittRing, a: LogCoord, b: LogCoord): boolean {
  if (a.v >= ring.n || b.v >= ring.n) {
    return a.v >= ring.n && b.v >= ring.n;
  }
  if (a.v !== b.v) return false;
  const rem = ring.n - a.v;
  if (rem === 1) return true;
  if (rem === 2) return a.s === b.s;
  const qMask = (1n << BigInt(rem - 2)) - 1n;
  return a.s === b.s && (a.k & qMask) === (b.k & qMask);
}

export function runCompressedTrace(ring: WittRing, steps: TraceStep[]): {
  accumulator: LogCoord;
  evaluated: bigint;
  exactProduct: bigint;
} {
  let acc: LogCoord = { v: 0, s: 0, k: 0n };
  let exactProduct = 1n;
  for (const step of steps) {
    const factor =
      step.kind === 'mul' ? step.coord : powLogCoord(ring, step.coord, step.exp);
    acc = mulLogCoord(ring, acc, factor);
    const stepVal =
      step.kind === 'mul'
        ? ring.reduce(step.rawValue)
        : ring.modPow(step.rawValue, step.exp);
    exactProduct = ring.reduce(exactProduct * stepVal);
  }
  return {
    accumulator: acc,
    evaluated: evalLogCoord(ring, acc),
    exactProduct,
  };
}

// =============================================================================
// 2. Kummer-Carry H^1 Cohomology Fast-Path Pre-Screener
// =============================================================================

export interface EdgeScreeningResult {
  decision: 'LinearF2Bypass' | 'RequiresFullCohomology';
  wittLevel: number;
  edgesScreened: number;
  nonlinearEdges: number;
  totalCarries: number;
  maxEdgeCarry: number;
  firstObstructionIndex: number | null;
  carryBitMask: bigint;
  overflowDetected: boolean;
  xorInvariant: bigint;
  edgeDetails: Array<{
    index: number;
    a: bigint;
    b: bigint;
    carries: number;
    modSum: bigint;
    xorSum: bigint;
    overflow: boolean;
  }>;
}

export function screenEdgePatch(
  ring: WittRing,
  edges: ReadonlyArray<{ a: bigint; b: bigint }>
): EdgeScreeningResult {
  const m = ring.mask();
  const modulus = ring.modulus();
  let totalCarries = 0;
  let maxEdgeCarry = 0;
  let nonlinearEdges = 0;
  let firstObstructionIndex: number | null = null;
  let carryBitMask = 0n;
  let overflowDetected = false;
  let xorInvariant = 0n;

  const edgeDetails = edges.map((edge, index) => {
    const a = edge.a & m;
    const b = edge.b & m;
    const carries = ring.carryLog(a, b);
    const exactSum = a + b;
    const modSum = exactSum & m;
    const xorSum = a ^ b;
    const overflow = exactSum >= modulus;
    xorInvariant ^= xorSum;

    if (carries > 0) {
      if (firstObstructionIndex === null) firstObstructionIndex = index;
      nonlinearEdges++;
      totalCarries += carries;
      if (carries > maxEdgeCarry) maxEdgeCarry = carries;
      if (overflow) overflowDetected = true;
      carryBitMask |= modSum ^ xorSum;
    }

    return { index, a, b, carries, modSum, xorSum, overflow };
  });

  return {
    decision: totalCarries === 0 ? 'LinearF2Bypass' : 'RequiresFullCohomology',
    wittLevel: ring.n,
    edgesScreened: edges.length,
    nonlinearEdges,
    totalCarries,
    maxEdgeCarry,
    firstObstructionIndex,
    carryBitMask,
    overflowDetected,
    xorInvariant,
    edgeDetails,
  };
}

// =============================================================================
// 3. Static Admission Termination & Cycle Certificates
// =============================================================================

export type OperatorDynamicsCert =
  | {
      kind: 'Nilpotent';
      multiplier: bigint;
      valuation: number;
      exactSteps: number;
      orbitPreview: bigint[];
    }
  | {
      kind: 'Periodic';
      multiplier: bigint;
      orderLog: number;
      exactPeriod: bigint;
      orbitPreview: bigint[];
    };

export function certifyMultiplier(ring: WittRing, c: bigint): OperatorDynamicsCert {
  const mult = ring.reduce(c);
  const v = ring.v2(mult);

  const previewLimit = 16;
  const orbitPreview: bigint[] = [1n];
  let cur = 1n;
  for (let step = 1; step <= previewLimit; step++) {
    cur = ring.reduce(cur * mult);
    orbitPreview.push(cur);
    if (v > 0 && cur === 0n) break;
    if (v === 0 && cur === 1n) break;
  }

  if (v === 0) {
    const orderLog = ring.orbitOrderLog(mult)!;
    return {
      kind: 'Periodic',
      multiplier: mult,
      orderLog,
      exactPeriod: 1n << BigInt(orderLog),
      orbitPreview,
    };
  }

  const exactSteps = Math.ceil(ring.n / v);
  return {
    kind: 'Nilpotent',
    multiplier: mult,
    valuation: v,
    exactSteps,
    orbitPreview,
  };
}
