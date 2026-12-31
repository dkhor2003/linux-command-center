import { describe, expect, it } from 'vitest'
import { commandName, countCommands } from './history'

describe('commandName', () => {
    it('takes the program name from a history line', () => {
        expect(commandName('git status')).toBe('git')
        expect(commandName('sudo apt update')).toBe('apt')
        expect(commandName('NODE_ENV=prod npm start')).toBe('npm')
        expect(commandName('/usr/bin/python3 script.py')).toBe('python3')
        expect(commandName(': 1700000000:0;ls -la')).toBe('ls')
    })

    it('skips blank lines and bash timestamps', () => {
        expect(commandName('')).toBeNull()
        expect(commandName('#1700000000')).toBeNull()
    })

    it('handles quoted env values, subshells and trailing operators', () => {
        expect(commandName('MSG="hello world" npm start')).toBe('npm')
        expect(commandName('(cd web && npm test)')).toBe('cd')
        expect(commandName('ls; pwd')).toBe('ls')
    })

    it('skips sudo options', () => {
        expect(commandName('sudo -n systemctl restart nginx')).toBe('systemctl')
        expect(commandName('sudo -u root ls')).toBe('ls')
        expect(commandName('sudo -E NODE_ENV=prod npm start')).toBe('npm')
        expect(commandName('sudo -l')).toBe('sudo')
    })

    it('rejects text that cannot be a command name', () => {
        expect(commandName('"on": true')).toBeNull()
        expect(commandName('},')).toBeNull()
        expect(commandName("}'")).toBeNull()
    })
})

describe('countCommands', () => {
    it('counts and sorts, most used first', () => {
        const result = countCommands(['git status', 'ls', 'git push', 'sudo git log', ''])
        expect(result.total).toBe(4)
        expect(result.top).toEqual([
            { command: 'git', count: 3 },
            { command: 'ls', count: 1}
        ])
    })

    const names = (history: string) =>
        countCommands(history.split('\n')).top.map(({ command, count }) => `${command}:${count}`)

    const curl = `curl -X POST http://localhost -d '{
    "sport": "golf",
    "output": {
      "on": true
    }
  }'`

    it('counts a multi-line quoted argument as one command', () => {
        const result = countCommands(`${curl}\n${curl}\ngit status`.split('\n'))
        expect(result.total).toBe(3)
        expect(result.top).toEqual([
            { command: 'curl', count: 2 },
            { command: 'git', count: 1 }
        ])
    })

    it('does not count body lines that look like commands', () => {
        expect(names('git commit -m "subject\n\nnpm is mentioned here"\nls')).toEqual(['git:1', 'ls:1'])
    })

    it('ignores apostrophes in double quotes, comments and escapes', () => {
        expect(names(`git commit -m "doesn't work"\nls # don't\n# can't\necho it\\'s\npwd`))
            .toEqual(['echo:1', 'git:1', 'ls:1', 'pwd:1'])
    })

    it('joins backslash continuations and heredocs', () => {
        expect(names('docker run \\\n  image\ncat <<EOF > file\nnpm inside\nEOF\nls'))
            .toEqual(['cat:1', 'docker:1', 'ls:1'])
    })

    it('reads multi-line zsh entries', () => {
        expect(names(": 1700000000:0;curl -d '{\\\n\"on\": true\\\n}'\n: 1700000001:0;ls"))
            .toEqual(['curl:1', 'ls:1'])
    })

    it('recovers when the file was trimmed in the middle of an entry', () => {
        const tail = curl.split('\n').slice(2).join('\n')
        expect(names(`${tail}\ngit status\n${curl}\nls`)).toEqual(['curl:1', 'git:1', 'ls:1'])
    })

    it('keeps later commands when a quote is never closed', () => {
        expect(names("echo it's\ngit status\nls")).toEqual(['echo:1', 'git:1', 'ls:1'])
    })
})
