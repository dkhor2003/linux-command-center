<template>

  <!--
    Before first sample arrives, four grey cards.
  -->
  <v-row v-if="!o">
    <v-col v-for="n in 4" :key="n" cols="12" md="6" xl="3">
      <v-skeleton-loader type="card"/>
    </v-col>
  </v-row>

  <template v-else>
    <v-row>
      <v-col cols="12" md="6", xl="3">
        <MetricCard
          title="CPU"
          icon="mdi-cpu-64-bit"
          :value="`${o.cpu.percent.toFixed(0)}%`"
          :detail="`${o.cpu.perCore.length} cores · load ${o.loadAverage.join(' / ')}`"
          :percent="o.cpu.percent"
          :color="usageColor(o.cpu.percent)"
          :history="metrics.cpuHistory"
          :min="0"
          :max="100"
        />
      </v-col>

      <v-col cols="12" md="6" xl="3">
        <MetricCard
          title="Memory"
          icon="mdi-memory"
          :value="`${o.memory.percent.toFixed(0)}%`"
          :detail="`${formatBytes(o.memory.usedBytes)} of ${formatBytes(o.memory.totalBytes)} · swap ${formatBytes(o.memory.swapUsedBytes)}`"
          :percent="o.memory.percent"
          :color="usageColor(o.memory.percent)"
          :history="metrics.memoryHistory"
          :min="0"
          :max="100"
        />
      </v-col>

      <v-col cols="12" md="6" xl="3">
        <MetricCard
          title="Network"
          icon="mdi-swap-vertical"
          :value="formatRate(o.network.rxBytesPerSec)"
          :detail="`${o.network.iface} · ↓ ${formatRate(o.network.rxBytesPerSec)}  ↑ ${formatRate(o.network.txBytesPerSec)}`"
          color="info"
          :history="metrics.rxHistory"
          :min="0"
        />
      </v-col>

      <v-col cols="12" md="6" xl="3">
        <MetricCard
          title="Temperature"
          icon="mdi-thermometer"
          :value="temps?.available ? `${temps.mainC}°C` : 'N/A'"
          :detail="temperatureDetail"
          :color="temps?.available ? usageColor(temps.maxC ?? temps.mainC ?? 0) : 'grey'"
        />
      </v-col>
    </v-row>

    <!-- Per core load -->
    <v-card variant="outlined" class="mt-6">
      <v-card-title class="text-body-1">
        CPU Cores
      </v-card-title>
      <v-card-text>
        <v-row density="compact">
          <v-col v-for="(load, index) in o.cpu.perCore" :key="index" cols="6" sm="4" md="3" lg="2">
            <div class="d-flex justify-space-between text-caption">
              <span>
                Core {{ index }}
              </span>
              <span>
                {{ load.toFixed(0) }}%
              </span>
            </div>
            <v-progress-linear :model-value="load" :color="usageColor(load)" height="6" rounded/>
          </v-col>
        </v-row>
      </v-card-text>
    </v-card>

    <!-- System details -->
    <v-card variant="outlined" class="mt-6">
      <v-card-title class="text-body-1">
        System
      </v-card-title>
      <v-table density="compact">
        <tbody>
          <tr>
            <td class="text-medium-emphasis">
              Hostname
            </td>
            <td>
              {{ o.hostname }}
            </td>
          </tr>
          <tr>
            <td class="text-medium-emphasis">
              Operating system
            </td>
            <td>
              {{ o.os }}
            </td>
          </tr>
          <tr>
            <td class="text-medium-emphasis">
              Kernel
            </td>
            <td>
              {{ o.kernel }}
            </td>
          </tr>
          <tr>
            <td class="text-medium-emphasis">
              CPU
            </td>
            <td>
              {{ o.cpuModel }}
            </td>
          </tr>
          <tr>
            <td class="text-medium-emphasis">
              Uptime
            </td>
            <td>
              {{ formatUptime(o.uptimeSeconds) }}
            </td>
          </tr>
        </tbody>
      </v-table>  
    </v-card>
  </template>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import MetricCard from '@/components/MetricCard.vue';
import { formatBytes, formatRate, formatUptime, usageColor } from '@/helpers/format';
import { useMetricsStore } from '@/stores/metrics';

// The store polls in the background (started in App.vue); this page only displays it
const metrics = useMetricsStore()
const o = computed(() => metrics.overview)
const temps = computed(() => metrics.temperatures)

const temperatureDetail = computed(() => {
  const t = temps.value
  if (!t) return 'Loading...'
  if (!t.available)
    return 'No sensors found (normal on WSL and VMs; on hardware install lm-sensors)'
  return `Hottest core ${t.maxC ?? t.mainC}°C · ${t.coresC.length} sensors`
})
</script>
