/**
 * Fluidization Calculator
 * Interactive tool for calculating minimum fluidization velocity and bed expansion.
 *
 * Dependencies: physics-utils.js, drag-models.js, plot-utils.js, Plotly
 */
(function () {
  "use strict";

  // Import from shared modules
  const { GRAVITY, validatePositive } = window.PhysicsUtils;

  const { computeHinderedForce, getModelLabel } = window.DragModels;

  const {
    linspace,
    createLayout,
    createLineTrace,
    renderPlot,
    formatScientific,
  } = window.PlotUtils;

  // ============================================================================
  // Configuration
  // ============================================================================

  const CONFIG = {
    expansionSteps: 100,
    voidageMax: 0.9,
    solidsMin: 0.0,
    solidsMax: 0.7,
  };

  // ============================================================================
  // DOM Elements
  // ============================================================================

  let elements = null;

  /**
   * Get or cache DOM element references.
   * @returns {Object|null} Object with element references or null if container not found
   */
  function getElements() {
    if (elements) return elements;

    const container = document.getElementById("fluidization-tool");
    if (!container) return null;

    elements = {
      container,
      inputs: {
        diameter: document.getElementById("mf-diameter"),
        rhoP: document.getElementById("mf-rho-p"),
        rhoF: document.getElementById("mf-rho-f"),
        mu: document.getElementById("mf-mu"),
        epsilon0: document.getElementById("mf-epsilon0"),
      },
      computeBtn: document.getElementById("mf-compute-btn"),
      modelInputs: document.querySelectorAll('input[name="mf_drag_model"]'),
      outputs: {
        umf: document.getElementById("mf-umf"),
        slip: document.getElementById("mf-slip"),
        rep: document.getElementById("mf-rep"),
        modelNote: document.getElementById("mf-model-note"),
      },
      plots: {
        expansion: document.getElementById("mf-plot"),
        voidage: document.getElementById("mf-voidage-plot"),
      },
    };

    return elements;
  }

  // ============================================================================
  // Physics Calculations
  // ============================================================================

  /**
   * Archimedes number Ar = rho_f (rho_p - rho_f) g d^3 / mu^2.
   * @param {Object} params - Fluid/particle parameters
   * @returns {number} Archimedes number [-]
   */
  function archimedesNumber(params) {
    const { rhoP, rhoF, mu, D } = params;
    return (rhoF * (rhoP - rhoF) * GRAVITY * D * D * D) / (mu * mu);
  }

  /**
   * Solve the fluidized-bed equilibrium for the superficial Reynolds number.
   * Total fluid force = net weight  <=>  F(Re, eps) * Re = Ar / 18,
   * with F = F_tot / (3 pi mu d U) and Re = rho_f U d / mu (see drag-models.js).
   * F * Re increases monotonically with Re, so bisection in log(Re) is robust.
   * @param {Object} params - Fluid/particle parameters
   * @param {number} epsilon - Voidage [-]
   * @param {string} modelId - Drag model identifier
   * @returns {number} Superficial particle Reynolds number [-]
   */
  function solveSuperficialRe(params, epsilon, modelId) {
    const target = archimedesNumber(params) / 18.0;
    let lo = 1e-10;
    let hi = 1e8;
    for (let i = 0; i < 200 && hi / lo > 1 + 1e-12; i++) {
      const mid = Math.sqrt(lo * hi);
      if (computeHinderedForce(mid, epsilon, modelId) * mid > target) {
        hi = mid;
      } else {
        lo = mid;
      }
    }
    return Math.sqrt(lo * hi);
  }

  /**
   * Superficial velocity at equilibrium for a given voidage.
   * @param {Object} params - Fluid/particle parameters
   * @param {number} epsilon - Voidage [-]
   * @param {string} modelId - Drag model identifier
   * @returns {number} Superficial velocity U [m/s]
   */
  function solveSuperficialVelocity(params, epsilon, modelId) {
    const { rhoF, mu, D } = params;
    return (solveSuperficialRe(params, epsilon, modelId) * mu) / (rhoF * D);
  }

  // ============================================================================
  // Data Generation
  // ============================================================================

  /**
   * Generate bed expansion data (H/H0 vs superficial velocity).
   * @param {Object} params - Fluid/particle parameters
   * @param {number} epsilon0 - Packed bed voidage [-]
   * @param {string} modelId - Drag model identifier
   * @returns {Object} Arrays of superficial velocities and H/H0 ratios
   */
  function computeExpansionData(params, epsilon0, modelId) {
    const epsMax = Math.max(CONFIG.voidageMax, epsilon0);
    const epsilons = linspace(epsilon0, epsMax, CONFIG.expansionSteps);

    const superficial = [];
    const ratios = [];

    for (const eps of epsilons) {
      const U = solveSuperficialVelocity(params, eps, modelId);
      const ratio = (1.0 - epsilon0) / (1.0 - eps);

      superficial.push(U);
      ratios.push(ratio);
    }

    return { superficial, ratios };
  }

  /**
   * Generate voidage-velocity data (solid fraction vs superficial velocity).
   * @param {Object} params - Fluid/particle parameters
   * @param {string} modelId - Drag model identifier
   * @returns {Object} Arrays of solid fractions and superficial velocities
   */
  function computeVoidageData(params, modelId) {
    const solidFractions = linspace(
      CONFIG.solidsMin,
      CONFIG.solidsMax,
      CONFIG.expansionSteps
    );

    const solids = [];
    const velocities = [];

    for (const phi of solidFractions) {
      const eps = 1.0 - phi;

      solids.push(phi);
      velocities.push(solveSuperficialVelocity(params, eps, modelId));
    }

    return { solids, velocities };
  }

  // ============================================================================
  // Plotting
  // ============================================================================

  /**
   * Plot bed expansion curves for selected models.
   * @param {Object} params - Fluid/particle parameters
   * @param {number} epsilon0 - Packed bed voidage [-]
   * @param {string[]} modelIds - Array of model identifiers
   */
  function plotExpansion(params, epsilon0, modelIds) {
    const el = getElements();
    if (!el?.plots.expansion) return;

    const traces = modelIds.map((modelId, idx) => {
      const data = computeExpansionData(params, epsilon0, modelId);
      const label = getModelLabel(modelId, "hindered");

      return createLineTrace({
        x: data.superficial,
        y: data.ratios,
        name: label,
        colorIndex: idx,
        hoverTemplate: `${label}<br>U = %{x:.3g} m/s<br>H/H\u2080 = %{y:.3g}<extra></extra>`,
      });
    });

    const layout = createLayout({
      xTitle: "Superficial fluid velocity U [m/s]",
      yTitle: "Bed expansion H/H\u2080",
      showLegend: modelIds.length > 1,
    });

    renderPlot(el.plots.expansion, traces, layout);
  }

  /**
   * Plot voidage-velocity relationship for selected models.
   * @param {Object} params - Fluid/particle parameters
   * @param {string[]} modelIds - Array of model identifiers
   */
  function plotVoidageVelocity(params, modelIds) {
    const el = getElements();
    if (!el?.plots.voidage) return;

    const traces = modelIds.map((modelId, idx) => {
      const data = computeVoidageData(params, modelId);
      const label = getModelLabel(modelId, "hindered");

      return createLineTrace({
        x: data.solids,
        y: data.velocities,
        name: label,
        colorIndex: idx,
        hoverTemplate: `${label}<br>\u03C6 = %{x:.3f}<br>U = %{y:.3g} m/s<extra></extra>`,
      });
    });

    const layout = createLayout({
      xTitle: "Solid fraction \u03C6 = 1 \u2212 \u03B5 [-]",
      yTitle: "Superficial velocity U [m/s]",
      xRange: [0, 0.7],
      showLegend: modelIds.length > 1,
    });

    renderPlot(el.plots.voidage, traces, layout);
  }

  // ============================================================================
  // UI Helpers
  // ============================================================================

  /**
   * Get array of selected model IDs from checkboxes.
   * @returns {string[]} Array of selected model identifiers
   */
  function getSelectedModels() {
    const el = getElements();
    if (!el) return ["tenneti"];

    const selected = [];
    el.modelInputs.forEach((input) => {
      if (input.checked) selected.push(input.value);
    });

    return selected.length ? selected : ["tenneti"];
  }

  /**
   * Update the model note display.
   * @param {string[]} modelIds - Array of model identifiers
   */
  function updateModelNote(modelIds) {
    const el = getElements();
    if (!el?.outputs.modelNote) return;

    el.outputs.modelNote.innerHTML = modelIds
      .map((id) => getModelLabel(id, "hindered"))
      .join("<br>");
  }

  /**
   * Display results for all selected models.
   * @param {Object[]} results - Array of result objects
   */
  function displayResults(results) {
    const el = getElements();
    if (!el) return;

    const formatResult = (r, key) =>
      `${getModelLabel(r.model, "hindered")}: ${formatScientific(r[key])}`;

    el.outputs.umf.innerHTML = results.map((r) => formatResult(r, "umf")).join("<br>");
    el.outputs.slip.innerHTML = results.map((r) => formatResult(r, "slip")).join("<br>");
    el.outputs.rep.innerHTML = results.map((r) => formatResult(r, "Rep")).join("<br>");
  }

  /**
   * Display invalid input message.
   */
  function displayInvalidInput() {
    const el = getElements();
    if (!el) return;

    el.outputs.umf.textContent = "invalid input";
    el.outputs.slip.textContent = "-";
    el.outputs.rep.textContent = "-";
  }

  // ============================================================================
  // Main Update Function
  // ============================================================================

  /**
   * Main update function - reads inputs, computes results, updates display.
   */
  function update() {
    const el = getElements();
    if (!el) return;

    // Parse inputs
    const D = parseFloat(el.inputs.diameter.value);
    const rhoP = parseFloat(el.inputs.rhoP.value);
    const rhoF = parseFloat(el.inputs.rhoF.value);
    const mu = parseFloat(el.inputs.mu.value);
    const epsilon0 = parseFloat(el.inputs.epsilon0.value);

    // Validate inputs
    if (
      !validatePositive([D, rhoP, rhoF, mu, epsilon0]) ||
      epsilon0 >= 1 ||
      rhoP <= rhoF
    ) {
      displayInvalidInput();
      return;
    }

    const modelIds = getSelectedModels();
    updateModelNote(modelIds);

    const params = { rhoP, rhoF, mu, D };

    // Compute results for each model
    const results = modelIds.map((model) => {
      const Rep = solveSuperficialRe(params, epsilon0, model);
      const umf = (Rep * mu) / (rhoF * D);
      const slip = umf / epsilon0;
      return { model, slip, umf, Rep };
    });

    displayResults(results);
    plotExpansion(params, epsilon0, modelIds);
    plotVoidageVelocity(params, modelIds);
  }

  // ============================================================================
  // Initialization
  // ============================================================================

  /**
   * Initialize event listeners and run initial calculation.
   */
  function init() {
    const el = getElements();
    if (!el) return;

    // Button click
    el.computeBtn?.addEventListener("click", update);

    // Input changes
    Object.values(el.inputs).forEach((input) => {
      input?.addEventListener("change", update);
    });

    // Model selection changes
    el.modelInputs.forEach((input) => {
      input.addEventListener("change", update);
    });

    // Initial calculation
    update();
  }

  // Initialize when DOM is ready
  document.addEventListener("DOMContentLoaded", init);
})();
