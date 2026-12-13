import type { CommandCount } from "../../../shared/api";

export function commandName(line: string): string | null {
    let text = line.trim()
    if (!text || text.startsWith('#')) return null

    const zsh = text.match(/^: \d+:\d+;(.*)$/)
    if (zsh) text = zsh[1]!.trim()

    const words = text.split(/\s+/).filter((word) => !/^[A-Za-z_][A-Za-z0-9_]*=/.test(word))
    if (words[0] === 'sudo') words.shift()

    const name = words[0]
    if (!name) return null
    return name.split('/').pop() ?? name  // usr/bin/git --> git
}

export function countCommands(lines: string[], limit = 15): { total: number; top: CommandCount[] } {
    const counts = new Map<string, number>()
    let total = 0

    for (const line of lines) {
        const name = commandName(line)
        if (!name) continue
        total++
        counts.set(name, (counts.get(name) ?? 0) + 1)
    }

    const top = [...counts.entries()]
        .map(([command, count]) => ({ command, count }))
        .sort((a, b) => b.count - a.count || a.command.localeCompare(b.command))
        .slice(0, limit)

    return { total, top }
}