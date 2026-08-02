import type {
  Agent,
  HistoryPoint,
  ModelId,
  Patch,
  SimulationParams,
  SimulationStats,
  Vec2,
} from './types'

const TWO_PI = Math.PI * 2

function randomInRange(min: number, max: number): number {
  return min + Math.random() * (max - min)
}

function distanceSq(a: Vec2, b: Vec2): number {
  const dx = a.x - b.x
  const dy = a.y - b.y
  return dx * dx + dy * dy
}

function emptyStats(total: number): SimulationStats {
  return {
    susceptible: total,
    exposed: 0,
    infected: 0,
    recovered: 0,
    vaccinated: 0,
    dead: 0,
    total,
    tick: 0,
    peakInfected: 0,
    cumulativeInfected: 0,
  }
}

/** Builds rectangular patches arranged in a grid within the canvas. */
export function buildPatches(
  count: number,
  width: number,
  height: number,
  gap = 16,
): Patch[] {
  const safeCount = Math.max(1, Math.min(9, Math.floor(count)))
  const cols = Math.ceil(Math.sqrt(safeCount))
  const rows = Math.ceil(safeCount / cols)
  const cellW = (width - gap * (cols + 1)) / cols
  const cellH = (height - gap * (rows + 1)) / rows
  const labels = ['Alpha', 'Beta', 'Gamma', 'Delta', 'Epsilon', 'Zeta', 'Eta', 'Theta', 'Iota']

  const patches: Patch[] = []
  for (let i = 0; i < safeCount; i += 1) {
    const col = i % cols
    const row = Math.floor(i / cols)
    patches.push({
      id: i,
      label: labels[i] ?? `P${i + 1}`,
      x: gap + col * (cellW + gap),
      y: gap + row * (cellH + gap),
      width: cellW,
      height: cellH,
    })
  }
  return patches
}

function randomPointInPatch(patch: Patch, margin: number): Vec2 {
  return {
    x: randomInRange(patch.x + margin, patch.x + patch.width - margin),
    y: randomInRange(patch.y + margin, patch.y + patch.height - margin),
  }
}

function hasRecovery(modelId: ModelId): boolean {
  return modelId !== 'contact'
}

function hasLatency(modelId: ModelId): boolean {
  return modelId === 'seir' || modelId === 'structured' || modelId === 'metapopulation'
}

function usesGroups(modelId: ModelId): boolean {
  return modelId === 'structured' || modelId === 'metapopulation'
}

/** Effective infection radius after global contact-reduction distancing. */
export function effectiveInfectionRadius(params: SimulationParams): number {
  const shrink = Math.min(1, Math.max(0, params.contactReduction))
  return Math.max(1, params.infectionRadius * (1 - shrink))
}

/** Core agent-based infection simulation with progressive model layers. */
export class InfectionSimulation {
  agents: Agent[] = []
  patches: Patch[] = []
  history: HistoryPoint[] = []
  stats: SimulationStats = emptyStats(0)
  width = 800
  height = 520
  modelId: ModelId = 'contact'
  params: SimulationParams
  private nextId = 0
  private everInfected = new Set<number>()

  constructor(params: SimulationParams, modelId: ModelId = 'contact') {
    this.params = { ...params }
    this.modelId = modelId
  }

  /** Resets agents and history for the current model and parameters. */
  reset(width = this.width, height = this.height): void {
    this.width = width
    this.height = height
    this.nextId = 0
    this.everInfected.clear()
    this.history = []
    this.agents = []
    this.stats = emptyStats(0)

    const usesPatches = this.modelId === 'metapopulation'
    this.patches = usesPatches
      ? buildPatches(this.params.patchCount, width, height)
      : [
          {
            id: 0,
            label: 'Room',
            x: 8,
            y: 8,
            width: width - 16,
            height: height - 16,
          },
        ]

    const groupCount = usesGroups(this.modelId) ? Math.max(1, this.params.groupCount) : 1
    const margin = this.params.agentRadius + 2
    const immobileCutoff = Math.floor(this.params.population * this.params.immobileFraction)

    for (let i = 0; i < this.params.population; i += 1) {
      const patchId = usesPatches ? i % this.patches.length : 0
      const patch = this.patches[patchId]!
      const pos = randomPointInPatch(patch, margin)
      const immobile = i < immobileCutoff
      const speed = immobile ? 0 : this.params.speed * randomInRange(0.7, 1.3)
      const angle = Math.random() * TWO_PI

      this.agents.push({
        id: this.nextId++,
        x: pos.x,
        y: pos.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        state: 'susceptible',
        stateAge: 0,
        groupId: i % groupCount,
        patchId,
        flash: 0,
      })
    }

    const seeds = Math.min(this.params.initialInfected, this.agents.length)
    for (let i = 0; i < seeds; i += 1) {
      const agent = this.agents[i]!
      agent.state = 'infected'
      agent.stateAge = 0
      agent.flash = 1
      this.everInfected.add(agent.id)
    }

    this.applyInitialVaccination(seeds)
    this.recomputeStats()
    this.recordHistory()
  }

  setModel(modelId: ModelId): void {
    this.modelId = modelId
    this.reset()
  }

  setParams(params: Partial<SimulationParams>): void {
    this.params = { ...this.params, ...params }
  }

  /** Advances the simulation by one tick. */
  step(): void {
    this.moveAgents()
    this.spreadInfection()
    this.progressStates()
    if (hasRecovery(this.modelId)) {
      this.applyOngoingVaccination()
    }
    if (this.modelId === 'metapopulation') {
      this.applyTravel()
    }
    this.recomputeStats()
    if (this.stats.tick % 2 === 0) {
      this.recordHistory()
    }
    this.stats.tick += 1
  }

  /** Vaccinate a coverage×efficacy share of non-seed agents at reset. */
  private applyInitialVaccination(seedCount: number): void {
    if (!hasRecovery(this.modelId)) return
    if (this.params.vaccinationCoverage <= 0 || this.params.vaccineEfficacy <= 0) return

    const eligible = this.agents.slice(seedCount)
    const protectedCount = Math.floor(
      eligible.length * this.params.vaccinationCoverage * this.params.vaccineEfficacy,
    )

    for (let i = 0; i < protectedCount; i += 1) {
      const agent = eligible[i]!
      agent.state = 'vaccinated'
      agent.stateAge = 0
      agent.flash = 0.6
    }
  }

  private applyOngoingVaccination(): void {
    if (this.params.vaccinationRate <= 0 || this.params.vaccineEfficacy <= 0) return

    for (const agent of this.agents) {
      if (agent.state !== 'susceptible') continue
      if (Math.random() >= this.params.vaccinationRate) continue
      if (Math.random() >= this.params.vaccineEfficacy) continue
      agent.state = 'vaccinated'
      agent.stateAge = 0
      agent.flash = 0.7
    }
  }

  private moveAgents(): void {
    const r = this.params.agentRadius
    for (const agent of this.agents) {
      if (agent.state === 'dead') continue
      if (agent.flash > 0) agent.flash = Math.max(0, agent.flash - 0.04)

      agent.x += agent.vx
      agent.y += agent.vy

      const patch = this.patches[agent.patchId] ?? this.patches[0]!
      const minX = patch.x + r
      const maxX = patch.x + patch.width - r
      const minY = patch.y + r
      const maxY = patch.y + patch.height - r

      if (agent.x < minX) {
        agent.x = minX
        agent.vx = Math.abs(agent.vx)
      } else if (agent.x > maxX) {
        agent.x = maxX
        agent.vx = -Math.abs(agent.vx)
      }

      if (agent.y < minY) {
        agent.y = minY
        agent.vy = Math.abs(agent.vy)
      } else if (agent.y > maxY) {
        agent.y = maxY
        agent.vy = -Math.abs(agent.vy)
      }
    }
  }

  private infectionChance(source: Agent, target: Agent): number {
    let p = this.params.infectionProbability
    if (usesGroups(this.modelId) && source.groupId === target.groupId) {
      p *= this.params.withinGroupMultiplier
    }
    return Math.min(1, p)
  }

  private spreadInfection(): void {
    const radius = effectiveInfectionRadius(this.params)
    const radiusSq = radius ** 2
    const infectious = this.agents.filter((a) => a.state === 'infected')
    if (infectious.length === 0) return

    const nextState = hasLatency(this.modelId) ? 'exposed' : 'infected'

    for (const source of infectious) {
      for (const target of this.agents) {
        if (target.state !== 'susceptible') continue
        if (target.patchId !== source.patchId) continue
        if (distanceSq(source, target) > radiusSq) continue
        if (Math.random() >= this.infectionChance(source, target)) continue

        target.state = nextState
        target.stateAge = 0
        target.flash = 1
        this.everInfected.add(target.id)
      }
    }
  }

  private progressStates(): void {
    const recoveryEnabled = hasRecovery(this.modelId)
    const latencyEnabled = hasLatency(this.modelId)
    const fatalityEnabled = latencyEnabled
    const waningTicks = this.params.immunityWaningTicks

    for (const agent of this.agents) {
      if (agent.state === 'susceptible' || agent.state === 'dead') continue

      agent.stateAge += 1

      if (
        recoveryEnabled
        && waningTicks > 0
        && (agent.state === 'recovered' || agent.state === 'vaccinated')
      ) {
        if (agent.stateAge >= waningTicks) {
          agent.state = 'susceptible'
          agent.stateAge = 0
        }
        continue
      }

      if (agent.state === 'recovered' || agent.state === 'vaccinated') continue

      if (agent.state === 'exposed' && latencyEnabled) {
        if (agent.stateAge >= this.params.incubationTicks) {
          agent.state = 'infected'
          agent.stateAge = 0
          agent.flash = 1
        }
        continue
      }

      if (agent.state === 'infected' && recoveryEnabled) {
        if (fatalityEnabled && Math.random() < this.params.fatalityProbability) {
          agent.state = 'dead'
          agent.vx = 0
          agent.vy = 0
          agent.stateAge = 0
          continue
        }
        if (Math.random() < this.params.recoveryProbability) {
          agent.state = 'recovered'
          agent.stateAge = 0
        }
      }
    }
  }

  private applyTravel(): void {
    if (this.patches.length < 2) return
    const margin = this.params.agentRadius + 2
    const travelScale = 1 - Math.min(0.95, Math.max(0, this.params.contactReduction))
    const travelChance = this.params.travelProbability * travelScale

    for (const agent of this.agents) {
      if (agent.state === 'dead') continue
      if (Math.random() >= travelChance) continue

      let nextPatchId = agent.patchId
      while (nextPatchId === agent.patchId) {
        nextPatchId = Math.floor(Math.random() * this.patches.length)
      }

      const patch = this.patches[nextPatchId]!
      const pos = randomPointInPatch(patch, margin)
      agent.patchId = nextPatchId
      agent.x = pos.x
      agent.y = pos.y
    }
  }

  private recomputeStats(): void {
    const counts = {
      susceptible: 0,
      exposed: 0,
      infected: 0,
      recovered: 0,
      vaccinated: 0,
      dead: 0,
    }

    for (const agent of this.agents) {
      counts[agent.state] += 1
    }

    this.stats = {
      ...counts,
      total: this.agents.length,
      tick: this.stats.tick,
      peakInfected: Math.max(this.stats.peakInfected, counts.infected),
      cumulativeInfected: this.everInfected.size,
    }
  }

  private recordHistory(): void {
    this.history.push({
      tick: this.stats.tick,
      susceptible: this.stats.susceptible,
      exposed: this.stats.exposed,
      infected: this.stats.infected,
      recovered: this.stats.recovered,
      vaccinated: this.stats.vaccinated,
      dead: this.stats.dead,
    })

    const maxPoints = 600
    if (this.history.length > maxPoints) {
      this.history.splice(0, this.history.length - maxPoints)
    }
  }
}

export { distanceSq, emptyStats }
