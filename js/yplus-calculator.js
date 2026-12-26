/**
 * First-cell height for a target y+
 *
 *   Re    = rho U L / mu
 *   C_f   = (2 log10 Re - 0.65)^-2.3     flat plate, Schlichting (Re < 1e9)
 *         = 0.079 Re^-0.25               smooth pipe, Blasius, Fanning (Re < 1e5)
 *   tau_w = 0.5 C_f rho U^2,  u_tau = sqrt(tau_w / rho)
 *   y     = y+ mu / (rho u_tau)
 *   delta = 0.37 L Re^-0.2               turbulent flat-plate boundary layer
 *
 * Dependencies: physics-utils.js
 */
(function () {
  "use strict";

  const { validatePositive } = window.PhysicsUtils;

  const GEOMETRIES = {
    plate: {
      cf: (Re) => Math.pow(2.0 * Math.log10(Re) - 0.65, -2.3),
      maxRe: 1e9,
      delta: (L, Re) => 0.37 * L * Math.pow(Re, -0.2),
    },
    pipe: {
      cf: (Re) => 0.079 * Math.pow(Re, -0.25),
      maxRe: 1e5,
      delta: (L) => L / 2.0, // the boundary layer fills the pipe radius
    },
  };

  /**
   * Compute the wall quantities and the first-cell wall distance.
   * @param {Object} p - {U, L, rho, mu, yplus, geometry}
   * @returns {Object} Re, Cf, tauW, uTau, y, delta, inRange
   */
  function computeYplus(p) {
    const g = GEOMETRIES[p.geometry] || GEOMETRIES.plate;
    const Re = (p.rho * p.U * p.L) / p.mu;
    const Cf = g.cf(Re);
    const tauW = 0.5 * Cf * p.rho * p.U * p.U;
    const uTau = Math.sqrt(tauW / p.rho);
    return {
      Re,
      Cf,
      tauW,
      uTau,
      y: (p.yplus * p.mu) / (p.rho * uTau),
      delta: g.delta(p.L, Re),
      inRange: Re <= g.maxRe && Re > 2300,
    };
  }

  function getElements() {
    if (!document.getElementById("yplus-tool")) return null;
    const $ = (id) => document.getElementById(id);
    return {
      inputs: {
        U: $("yp-velocity"),
        L: $("yp-length"),
        rho: $("yp-rho"),
        mu: $("yp-mu"),
        yplus: $("yp-yplus"),
        geometry: $("yp-geometry"),
      },
      outputs: {
        re: $("yp-re"),
        cf: $("yp-cf"),
        utau: $("yp-utau"),
        y: $("yp-y"),
        y2: $("yp-y2"),
        delta: $("yp-delta"),
        note: $("yp-note"),
      },
    };
  }

  const fmt = (v) => (Number.isFinite(v) ? v.toExponential(2) : "–");

  function update() {
    const el = getElements();
    if (!el) return;
    const val = (k) => parseFloat(el.inputs[k].value);
    const p = {
      U: val("U"),
      L: val("L"),
      rho: val("rho"),
      mu: val("mu"),
      yplus: val("yplus"),
      geometry: el.inputs.geometry.value,
    };

    if (!validatePositive([p.U, p.L, p.rho, p.mu, p.yplus])) {
      Object.values(el.outputs).forEach((o) => o && (o.textContent = "–"));
      el.outputs.y.textContent = "invalid input";
      return;
    }

    const r = computeYplus(p);
    const o = el.outputs;
    o.re.textContent = fmt(r.Re);
    o.cf.textContent = fmt(r.Cf);
    o.utau.textContent = fmt(r.uTau);
    o.y.textContent = fmt(r.y);
    o.y2.textContent = fmt(2.0 * r.y);
    o.delta.textContent = fmt(r.delta);
    o.note.textContent = r.inRange
      ? ""
      : "Warning: Re is outside the validity range of the skin-friction correlation " +
        (p.geometry === "pipe" ? "(2300 < Re < 1e5)." : "(turbulent, Re < 1e9).");
  }

  function init() {
    const el = getElements();
    if (!el) return;
    Object.values(el.inputs).forEach((input) => {
      input?.addEventListener("input", update);
      input?.addEventListener("change", update);
    });
    update();
  }

  // Exposed for testing
  window.YplusCalculator = { computeYplus };

  document.addEventListener("DOMContentLoaded", init);
})();
