// Machine metrics endpoints

import os from 'node:os';
import { Router } from 'express';
import si from 'systeminformation';
import { IGNORED_FS_TYPES, IGNORED_MOUNT_PREFIXES } from '../config';
import type { Disk, Overview, ProcessInfo, Temperatures } from '../../../shared/api';

export const systemRouter = Router();

const round = (value: number, digits = 1) => Number(value.toFixed(digits));

systemRouter.get('/overview', async (_req, res) => {

    // Run independent lookups at the same time
    const [load, mem, osInfo, cpu, iface] = await Promise.all([
        si.currentLoad(),
        si.mem(),
        si.osInfo(),
        si.cpu(),
        si.networkInterfaceDefault()
    ])

    const [net] = await si.networkStats(iface)
    const usedBytes = mem.total - mem.available

    const overview: Overview = {
        hostname: osInfo.hostname,
        os: `${osInfo.distro} ${osInfo.release}`.trim(),
        kernel: osInfo.kernel,
        cpuModel: `${cpu.manufacturer} ${cpu.brand}`.trim(),
        uptimeSeconds: os.uptime(),
        loadAverage: os.loadavg().map((value) => round(value, 2)) as [number, number, number],
        cpu: {
            percent: round(load.currentLoad),
            perCore: load.cpus.map((core) => round(core.load))
        },
        memory: {
            totalBytes: mem.total,
            usedBytes,
            percent: round((usedBytes / mem.total) * 100),
            swapTotalBytes: mem.swaptotal,
            swapUsedBytes: mem.swapused
        },
        network: {
            iface,
            rxBytesPerSec: Math.max(0, net?.rx_sec ?? 0),
            txBytesPerSec: Math.max(0, net?.tx_sec ?? 0)
        }
    }
    res.json(overview)
})

systemRouter.get('/temperatures', async (_req, res) => {
    const temp = await si.cpuTemperature()
    const valid = (value: number | null | undefined): value is number => 
        typeof value === 'number' && value > 0

    const temperatures: Temperatures = {
        available: valid(temp.main),
        mainC: valid(temp.main) ? round(temp.main) : null,
        maxC: valid(temp.max) ? round(temp.max) : null,
        coresC: temp.cores.filter(valid).map((value) => round(value))
    }

    res.json(temperatures)
})

systemRouter.get('/disks', async (_req, res) => {
    const filesystems  = await si.fsSize()

    const disks: Disk[] = filesystems
        .filter(
            (fs) => 
                fs.size > 0 &&
                !IGNORED_FS_TYPES.includes(fs.type) &&
                !IGNORED_MOUNT_PREFIXES.some((prefix) => fs.mount.startsWith(prefix))
        )
        .map((fs) => ({
            mount: fs.mount,
            device: fs.fs,
            type: fs.type,
            sizeBytes: fs.size,
            usedBytes: fs.used,
            percent: round(fs.use ?? 0)
        }))
        .sort((a, b) => a.mount.localeCompare(b.mount))

    res.json(disks)
})

systemRouter.get('/processes', async (req, res) => {
    const sort = req.query.sort === 'mem' ? 'mem' : 'cpu'
    const limit = Math.min(Number(req.query.limit) || 50, 200)
    const { list } = await si.processes()

    const processes: ProcessInfo[] = list
        .map((p) => ({
            pid: p.pid,
            name: p.name,
            user: p.user,
            cpuPercent: round(p.cpu),
            memPercent: round(p.mem),
            memRssBytes: p.memRss * 1024, // si reports kB
            command: [p.command, p.params].filter(Boolean).join(' ')
        }))
        .sort((a, b) => (sort === 'mem' ? b.memRssBytes - a.memRssBytes : b.cpuPercent - a.cpuPercent))
        .slice(0, limit)

    res.json(processes)
})

