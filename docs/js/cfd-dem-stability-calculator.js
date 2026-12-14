/**
 * CFD-DEM Explicit Coupling Stability Calculator
 *
 * Time-step limits of an explicit fluid-particle momentum exchange in
 * unresolved CFD-DEM, following Blais et al. (2016), J. Comput. Phys. 318,
 * 201-221, Section 3, and a re-derivation of those limits.
 *
 * With w = |u - v| the interstitial slip velocity and the drag on one particle
 * F_d = (pi/8) C_d d^2 rho_f |w| w, a forward-Euler (explicit) update of the
 * slip gives an amplification factor G = 1 - K dt, where
 *   particle side: K_p = (3/4) C_d rho_f |w| / (rho_p d)   (fluid frozen)
 *   fluid side:    K_f = (3/4) (phi/eps) C_d |w| / d       (particles frozen)
 *
 *   Paper, Eq. 15:  dt_fp = 1 / K_p
 *   Paper, Eq. 16:  dt_pf = 1 / K_f
 *   Paper, Eq. 17:  dt_c  = min(dt_fp, dt_pf)
 *   Re-derived:     dt_crit = 2 / (s (K_p + K_f))
 * where s = dln F_d / dln w = 1 + dln F / dln Re accounts for the
 * non-linearity of the drag (s = 1 in Stokes flow, 2 in Newton's regime).
 *
 * In the normalized-force convention of drag-models.js (F = F_tot/(3 pi mu d U),
 * Re = rho_f eps w d / mu):
 *   K_p = 18 mu eps^2 F / (rho_p d^2),  K_f = 18 mu phi eps F / (rho_f d^2),
 *   C_d,eff = 24 eps^3 F / Re.
 *
 * Dependencies: physics-utils.js, drag-models.js, plot-utils.js, Plotly
 */
(function () {
  "use strict";

  const { validatePositive } = window.PhysicsUtils;
  const { computeHinderedForce } = window.DragModels;
  const { linspace, createLayout, createLineTrace, renderPlot } = window.PlotUtils;

  const CONFIG = {
    epsMin: 0.36,
    epsMax: 0.999,
    plotSteps: 120,
    logStep: 1e-4, // step in ln(Re) for the finite-difference slope s
  };

  // ============================================================================
  // Physics
  // ============================================================================

  /**
   * Compute all coupling time-step limits for one state.
   * @param {Object} p - {d, rhoP, rhoF, mu, eps, w, model}
   * @returns {Object} Limits and intermediate quantities
   */
  function computeLimits(p) {
    const { d, rhoP, rhoF, mu, eps, w, model } = p;
    const phi = 1.0 - eps;
    const Re = (rhoF * eps * w * d) / mu;
    const F = (r) => computeHinderedForce(r, eps, model);

    const F0 = F(Re);
    const h = CONFIG.logStep;
    const s =
      1.0 +
      (Math.log(F(Re * Math.exp(h))) - Math.log(F(Re * Math.exp(-h)))) / (2.0 * h);

    const Kp = (18.0 * mu * eps * eps * F0) / (rhoP * d * d);
    const Kf = (18.0 * mu * phi * eps * F0) / (rhoF * d * d);

    const dtFp = 1.0 / Kp;
    const dtPf = phi > 0 ? 1.0 / Kf : Infinity;

    return {
      Re,
      s,
      Cd: (24.0 * eps * eps * eps * F0) / Re,
      tauP: (rhoP * d * d) / (18.0 * mu),
      dtFp,
      dtPf,
      dtPaper: Math.min(dtFp, dtPf),
      dtCrit: 2.0 / (s * (Kp + Kf)),
      dtMonotone: 1.0 / (s * (Kp + Kf)),
    };
  }

  // ============================================================================
  // DOM
  // ============================================================================

  function getElements() {
    const container = document.getElementById("cfddem-tool");
    if (!container) return null;
    const $ = (id) => document.getElementById(id);
    return {
      inputs: {
        d: $("cs-diameter"),
        rhoP: $("cs-rho-p"),
        rhoF: $("cs-rho-f"),
        mu: $("cs-mu"),
        eps: $("cs-eps"),
        w: $("cs-slip"),
        dt: $("cs-dt"),
        umax: $("cs-umax"),
        dx: $("cs-dx"),
        model: $("cs-model"),
      },
      outputs: {
        dtFp: $("cs-dtfp"),
        dtPf: $("cs-dtpf"),
        dtPaper: $("cs-dtpaper"),
        dtCrit: $("cs-dtcrit"),
        dtCfl: $("cs-dtcfl"),
        re: $("cs-re"),
        s: $("cs-s"),
        cd: $("cs-cd"),
        status: $("cs-status"),
      },
      plot: $("cs-plot"),
    };
  }

  const fmt = (v) => (Number.isFinite(v) ? v.toExponential(3) : "–");
  const fmtShort = (v) =>
    Number.isFinite(v) ? v.toLocaleString(undefined, { maximumSignificantDigits: 3 }) : "–";

  function showInvalid(el) {
    Object.values(el.outputs).forEach((o) => {
      if (o) o.textContent = "–";
    });
    el.outputs.status.textContent = "invalid input";
    el.outputs.status.className = "calc-value";
  }

  /**
   * Classify the user's time step.
   * @returns {{text: string, cls: string}}
   */
  function classify(dt, lim) {
    if (dt <= lim.dtMonotone) return { text: "stable", cls: "cs-ok" };
    if (dt <= lim.dtCrit) return { text: "stable, oscillating", cls: "cs-warn" };
    return { text: "unstable", cls: "cs-bad" };
  }

  // ============================================================================
  // Plot
  // ============================================================================

  function plotLimits(el, p, dt) {
    if (!el.plot) return;
    const epsilons = linspace(CONFIG.epsMin, CONFIG.epsMax, CONFIG.plotSteps);
    const rows = epsilons.map((eps) => computeLimits({ ...p, eps }));

    const series = [
      { key: "dtFp", name: "Δt<sub>fp</sub> (Eq. 15)" },
      { key: "dtPf", name: "Δt<sub>pf</sub> (Eq. 16)" },
      { key: "dtPaper", name: "min, Eq. 17" },
      { key: "dtCrit", name: "Δt<sub>crit</sub> re-derived" },
    ];
    const traces = series.map((ser, idx) =>
      createLineTrace({
        x: epsilons,
        y: rows.map((r) => r[ser.key]),
        name: ser.name,
        colorIndex: idx,
        hoverTemplate: `ε = %{x:.3f}<br>Δt = %{y:.3e} s<extra></extra>`,
      })
    );
    traces.push(
      createLineTrace({
        x: [CONFIG.epsMin, CONFIG.epsMax],
        y: [dt, dt],
        name: "your Δt",
        color: "#666666",
        dash: "dash",
        width: 2,
      })
    );

    const layout = createLayout({
      xTitle: "Void fraction ε [-]",
      yTitle: "Time step [s]",
      logY: true,
    });
    renderPlot(el.plot, traces, layout);
  }

  // ============================================================================
  // Update
  // ============================================================================

  function update() {
    const el = getElements();
    if (!el) return;

    const val = (k) => parseFloat(el.inputs[k].value);
    const p = {
      d: val("d"),
      rhoP: val("rhoP"),
      rhoF: val("rhoF"),
      mu: val("mu"),
      eps: val("eps"),
      w: val("w"),
      model: el.inputs.model.value,
    };
    const dt = val("dt");

    if (!validatePositive([p.d, p.rhoP, p.rhoF, p.mu, p.eps, p.w, dt]) || p.eps > 1) {
      showInvalid(el);
      return;
    }

    const lim = computeLimits(p);
    const o = el.outputs;
    o.dtFp.textContent = fmt(lim.dtFp);
    o.dtPf.textContent = fmt(lim.dtPf);
    o.dtPaper.textContent = fmt(lim.dtPaper);
    o.dtCrit.textContent = fmt(lim.dtCrit);
    o.re.textContent = fmt(lim.Re);
    o.s.textContent = fmtShort(lim.s);
    o.cd.textContent = fmt(lim.Cd);

    const umax = val("umax");
    const dx = val("dx");
    o.dtCfl.textContent = validatePositive([umax, dx]) ? fmt(dx / umax) : "–";

    const status = classify(dt, lim);
    o.status.textContent = status.text;
    o.status.className = `calc-value ${status.cls}`;

    plotLimits(el, p, dt);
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
  window.CfdDemStability = { computeLimits };

  document.addEventListener("DOMContentLoaded", init);
})();
