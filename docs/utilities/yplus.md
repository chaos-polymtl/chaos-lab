---
hide:
  - navigation
---

# y⁺ first-cell height

[:octicons-arrow-left-24: Back to Utilities](index.md)

Estimate the wall distance of the first mesh point that gives a target y⁺ = ρ u<sub>τ</sub> y / μ, from a
skin-friction correlation:

- **Flat plate** (L = plate length): Schlichting, C<sub>f</sub> = (2 log<sub>10</sub>Re − 0.65)<sup>−2.3</sup>,
  valid for turbulent flow up to Re = 10⁹. The boundary-layer thickness is δ ≈ 0.37 L Re<sup>−1/5</sup>.
- **Smooth pipe** (L = diameter): Blasius, C<sub>f</sub> = 0.079 Re<sup>−1/4</sup> (Fanning),
  valid for 2300 < Re < 10⁵. The boundary layer fills the radius, δ = D/2.

The wall shear stress is τ<sub>w</sub> = ½ C<sub>f</sub> ρ U², the friction velocity
u<sub>τ</sub> = √(τ<sub>w</sub> / ρ), and the wall distance y = y⁺ μ / (ρ u<sub>τ</sub>).
These correlations give estimates for meshing: check the actual y⁺ in the simulation.

<div id="yplus-tool" class="tool-card stat-tool compact">
  <form class="calc-form">
    <div class="calc-field">
      <label for="yp-geometry"><span class="calc-name">Geometry</span><span class="calc-sym">correlation</span></label>
      <select id="yp-geometry">
        <option value="plate" selected>Flat plate (Schlichting)</option>
        <option value="pipe">Smooth pipe (Blasius)</option>
      </select>
    </div>
    <div class="calc-field">
      <label for="yp-velocity"><span class="calc-name">Free-stream / bulk velocity</span><span class="calc-sym">U [m/s]</span></label>
      <input type="number" id="yp-velocity" value="10" step="0.5" min="0">
    </div>
    <div class="calc-field">
      <label for="yp-length"><span class="calc-name">Length / diameter</span><span class="calc-sym">L [m]</span></label>
      <input type="number" id="yp-length" value="1" step="0.1" min="0">
    </div>
    <div class="calc-field">
      <label for="yp-rho"><span class="calc-name">Fluid density</span><span class="calc-sym">ρ [kg/m³]</span></label>
      <input type="number" id="yp-rho" value="1.2" step="0.1" min="0">
    </div>
    <div class="calc-field">
      <label for="yp-mu"><span class="calc-name">Dynamic viscosity</span><span class="calc-sym">μ [Pa·s]</span></label>
      <input type="number" id="yp-mu" value="0.000018" step="0.000001" min="0">
    </div>
    <div class="calc-field">
      <label for="yp-yplus"><span class="calc-name">Target y⁺</span><span class="calc-sym">y⁺ [–]</span></label>
      <input type="number" id="yp-yplus" value="1" step="1" min="0">
    </div>
  </form>

  <div class="calc-results">
    <div class="calc-stat">
      <div class="calc-value"><span id="yp-y">–</span></div>
      <div class="calc-unit">m</div>
      <div class="calc-caption">Wall distance of first point y</div>
    </div>
    <div class="calc-stat">
      <div class="calc-value"><span id="yp-y2">–</span></div>
      <div class="calc-unit">m</div>
      <div class="calc-caption">First cell height 2y (cell-centred FV)</div>
    </div>
    <div class="calc-stat">
      <div class="calc-value"><span id="yp-delta">–</span></div>
      <div class="calc-unit">m</div>
      <div class="calc-caption">Boundary-layer thickness δ</div>
    </div>
  </div>
  <div class="calc-results">
    <div class="calc-stat">
      <div class="calc-value"><span id="yp-re">–</span></div>
      <div class="calc-unit">–</div>
      <div class="calc-caption">Reynolds number Re</div>
    </div>
    <div class="calc-stat">
      <div class="calc-value"><span id="yp-cf">–</span></div>
      <div class="calc-unit">–</div>
      <div class="calc-caption">Skin friction C<sub>f</sub></div>
    </div>
    <div class="calc-stat">
      <div class="calc-value"><span id="yp-utau">–</span></div>
      <div class="calc-unit">m/s</div>
      <div class="calc-caption">Friction velocity u<sub>τ</sub></div>
    </div>
  </div>
  <p id="yp-note" style="margin-top:0.8rem;color:#d95f02;"></p>
</div>

For a cell-centred finite-volume mesh, the first cell centre sits at y, so the first cell is 2y high. For
finite elements (e.g. Lethe), y is the distance from the wall to the first node off the wall.
