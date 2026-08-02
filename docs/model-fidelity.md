# How well does Spread Lab match real epidemic modeling?

Spread Lab is an **educational agent-based toy** — not a forecasting tool. It deliberately trades realism for visibility: you can *see* contact, recovery, waning, vaccines, and travel as dots. This note maps each stage onto standard epidemiology and says where the analogy holds and where it breaks.

## Short verdict

| Layer | Real-model cousin | Fidelity |
| --- | --- | --- |
| Closed room (contact) | Spatial SI / contact process | Good intuition for local chains; not calibrated |
| SIR recovery | Classic Kermack–McKendrick SIR | Qualitatively right (rise → peak → fall) |
| SEIR latency | SEIR / latent period | Right structure; timings are arbitrary ticks |
| Structured groups | Household / network ABMs | Captures clustering idea; networks are tiny & crude |
| Metapopulation | Patch / gravity models | Right story (local outbreaks + seeding); travel is random hops |
| Waning immunity | SIRS / SEIRS | Correct compartment idea |
| Vaccination | All-or-nothing vaccine in SIR | Coverage × efficacy is a standard teaching shortcut |
| Distancing | Contact-rate reduction / NPIs | Directionally right; not behaviorally rich |

**Overall:** excellent for teaching *mechanisms* and relative effects (raise vaccine coverage → smaller peak). Poor for absolute claims (R₀, case counts, policy timing) without calibration to data, demography, and real contact matrices.

---

## What “real modeling” usually looks like

Epidemiologists mix several formalisms:

1. **Compartment ODEs** (SIR, SEIR, SIRS) — continuous flows between states; assume *homogeneous mixing* (everyone equally likely to meet everyone).
2. **Stochastic compartment models** — same idea with noise; important for fade-out and early invasion.
3. **Network / agent-based models (ABMs)** — individuals with contacts, households, workplaces, age.
4. **Metapopulation / spatial models** — cities or patches linked by mobility.
5. **Statistical / nowcasting models** — fit to surveillance data; often not mechanistic.

Spread Lab is closest to a **small spatial ABM** that *implements* compartment transitions, then layers structure.

---

## Stage-by-stage fidelity

### 1. Closed room — proximity SI

**What we do:** Agents bounce in a box; infection transmits within a radius with per-tick probability. No recovery.

**Matches:** The *contact process* / spatial SI idea — infection needs proximity and chance. You can see superspreading-ish clusters form when many susceptibles pack near an infectious agent.

**Misses:**
- Real contacts are scheduled (home, work, school), not billiard-ball collisions.
- Transmission is dose/time/ventilated-space dependent, not a flat disk.
- No asymptomatic fraction, testing, isolation, or age structure.
- Population is tiny (tens–hundreds); demographic stochasticity dominates in ways that don’t scale to cities.

### 2. SIR — recovery & peak

**What we do:** Infected → Recovered with a per-tick hazard; recovered are immune (unless waning is on).

**Matches:** The classic SIR story. Depletion of susceptibles bends the curve down. Peak infected and final attack size respond the way textbooks say when you change transmissibility or recovery.

**Misses:**
- Continuous-time ODEs use rates β, γ with clear R₀ = β/γ under homogeneous mixing. Our β is an emergent mess of radius, speed, density, and tick probability — **we do not expose a calibrated R₀**.
- Infectious period is geometric (memoryless per-tick chance), not a realistic duration distribution.
- “Recovered” here means sterile immunity; real post-infection protection is messy (infection vs disease, variant escape).

### 3. SEIR — latency

**What we do:** Susceptible → Exposed (non-infectious) for `incubationTicks`, then Infected.

**Matches:** The SEIR insight that early growth can look quiet while incubating cases accumulate. Interventions timed only on symptomatic cases miss latent chains — that lesson carries.

**Misses:**
- Incubation vs latent period vs serial interval are distinct in real data; we collapse them.
- No pre-symptomatic infectiousness (important for COVID-like pathogens).
- Fatality is a crude per-tick hazard while infected, not IFR by age/comorbidity.

### 4. Structured mixing — groups

**What we do:** Agents belong to households/groups; same-group contacts get a transmission multiplier. Visual ring color hints at group id.

**Matches:** Heterogeneous mixing and household attack rates are first-class in serious ABMs (e.g. Imperial, IHME-style scenario tools, research codes). Clustering raises variance and can change herd-immunity thresholds.

**Misses:**
- Groups are random partitions, not empirical household size distributions.
- No workplaces, schools, age assortativity, or layered networks.
- Within-group boost is a scalar, not a contact matrix.

### 5. Metapopulation — cities + travel

**What we do:** Multiple patches; agents occasionally teleport to another patch.

**Matches:** The qualitative metapopulation lesson — a controlled local outbreak can reseed other regions; coupling strength (travel) changes synchronization of waves.

**Misses:**
- Real mobility follows gravity/radiation models, commuting OD matrices, not uniform random hops.
- No borders, airports-as-hubs, or seasonal forcing.
- Patch populations are equal and tiny.

---

## New controls: immunity, vaccines, distancing

### Waning immunity (`immunityWaningTicks`)

**Real cousin:** SIRS / SEIRS; antibody waning and reinfection.

**Good:** Turning lifelong immunity into timed protection produces multi-wave potential if infection is reintroduced (here, only if infection hasn’t burned out — with no external importation, a fully cleared outbreak stays clear even if immunity later wanes).

**Limits:** Waning is a hard cliff after N ticks, not gradual loss or variant-specific escape. Vaccine and infection-derived immunity share one timer.

### Vaccination (`vaccinationCoverage`, `vaccinationRate`, `vaccineEfficacy`)

**Real cousin:** All-or-nothing vaccination in compartment models (a dose protects with probability = efficacy).

**Good:** Coverage × efficacy ≈ effective immunized fraction — a standard teaching identity. Ongoing `vaccinationRate` mimics a rollout during an epidemic.

**Limits:**
- Not leaky (partial protection for everyone) or multi-dose schedules.
- No vaccine hesitancy geography, age prioritization, or breakthrough infectiousness.
- Efficacy is constant; real VE against infection/transmission/severe disease differs.

### Distancing (`immobileFraction`, `contactReduction`)

**Real cousin:** Non-pharmaceutical interventions that cut contact rates or mobility.

**Good:**
- **Stay-home fraction** freezes some agents → fewer collisions (like remote work / isolation of a share).
- **Contact reduction** shrinks effective infection radius and dampens travel — a stand-in for masking, spacing, or fewer close contacts.
- Directional effects match intuition: more distancing → slower/smaller outbreaks.

**Limits:** Behavior is not adaptive (no fear-driven endogeneity). No compliance fatigue. Radius shrink is a geometric metaphor, not measured contact-hours.

---

## What this sim is good for

- Building intuition for **why** curves peak, why latency hides spread, why clustering matters, why travel couples cities.
- Comparing **relative** interventions: vaccine coverage vs contact reduction vs stay-home.
- Showing that **structure** (groups, space) changes outcomes vs a mental “well-mixed soup.”

## What not to use it for

- Estimating R₀, doubling time, or hospital load for a real pathogen.
- Ranking real-world policies or claiming quantitative herd-immunity thresholds.
- Fitting to case surveillance without a serious calibration pipeline (and even then, this geometry is too toy-like).

---

## If we wanted to climb the realism ladder

Without losing the visual toy:

1. Expose an **effective contact rate** estimate and a rough **R_eff** time series from the agent run.
2. Replace geometric radius with **scheduled contacts** (household edges + random community edges).
3. Add **importation** so waning immunity can drive endemic waves.
4. Split vaccine effects: against infection vs against infectiousness.
5. Use empirical **household size** and **age** mixing even in a small N.

Until then, treat Spread Lab as a **mechanistic sandbox**: honest about compartments and interventions, humble about numbers.
