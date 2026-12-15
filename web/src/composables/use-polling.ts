import { onMounted, onUnmounted, ref } from "vue";

export function usePolling(task: () => Promise<unknown>, intervalMs: number) {
    const paused = ref(false)
    let timer: ReturnType<typeof setInterval> | undefined
    let running = false

    async function tick() {
        if (running || paused.value || document.hidden) return
        running = true
        try {
            await task()
        }
        finally {
            running = false
        }
    }

    onMounted(() => {
        tick()
        timer = setInterval(tick, intervalMs)
    })

    onUnmounted(() => clearInterval(timer))

    return { paused, refresh: task }
}