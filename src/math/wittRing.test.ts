import test from 'node:test';
import assert from 'node:assert/strict';
import { GF256, WittRing, verifyR8Exhaustive } from './wittRing';
import {
  certifyMultiplier,
  encodeLogCoord,
  equivLogCoord,
  evalLogCoord,
  runCompressedTrace,
  screenEdgePatch,
} from './emergent';

test('exhaustive R_8 and GF(2^8) conformance suite passes all 7 tools', () => {
  const report = verifyR8Exhaustive();
  assert.equal(report.passed, true, report.failureMessage ?? 'failed');
  assert.equal(report.tool1PairsChecked, 256 * 256);
  assert.equal(report.tool2PairsChecked, 255 * 255);
  assert.equal(report.tool3UnitPairsChecked, 128 * 128);
  assert.equal(report.tool4SubgroupPairsChecked, 2 * 64 * 64);
  assert.equal(report.tool5GfPairsChecked, 2 * 255 * 255);
  assert.equal(report.tool6CarryPairsChecked, 256 * 256);
  assert.equal(report.tool7UnitsChecked, 128);
  assert.equal(report.crossChecksPassed, 128 + 64);
  assert.equal(report.nonPrimitiveRejected, true);
});

test('multi-Witt-level n=3..9 and n=16,32,64 invariants hold without overflow', () => {
  assert.throws(() => new WittRing(2));
  assert.throws(() => new WittRing(65));

  for (const n of [3, 4, 5, 6, 7, 9]) {
    const r = new WittRing(n);
    const mod = 1n << BigInt(n);
    for (let u = 1n; u < mod; u += 4n) {
      const ln = r.padicLn(u);
      assert.notEqual(ln, null);
      assert.equal(r.padicExp(ln!), u, `padicExp(padicLn(${u})) failed at n=${n}`);
    }
    for (let u = 1n; u < mod; u += 2n) {
      const d = r.unitDlog(u);
      assert.notEqual(d, null);
      assert.equal(r.unitExp(d!.s, d!.k), u);
      const w = r.orbitOrderLog(u)!;
      assert.equal(r.modPow(u, 1n << BigInt(w)), 1n);
    }
  }

  for (const n of [16, 32, 64]) {
    const r = new WittRing(n);
    const m = r.mask();
    const u = 0x5a5a5a5a5a5a5a5dn & m;
    const v = 0x123456789abcdef1n & m;
    const lnU = r.padicLn(u)!;
    const lnV = r.padicLn(v)!;
    assert.equal(r.padicExp(lnU), u);
    assert.equal(r.padicExp(lnV), v);
    assert.equal(r.padicLn(r.reduce(u * v)), r.reduce(lnU + lnV));
    assert.equal(r.carryLog(m, 1n), n);
    assert.equal(r.carryLog(m, 0n), 0);
    assert.equal(r.orbitOrderLog(1n), 0);
    assert.equal(r.orbitOrderLog(m), 1);
  }
});

test('GF(2^8) distinguishes primitive 0x11D/0x02 and 0x11B/0x03 from order-51 0x11B/0x02', () => {
  const r8 = new WittRing(8);
  assert.equal(r8.isPrimitiveGenerator(GF256.POLY_RS_PRIMITIVE, GF256.GEN_RS_PRIMITIVE), true);
  assert.equal(r8.isPrimitiveGenerator(GF256.POLY_AES_IRREDUCIBLE, GF256.GEN_AES_PRIMITIVE), true);
  assert.equal(r8.gfOrder(GF256.POLY_AES_IRREDUCIBLE, 0x02n), 51n);
  assert.equal(r8.isPrimitiveGenerator(GF256.POLY_AES_IRREDUCIBLE, 0x02n), false);
});

test('Phase 4 compressed trace verifier is quotient-exact across R_8', () => {
  const r8 = new WittRing(8);
  for (let a = 0n; a < 256n; a += 5n) {
    for (let b = 0n; b < 256n; b += 7n) {
      const ca = encodeLogCoord(r8, a);
      const cb = encodeLogCoord(r8, b);
      const { accumulator, evaluated, exactProduct } = runCompressedTrace(r8, [
        { kind: 'mul', label: 'a', rawValue: a, coord: ca },
        { kind: 'mulPow', label: 'b^3', rawValue: b, coord: cb, exp: 3n },
      ]);
      assert.equal(evaluated, exactProduct);
      const target = encodeLogCoord(r8, exactProduct);
      assert.equal(equivLogCoord(r8, accumulator, target), true);
      assert.equal(evalLogCoord(r8, accumulator), exactProduct);
    }
  }
});

test('Phase 4 Kummer pre-screener catches (128, 128) overflow wrap-around', () => {
  const r8 = new WittRing(8);
  const clean = screenEdgePatch(r8, [
    { a: 0b10100001n, b: 0b01010010n },
    { a: 0b11000000n, b: 0b00111111n },
  ]);
  assert.equal(clean.decision, 'LinearF2Bypass');
  assert.equal(clean.totalCarries, 0);

  const trap = screenEdgePatch(r8, [
    { a: 16n, b: 32n },
    { a: 128n, b: 128n },
  ]);
  assert.equal(trap.decision, 'RequiresFullCohomology');
  assert.equal(trap.overflowDetected, true);
  assert.equal(trap.firstObstructionIndex, 1);
  assert.equal(trap.totalCarries, 1);
});

test('Phase 4 static admission certifier predicts nilpotency and periodic cycles at n=8 and n=64', () => {
  const r8 = new WittRing(8);
  for (let c = 0n; c < 256n; c++) {
    const cert = certifyMultiplier(r8, c);
    if (cert.kind === 'Nilpotent') {
      assert.equal(r8.modPow(c, BigInt(cert.exactSteps)), 0n);
      if (cert.exactSteps >= 2) {
        assert.notEqual(r8.modPow(c, BigInt(cert.exactSteps - 1)), 0n);
      }
    } else {
      assert.equal(r8.modPow(c, cert.exactPeriod), 1n);
      if (cert.orderLog >= 1) {
        assert.notEqual(r8.modPow(c, 1n << BigInt(cert.orderLog - 1)), 1n);
      }
    }
  }

  const r64 = new WittRing(64);
  const c5 = certifyMultiplier(r64, 5n);
  assert.equal(c5.kind, 'Periodic');
  if (c5.kind === 'Periodic') {
    assert.equal(c5.orderLog, 62);
    assert.equal(c5.exactPeriod, 1n << 62n);
  }
  const c12 = certifyMultiplier(r64, 12n);
  assert.equal(c12.kind, 'Nilpotent');
  if (c12.kind === 'Nilpotent') {
    assert.equal(c12.valuation, 2);
    assert.equal(c12.exactSteps, 32);
  }
});

test('Speculative 2-adic fractional powers and generalized CD split signatures satisfy algebraic laws', () => {
  const r8 = new WittRing(8);
  // u^(a + b) == u^a * u^b mod 2^8 for u == 1 (mod 4)
  for (const u of [5n, 13n, 21n, 101n]) {
    for (const a of [1n, 3n, 7n, 19n]) {
      for (const b of [2n, 5n, 11n]) {
        const ua = r8.padicFracPow(u, a)!;
        const ub = r8.padicFracPow(u, b)!;
        const uab = r8.padicFracPow(u, a + b)!;
        assert.equal(uab, r8.reduce(ua * ub));
        assert.equal(ua, r8.modPow(u, a));
      }
    }
  }

  // Split-quaternion signature (n=2 -> muMask=0b11 on R_3 restricted to low 2 bits):
  // e_1^2 = +1 or -1 depending on mu_0, while e_0 remains identity.
  const r3 = new WittRing(3);
  for (let i = 0n; i < 8n; i++) {
    assert.equal(r3.cayleyDicksonSignWithSignature(0n, i, 0b111n), 1);
    assert.equal(r3.cayleyDicksonSignWithSignature(i, 0n, 0b111n), 1);
  }
  // With mu_0 = 1 (split complex): e_1 * e_1 = +1
  assert.equal(r3.cayleyDicksonSignWithSignature(1n, 1n, 0b001n), 1);
});
