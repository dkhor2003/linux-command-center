import os from 'node:os'
import path from 'node:path'
import type { ServiceAction } from '../../shared/api'

export const HOST = '127.0.0.1'  // never 0.0.0.0, only this machine can connect
export const PORT = Number(process.env.PORT ?? 4000)

export interface ServiceConfig {
    id: string
    label: string
    unit: string
    actions: ServiceAction[]
}

// The onlt services the app may show or control. Edit this list for your machine.
// Every action listed here also needs a matching line in /etc/sudoers.d/command-center.
export const SERVICES: ServiceConfig[] = [
    {
        id: 'nginx',
        label: 'Nginx',
        unit: 'nginx.service',
        actions: ['start', 'stop', 'restart']
    }, 
    {
        id: 'docker',
        label: 'Docker',
        unit: 'docker.service',
        actions: ['start', 'stop', 'restart']
    }, 
    {
        id: 'ssh',
        label: 'SSH',
        unit: 'ssh.service',
        actions: ['restart'] // Restart only: stopping SSH on a remote machine would lock you out.
    }, 
    {
        id: 'cron',
        label: 'Cron',
        unit: 'cron.service',
        actions: ['restart']
    }, 
]

// Shell history files to read for Top Commands page, first match wins
export const HISTORY_FILES = [
    process.env.HISTFILE,
    path.join(os.homedir(), '.bash_history'),
    path.join(os.homedir(), '.zsh_history')
].filter((file): file is string => Boolean(file))

// Filesystems that are not real disks: hidden from the Disks page
export const IGNORED_FS_TYPES = ['overlay', 'tmpfs', 'devtmpfs', 'squashfs', 'efivarfs']
export const IGNORED_MOUNT_PREFIXES = ['/snap', '/usr/lib/wsl', '/mnt/wslg']