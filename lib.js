(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.FricLib = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  var G = 9.81;
  function fin(x) { return typeof x === 'number' && isFinite(x); }

  // 1. Block on a flat surface, pushed by a horizontal force F.
  function flat(m, muS, muK, F, g) {
    g = g || G;
    if (!(m > 0) || !fin(muS) || !fin(muK) || muS < 0 || muK < 0 || !fin(F)) {
      return { ok: false, reason: 'Mass must be positive and the coefficients and force must be numbers.' };
    }
    if (muK > muS) return { ok: false, reason: 'The kinetic coefficient cannot be larger than the static one.' };
    var N = m * g, fsMax = muS * N, fk = muK * N;
    if (Math.abs(F) <= fsMax) {
      return { ok: true, moves: false, N: N, fsMax: fsMax, fk: fk, friction: -F, net: 0, a: 0 };
    }
    var dir = F > 0 ? 1 : -1;
    var friction = -dir * fk, net = F + friction;
    return { ok: true, moves: true, N: N, fsMax: fsMax, fk: fk, friction: friction, net: net, a: net / m };
  }

  // 2. Block released on an inclined plane.
  function incline(thetaDeg, muS, muK, g) {
    g = g || G;
    if (!fin(thetaDeg) || thetaDeg <= 0 || thetaDeg > 90) return { ok: false, reason: 'The angle must be between 0 and 90 degrees.' };
    if (!fin(muS) || !fin(muK) || muS < 0 || muK < 0) return { ok: false, reason: 'The coefficients must be numbers, zero or more.' };
    if (muK > muS) return { ok: false, reason: 'The kinetic coefficient cannot be larger than the static one.' };
    var t = thetaDeg * Math.PI / 180, sn = Math.sin(t), cs = Math.cos(t);
    var crit = Math.atan(muS) * 180 / Math.PI;
    var slides = thetaDeg >= 90 ? true : Math.tan(t) > muS;
    var a = slides ? g * (sn - muK * cs) : 0;
    return {
      ok: true, slides: slides, critical: crit, sinT: sn, cosT: cs,
      gravityAlong: g * sn, frictionAlong: slides ? muK * g * cs : g * sn, a: a, g: g
    };
  }

  // 3. Atwood machine with the table block under friction: m1 on the table, m2 hanging.
  function atwood(m1, m2, muK, g) {
    g = g || G;
    if (!(m1 > 0) || !(m2 > 0) || !fin(muK) || muK < 0) return { ok: false, reason: 'Both masses must be positive and the coefficient a number.' };
    var fk = muK * m1 * g, drive = m2 * g;
    var moves = drive > fk;
    var a = moves ? (drive - fk) / (m1 + m2) : 0;
    var T = m2 * (g - a);
    return { ok: true, moves: moves, fk: fk, drive: drive, a: a, T: T, check1: T - fk, check2: m1 * a };
  }

  // 4. Least force, applied at an angle phi above the horizontal, that just starts the block moving.
  function leastPull(m, muS, phiDeg, g) {
    g = g || G;
    if (!(m > 0) || !fin(muS) || muS <= 0) return { ok: false, reason: 'Mass must be positive and the coefficient greater than zero.' };
    if (!fin(phiDeg) || phiDeg < 0 || phiDeg >= 90) return { ok: false, reason: 'The pull angle must be from 0 up to (not including) 90 degrees.' };
    var p = phiDeg * Math.PI / 180, cs = Math.cos(p), sn = Math.sin(p);
    var denom = cs + muS * sn;
    if (!(denom > 1e-12)) return { ok: false, reason: 'At this angle the pull lifts the block off the surface.' };
    var F = muS * m * g / denom;
    var best = Math.atan(muS) * 180 / Math.PI;
    return { ok: true, F: F, normal: m * g - F * sn, bestAngle: best, bestF: muS * m * g / Math.sqrt(1 + muS * muS) };
  }

  return { G: G, flat: flat, incline: incline, atwood: atwood, leastPull: leastPull };
});
