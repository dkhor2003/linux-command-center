import { readFile } from "node:fs/promises";
import { Router } from "express";
import { HISTORY_FILES } from "../config";
import { countCommands } from "../lib/history";
import type { TopCommands } from "../../../shared/api";

export const commandsRouter = Router()

commandsRouter.get('/top', async (req, res) => {
    const limit = Math.min(Number(req.query.limit) || 15, 50)

    for (const file of HISTORY_FILES) {
        try {
            const text = await readFile(file, 'utf8')
            const { total, top } = countCommands(text.split('\n'), limit)
            const body: TopCommands = { historyFile: file, totalCommands: total, commands: top }
            return res.json(body) 
        }
        catch {
            // File missing or unreadable, try the next one
        }
    }

    const empty: TopCommands = { historyFile: null, totalCommands: 0, commands: [] }
    res.json(empty)
})