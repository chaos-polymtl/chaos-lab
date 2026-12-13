/**
 * Drag Models Registry for Particle Dynamics Calculators
 * Contains single-particle and hindered (packed bed) drag correlations.
 */
(function (global) {
  "use strict";

  const { safeValue, DEFAULT_TOLERANCE } = global.PhysicsUtils;

  // ============================================================================
  // Base Drag Coefficient (Schiller-Naumann style)
  // ============================================================================

  /**
   * Standard base drag coefficient (Schiller-Naumann form).
   * Used as building block for hindered correlations.
   * @param {number} Re - Particle Reynolds number
   * @returns {number} Drag coefficient
   */
  function baseDragCoefficient(Re) {
    if (Re <= 0) return 0.0;
    if (Re < 1000) {
      return (24.0 / Re) * (1.0 + 0.15 * Math.pow(Re, 0.687));
    }
    return 0.44;
  }

  // ============================================================================
  // Single-Particle Drag Models (for terminal velocity)
  // ============================================================================

  const singleParticleModels = {
    stokes: {
      id: "stokes",
      label: "Stokes",
      equation:
        'C<sub>D</sub> = 24 / Re<sub>p</sub>' +
        '<br><span style="opacity:0.75">(Stokes)</span>',
      compute(Re) {
        if (Re <= 0) return 0.0;
        return 24.0 / Re;
      },
    },

    "schiller-naumann": {
      id: "schiller-naumann",
      label: "Schiller-Naumann (1933)",
      equation:
        'C<sub>D</sub> = 24 / Re<sub>p</sub> ' +
        '(1 + 0.15 Re<sub>p</sub><sup>0.687</sup>)' +
        '<br><span style="opacity:0.75">(Schiller-Naumann)</span>',
      compute(Re) {
        if (Re <= 0) return 0.0;
        if (Re < 1000) {
          return (24.0 / Re) * (1.0 + 0.15 * Math.pow(Re, 0.687));
        }
        return 0.44;
      },
    },

    "clift-gauvin": {
      id: "clift-gauvin",
      label: "Clift-Gauvin (1970)",
      equation:
        'C<sub>D</sub> = 24 / Re<sub>p</sub> ' +
        '(1 + 0.15 Re<sub>p</sub><sup>0.687</sup>) + ' +
        '0.42 / (1 + 42500 Re<sub>p</sub><sup>-1.16</sup>)' +
        '<br><span style="opacity:0.75">(Clift-Gauvin)</span>',
      compute(Re) {
        if (Re <= 0) return 0.0;
        const term1 = (24.0 / Re) * (1.0 + 0.15 * Math.pow(Re, 0.687));
        const term2 = 0.42 / (1.0 + 42500.0 * Math.pow(Re, -1.16));
        return term1 + term2;
      },
    },

    "clift-grace-weber": {
      id: "clift-grace-weber",
      label: "Clift-Grace-Weber (1978)",
      equation:
        '<span style="font-size:0.8em">' +
        "C<sub>D</sub> = (w = log<sub>10</sub>Re<sub>p</sub>)" +
        "<br>&nbsp;&nbsp;3/16 + 24 / Re<sub>p</sub>, if Re<sub>p</sub> &lt; 0.01," +
        "<br>&nbsp;&nbsp;24 / Re<sub>p</sub> [1 + 0.1315 Re<sub>p</sub>" +
        "<sup>0.82 - 0.05w</sup>], if Re<sub>p</sub> &#8804; 20," +
        "<br>&nbsp;&nbsp;24 / Re<sub>p</sub> [1 + 0.1935 Re<sub>p</sub>" +
        "<sup>0.6305</sup>], if Re<sub>p</sub> &#8804; 260," +
        "<br>&nbsp;&nbsp;log-polynomial fits in w, if Re<sub>p</sub> &gt; 260" +
        "</span>" +
        '<span style="opacity:0.75"> <br>&nbsp;&nbsp; (Clift-Grace-Weber)</span>',
      compute(Re) {
        // Clift, Grace & Weber (1978), Bubbles, Drops and Particles, Table 5.2
        if (Re <= 0) return 0.0;
        const w = Math.log10(Re);
        if (Re < 0.01) return 3.0 / 16.0 + 24.0 / Re;
        if (Re <= 20.0) {
          return (24.0 / Re) * (1.0 + 0.1315 * Math.pow(Re, 0.82 - 0.05 * w));
        }
        if (Re <= 260.0) {
          return (24.0 / Re) * (1.0 + 0.1935 * Math.pow(Re, 0.6305));
        }
        let logCd;
        if (Re <= 1.5e3) {
          logCd = 1.6435 - 1.1242 * w + 0.1558 * w * w;
        } else if (Re <= 1.2e4) {
          logCd = -2.4571 + 2.5558 * w - 0.9295 * w * w + 0.1049 * w * w * w;
        } else if (Re <= 4.4e4) {
          logCd = -1.9181 + 0.637 * w - 0.0636 * w * w;
        } else {
          // Valid up to Re = 3.38e5 (onset of the drag crisis)
          logCd = -4.339 + 1.5809 * w - 0.1546 * w * w;
        }
        return Math.pow(10.0, logCd);
      },
    },
  };

  // ============================================================================
  // Hindered Drag Models (for fluidization / packed beds)
  // ============================================================================
  //
  // Convention (same as Lethe's VANS drag assemblers):
  //   U   = superficial slip velocity = eps * |u - v|
  //   Re  = rho_f U d / mu                      (superficial particle Reynolds)
  //   F_d = drag alone, excluding the pressure-gradient force ("model A")
  //   F_tot = F_d / eps = drag + mean (dynamic) pressure-gradient force
  //
  // Every model returns the normalized total force
  //   F(Re, eps) = F_tot / (3 pi mu d U).
  // In a homogeneous fluidized bed F_tot = (rho_p - rho_f) g V, i.e.
  //   F(Re, eps) * Re = Ar / 18,   Ar = rho_f (rho_p - rho_f) g d^3 / mu^2.

  /**
   * Dallavalle (1948) single-particle drag coefficient, used by Di Felice and Rong.
   * @param {number} Re - Particle Reynolds number
   * @returns {number} Drag coefficient
   */
  function dallavalleCd(Re) {
    const r = 0.63 + 4.8 / Math.sqrt(Re);
    return r * r;
  }

  /**
   * Di Felice (1994) voidage exponent chi.
   * @param {number} Re - Superficial particle Reynolds number
   * @returns {number} Chi exponent
   */
  function diFeliceChi(Re) {
    const safeRe = safeValue(Re);
    const term = 1.5 - Math.log10(safeRe);
    return 3.7 - 0.65 * Math.exp(-(term * term) / 2.0);
  }

  /**
   * Rong et al. (2013) voidage exponent beta.
   * @param {number} Re - Superficial particle Reynolds number
   * @param {number} eps - Voidage
   * @returns {number} Beta exponent
   */
  function rongBeta(Re, eps) {
    const safeRe = safeValue(Re);
    const term = 1.5 - Math.log10(safeRe);
    return (
      2.65 * (eps + 1.0) -
      (5.3 - 3.5 * eps) * eps * eps * Math.exp(-(term * term) / 2.0)
    );
  }

  const hinderedModels = {
    beetstra: {
      id: "beetstra",
      label: "Beetstra (2007)",
      compute(Re, eps) {
        // Beetstra, van der Hoef & Kuipers (2007), AIChE J. 53, 489.
        // Their F is the drag alone, F_d / (3 pi mu d U); F_tot = F / eps.
        const phi = 1.0 - eps;
        const safeRe = safeValue(Re);
        const F =
          (10.0 * phi) / (eps * eps) +
          eps * eps * (1.0 + 1.5 * Math.sqrt(phi)) +
          ((0.413 * safeRe) / (24.0 * eps * eps)) *
            (1.0 / eps + 3.0 * phi * eps + 8.4 * Math.pow(safeRe, -0.343)) /
            (1.0 +
              Math.pow(10.0, 3.0 * phi) *
                Math.pow(safeRe, -(1.0 + 4.0 * phi) / 2.0));
        return F / eps;
      },
    },

    "di-felice": {
      id: "di-felice",
      label: "Di Felice (1994)",
      compute(Re, eps) {
        // F_d = 1/2 rho Cd_DV (pi d^2/4) U^2 eps^-chi
        return ((dallavalleCd(Re) * Re) / 24.0) * Math.pow(eps, -(diFeliceChi(Re) + 1.0));
      },
    },

    tenneti: {
      id: "tenneti",
      label: "Tenneti (2011)",
      compute(Re, eps) {
        // Tenneti, Garg & Subramaniam (2011), IJMF 37, 1072.
        // Correlation for the total force (includes mean pressure gradient).
        const phi = 1.0 - eps;
        const eps3 = eps * eps * eps;
        const phi3 = phi * phi * phi;
        const Fisol = 1.0 + 0.15 * Math.pow(Re, 0.687);
        const Fphi = (5.81 * phi) / eps3 + (0.48 * Math.cbrt(phi)) / (eps3 * eps);
        const FphiRe = phi3 * Re * (0.95 + (0.61 * phi3) / (eps * eps));
        return Fisol / eps3 + Fphi + FphiRe;
      },
    },

    rong: {
      id: "rong",
      label: "Rong (2013)",
      compute(Re, eps) {
        // Rong, Dong & Yu (2013), Chem. Eng. Sci. 99, 44.
        // Di Felice form with a voidage-dependent exponent beta.
        return ((dallavalleCd(Re) * Re) / 24.0) * Math.pow(eps, -(rongBeta(Re, eps) + 1.0));
      },
    },

    "wen-yu": {
      id: "wen-yu",
      label: "Wen-Yu (1966)",
      compute(Re, eps) {
        // Wen & Yu (1966): F_d = 1/2 rho Cd_SN (pi d^2/4) U^2 eps^-3.65
        return ((baseDragCoefficient(Re) * Re) / 24.0) * Math.pow(eps, -4.65);
      },
    },
  };

  // ============================================================================
  // API Functions
  // ============================================================================

  /**
   * Get a single-particle drag model by ID.
   * @param {string} modelId - Model identifier
   * @returns {Object|null} Model object or null if not found
   */
  function getSingleParticleModel(modelId) {
    return singleParticleModels[modelId] || null;
  }

  /**
   * Get a hindered drag model by ID.
   * @param {string} modelId - Model identifier
   * @returns {Object|null} Model object or null if not found
   */
  function getHinderedModel(modelId) {
    return hinderedModels[modelId] || null;
  }

  /**
   * Compute single-particle drag coefficient.
   * @param {number} Re - Reynolds number
   * @param {string} modelId - Model identifier
   * @returns {number} Drag coefficient
   */
  function computeSingleParticleCd(Re, modelId) {
    const model = singleParticleModels[modelId];
    return model ? model.compute(Re) : baseDragCoefficient(Re);
  }

  /**
   * Compute the normalized total fluid-particle force F = F_tot / (3 pi mu d U).
   * @param {number} Re - Superficial particle Reynolds number rho_f U d / mu
   * @param {number} epsilon - Voidage (void fraction)
   * @param {string} modelId - Model identifier
   * @returns {number} Normalized force [-]
   */
  function computeHinderedForce(Re, epsilon, modelId) {
    const eps = Math.min(Math.max(epsilon, 1e-4), 1.0);
    const model = hinderedModels[modelId] || hinderedModels["wen-yu"];
    return model.compute(safeValue(Re), eps);
  }

  /**
   * Get all single-particle model IDs.
   * @returns {string[]} Array of model IDs
   */
  function getSingleParticleModelIds() {
    return Object.keys(singleParticleModels);
  }

  /**
   * Get all hindered model IDs.
   * @returns {string[]} Array of model IDs
   */
  function getHinderedModelIds() {
    return Object.keys(hinderedModels);
  }

  /**
   * Get model label for display.
   * @param {string} modelId - Model identifier
   * @param {string} [type='hindered'] - 'single' or 'hindered'
   * @returns {string} Human-readable label
   */
  function getModelLabel(modelId, type = "hindered") {
    const models = type === "single" ? singleParticleModels : hinderedModels;
    const model = models[modelId];
    return model ? model.label : modelId;
  }

  // ============================================================================
  // Export to global namespace
  // ============================================================================

  global.DragModels = {
    // Core functions
    baseDragCoefficient,
    dallavalleCd,
    diFeliceChi,
    rongBeta,

    // Model registries
    singleParticleModels,
    hinderedModels,

    // API
    getSingleParticleModel,
    getHinderedModel,
    computeSingleParticleCd,
    computeHinderedForce,
    getSingleParticleModelIds,
    getHinderedModelIds,
    getModelLabel,
  };
})(window);
