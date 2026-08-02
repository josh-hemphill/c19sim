<script setup lang="ts">
import { computed } from 'vue'
import type { ModelDefinition, SimulationParams } from '@/models/types'

const props = defineProps<{
  params: SimulationParams
  model: ModelDefinition
  running: boolean
  isFinished: boolean
}>()

const emit = defineEmits<{
  update: [key: keyof SimulationParams, value: SimulationParams[keyof SimulationParams]]
  play: []
  pause: []
  reset: []
  step: []
}>()

interface ControlDef {
  key: keyof SimulationParams
  label: string
  hint: string
  min?: number
  max?: number
  step?: number
  kind: 'slider' | 'switch'
  suffix?: string
}

const ALL_CONTROLS: ControlDef[] = [
  { key: 'population', label: 'Population', hint: 'Number of agents in the system', min: 20, max: 400, step: 10, kind: 'slider' },
  { key: 'initialInfected', label: 'Initial infected', hint: 'Seed cases at reset', min: 1, max: 40, step: 1, kind: 'slider' },
  { key: 'speed', label: 'Movement speed', hint: 'How fast agents roam', min: 0.2, max: 3.5, step: 0.1, kind: 'slider' },
  { key: 'infectionRadius', label: 'Infection radius', hint: 'Contact distance for transmission', min: 4, max: 40, step: 1, kind: 'slider' },
  { key: 'infectionProbability', label: 'Infection chance', hint: 'Per-tick chance when in range', min: 0.01, max: 0.6, step: 0.01, kind: 'slider' },
  { key: 'recoveryProbability', label: 'Recovery chance', hint: 'Per-tick chance to recover', min: 0.001, max: 0.05, step: 0.001, kind: 'slider' },
  { key: 'incubationTicks', label: 'Incubation (ticks)', hint: 'Exposed duration before infectious', min: 5, max: 120, step: 5, kind: 'slider' },
  { key: 'fatalityProbability', label: 'Fatality chance', hint: 'Per-tick death risk while infected', min: 0, max: 0.02, step: 0.001, kind: 'slider' },
  { key: 'immunityWaningTicks', label: 'Immunity duration', hint: 'Ticks of protection after recovery/vax (0 = lifelong)', min: 0, max: 600, step: 20, kind: 'slider' },
  { key: 'vaccinationCoverage', label: 'Vaccine coverage', hint: 'Share vaccinated at reset (× efficacy)', min: 0, max: 0.95, step: 0.05, kind: 'slider' },
  { key: 'vaccinationRate', label: 'Vaccination rate', hint: 'Per-tick chance a susceptible gets a dose', min: 0, max: 0.02, step: 0.001, kind: 'slider' },
  { key: 'vaccineEfficacy', label: 'Vaccine efficacy', hint: 'All-or-nothing: fraction of doses that protect', min: 0, max: 1, step: 0.05, kind: 'slider' },
  { key: 'immobileFraction', label: 'Stay-home fraction', hint: 'Share of agents that do not move', min: 0, max: 0.9, step: 0.05, kind: 'slider' },
  { key: 'contactReduction', label: 'Contact reduction', hint: 'Shrinks infection radius (distancing / masking)', min: 0, max: 0.9, step: 0.05, kind: 'slider' },
  { key: 'groupCount', label: 'Groups / households', hint: 'Clusters with stronger mixing', min: 2, max: 20, step: 1, kind: 'slider' },
  { key: 'withinGroupMultiplier', label: 'Within-group ×', hint: 'Extra infection risk inside a group', min: 1, max: 8, step: 0.5, kind: 'slider' },
  { key: 'patchCount', label: 'Cities / patches', hint: 'Linked regions in the map', min: 2, max: 9, step: 1, kind: 'slider' },
  { key: 'travelProbability', label: 'Travel rate', hint: 'Chance an agent relocates each tick', min: 0, max: 0.03, step: 0.001, kind: 'slider' },
  { key: 'ticksPerFrame', label: 'Sim speed', hint: 'Ticks advanced per animation frame', min: 1, max: 8, step: 1, kind: 'slider' },
  { key: 'showRadius', label: 'Show infection radius', hint: 'Draw rings around infectious agents', kind: 'switch' },
  { key: 'showTrails', label: 'Motion trails', hint: 'Fade path history behind agents', kind: 'switch' },
]

const visibleControls = computed(() =>
  ALL_CONTROLS.filter((c) => props.model.controls.includes(c.key)),
)

function formatValue(control: ControlDef): string {
  const value = props.params[control.key]
  if (typeof value !== 'number') return String(value)
  const fractionalKeys: Array<keyof SimulationParams> = [
    'infectionProbability',
    'recoveryProbability',
    'fatalityProbability',
    'immobileFraction',
    'contactReduction',
    'vaccinationCoverage',
    'vaccinationRate',
    'vaccineEfficacy',
    'travelProbability',
  ]
  if (fractionalKeys.includes(control.key)) return value.toFixed(3)
  if (control.key === 'immunityWaningTicks' && value === 0) return 'lifelong'
  if (Number.isInteger(control.step) || Number.isInteger(value)) return String(value)
  return value.toFixed(1)
}

function onSlider(key: keyof SimulationParams, value: number | number[]): void {
  const next = Array.isArray(value) ? value[0]! : value
  emit('update', key, next)
}
</script>

<template>
  <div class="controls">
    <div class="playback">
      <v-btn
        :prepend-icon="running ? 'mdi-pause' : 'mdi-play'"
        color="primary"
        variant="flat"
        :disabled="isFinished && !running"
        @click="running ? emit('pause') : emit('play')"
      >
        {{ running ? 'Pause' : isFinished ? 'Finished' : 'Play' }}
      </v-btn>
      <v-btn
        prepend-icon="mdi-skip-next"
        variant="tonal"
        :disabled="running || isFinished"
        @click="emit('step')"
      >
        Step
      </v-btn>
      <v-btn
        prepend-icon="mdi-refresh"
        variant="tonal"
        @click="emit('reset')"
      >
        Reset
      </v-btn>
    </div>

    <div class="control-list">
      <div
        v-for="control in visibleControls"
        :key="control.key"
        class="control-row"
      >
        <template v-if="control.kind === 'switch'">
          <div class="switch-row">
            <div>
              <div class="control-label">{{ control.label }}</div>
              <div class="control-hint">{{ control.hint }}</div>
            </div>
            <v-switch
              :model-value="Boolean(params[control.key])"
              color="primary"
              hide-details
              density="compact"
              @update:model-value="emit('update', control.key, Boolean($event))"
            />
          </div>
        </template>
        <template v-else>
          <div class="control-head">
            <div>
              <div class="control-label">{{ control.label }}</div>
              <div class="control-hint">{{ control.hint }}</div>
            </div>
            <span class="control-value">{{ formatValue(control) }}</span>
          </div>
          <v-slider
            :model-value="Number(params[control.key])"
            :min="control.min"
            :max="control.max"
            :step="control.step"
            color="primary"
            track-color="rgba(180,200,190,0.15)"
            hide-details
            density="compact"
            @update:model-value="onSlider(control.key, $event)"
          />
        </template>
      </div>
    </div>
  </div>
</template>

<style scoped>
.controls {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.playback {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.control-list {
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
  max-height: min(52vh, 520px);
  overflow-y: auto;
  padding-right: 0.25rem;
}

.control-row {
  padding-bottom: 0.35rem;
  border-bottom: 1px solid rgba(180, 200, 190, 0.08);
}

.control-head,
.switch-row {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 0.75rem;
  margin-bottom: 0.15rem;
}

.control-label {
  font-size: 0.82rem;
  font-weight: 600;
  color: #e2ebe4;
}

.control-hint {
  font-size: 0.72rem;
  color: rgba(200, 214, 206, 0.5);
  line-height: 1.35;
}

.control-value {
  font-size: 0.8rem;
  font-variant-numeric: tabular-nums;
  color: #c4a35a;
  font-weight: 600;
  white-space: nowrap;
}
</style>
