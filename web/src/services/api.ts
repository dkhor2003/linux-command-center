import { error } from 'node:console';
import type { 
    ApiError,
    Disk,
    Overview,
    ProcessInfo,
    ServiceAction,
    ServiceStatus,
    Temperatures,
    TopCommands
} from "@shared/api";

// [data] on success, [null, error] on failure.
export type ApiResponse<T> = [T] | [null, Error]

async function request<T>(path: string, init: RequestInit = {}): Promise<ApiResponse<T>> {
    try {
        const response = await fetch(`/api${path}`, {
            ...init,
            headers: { 'X-Requested-By': 'command-center', ...init.headers }
        })

        const body = await response.json()
        if (!response.ok) throw new Error((body as ApiError).error ?? response.statusText)
        return [body as T]
    }
    catch (error) {
        return [null, error instanceof Error ? error : new Error(String(error))]
    }
}

const Api = {
    overview: () => request<Overview>('/system/overview'),
    temperatures: () => request<Temperatures>('/system/temperatures'),
    disks: () => request<Disk[]>('/system/disks'),
    processes: (sort: 'cpu' | 'mem' = 'cpu', limit = 50) => 
        request<ProcessInfo[]>(`/system/processes?sort=${sort}&limit=${limit}`),
    services: () => request<ServiceStatus[]>('/services'),
    serviceAction: (id: string, action: ServiceAction) => 
        request<ServiceStatus>(`/services/${encodeURIComponent(id)}/${action}`, { method: 'POST' }),
    topCommands: (limit = 15) => request<TopCommands>(`/commands/top?limit=${limit}`) 
}

export default Api