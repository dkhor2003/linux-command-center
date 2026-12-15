const UNITS = ['B', 'KB', 'MB', 'GB', 'TB', 'PB']

// 1536 -> '1.5 KB'.
export function formatBytes(bytes: number, digits = 1): string {
    if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'
    const exponent = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), UNITS.length - 1)
    const value = bytes / 1024 ** exponent
    return `${value.toFixed(exponent === 0 ? 0 : digits)} ${UNITS[exponent]}`
}

export function formatRate(bytesPerSec: number): string {
    return `${formatBytes(bytesPerSec)}/s`
}

// 93784 -> '1d 2h 3m'
export function formatUptime(totalSeconds: number): string {
    const days = Math.floor(totalSeconds / 86_400)
    const hours = Math.floor((totalSeconds % 86_400) / 3_600)
    const minutes = Math.floor((totalSeconds % 3_600) / 60)
    return [days && `${days}d`, (days || hours) && `${hours}h`, `${minutes}m`]
        .filter(Boolean)
        .join(' ')
}

// Theme color for a usage percentage: green, then orange from 70%, red from 90%.
export function usageColor(percent: number): 'success' | 'warning' | 'error' {
    if (percent >= 90) return 'error'
    if (percent >= 70) return 'warning'
    return 'success'
}

// Theme color for a systemd ActiveState
export function serviceColor(activeState: string, installed: boolean): string {
    if (!installed) return 'grey'
    if (activeState === 'active') return 'success'
    if (activeState === 'failed') return 'error'
    if (activeState.endsWith('ing')) return 'info' // activating, deactivating, reloading
    return 'warning'
}