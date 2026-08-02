<script setup lang="ts">
import type { SimulationStats } from '@/models/types'
import { STATE_COLORS, STATE_LABELS } from '@/models/types'

const props = defineProps<{
  stats: SimulationStats
  showExposed: boolean
  showDead: boolean
  showRecovered: boolean
  showVaccinated: boolean
}>()

function pct(n: number): string {
  if (props.stats.total === 0) return '0%'
  return `${Math.round((n / props.stats.total) * 100)}%`
}
</script>

<template>
  <div class="stats">
    <div class="stat-grid">
      <div class="stat">
        <span class="swatch" :style="{ background: STATE_COLORS.susceptible }" />
        <div>
          <div class="stat-label">{{ STATE_LABELS.susceptible }}</div>
          <div class="stat-value">{{ stats.susceptible }} <small>{{ pct(stats.susceptible) }}</small></div>
        </div>
      </div>

      <div v-if="showExposed" class="stat">
        <span class="swatch" :style="{ background: STATE_COLORS.exposed }" />
        <div>
          <div class="stat-label">{{ STATE_LABELS.exposed }}</div>
          <div class="stat-value">{{ stats.exposed }} <small>{{ pct(stats.exposed) }}</small></div>
        </div>
      </div>

      <div class="stat">
        <span class="swatch" :style="{ background: STATE_COLORS.infected }" />
        <div>
          <div class="stat-label">{{ STATE_LABELS.infected }}</div>
          <div class="stat-value">{{ stats.infected }} <small>{{ pct(stats.infected) }}</small></div>
        </div>
      </div>

      <div v-if="showRecovered" class="stat">
        <span class="swatch" :style="{ background: STATE_COLORS.recovered }" />
        <div>
          <div class="stat-label">{{ STATE_LABELS.recovered }}</div>
          <div class="stat-value">{{ stats.recovered }} <small>{{ pct(stats.recovered) }}</small></div>
        </div>
      </div>

      <div v-if="showVaccinated" class="stat">
        <span class="swatch" :style="{ background: STATE_COLORS.vaccinated }" />
        <div>
          <div class="stat-label">{{ STATE_LABELS.vaccinated }}</div>
          <div class="stat-value">{{ stats.vaccinated }} <small>{{ pct(stats.vaccinated) }}</small></div>
        </div>
      </div>

      <div v-if="showDead" class="stat">
        <span class="swatch" :style="{ background: STATE_COLORS.dead }" />
        <div>
          <div class="stat-label">{{ STATE_LABELS.dead }}</div>
          <div class="stat-value">{{ stats.dead }} <small>{{ pct(stats.dead) }}</small></div>
        </div>
      </div>
    </div>

    <div class="meta-row">
      <div class="meta"><span>Tick</span><strong>{{ stats.tick }}</strong></div>
      <div class="meta"><span>Peak I</span><strong>{{ stats.peakInfected }}</strong></div>
      <div class="meta"><span>Ever infected</span><strong>{{ stats.cumulativeInfected }}</strong></div>
    </div>
  </div>
</template>

<style scoped>
.stats {
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
}

.stat-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
  gap: 0.55rem;
}

.stat {
  display: flex;
  align-items: center;
  gap: 0.55rem;
  padding: 0.45rem 0.55rem;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.03);
}

.swatch {
  width: 0.65rem;
  height: 0.65rem;
  border-radius: 50%;
  flex-shrink: 0;
}

.stat-label {
  font-size: 0.68rem;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: rgba(200, 214, 206, 0.5);
}

.stat-value {
  font-size: 1rem;
  font-weight: 600;
  color: #e8efe9;
  font-variant-numeric: tabular-nums;
}

.stat-value small {
  font-size: 0.72rem;
  font-weight: 500;
  color: rgba(200, 214, 206, 0.5);
  margin-left: 0.2rem;
}

.meta-row {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}

.meta {
  display: flex;
  flex-direction: column;
  gap: 0.1rem;
  min-width: 4.5rem;
}

.meta span {
  font-size: 0.68rem;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: rgba(200, 214, 206, 0.45);
}

.meta strong {
  font-size: 0.95rem;
  color: #d8e4dc;
  font-variant-numeric: tabular-nums;
}
</style>
