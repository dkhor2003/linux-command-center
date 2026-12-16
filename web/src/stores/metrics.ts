import { computed, ref } from "vue";
import { defineStore } from "pinia";
import Api from "@/services/api";
import type { Overview, Temperatures } from "@shared/api";

// Samples kept for the charts, 2 minutes at one every 2 seconds
const HISTORY_LENGTH = 60 
const INTERVAL_MS = 2_000

// Returns a new array with the value added, keeping only the newest HISTORY_LENGTH values
const append = (history: number[], value: number) => [...history, value].slice(-HISTORY_LENGTH)

export const useMetricsStore = defineStore('metrics', () => {
    const overview = ref<Overview | null>(null)
    const temperatures = ref<Temperatures | null>(null)
    const error = ref<string | null>(null)

    const cpuHistory = ref<number[]>([])
    const memoryHistory = ref<number[]>([])
    const rxHistory = ref<number[]>([])

    const connected = computed(() => overview.value !== null && error.value === null)

    async function sample() {
        const [data, err] = await Api.overview()
        if (!data) {
            error.value = err.message
            return
        }
        error.value = null
        overview.value = data
        cpuHistory.value = append(cpuHistory.value, data.cpu.percent)
        memoryHistory.value = append(memoryHistory.value, data.memory.percent)
        rxHistory.value = append(rxHistory.value, data.network.rxBytesPerSec)
    }

    async function fetchTemperatures() {
        const [data] = await Api.temperatures()
        if (data) temperatures.value = data
    }

    let timer: ReturnType<typeof setInterval> | undefined

    function start() {
        if (timer) return
        sample()
        fetchTemperatures()
        timer = setInterval(() => {
            if (document.hidden) return
            sample()
            fetchTemperatures()
        }, INTERVAL_MS)
    }

    function stop() {
        clearInterval(timer)
        timer = undefined
    }

    return {
        overview,
        temperatures,
        error,
        connected,
        cpuHistory,
        memoryHistory,
        rxHistory,
        start,
        stop
    }
})