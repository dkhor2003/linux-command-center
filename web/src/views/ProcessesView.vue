<template>
  <div class="d-flex flex-wrap align-center ga-4 mb-4">
    <v-text-field
      v-model="search"
      placeholder="Filter by name, user or command"
      prepend-inner-icon="mdi-magnify"
      density="compact"
      variant="outlined"
      hide-details
      clearable
      class="process-search"
    />
    <v-btn-toggle v-model="sort" mandatory density="compact" variant="outlined" divided>
      <v-btn value="cpu">
        Top CPU
      </v-btn>
      <v-btn value="mem">
        Top Memory
      </v-btn>
    </v-btn-toggle>
    <v-spacer/>
    <v-btn
      :prepend-icon="paused ? 'mdi-play' : 'mdi-pause'"
      variant="tonal"
      @click="paused = !paused"
    >
      {{ paused ? 'Resume' : 'Pause' }}
    </v-btn>
  </div>

  <v-alert v-if="error" type="error" variant="tonal" class="mb-4">
    {{ error }}
  </v-alert>

  <v-data-table
    :headers="HEADERS"
    :items="processes"
    :search="search ?? ''"
    :loading="loading && !processes.length"
    item-value="pid"
    density="compact"
    :items-per-page="25"
    no-data-text="No processes match"
  >
    <template #[`item.cpuPercent`]="{ value }">
      <v-chip :color="usageColor(value)" size="small" variant="tonal">
        {{ value }}%
      </v-chip>
    </template>
    <template #[`item.memRssBytes`]="{ value }">
      {{ formatBytes(value) }}
    </template>
    <template #[`item.command`]="{ value }">
      <span class="process-command" :title="value">
        {{ value }}
      </span>
    </template>
  </v-data-table>

  <div class="text-caption text-medium-emphasis mt-2">
    Showing the top 100 by {{ sort === 'cpu' ? 'CPU' : 'memory' }}, refreshed every 5 seconds.
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import { usePolling } from '@/composables/use-polling';
import { formatBytes, usageColor } from '@/helpers/format';
import Api from '@/services/api';
import type { ProcessInfo } from '@shared/api';
import process from 'node:process';

const HEADERS = [
  { title: 'PID', key: 'pid', width: 90 },
  { title: 'Name', key: 'name' },
  { title: 'User', key: 'user' },
  { title: 'CPU', key: 'cpuPercent', align: 'end' as const },
  { title: 'Mem %', key: 'memPercent', align: 'end' as const },
  { title: 'Memory', key: 'memRssBytes', align: 'end' as const },
  { title: 'Command', key: 'command', sortable: false }
]

const processes = ref<ProcessInfo[]>([])
const loading = ref(false)
const error = ref<string | null>(null)
const search = ref<string | null>('')
const sort = ref<'cpu' | 'mem'>('cpu')

async function load() {
  loading.value = true
  const [data, err] = await Api.processes(sort.value, 100)
  loading.value = false
  error.value = err ? err.message : null
  if (data) processes.value = data
}

const { paused } = usePolling(load, 5_000)

// Reload at once when the sort changes, instead of waiting for the next tick
watch(sort, load)
</script>

<style scoped>
.process-search {
  flex: 1 1 280px;
}

.process-command {
  display: inline-block;
  max-width: 420px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  vertical-align: middle;
  font-family: monospace;
  font-size: 0.8rem;
}
</style>
