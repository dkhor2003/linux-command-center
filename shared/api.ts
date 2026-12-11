// Type Definitions (shared for server and web app)

export interface Overview {
    hostname: string
    os: string  // e.g., Ubuntu 24.04.1 LTS
    kernel: string
    cpuModel: string
    uptimeSeconds: number
    loadAverage: [number, number, number] // 1, 5, and 15 minutes
    cpu: {
        percent: number  // usage across all cores
        perCore: number[]
    }
    memory: {
        totalBytes: number
        usedBytes: number
        percent: number
        swapTotalBytes: number
        swapUsedBytes: number
    }
    network: {
        iface: string
        rxBytesPerSec: number
        txBytesPerSec: number
    }
}

export interface Temperatures {
    available: boolean  // false on WSL, VMs, or without sensor support
    mainC: number | null 
    maxC: number | null
    coresC: number[]
}

export interface Disk {
    mount: string
    device: string
    type: string 
    sizeBytes: number
    usedBytes: number
    percent: number 
}

export interface ProcessInfo {
    pid: number
    name: string
    user: string
    cpuPercent: number
    memPercent: number
    memRssBytes: number
    command: string
}

export type ServiceAction = 'start' | 'stop' | 'restart'

export interface ServiceStatus {
    id: string   // short name used in URLs, e.g., "docker"
    label: string
    unit: string  // systemd unit, e.g., "docker.service"
    installed: boolean
    activeState: string  // active, inactive, failed, activating, ...
    subState: string  // running, dead, exited, ...
    enabled: string  // enabled, disabled, static, ...
    description: string
    allowedActions: ServiceAction[]
}

export interface CommandCount {
    command: string
    count: number
}

export interface TopCommands {
    historyFile: string | null  // null when no history file found
    totalCommands: number
    commands: CommandCount[]
}

export interface ApiError {
    error: string
}