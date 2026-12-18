import { describe, expect, it } from 'vitest'
import { formatBytes, formatUptime, serviceColor, usageColor } from '../format'

describe('formatBytes', () => {
    it('uses 1024 steps', () => {
        expect(formatBytes(0)).toBe('0 B')
        expect(formatBytes(512)).toBe('512 B')
        expect(formatBytes(1536)).toBe('1.5 KB')
        expect(formatBytes(8 * 1024 ** 3)).toBe('8.0 GB')
    })
})

describe('formatUptime', () => {
    it('shows days, hours, and minutes', () => {
        expect(formatUptime(59)).toBe('0m')
        expect(formatUptime(3_660)).toBe('1h 1m')
        expect(formatUptime(93_784)).toBe('1d 2h 3m')
    })
})

describe('colors', () => {
    it('turns usage into green, orange, or red', () => {
        expect(usageColor(10)).toBe('success')
        expect(usageColor(75)).toBe('warning')
        expect(usageColor(95)).toBe('error')
    })

    it('greys out services that are not installed', () => {
        expect(serviceColor('inactive', false)).toBe('grey')
        expect(serviceColor('active', true)).toBe('success')
        expect(serviceColor('failed', true)).toBe('error')
    })
})