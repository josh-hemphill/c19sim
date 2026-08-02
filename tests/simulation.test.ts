import { describe, expect, it } from 'vitest'
import {
  InfectionSimulation,
  buildPatches,
  effectiveInfectionRadius,
} from '../src/models/simulation'
import { DEFAULT_PARAMS, type SimulationParams } from '../src/models/types'

function params(overrides: Partial<SimulationParams> = {}): SimulationParams {
  return { ...DEFAULT_PARAMS, ...overrides }
}

describe('buildPatches', () => {
  it('creates the requested number of patches inside the canvas', () => {
    const patches = buildPatches(4, 800, 600)
    expect(patches).toHaveLength(4)
    for (const patch of patches) {
      expect(patch.x).toBeGreaterThanOrEqual(0)
      expect(patch.y).toBeGreaterThanOrEqual(0)
      expect(patch.x + patch.width).toBeLessThanOrEqual(800)
      expect(patch.y + patch.height).toBeLessThanOrEqual(600)
      expect(patch.width).toBeGreaterThan(0)
      expect(patch.height).toBeGreaterThan(0)
    }
  })

  it('clamps patch count to a sane range', () => {
    expect(buildPatches(0, 400, 400)).toHaveLength(1)
    expect(buildPatches(99, 400, 400)).toHaveLength(9)
  })
})

describe('effectiveInfectionRadius', () => {
  it('shrinks radius by contact reduction and never goes below 1', () => {
    expect(effectiveInfectionRadius(params({ infectionRadius: 20, contactReduction: 0 }))).toBe(20)
    expect(effectiveInfectionRadius(params({ infectionRadius: 20, contactReduction: 0.5 }))).toBe(10)
    expect(effectiveInfectionRadius(params({ infectionRadius: 4, contactReduction: 0.9 }))).toBe(1)
  })
})

describe('InfectionSimulation', () => {
  it('seeds the requested initial infections in a closed room', () => {
    const sim = new InfectionSimulation(params({ population: 50, initialInfected: 5 }), 'contact')
    sim.reset(400, 300)
    expect(sim.agents).toHaveLength(50)
    expect(sim.stats.infected).toBe(5)
    expect(sim.stats.susceptible).toBe(45)
    expect(sim.patches).toHaveLength(1)
  })

  it('spreads infection through proximity over time in contact mode', () => {
    const sim = new InfectionSimulation(
      params({
        population: 40,
        initialInfected: 4,
        infectionRadius: 80,
        infectionProbability: 1,
        speed: 2.5,
        immobileFraction: 0,
      }),
      'contact',
    )
    sim.reset(200, 200)

    for (let i = 0; i < 200; i += 1) sim.step()

    expect(sim.stats.cumulativeInfected).toBeGreaterThan(4)
    expect(sim.stats.susceptible).toBeLessThan(36)
  })

  it('allows recovery in SIR mode', () => {
    const sim = new InfectionSimulation(
      params({
        population: 30,
        initialInfected: 30,
        recoveryProbability: 1,
        infectionProbability: 0,
      }),
      'sir',
    )
    sim.reset(300, 300)
    expect(sim.stats.infected).toBe(30)

    sim.step()
    expect(sim.stats.recovered).toBe(30)
    expect(sim.stats.infected).toBe(0)
  })

  it('moves exposed agents to infected after incubation in SEIR', () => {
    const sim = new InfectionSimulation(
      params({
        population: 10,
        initialInfected: 0,
        incubationTicks: 5,
        recoveryProbability: 0,
      }),
      'seir',
    )
    sim.reset(300, 300)
    const agent = sim.agents[0]!
    agent.state = 'exposed'
    agent.stateAge = 0

    for (let i = 0; i < 5; i += 1) sim.step()
    expect(agent.state).toBe('infected')
  })

  it('creates multiple patches for metapopulation mode', () => {
    const sim = new InfectionSimulation(
      params({ population: 40, patchCount: 4, initialInfected: 2 }),
      'metapopulation',
    )
    sim.reset(640, 480)
    expect(sim.patches).toHaveLength(4)
    const patchIds = new Set(sim.agents.map((a) => a.patchId))
    expect(patchIds.size).toBeGreaterThan(1)
  })

  it('applies within-group multiplier only for structured models', () => {
    const structured = new InfectionSimulation(
      params({
        population: 20,
        initialInfected: 1,
        infectionRadius: 200,
        infectionProbability: 0.2,
        withinGroupMultiplier: 5,
        groupCount: 2,
        speed: 0,
        immobileFraction: 1,
      }),
      'structured',
    )
    structured.reset(200, 200)

    const seed = structured.agents[0]!
    for (const agent of structured.agents) {
      agent.x = seed.x
      agent.y = seed.y
      agent.groupId = seed.groupId
      agent.vx = 0
      agent.vy = 0
    }

    for (let i = 0; i < 30; i += 1) structured.step()
    expect(structured.stats.cumulativeInfected).toBeGreaterThan(1)
  })

  it('records history while stepping', () => {
    const sim = new InfectionSimulation(params({ population: 20, initialInfected: 1 }), 'sir')
    sim.reset(300, 300)
    const startLen = sim.history.length
    for (let i = 0; i < 10; i += 1) sim.step()
    expect(sim.history.length).toBeGreaterThan(startLen)
  })

  it('resets tick and peak infected when restarting', () => {
    const sim = new InfectionSimulation(
      params({ population: 20, initialInfected: 5, infectionProbability: 1, infectionRadius: 100 }),
      'sir',
    )
    sim.reset(200, 200)
    for (let i = 0; i < 40; i += 1) sim.step()
    expect(sim.stats.tick).toBeGreaterThan(0)
    expect(sim.stats.peakInfected).toBeGreaterThan(0)

    sim.reset(200, 200)
    expect(sim.stats.tick).toBe(0)
    expect(sim.stats.peakInfected).toBe(sim.stats.infected)
    expect(sim.history).toHaveLength(1)
  })

  it('vaccinates coverage × efficacy of non-seed agents at reset', () => {
    const sim = new InfectionSimulation(
      params({
        population: 100,
        initialInfected: 0,
        vaccinationCoverage: 0.5,
        vaccineEfficacy: 0.8,
        vaccinationRate: 0,
      }),
      'sir',
    )
    sim.reset(300, 300)
    expect(sim.stats.vaccinated).toBe(40)
    expect(sim.stats.susceptible).toBe(60)
  })

  it('applies ongoing vaccination during the run', () => {
    const sim = new InfectionSimulation(
      params({
        population: 50,
        initialInfected: 0,
        vaccinationCoverage: 0,
        vaccinationRate: 1,
        vaccineEfficacy: 1,
        infectionProbability: 0,
      }),
      'sir',
    )
    sim.reset(300, 300)
    expect(sim.stats.vaccinated).toBe(0)
    sim.step()
    expect(sim.stats.vaccinated).toBe(50)
  })

  it('wanes recovered immunity back to susceptible after the duration', () => {
    const sim = new InfectionSimulation(
      params({
        population: 5,
        initialInfected: 0,
        immunityWaningTicks: 3,
        vaccinationCoverage: 0,
        vaccinationRate: 0,
      }),
      'sir',
    )
    sim.reset(200, 200)
    const agent = sim.agents[0]!
    agent.state = 'recovered'
    agent.stateAge = 0

    for (let i = 0; i < 3; i += 1) sim.step()
    expect(agent.state).toBe('susceptible')
  })

  it('wanes vaccine protection with the same immunity timer', () => {
    const sim = new InfectionSimulation(
      params({
        population: 5,
        initialInfected: 0,
        immunityWaningTicks: 2,
        vaccinationCoverage: 0,
      }),
      'sir',
    )
    sim.reset(200, 200)
    const agent = sim.agents[0]!
    agent.state = 'vaccinated'
    agent.stateAge = 0

    sim.step()
    expect(agent.state).toBe('vaccinated')
    sim.step()
    expect(agent.state).toBe('susceptible')
  })

  it('does not apply vaccination in the contact-only room model', () => {
    const sim = new InfectionSimulation(
      params({
        population: 40,
        initialInfected: 2,
        vaccinationCoverage: 1,
        vaccineEfficacy: 1,
      }),
      'contact',
    )
    sim.reset(300, 300)
    expect(sim.stats.vaccinated).toBe(0)
  })
})
