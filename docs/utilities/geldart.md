---
hide:
  - navigation
---

# Geldart powder classification

[:octicons-arrow-left-24: Back to Utilities](index.md)

Geldart (1973) sorted powders fluidized by a gas into four groups, according to the mean particle size and
the density difference between the particles and the gas:

- **C, cohesive** (e.g. flour): interparticle forces dominate; the bed channels instead of fluidizing.
- **A, aeratable** (e.g. FCC catalyst): the bed expands homogeneously before bubbles appear.
- **B, sand-like** (e.g. sand): bubbles appear as soon as the bed is fluidized.
- **D, spoutable** (e.g. coffee beans, grains): large, dense particles that spout easily.

This tool uses the boundaries of Goossens (1998), *Powder Technol.* 98, 48–53, written with the
Archimedes number Ar = ρ<sub>g</sub> (ρ<sub>p</sub> − ρ<sub>g</sub>) g d<sub>p</sub>³ / μ²:
C/A at Ar = 9.8, A/B at Ar = 88.5 and B/D at Ar = 176 900. Since they use Ar, they also hold for gases
other than ambient air. Grace (1986) proposed similar values: A/B at Ar = 125 and B/D at Ar = 145 000.
The boundaries are gradual transitions, not sharp limits.

<div id="geldart-tool" class="tool-card stat-tool compact">
  <form class="calc-form">
    <div class="calc-field">
      <label for="gd-diameter"><span class="calc-name">Mean particle diameter</span><span class="calc-sym">d<sub>p</sub> [µm]</span></label>
      <input type="number" id="gd-diameter" value="60" step="5" min="0">
    </div>
    <div class="calc-field">
      <label for="gd-rho-p"><span class="calc-name">Particle density</span><span class="calc-sym">ρ<sub>p</sub> [kg/m³]</span></label>
      <input type="number" id="gd-rho-p" value="1500" step="50" min="0">
    </div>
    <div class="calc-field">
      <label for="gd-rho-g"><span class="calc-name">Gas density</span><span class="calc-sym">ρ<sub>g</sub> [kg/m³]</span></label>
      <input type="number" id="gd-rho-g" value="1.2" step="0.1" min="0">
    </div>
    <div class="calc-field">
      <label for="gd-mu"><span class="calc-name">Gas viscosity</span><span class="calc-sym">μ [Pa·s]</span></label>
      <input type="number" id="gd-mu" value="0.000018" step="0.000001" min="0">
    </div>
  </form>

  <div class="calc-results">
    <div class="calc-stat">
      <div class="calc-value"><span id="gd-ar">–</span></div>
      <div class="calc-unit">–</div>
      <div class="calc-caption">Archimedes number Ar</div>
    </div>
    <div class="calc-stat">
      <div class="calc-value" id="gd-group">–</div>
      <div class="calc-unit">&nbsp;</div>
      <div class="calc-caption">Geldart group</div>
    </div>
  </div>

  <div id="gd-plot" style="margin-top:1rem;"></div>
</div>
