<template>
  <v-app>
    <v-navigation-drawer permanent>
      <v-list-item
        title="Command Center"
        subtitle="This machine"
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
    </v-app-bar>

    <v-main>
      <v-container fluid class="pa-6">
        <RouterView />
      </v-container>
    </v-main>
  </v-app>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { RouterView, useRoute } from 'vue-router';

const NAV_ITEMS = [
  { name: 'overview', title: 'Overview', icon: 'mdi-view-dashboard' },
  { name: 'processes', title: 'Processes', icon: 'mdi-format-list-bulleted' },
  { name: 'disks', title: 'Disks', icon: 'mdi-harddisk' },
  { name: 'services', title: 'Services', icon: 'mdi-cog-play' },
  { name: 'commands', title: 'Top Commands', icon: 'mdi-console-line' }
]

const route = useRoute()

const currentTitle = computed(
  () => NAV_ITEMS.find((item) => item.name === route.name)?.title ?? 'Command Center'
)
</script>