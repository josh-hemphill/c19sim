# Spread Lab

Interactive web simulator for visually exploring how infection models grow in complexity — from a sealed room of bouncing agents to linked cities with travel.

**Live:** [c19sim.com](https://c19sim.com) (after Pages + DNS are wired)

## Stack

- **Vue 3 + Vuetify 3** — controls, layout, sliders
- **HTML Canvas 2D** — agent world + epidemic curve (readable, zero extra render deps)
- **TypeScript + Vite + Vitest**
- **GitHub Pages** — static deploy from `latest` via Actions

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

## Deploy (GitHub Pages + c19sim.com)

Static site builds from `latest` via [`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml). The custom domain is declared in [`public/CNAME`](public/CNAME) (`c19sim.com`) and ships inside the Pages artifact.

### On your side (DNS + repo settings)

1. **Merge this branch to `latest`** (or run **Deploy GitHub Pages** after Pages is enabled).
2. **Repo → Settings → Pages**
   - Source: **GitHub Actions**
   - Custom domain: `c19sim.com`
   - Wait for DNS check to go green, then enable **Enforce HTTPS**
3. **DNS at your registrar** (apex + optional www):

   | Type | Name | Value |
   | --- | --- | --- |
   | `A` | `@` | `185.199.108.153` |
   | `A` | `@` | `185.199.109.153` |
   | `A` | `@` | `185.199.110.153` |
   | `A` | `@` | `185.199.111.153` |
   | `AAAA` | `@` | `2606:50c0:8000::153` |
   | `AAAA` | `@` | `2606:50c0:8001::153` |
   | `AAAA` | `@` | `2606:50c0:8002::153` |
   | `AAAA` | `@` | `2606:50c0:8003::153` |
   | `CNAME` | `www` | `josh-hemphill.github.io` |

   (GitHub’s current Pages IPs — confirm in [GitHub Pages docs](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site) if anything looks stale.)

Until the apex is live, GitHub also serves `https://josh-hemphill.github.io/c19sim/` once Pages is publishing. Vite `base` is `/` for the custom-domain root.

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
public/
  CNAME          # c19sim.com
.github/workflows/
  deploy-pages.yml
```
