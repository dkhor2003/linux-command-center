import type { CommandCount } from "../../../shared/api";

// Leading VAR=value words, where the value may be quoted and contain spaces
const ASSIGNMENTS = /^(?:[A-Za-z_][A-Za-z0-9_]*=(?:"(?:\\.|[^"\\])*"|'[^']*'|\\.|[^\s"'\\])*(?:\s+|$))+/s
// sudo and its options, some of which take a value (sudo -u root ls)
const SUDO = /^sudo\s+(?:-[A-Za-z]*[CDghpRrTtUu]\s+\S+\s+|-\S+\s+)*(?=[^\s-])/
const COMMAND_NAME = /^(?:[\w.+@~][\w.+@~-]*|\[\[?)$/

export function commandName(entry: string): string | null {
    let text = entry.trim()
    if (!text || text.startsWith('#')) return null

    text = text
        .replace(/^: \d+:\d+;/, '')  // zsh timestamp
        .replace(/^[\s(]+/, '')
        .replace(ASSIGNMENTS, '')
        .replace(SUDO, '')
        .replace(ASSIGNMENTS, '')  // sudo VAR=value cmd

    const word = text.match(/^[^\s;|&<>()]+/)?.[0]
    const name = word?.split('/').pop()  // usr/bin/git --> git
    return name && COMMAND_NAME.test(name) ? name : null
}

// Index of the last line of the command starting at `start`. A command runs past its
// first line while a quote, backslash continuation or heredoc is still open.
function commandEnd(lines: string[], start: number): number {
    let quote = ''

    for (let i = start; i < lines.length; i++) {
        const line = lines[i]!
        let continued = false
        let heredoc: RegExpMatchArray | null = null

        for (let j = 0; j < line.length; j++) {
            const char = line[j]!
            if (char === '\\' && quote !== "'") {
                continued = j === line.length - 1
                j++
            }
            else if (quote) {
                if (char === quote) quote = ''
            }
            else if (char === '"' || char === "'") quote = char
            else if (char === '#' && (j === 0 || /\s/.test(line[j - 1]!))) break
            else if (line.startsWith('<<<', j)) j += 2
            else if (char === '<') heredoc ??= line.slice(j).match(/^<<(-?)\s*["'\\]?([A-Za-z_]\w*)/)
        }

        if (heredoc && !quote) {
            const [, dash, delimiter] = heredoc
            const end = lines.findIndex((body, k) =>
                k > i && (dash ? body.replace(/^\t+/, '') : body) === delimiter)
            return end === -1 ? start : end
        }
        if (!quote && !continued) return i
    }

    // Never closed, so don't let it swallow the rest of the history
    return start
}

export function countCommands(lines: string[], limit = 15): { total: number; top: CommandCount[] } {
    const counts = new Map<string, number>()
    let total = 0

    for (let i = 0; i < lines.length; i++) {
        // The shell can trim the file mid-command. Skip those leftover lines one at a time,
        // so that their closing quote isn't mistaken for an opening one.
        const name = commandName(lines[i]!)
        if (!name) continue
        total++
        counts.set(name, (counts.get(name) ?? 0) + 1)
        i = commandEnd(lines, i)
    }

    const top = [...counts.entries()]
        .map(([command, count]) => ({ command, count }))
        .sort((a, b) => b.count - a.count || a.command.localeCompare(b.command))
        .slice(0, limit)

    return { total, top }
}
