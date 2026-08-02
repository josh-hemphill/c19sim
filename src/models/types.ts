/** Agent health states used across progressive infection models. */
export type HealthState =
  | 'susceptible'
  | 'exposed'
  | 'infected'
  | 'recovered'
  | 'vaccinated'
  | 'dead'

export interface Vec2 {
  x: number
  y: number
}

export interface Agent {
  id: number
  x: number
  y: number
  vx: number
  vy: number
  state: HealthState
  /** Ticks spent in the current state (for incubation / recovery / waning timers). */
  stateAge: number
  /** Optional group / household membership for structured mixing. */
  groupId: number
  /** Optional patch / city membership for metapopulation travel. */
  patchId: number
  /** Soft highlight pulse when newly infected or vaccinated. */
  flash: number
}

export interface SimulationStats {
  susceptible: number
  exposed: number
  infected: number
  recovered: number
  vaccinated: number
  dead: number
  total: number
  tick: number
  peakInfected: number
  cumulativeInfected: number
}

export interface HistoryPoint {
  tick: number
  susceptible: number
  exposed: number
  infected: number
  recovered: number
  vaccinated: number
  dead: number
}

export interface Patch {
  id: number
  label: string
  x: number
  y: number
  width: number
  height: number
}

export interface SimulationParams {
  population: number
  initialInfected: number
  speed: number
  infectionRadius: number
  infectionProbability: number
  recoveryProbability: number
  incubationTicks: number
  fatalityProbability: number
  /**
   * Ticks recovered/vaccinated agents remain immune before returning to susceptible.
   * 0 = lifelong immunity (classic SIR).
   */
  immunityWaningTicks: number
  /** 0–1 fraction vaccinated at reset (applied after seeding index cases). */
  vaccinationCoverage: number
  /** Per-tick chance a susceptible agent receives a vaccine dose. */
  vaccinationRate: number
  /** 0–1 all-or-nothing efficacy: fraction of vaccine doses that confer immunity. */
  vaccineEfficacy: number
  /** 0–1 fraction that stay put (stay-home distancing). */
  immobileFraction: number
  /** 0–1 global contact reduction — shrinks effective infection radius. */
  contactReduction: number
  /** Number of households / mixing groups. */
  groupCount: number
  /** Extra within-group infection multiplier. */
  withinGroupMultiplier: number
  /** Number of geographic patches / cities. */
  patchCount: number
  /** Probability an agent travels to another patch each tick. */
  travelProbability: number
  /** Simulation ticks per animation frame (speed control). */
  ticksPerFrame: number
  agentRadius: number
  showRadius: boolean
  showTrails: boolean
}

export type ModelId =
  | 'contact'
  | 'sir'
  | 'seir'
  | 'structured'
  | 'metapopulation'

export interface ModelDefinition {
  id: ModelId
  title: string
  shortTitle: string
  subtitle: string
  description: string
  layers: string[]
  /** Which parameter keys are relevant for this model stage. */
  controls: Array<keyof SimulationParams>
}

const DISTANCING_CONTROLS: Array<keyof SimulationParams> = [
  'immobileFraction',
  'contactReduction',
]

const IMMUNITY_CONTROLS: Array<keyof SimulationParams> = [
  'immunityWaningTicks',
  'vaccinationCoverage',
  'vaccinationRate',
  'vaccineEfficacy',
]

export const DEFAULT_PARAMS: SimulationParams = {
  population: 120,
  initialInfected: 3,
  speed: 1.4,
  infectionRadius: 14,
  infectionProbability: 0.12,
  recoveryProbability: 0.008,
  incubationTicks: 40,
  fatalityProbability: 0.002,
  immunityWaningTicks: 0,
  vaccinationCoverage: 0,
  vaccinationRate: 0,
  vaccineEfficacy: 0.85,
  immobileFraction: 0,
  contactReduction: 0,
  groupCount: 8,
  withinGroupMultiplier: 3,
  patchCount: 4,
  travelProbability: 0.004,
  ticksPerFrame: 1,
  agentRadius: 4.5,
  showRadius: false,
  showTrails: false,
}

export const MODEL_STAGES: ModelDefinition[] = [
  {
    id: 'contact',
    title: 'Closed Room',
    shortTitle: 'Room',
    subtitle: 'Proximity contact in a sealed space',
    description:
      'Agents bounce around a closed room. Infection spreads only through close contact — no recovery yet. Watch how a few seeds can consume the whole population.',
    layers: ['Moving agents', 'Proximity infection', 'Closed system'],
    controls: [
      'population',
      'initialInfected',
      'speed',
      'infectionRadius',
      'infectionProbability',
      ...DISTANCING_CONTROLS,
      'ticksPerFrame',
      'showRadius',
      'showTrails',
    ],
  },
  {
    id: 'sir',
    title: 'SIR Recovery',
    shortTitle: 'SIR',
    subtitle: 'Susceptible → Infected → Recovered',
    description:
      'Adds recovery and optional waning immunity (SIRS). Vaccination can protect a share of the population. Distancing and contact reduction change how fast chains form.',
    layers: ['Everything from Room', 'Recovery / immunity', 'Vaccination & waning', 'Epidemic peak'],
    controls: [
      'population',
      'initialInfected',
      'speed',
      'infectionRadius',
      'infectionProbability',
      'recoveryProbability',
      ...IMMUNITY_CONTROLS,
      ...DISTANCING_CONTROLS,
      'ticksPerFrame',
      'showRadius',
      'showTrails',
    ],
  },
  {
    id: 'seir',
    title: 'SEIR Latency',
    shortTitle: 'SEIR',
    subtitle: 'Exposed incubation before infectiousness',
    description:
      'Adds an Exposed state: after contact, agents incubate silently before becoming infectious. Latency slows early growth and makes outbreaks harder to catch at the start.',
    layers: ['Everything from SIR', 'Incubation period', 'Silent spread'],
    controls: [
      'population',
      'initialInfected',
      'speed',
      'infectionRadius',
      'infectionProbability',
      'recoveryProbability',
      'incubationTicks',
      'fatalityProbability',
      ...IMMUNITY_CONTROLS,
      ...DISTANCING_CONTROLS,
      'ticksPerFrame',
      'showRadius',
      'showTrails',
    ],
  },
  {
    id: 'structured',
    title: 'Structured Mixing',
    shortTitle: 'Groups',
    subtitle: 'Households and clustered contacts',
    description:
      'People don’t mix randomly — they cluster in households and friend groups. Within-group contacts are much more infectious, producing bursty local outbreaks.',
    layers: ['Everything from SEIR', 'Household clusters', 'Heterogeneous mixing'],
    controls: [
      'population',
      'initialInfected',
      'speed',
      'infectionRadius',
      'infectionProbability',
      'recoveryProbability',
      'incubationTicks',
      'fatalityProbability',
      'groupCount',
      'withinGroupMultiplier',
      ...IMMUNITY_CONTROLS,
      ...DISTANCING_CONTROLS,
      'ticksPerFrame',
      'showRadius',
      'showTrails',
    ],
  },
  {
    id: 'metapopulation',
    title: 'Metapopulation',
    shortTitle: 'Cities',
    subtitle: 'Linked patches with travel',
    description:
      'Zoom out: multiple cities linked by travel. Local epidemics can seed distant patches. Travel rate controls how quickly waves hop between regions.',
    layers: ['Everything from Groups', 'Multiple patches', 'Inter-city travel'],
    controls: [
      'population',
      'initialInfected',
      'speed',
      'infectionRadius',
      'infectionProbability',
      'recoveryProbability',
      'incubationTicks',
      'fatalityProbability',
      'groupCount',
      'withinGroupMultiplier',
      'patchCount',
      'travelProbability',
      ...IMMUNITY_CONTROLS,
      ...DISTANCING_CONTROLS,
      'ticksPerFrame',
      'showRadius',
      'showTrails',
    ],
  },
]

export const STATE_COLORS: Record<HealthState, string> = {
  susceptible: '#3d8b7a',
  exposed: '#d4a017',
  infected: '#c45c4a',
  recovered: '#5b6b8c',
  vaccinated: '#4a8fb8',
  dead: '#2a2e35',
}

export const STATE_LABELS: Record<HealthState, string> = {
  susceptible: 'Susceptible',
  exposed: 'Exposed',
  infected: 'Infected',
  recovered: 'Recovered',
  vaccinated: 'Vaccinated',
  dead: 'Deceased',
}
