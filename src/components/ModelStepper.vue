<script setup lang="ts">
import type { ModelDefinition } from '@/models/types'

defineProps<{
  models: ModelDefinition[]
  modelIndex: number
}>()

const emit = defineEmits<{
  select: [index: number]
  prev: []
  next: []
}>()
</script>

<template>
  <div class="stepper">
    <div class="stepper-nav">
      <v-btn
        icon="mdi-chevron-left"
        variant="text"
        size="small"
        :disabled="modelIndex === 0"
        aria-label="Previous model"
        @click="emit('prev')"
      />
      <div class="stepper-title">
        <span class="step-label">Model {{ modelIndex + 1 }} / {{ models.length }}</span>
        <h2>{{ models[modelIndex]?.title }}</h2>
      </div>
      <v-btn
        icon="mdi-chevron-right"
        variant="text"
        size="small"
        :disabled="modelIndex === models.length - 1"
        aria-label="Next model"
        @click="emit('next')"
      />
    </div>

    <div class="stage-pills" role="tablist" aria-label="Model stages">
      <button
        v-for="(model, index) in models"
        :key="model.id"
        type="button"
        role="tab"
        class="stage-pill"
        :class="{ active: index === modelIndex, done: index < modelIndex }"
        :aria-selected="index === modelIndex"
        @click="emit('select', index)"
      >
        <span class="pill-index">{{ index + 1 }}</span>
        <span class="pill-name">{{ model.shortTitle }}</span>
      </button>
    </div>

    <p class="subtitle">{{ models[modelIndex]?.subtitle }}</p>
    <p class="description">{{ models[modelIndex]?.description }}</p>

    <div class="layers">
      <span
        v-for="layer in models[modelIndex]?.layers"
        :key="layer"
        class="layer-chip"
      >
        {{ layer }}
      </span>
    </div>
  </div>
</template>

<style scoped>
.stepper {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.stepper-nav {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.stepper-title {
  flex: 1;
  text-align: center;
}

.step-label {
  display: block;
  font-size: 0.7rem;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: rgba(200, 214, 206, 0.55);
  margin-bottom: 0.15rem;
}

.stepper-title h2 {
  margin: 0;
  font-family: 'Fraunces', Georgia, serif;
  font-weight: 600;
  font-size: 1.35rem;
  color: #e8efe9;
  letter-spacing: -0.02em;
}

.stage-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  justify-content: center;
}

.stage-pill {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.3rem 0.65rem;
  border-radius: 999px;
  border: 1px solid rgba(180, 200, 190, 0.18);
  background: transparent;
  color: rgba(200, 214, 206, 0.65);
  font-family: 'DM Sans', sans-serif;
  font-size: 0.75rem;
  font-weight: 500;
  cursor: pointer;
  transition: background 180ms ease, border-color 180ms ease, color 180ms ease, transform 180ms ease;
}

.stage-pill:hover {
  border-color: rgba(180, 200, 190, 0.4);
  color: #e8efe9;
}

.stage-pill.active {
  background: rgba(61, 139, 122, 0.25);
  border-color: rgba(61, 139, 122, 0.65);
  color: #d8f0e8;
  transform: translateY(-1px);
}

.stage-pill.done {
  border-color: rgba(91, 107, 140, 0.45);
  color: rgba(180, 190, 210, 0.85);
}

.pill-index {
  display: inline-grid;
  place-items: center;
  width: 1.1rem;
  height: 1.1rem;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.08);
  font-size: 0.65rem;
}

.subtitle {
  margin: 0;
  text-align: center;
  font-size: 0.9rem;
  color: #c4a35a;
  font-weight: 500;
}

.description {
  margin: 0;
  text-align: center;
  font-size: 0.85rem;
  line-height: 1.5;
  color: rgba(200, 214, 206, 0.72);
}

.layers {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
  justify-content: center;
}

.layer-chip {
  font-size: 0.7rem;
  padding: 0.2rem 0.55rem;
  border-radius: 4px;
  background: rgba(91, 107, 140, 0.22);
  color: rgba(200, 210, 230, 0.85);
}
</style>
