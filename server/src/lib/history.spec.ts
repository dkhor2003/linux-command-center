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
})