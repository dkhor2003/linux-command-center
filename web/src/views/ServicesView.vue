<template>
  <v-alert v-if="error" type="error" variant="tonal" class="mb-4">
    {{ error }}
  </v-alert>

  <v-card variant="outlined">
    <v-table>
      <thead>
        <tr>
          <th>Service</th>
          <th>Status</th>
          <th>Starts at boot</th>
          <th class="text-end">Actions</th>
        </tr>
      </thead>
      <tbody>
        <tr v-if="!services">
          <td colspan="4">
            <v-skeleton-loader type="table-row@3"/>
          </td>
        </tr>
        <tr v-for="service in services" :key="service.id">
          <td>
            <div class="font-weight-medium">
              {{ service.label }}
            </div>
            <div class="text-caption text-medium-emphasis">
              {{ service.unit }}
            </div>
          </td>
          <td>
            <v-chip :color="serviceColor(service.activeState, service.installed)" size="small">
              {{ service.installed ? `${service.activeState}` : 'not installed' }}
            </v-chip>
          </td>
          <td>
            {{ service.enabled || '-' }}
          </td>
          <td class="text-end">
            <v-btn
              v-for="action in service.allowedActions"
              :key="action"
              :prepend-icon="ACTION_ICONS[action]"
              :disabled="!service.installed || busy !== null"
              :loading="busy === `${service.id}:${action}`"
              size="small"
              variant="tonal"
              class="ms-2"
              @click="ask(service, action)"
            >
              {{ action }}
            </v-btn>
          </td>
        </tr>
      </tbody>
    </v-table>
  </v-card>

  <div class="text-caption text-medium-emphasis mt-2">
    Only services listed in <code>server/src/config.ts</code> appear here. Status refreshes every 10 seconds.
  </div>

  <!-- Confirmation -->
  <v-dialog v-model="confirmOpen" max-width="440">
    <v-card v-if="pending" :title="`${capitalize(pending.action)} ${pending.service.label}?`">
      <v-card-text>
        This runs <code>sudo systemctl {{ pending.action }} {{ pending.service.unit }}</code> on this machine.
        <template v-if="pending.action !== 'start'">
          Anything using {{ pending.service.label }} will be interrupted.
        </template>
      </v-card-text>
      <v-card-actions>
        <v-spacer/>
        <v-btn variant="text" @click="confirmOpen = false">
          Cancel
        </v-btn>
        <v-btn :color="pending.action === 'stop' ? 'error' : 'primary'" variant="flat" @click="run">
          {{ capitalize(pending.action) }}
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>

  <v-snackbar v-model="snackbar.show" :color="snackbar.color" timeout="5000">
    {{ snackbar.text }}
  </v-snackbar>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue';
import { usePolling } from '@/composables/use-polling';
import { serviceColor } from '@/helpers/format';
import Api from '@/services/api';
import type { ServiceAction, ServiceStatus } from '@shared/api';

const ACTION_ICONS: Record<ServiceAction, string> = {
  start: 'mdi-play',
  stop: 'mdi-stop',
  restart: 'mdi-restart'
}

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

const services = ref<ServiceStatus[] | null>(null)
const error = ref<string | null>(null)

async function load() {
  const [data, err] = await Api.services()
  error.value = err ? err.message : null
  if (data) services.value = data
}

usePolling(load, 10_000)

// Actions
const confirmOpen = ref(false)
const pending = ref<{ service: ServiceStatus; action: ServiceAction } | null>(null)
const busy = ref<string | null>(null)
const snackbar = reactive({ show: false, text: '', color: 'success' })

function ask(service: ServiceStatus, action: ServiceAction) {
  pending.value = { service, action }
  confirmOpen.value = true
}

async function run() {
  if (!pending.value) return
  const { service, action } = pending.value
  confirmOpen.value = false
  busy.value = `${service.id}:${action}`

  const [updated, err] = await Api.serviceAction(service.id, action)
  busy.value = null

  if (updated && services.value) {
    services.value = services.value.map((each) => (each.id === updated.id ? updated : each))
  }
  Object.assign(snackbar, {
    show: true,
    text: updated ? `${service.label}: ${updated.activeState}` : err?.message,
    color: updated ? 'success' : 'error'
  })
}
</script>