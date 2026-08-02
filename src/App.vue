<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useSimulation } from '@/composables/useSimulation'
import SimulationCanvas from '@/components/SimulationCanvas.vue'
import EpidemicChart from '@/components/EpidemicChart.vue'
import ModelStepper from '@/components/ModelStepper.vue'
import StatsPanel from '@/components/StatsPanel.vue'
import ParamsPanel from '@/components/ParamsPanel.vue'
import type { SimulationParams } from '@/models/types'
import { effectiveInfectionRadius } from '@/models/simulation'

const {
  modelIndex,
  modelId,
  currentModel,
  models,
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
  applyParam,
  resize,
} = useSimulation()

const frameToken = ref(0)

const showExposed = computed(() =>
  ['seir', 'structured', 'metapopulation'].includes(modelId.value),
)
const showRecovered = computed(() => modelId.value !== 'contact')
const showVaccinated = computed(() => modelId.value !== 'contact')
const showDead = computed(() => showExposed.value)
const modelShowsGroups = computed(() =>
  ['structured', 'metapopulation'].includes(modelId.value),
)
const modelShowsPatches = computed(() => modelId.value === 'metapopulation')
const drawnInfectionRadius = computed(() => effectiveInfectionRadius(params))

watch(stats, () => {
  frameToken.value += 1
}, { deep: true })

watch(modelIndex, () => {
  frameToken.value += 1
})

function onResize(width: number, height: number): void {
  resize(width, height)
  frameToken.value += 1
}

function onParamUpdate(key: keyof SimulationParams, value: SimulationParams[keyof SimulationParams]): void {
  applyParam(key, value)
  frameToken.value += 1
}

function onReset(): void {
  pause()
  reset()
  frameToken.value += 1
}

function onStep(): void {
  stepOnce()
  frameToken.value += 1
}
</script>

<template>
  <v-app class="spread-app">
    <div class="page">
      <header class="hero-brand">
        <div class="brand-mark" aria-hidden="true">
          <span class="dot s" />
          <span class="dot i" />
          <span class="dot r" />
        </div>
        <div class="brand-copy">
          <p class="eyebrow">Interactive epidemic models</p>
          <h1>Spread Lab</h1>
          <p class="lede">
            Watch infection move through populations — from a sealed room of dots to linked cities —
            as each model layer adds a more realistic rule.
          </p>
        </div>
      </header>

      <ModelStepper
        :models="models"
        :model-index="modelIndex"
        @select="setModelIndex"
        @prev="prevModel"
        @next="nextModel"
      />

      <div class="workspace">
        <section class="world-panel panel">
          <div class="panel-head">
            <h3>Live population</h3>
            <span class="status-pill" :class="{ live: running, done: isFinished }">
              {{ running ? 'Running' : isFinished ? 'Settled' : 'Ready' }}
            </span>
          </div>
          <div class="world-frame">
            <SimulationCanvas
              :agents="agents"
              :patches="patches"
              :infection-radius="drawnInfectionRadius"
              :agent-radius="params.agentRadius"
              :show-radius="params.showRadius"
              :show-trails="params.showTrails"
              :model-shows-groups="modelShowsGroups"
              :model-shows-patches="modelShowsPatches"
              :frame-token="frameToken"
              @resize="onResize"
            />
          </div>
          <EpidemicChart
            :history="history"
            :total="stats.total"
            :show-exposed="showExposed"
            :show-dead="showDead"
            :show-vaccinated="showVaccinated"
            :frame-token="frameToken"
          />
        </section>

        <aside class="side-panel">
          <section class="panel">
            <div class="panel-head">
              <h3>Population state</h3>
            </div>
            <StatsPanel
              :stats="stats"
              :show-exposed="showExposed"
              :show-dead="showDead"
              :show-recovered="showRecovered"
              :show-vaccinated="showVaccinated"
            />
          </section>

          <section class="panel">
            <div class="panel-head">
              <h3>Parameters</h3>
            </div>
            <ParamsPanel
              :params="params"
              :model="currentModel"
              :running="running"
              :is-finished="isFinished"
              @update="onParamUpdate"
              @play="play"
              @pause="pause"
              @reset="onReset"
              @step="onStep"
            />
          </section>
        </aside>
      </div>

      <footer class="site-foot">
        <p>
          Canvas rendering · Vue + Vuetify controls · Progressive models:
          Room → SIR → SEIR → Groups → Cities
        </p>
      </footer>
    </div>
  </v-app>
</template>

<style scoped>
.spread-app {
  background: transparent !important;
}

.page {
  width: min(1180px, calc(100% - 2rem));
  margin: 0 auto;
  padding: 1.5rem 0 2.5rem;
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.hero-brand {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 1.25rem;
  align-items: center;
  padding: 0.5rem 0 0.25rem;
  animation: rise-in 700ms ease both;
}

.brand-mark {
  position: relative;
  width: 72px;
  height: 72px;
}

.brand-mark .dot {
  position: absolute;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  animation: pulse-dot 2.8s ease-in-out infinite;
}

.brand-mark .s {
  background: #3d8b7a;
  left: 8px;
  top: 22px;
}

.brand-mark .i {
  background: #c45c4a;
  right: 10px;
  top: 10px;
  animation-delay: 0.4s;
}

.brand-mark .r {
  background: #5b6b8c;
  right: 18px;
  bottom: 8px;
  animation-delay: 0.8s;
}

.eyebrow {
  margin: 0 0 0.25rem;
  font-size: 0.72rem;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: rgba(200, 214, 206, 0.55);
}

.brand-copy h1 {
  margin: 0;
  font-family: var(--font-display);
  font-size: clamp(2.2rem, 5vw, 3.1rem);
  font-weight: 650;
  letter-spacing: -0.03em;
  line-height: 1.05;
  color: #f2f7f3;
}

.lede {
  margin: 0.55rem 0 0;
  max-width: 38rem;
  font-size: 1rem;
  line-height: 1.55;
  color: var(--ink-muted);
}

.workspace {
  display: grid;
  grid-template-columns: minmax(0, 1.55fr) minmax(280px, 0.9fr);
  gap: 1rem;
  align-items: start;
  animation: rise-in 800ms ease 80ms both;
}

.side-panel {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.panel {
  background: var(--bg-panel);
  border: 1px solid var(--line);
  border-radius: 8px;
  padding: 0.9rem 1rem 1rem;
  backdrop-filter: blur(10px);
}

.panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  margin-bottom: 0.75rem;
}

.panel-head h3 {
  margin: 0;
  font-size: 0.78rem;
  font-weight: 600;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: rgba(200, 214, 206, 0.55);
}

.world-frame {
  height: min(52vh, 520px);
  min-height: 360px;
  margin-bottom: 0.75rem;
}

.status-pill {
  font-size: 0.7rem;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  padding: 0.2rem 0.55rem;
  border-radius: 4px;
  background: rgba(200, 214, 206, 0.1);
  color: rgba(200, 214, 206, 0.7);
}

.status-pill.live {
  background: rgba(61, 139, 122, 0.22);
  color: #9fd4c4;
}

.status-pill.done {
  background: rgba(91, 107, 140, 0.28);
  color: #b8c2d8;
}

.site-foot {
  margin-top: 0.5rem;
  text-align: center;
}

.site-foot p {
  margin: 0;
  font-size: 0.75rem;
  color: rgba(200, 214, 206, 0.4);
}

@keyframes rise-in {
  from {
    opacity: 0;
    transform: translateY(12px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes pulse-dot {
  0%,
  100% {
    transform: scale(1);
    opacity: 0.85;
  }
  50% {
    transform: scale(1.12);
    opacity: 1;
  }
}

@media (max-width: 960px) {
  .workspace {
    grid-template-columns: 1fr;
  }

  .hero-brand {
    grid-template-columns: 1fr;
    justify-items: start;
  }
}

@media (max-width: 600px) {
  .page {
    width: min(100% - 1rem, 1180px);
    padding-top: 1rem;
  }

  .brand-copy h1 {
    font-size: 2rem;
  }

  .world-frame {
    min-height: 300px;
    height: 42vh;
  }
}
</style>
