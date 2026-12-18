<template>
  <v-alert v-if="error" type="error" variant="tonal" class="mb-4">
    {{ error }}
  </v-alert>

  <v-row v-if="!disks">
    <v-col v-for="n in 2" :key="n" cols="12" md="6">
      <v-skeleton-loader type="card"/>
    </v-col>
  </v-row>

  <template v-else>
    <!-- Summary across all disks -->
     <v-card variant="outlined" class="mb-6">
        <v-card-item>
          <v-card-title class="text-body-1">
            All disks
          </v-card-title>
          <v-card-subtitle>
            {{ formatBytes(totals.used) }} used of {{ formatBytes(totals.size) }} · {{ formatBytes(totals.size - totals.used) }} free
          </v-card-subtitle>
        </v-card-item>

        <!-- One stacked bar: each disk's used space as a share of all space -->
        <v-card-text>
          <div class="stacked-bar">
            <div
              v-for="(disk, index) in disks"
              :key="disk.mount"
              class="stacked-bar__part"
              :style="{
                width: `${(disk.usedBytes / totals.size) * 100}%`,
                background: `rgb(var(--v-theme-${PALETTE[index % PALETTE.length]}))`
              }"
              :title="`${disk.mount}: ${formatBytes(disk.usedBytes)}`"
            >
            </div>
          </div>
          <div class="d-flex flex-wrap ga-4 mt-3 text-caption">
            <span v-for="(disk, index) in disks" :key="disk.mount" class="d-flex align-center ga-1">
              <v-icon icon="mdi-square" size="small" :color="PALETTE[index % PALETTE.length]"/>
              {{ disk.mount }}
            </span>
          </div>
        </v-card-text>
     </v-card>

     <!-- One card per mount `-->
     <v-row>
      <v-col v-for="disk in disks" :key="disk.mount" cols="12" md="6" xl="4">
        <v-card variant="outlined">
          <v-card-item>
            <template #prepend>
              <v-progress-circular
                :model-value="disk.percent"
                :color="usageColor(disk.percent)"
                size="64"
                width="7"
              >
                {{ disk.percent.toFixed(0) }}%
              </v-progress-circular>
            </template>
            <v-card-title>
              {{ disk.mount }}
            </v-card-title>
            <v-card-subtitle>
              {{ disk.device }} · {{ disk.type }}
            </v-card-subtitle>
          </v-card-item>
          <v-card-text>
            {{ formatBytes(disk.usedBytes) }} used of {{ formatBytes(disk.sizeBytes) }}
            <span class="text-medium-emphasis">
              ({{ formatBytes(disk.sizeBytes - disk.usedBytes) }} free)
            </span>
          </v-card-text>
        </v-card>
      </v-col>
     </v-row>
  </template>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { usePolling } from '@/composables/use-polling';
import { formatBytes, usageColor } from '@/helpers/format';
import Api from '@/services/api';
import type { Disk } from '@shared/api';

const PALETTE = [
  'primary',
  'secondary',
  'info',
  'primary-darken-1',
  'secondary-darken'
]

const disks = ref<Disk[] | null>(null)
const error = ref<string | null>(null)

const totals = computed(() => ({
  size: disks.value?.reduce((sum, disk) => sum + disk.sizeBytes, 0) ?? 0,
  used: disks.value?.reduce((sum, disk) => sum + disk.usedBytes, 0) ?? 0
}))

async function load() {
  const [data, err] = await Api.disks()
  error.value = err ? err.message : null
  if (data) disks.value = data
}

// Disk usage changes slowly, poll every 30 seconds
usePolling(load, 30_000)
</script>

<style scoped>
.stacked-bar {
  display: flex;
  height: 16px;
  border-radius: 8px;
  overflow: hidden;
  background: rgba(var(--v-theme-on-surface), 0.15);
}

.stacked-bar__part {
  height: 100%;
}
</style>