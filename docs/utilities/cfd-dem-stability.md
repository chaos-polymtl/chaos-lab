---
hide:
  - navigation
---

# CFD–DEM explicit coupling stability

[:octicons-arrow-left-24: Back to Utilities](index.md)

In unresolved CFD–DEM, the drag force exchanged between the fluid and the particles is often evaluated
once per coupling step and applied explicitly to both phases. This utility computes the largest stable
coupling time step, following the stability analysis of
[Blais et al. (2016), *J. Comput. Phys.* 318, 201–221](https://doi.org/10.1016/j.jcp.2016.05.008),
and compares it with a re-derivation that includes both phases at once and the non-linearity of the drag.

<div id="cfddem-tool" class="tool-card stat-tool compact">
  <form class="calc-form">
    <div class="calc-field">
      <label for="cs-diameter"><span class="calc-name">Particle diameter</span><span class="calc-sym">d<sub>p</sub> [m]</span></label>
      <input type="number" id="cs-diameter" value="0.001" step="0.0001" min="0">
    </div>
    <div class="calc-field">
      <label for="cs-rho-p"><span class="calc-name">Particle density</span><span class="calc-sym">ρ<sub>p</sub> [kg/m³]</span></label>
      <input type="number" id="cs-rho-p" value="2000" step="10" min="0">
    </div>
    <div class="calc-field">
      <label for="cs-rho-f"><span class="calc-name">Fluid density</span><span class="calc-sym">ρ<sub>f</sub> [kg/m³]</span></label>
      <input type="number" id="cs-rho-f" value="1000" step="10" min="0">
    </div>
    <div class="calc-field">
      <label for="cs-mu"><span class="calc-name">Dynamic viscosity</span><span class="calc-sym">μ [Pa·s]</span></label>
      <input type="number" id="cs-mu" value="0.1" step="0.001" min="0">
    </div>
    <div class="calc-field">
      <label for="cs-eps"><span class="calc-name">Void fraction</span><span class="calc-sym">ε [–]</span></label>
      <input type="number" id="cs-eps" value="0.4" step="0.01" min="0.01" max="1">
    </div>
    <div class="calc-field">
      <label for="cs-slip"><span class="calc-name">Slip velocity</span><span class="calc-sym">|u − v| [m/s]</span></label>
      <input type="number" id="cs-slip" value="0.000275" step="0.0001" min="0">
    </div>
    <div class="calc-field wide">
      <label for="cs-model"><span class="calc-name">Drag model</span><span class="calc-sym">hindered drag</span></label>
      <select id="cs-model">
        <option value="rong" selected>Rong et al. (2013)</option>
        <option value="di-felice">Di Felice (1994)</option>
        <option value="beetstra">Beetstra et al. (2007)</option>
        <option value="tenneti">Tenneti et al. (2011)</option>
        <option value="koch-hill">Koch–Hill (2001)</option>
        <option value="gidaspow">Gidaspow (1994)</option>
        <option value="wen-yu">Wen–Yu (1966)</option>
        <option value="ergun">Ergun (1952)</option>
      </select>
    </div>
    <div class="calc-field">
      <label for="cs-dt"><span class="calc-name">Coupling time step</span><span class="calc-sym">Δt<sub>c</sub> [s]</span></label>
      <input type="number" id="cs-dt" value="0.000005" step="0.000001" min="0">
    </div>
    <div class="calc-field">
      <label for="cs-umax"><span class="calc-name">Max fluid velocity (CFL)</span><span class="calc-sym">|u|<sub>max</sub> [m/s]</span></label>
      <input type="number" id="cs-umax" value="0.001" step="0.0001" min="0">
    </div>
    <div class="calc-field">
      <label for="cs-dx"><span class="calc-name">Cell size (CFL)</span><span class="calc-sym">Δx [m]</span></label>
      <input type="number" id="cs-dx" value="0.0023" step="0.0001" min="0">
    </div>
  </form>

  <div class="calc-results">
    <div class="calc-stat">
      <div class="calc-value"><span id="cs-dtfp">–</span></div>
      <div class="calc-unit">s</div>
      <div class="calc-caption">Particle-side limit Δt<sub>fp</sub></div>
      <div class="calc-formula">4 ρ<sub>p</sub> d<sub>p</sub> / (3 C<sub>D</sub> ρ<sub>f</sub> |u − v|)</div>
    </div>
    <div class="calc-stat">
      <div class="calc-value"><span id="cs-dtpf">–</span></div>
      <div class="calc-unit">s</div>
      <div class="calc-caption">Fluid-side limit Δt<sub>pf</sub></div>
      <div class="calc-formula">4 ε d<sub>p</sub> / (3 (1 − ε) C<sub>D</sub> |u − v|)</div>
    </div>
    <div class="calc-stat">
      <div class="calc-value"><span id="cs-dtcrit">–</span></div>
      <div class="calc-unit">s</div>
      <div class="calc-caption">Re-derived limit Δt<sub>crit</sub></div>
      <div class="calc-formula">2 / [s (1/Δt<sub>fp</sub> + 1/Δt<sub>pf</sub>)]</div>
    </div>
    <div class="calc-stat">
      <div class="calc-value"><span id="cs-status">–</span></div>
      <div class="calc-unit">&nbsp;</div>
      <div class="calc-caption">Your coupling time step</div>
      <div class="calc-formula">stable if Δt<sub>c</sub> ≤ Δt<sub>crit</sub>, monotone if ≤ Δt<sub>crit</sub>/2</div>
    </div>
  </div>

  <div class="calc-results">
    <div class="calc-stat">
      <div class="calc-value"><span id="cs-re">–</span></div>
      <div class="calc-unit">–</div>
      <div class="calc-caption">Particle Reynolds number</div>
      <div class="calc-formula">Re<sub>p</sub> = ρ<sub>f</sub> ε |u − v| d<sub>p</sub> / μ</div>
    </div>
    <div class="calc-stat">
      <div class="calc-value"><span id="cs-cd">–</span></div>
      <div class="calc-unit">–</div>
      <div class="calc-caption">Hindered drag coefficient</div>
      <div class="calc-formula">C<sub>D</sub> = 8 F<sub>d</sub> / (π d<sub>p</sub>² ρ<sub>f</sub> |u − v|²)</div>
    </div>
    <div class="calc-stat">
      <div class="calc-value"><span id="cs-s">–</span></div>
      <div class="calc-unit">–</div>
      <div class="calc-caption">Drag non-linearity</div>
      <div class="calc-formula">s = d ln F<sub>d</sub> / d ln |u − v|</div>
    </div>
    <div class="calc-stat">
      <div class="calc-value"><span id="cs-dtcfl">–</span></div>
      <div class="calc-unit">s</div>
      <div class="calc-caption">CFL limit</div>
      <div class="calc-formula">Δt = Δx / |u|<sub>max</sub></div>
    </div>
  </div>

  <div id="cs-plot" style="margin-top:1rem;"></div>
</div>

The default values are the liquid fluidization case of the paper (Table 3), at the minimum fluidization
velocity. The DEM time step itself is limited by the Rayleigh time: see the
[DEM Rayleigh time calculator](dem-contact.md).

## Criteria of the paper

The drag on a particle is F<sub>d</sub> = (π/8) C<sub>D</sub> d<sub>p</sub>² ρ<sub>f</sub> |u − v| (u − v),
where C<sub>D</sub> includes the voidage correction of the drag model. Integrating it explicitly with the
other phase held fixed gives (Section 3 of the paper):

- particle side: Δt<sub>fp</sub> ≤ (4/3) d<sub>p</sub> ρ<sub>p</sub> / (C<sub>D</sub> ρ<sub>f</sub> |u − v|).
  For an isolated particle in Stokes flow, this is the particle relaxation time
  τ<sub>p</sub> = ρ<sub>p</sub> d<sub>p</sub>² / (18 μ);
- fluid side: Δt<sub>pf</sub> ≤ (4/3) [ε / (1 − ε)] d<sub>p</sub> / (C<sub>D</sub> |u − v|),
  which becomes limiting in dense beds;
- coupling: Δt<sub>c</sub> ≤ min(Δt<sub>fp</sub>, Δt<sub>pf</sub>).

## Re-derivation

Let w = u − v be the slip velocity. With the drag frozen over a coupling step (as in CFDEM and Lethe, where
the force is held constant over the DEM sub-steps), a forward-Euler step multiplies a perturbation of w by
G = 1 − K Δt, with

- K<sub>p</sub> = (3/4) C<sub>D</sub> ρ<sub>f</sub> |w| / (ρ<sub>p</sub> d<sub>p</sub>) from the particle equation, and
- K<sub>f</sub> = (3/4) [(1 − ε)/ε] C<sub>D</sub> |w| / d<sub>p</sub> from the fluid equation.

The paper's two limits are Δt<sub>fp</sub> = 1/K<sub>p</sub> and Δt<sub>pf</sub> = 1/K<sub>f</sub>, i.e. G ≥ 0: the slip relaxes without changing sign. The scheme itself stays
stable as long as |G| ≤ 1, i.e. up to Δt = 2/K. When both phases are explicit, the slip sees both
contributions: G = 1 − (K<sub>p</sub> + K<sub>f</sub>) Δt. Finally, C<sub>D</sub> depends on Re, so a
perturbation of w changes the drag by a factor s = d ln F<sub>d</sub> / d ln w (s = 1 in Stokes flow,
s = 2 in Newton's regime). The linear stability limit is therefore

**Δt<sub>crit</sub> = 2 / [s (K<sub>p</sub> + K<sub>f</sub>)] = 2 / [s (1/Δt<sub>fp</sub> + 1/Δt<sub>pf</sub>)]**,

and the slip does not oscillate below half that value. Two consequences:

- in the viscous regime (s ≈ 1), the paper's min(Δt<sub>fp</sub>, Δt<sub>pf</sub>) is always below Δt<sub>crit</sub>, because
  2/(K<sub>p</sub> + K<sub>f</sub>) ≥ min(1/K<sub>p</sub>, 1/K<sub>f</sub>). The paper's criterion is
  safe, with a margin of 1 to 2;
- at higher Reynolds numbers (s → 2), min(Δt<sub>fp</sub>, Δt<sub>pf</sub>) can exceed Δt<sub>crit</sub> by up to a factor of 2.

The status shown above is "stable" below Δt<sub>crit</sub>/2, "stable, oscillating" up to
Δt<sub>crit</sub>, and "unstable" beyond.
