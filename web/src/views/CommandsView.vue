<template>
  <v-alert v-if="error" type="error" variant="tonal" class="mb-4">
    {{ error }}
  </v-alert>

  <v-skeleton-loader v-if="!data" type="list-item@6"/>

  <v-alert v-else-if="!data.historyFile" type="info" variant="tonal">
    No shell history file found. Bash writes <code>~/.bash_history</code> when a terminal closes.
  </v-alert>

  <v-card v-else variant="outlined">
    <v-card-item>
      <v-card-title class="text-body-1">
        Most used commands
      </v-card-title>
      <v-card-subtitle>
        {{ data.totalCommands.toLocaleString() }} commands in {{ data.historyFile }}
      </v-card-subtitle>

      <template #append>
        <v-btn icon="mdi-refresh" variant="text" aria-label="Reload" title="Reload" @click="load"/>
      </template>
    </v-card-item>

    <v-card-text>
      <div v-for="(item, index) in data.commands" :key="item.command" class="command-row">
        <span class="text-medium-emphasis">
          {{ index + 1 }}
        </span>
        <code>
          {{ item.command }}
        </code>
        <v-progress-linear
          :model-value="(item.count / maxCount) * 100"
          color="primary"
          height="14"
          rounded
        />
        <span class="text-end">
          {{ item.count }}
        </span>
      </div>
    </v-card-text>
  </v-card>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import Api from '@/services/api';
import type { TopCommands } from '@shared/api';

const data = ref<TopCommands | null>(null)
const error = ref<string | null>(null)

const maxCount = computed(() => data.value?.commands[0]?.count ?? 1)

async function load() {
  const [result, err] = await Api.topCommands(15)
  error.value = err ? err.message : null
  if (result) data.value = result
}

// History only changes when a terminal closes, so load once instead of polling
onMounted(load)
</script>

<style scoped>
.command-row {
  display: grid;
  grid-template-columns: 2rem 9rem 1fr 4rem;
  align-items: center;
  gap: 1rem;
  padding: 0.35rem 0;
}
</style>
