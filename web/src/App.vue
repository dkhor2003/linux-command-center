<template>
  <v-app>
    <v-navigation-drawer permanent>
      <v-list-item
        title="Command Center"
        :subtitle="metrics.overview?.hostname ?? 'Connecting...'"
        prepend-icon="mdi-console"
        class="py-4"
      />
      <v-divider/>
      <v-list nav density="comfortable">
        <v-list-item
          v-for="item in NAV_ITEMS"
          :key="item.name"
          :to="{ name: item.name }"
          :prepend-icon="item.icon"
          :title="item.title"
          exact
        />
      </v-list>
    </v-navigation-drawer>

    <v-app-bar flat border="b">
      <v-app-bar-title>
        {{ currentTitle }}
      </v-app-bar-title>
      <template #append>
        <v-chip
          v-if="metrics.connected"
          color="success"
          variant="tonal"
          prepend-icon="mdi-lan-connect"
          class="me-4"
        >
          Live · CPU {{ metrics.overview?.cpu.percent.toFixed(0) }}%
        </v-chip>
        <v-chip
          v-else
          color="error"
          variant="tonal"
          prepend-icon="mdi-lan-disconnect"
          class="me-4"
        >
          API offline
        </v-chip>
      </template>
    </v-app-bar>

    <v-main>
      <v-container fluid class="pa-6">
        <v-alert 
          v-if="metrics.error"
          type="error"
          variant="tonal"
          class="mb-6"
        >
          Cannot reach the API server: {{ metrics.error }}. Is <code>npm run dev</code> running in the server folder?
        </v-alert>
        <RouterView />
      </v-container>
    </v-main>
  </v-app>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted } from 'vue';
import { RouterView, useRoute } from 'vue-router';
import { useMetricsStore } from './stores/metrics';

const NAV_ITEMS = [
  { name: 'overview', title: 'Overview', icon: 'mdi-view-dashboard' },
  { name: 'processes', title: 'Processes', icon: 'mdi-format-list-bulleted' },
  { name: 'disks', title: 'Disks', icon: 'mdi-harddisk' },
  { name: 'services', title: 'Services', icon: 'mdi-cog-play' },
  { name: 'commands', title: 'Top Commands', icon: 'mdi-console-line' }
]

const route = useRoute()
const metrics = useMetricsStore()

const currentTitle = computed(
  () => NAV_ITEMS.find((item) => item.name === route.name)?.title ?? 'Command Center'
)

// Start collecting metrics once, for the whole app
onMounted(() => metrics.start())
onUnmounted(() => metrics.stop())
</script>