# Spread Lab

Interactive web simulator for visually exploring how infection models grow in complexity — from a sealed room of bouncing agents to linked cities with travel.

## Stack

- **Vue 3 + Vuetify 3** — controls, layout, sliders
- **HTML Canvas 2D** — agent world + epidemic curve (readable, zero extra render deps)
- **TypeScript + Vite + Vitest**

## Progressive models

| Stage | Idea |
| --- | --- |
| **Closed Room** | Proximity infection only — no recovery |
| **SIR** | Adds recovery / immunity and an epidemic peak |
| **SEIR** | Adds latent *Exposed* state (+ optional fatality) |
| **Structured Mixing** | Households / groups with stronger within-group contact |
| **Metapopulation** | Multiple patches (cities) linked by travel |

Each stage keeps prior rules and layers new ones. Parameters appear only when relevant to the active model.

## Run locally

```bash
pnpm install
pnpm dev
```

```bash
pnpm test
pnpm build
```

Open the printed local URL, hit **Play**, then step through models with the stage pills or arrows.

## Controls worth tweaking

- **Infection radius / chance** — contact process intensity  
- **Stay-home fraction / contact reduction** — two flavors of distancing  
- **Recovery / incubation / fatality** — clinical course (SIR+)  
- **Immunity duration** — lifelong (0) or waning SIRS-style protection  
- **Vaccine coverage / rate / efficacy** — initial rollout + ongoing doses  
- **Groups & within-group ×** — clustered mixing  
- **Cities & travel rate** — spatial coupling  
- **Show radius / trails** — visual debugging aids  

## Model fidelity

See [docs/model-fidelity.md](docs/model-fidelity.md) for how each stage maps onto real epidemiological models — and where the toy analogy breaks.

## Project layout

```
src/
  models/        # simulation engine, types, canvas renderer
  composables/   # playback + parameter wiring
  components/    # world canvas, chart, stepper, stats, params
  App.vue        # composition shell
docs/
  model-fidelity.md
```
