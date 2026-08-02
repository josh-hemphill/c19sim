import { computed, onUnmounted, reactive, ref, shallowRef, watch } from 'vue'
import { InfectionSimulation } from '@/models/simulation'
import {
  DEFAULT_PARAMS,
  MODEL_STAGES,
  type ModelId,
  type SimulationParams,
} from '@/models/types'

/** Owns simulation state, playback, and parameter wiring for the UI. */
export function useSimulation() {
  const modelIndex = ref(0)
  const params = reactive<SimulationParams>({ ...DEFAULT_PARAMS })
  const running = ref(false)
  const sim = shallowRef(new InfectionSimulation(params, MODEL_STAGES[0]!.id))
  const frameToken = ref(0)
  let rafId = 0
  let lastTs = 0

  const currentModel = computed(() => MODEL_STAGES[modelIndex.value]!)
  const modelId = computed(() => currentModel.value.id)
  const stats = computed(() => {
    frameToken.value
    return { ...sim.value.stats }
  })
  const agents = computed(() => {
    frameToken.value
    return sim.value.agents
  })
  const patches = computed(() => {
    frameToken.value
    return sim.value.patches
  })
  const history = computed(() => {
    frameToken.value
    return sim.value.history
  })
  const isFinished = computed(() => {
    const s = stats.value
    if (modelId.value === 'contact') {
      return s.susceptible === 0 && s.infected > 0
    }
    return s.infected === 0 && s.exposed === 0 && s.tick > 0
  })

  function bump(): void {
    frameToken.value += 1
  }

  function reset(width?: number, height?: number): void {
    sim.value.setParams({ ...params })
    sim.value.setModel(currentModel.value.id)
    if (width && height) {
      sim.value.reset(width, height)
    } else {
      sim.value.reset()
    }
    bump()
  }

  function setModelIndex(index: number): void {
    modelIndex.value = Math.max(0, Math.min(MODEL_STAGES.length - 1, index))
    reset()
  }

  function nextModel(): void {
    if (modelIndex.value < MODEL_STAGES.length - 1) {
      setModelIndex(modelIndex.value + 1)
    }
  }

  function prevModel(): void {
    if (modelIndex.value > 0) {
      setModelIndex(modelIndex.value - 1)
    }
  }

  function stepOnce(): void {
    const ticks = Math.max(1, Math.round(params.ticksPerFrame))
    for (let i = 0; i < ticks; i += 1) {
      sim.value.step()
    }
    bump()
  }

  function play(): void {
    if (running.value) return
    running.value = true
    lastTs = performance.now()

    const loop = (ts: number) => {
      if (!running.value) return
      // Cap to ~60fps but allow multiple ticks
      if (ts - lastTs >= 16) {
        stepOnce()
        lastTs = ts
        if (isFinished.value) {
          running.value = false
          bump()
          return
        }
      }
      rafId = requestAnimationFrame(loop)
    }
    rafId = requestAnimationFrame(loop)
  }

  function pause(): void {
    running.value = false
    if (rafId) cancelAnimationFrame(rafId)
  }

  function toggle(): void {
    if (running.value) pause()
    else play()
  }

  function applyParam<K extends keyof SimulationParams>(key: K, value: SimulationParams[K]): void {
    params[key] = value
    // Live-tweakable without full reset
    const liveKeys: Array<keyof SimulationParams> = [
      'infectionRadius',
      'infectionProbability',
      'recoveryProbability',
      'incubationTicks',
      'fatalityProbability',
      'immunityWaningTicks',
      'vaccinationRate',
      'vaccineEfficacy',
      'contactReduction',
      'withinGroupMultiplier',
      'travelProbability',
      'ticksPerFrame',
      'showRadius',
      'showTrails',
      'agentRadius',
    ]
    if (liveKeys.includes(key)) {
      sim.value.setParams({ [key]: value })
      bump()
      return
    }
    // Structural params need a reset
    pause()
    reset()
  }

  function resize(width: number, height: number): void {
    const wasRunning = running.value
    pause()
    sim.value.setParams({ ...params })
    sim.value.modelId = currentModel.value.id as ModelId
    sim.value.reset(width, height)
    bump()
    if (wasRunning) play()
  }

  watch(isFinished, (done) => {
    if (done) pause()
  })

  onUnmounted(() => pause())

  return {
    modelIndex,
    modelId,
    currentModel,
    models: MODEL_STAGES,
    params,
    running,
    stats,
    agents,
    patches,
    history,
    isFinished,
    reset,
    setModelIndex,
    nextModel,
    prevModel,
    stepOnce,
    play,
    pause,
    toggle,
    applyParam,
    resize,
    bump,
    sim,
  }
}

export type SimulationApi = ReturnType<typeof useSimulation>
