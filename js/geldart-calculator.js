/**
 * Geldart Powder Classification
 *
 * Classifies a powder fluidized by a gas into Geldart's groups C, A, B, D
 * using the Archimedes-number boundaries of Goossens (1998):
 *   Ar = rho_g (rho_p - rho_g) g d_p^3 / mu^2
 *   C/A: Ar = 9.8,   A/B: Ar = 88.5,   B/D: Ar = 176 900
 * Expressed with Ar, the boundaries hold for any gas, temperature and pressure.
 *
 * Dependencies: physics-utils.js, plot-utils.js, Plotly
 */
(function () {
  "use strict";

  const { GRAVITY, validatePositive } = window.PhysicsUtils;
  const { logspace, createLayout, createLineTrace, renderPlot } = window.PlotUtils;

  const BOUNDARIES = [
    { name: "C/A", Ar: 9.8 },
    { name: "A/B", Ar: 88.5 },
    { name: "B/D", Ar: 176900 },
  ];

  const GROUPS = {
    C: { label: "C — cohesive", cls: "cs-bad" },
    A: { label: "A — aeratable", cls: "cs-ok" },
    B: { label: "B — sand-like", cls: "cs-ok" },
    D: { label: "D — spoutable", cls: "cs-warn" },
  };

  /** Archimedes number. */
  function archimedes(d, rhoP, rhoG, mu) {
    return (rhoG * (rhoP - rhoG) * GRAVITY * d * d * d) / (mu * mu);
  }

  /** Geldart group from the Archimedes number. */
  function classify(Ar) {
    if (Ar < BOUNDARIES[0].Ar) return "C";
    if (Ar < BOUNDARIES[1].Ar) return "A";
    if (Ar < BOUNDARIES[2].Ar) return "B";
    return "D";
  }

  function getElements() {
    if (!document.getElementById("geldart-tool")) return null;
    const $ = (id) => document.getElementById(id);
    return {
      inputs: {
        d: $("gd-diameter"),
        rhoP: $("gd-rho-p"),
        rhoG: $("gd-rho-g"),
        mu: $("gd-mu"),
      },
      outputs: { ar: $("gd-ar"), group: $("gd-group") },
      plot: $("gd-plot"),
    };
  }

  /**
   * Plot the classification map: density difference [g/cm^3] vs d_p [um].
   * On this map each boundary Ar = const is a line of slope -3.
   */
  function plotMap(el, dMicron, rhoP, rhoG, mu) {
    if (!el.plot) return;
    const dRange = logspace(1, 4, 60); // 10 um ... 10 mm
    const traces = BOUNDARIES.map((b, idx) =>
      createLineTrace({
        x: dRange,
        y: dRange.map((dm) => {
          const d = dm * 1e-6;
          return (b.Ar * mu * mu) / (rhoG * GRAVITY * d * d * d) / 1000.0;
        }),
        name: `${b.name}: Ar = ${b.Ar.toLocaleString()}`,
        colorIndex: idx,
        width: 2,
      })
    );
    traces.push({
      x: [dMicron],
      y: [(rhoP - rhoG) / 1000.0],
      mode: "markers",
      name: "your powder",
      marker: { size: 12, color: "#e7298a", symbol: "x" },
      hovertemplate: "d<sub>p</sub> = %{x:.3g} µm<br>Δρ = %{y:.3g} g/cm³<extra></extra>",
    });

    const layout = createLayout({
      xTitle: "Mean particle diameter d<sub>p</sub> [µm]",
      yTitle: "ρ<sub>p</sub> − ρ<sub>g</sub> [g/cm³]",
      logX: true,
      logY: true,
      height: 420,
    });
    layout.yaxis = {
      ...layout.yaxis,
      range: [-1, 1], // 0.1 ... 10 g/cm^3
      tickvals: [0.1, 0.2, 0.5, 1, 2, 5, 10],
      ticktext: ["0.1", "0.2", "0.5", "1", "2", "5", "10"],
    };
    layout.xaxis = { ...layout.xaxis, range: [1, 4] };

    // Group labels placed between the boundaries at Δρ = 1 g/cm^3
    const dAt = (Ar) => Math.cbrt((Ar * mu * mu) / (rhoG * GRAVITY * 1000.0)) * 1e6;
    const labelAr = { C: 9.8 / 8, A: Math.sqrt(9.8 * 88.5), B: Math.sqrt(88.5 * 176900), D: 176900 * 8 };
    layout.annotations = Object.entries(labelAr).map(([g, Ar]) => ({
      x: Math.log10(dAt(Ar)),
      y: 0,
      text: `<b>${g}</b>`,
      showarrow: false,
      font: { size: 18 },
      opacity: 0.6,
    }));

    renderPlot(el.plot, traces, layout);
  }

  function update() {
    const el = getElements();
    if (!el) return;
    const dMicron = parseFloat(el.inputs.d.value);
    const rhoP = parseFloat(el.inputs.rhoP.value);
    const rhoG = parseFloat(el.inputs.rhoG.value);
    const mu = parseFloat(el.inputs.mu.value);

    if (!validatePositive([dMicron, rhoP, rhoG, mu]) || rhoP <= rhoG) {
      el.outputs.ar.textContent = "–";
      el.outputs.group.textContent = "invalid input";
      el.outputs.group.className = "calc-value";
      return;
    }

    const Ar = archimedes(dMicron * 1e-6, rhoP, rhoG, mu);
    const group = GROUPS[classify(Ar)];
    el.outputs.ar.textContent = Ar.toLocaleString(undefined, { maximumSignificantDigits: 3 });
    el.outputs.group.textContent = group.label;
    el.outputs.group.className = `calc-value ${group.cls}`;

    plotMap(el, dMicron, rhoP, rhoG, mu);
  }

  function init() {
    const el = getElements();
    if (!el) return;
    Object.values(el.inputs).forEach((input) => input?.addEventListener("input", update));
    update();
  }

  // Exposed for testing
  window.Geldart = { archimedes, classify };

  document.addEventListener("DOMContentLoaded", init);
})();
