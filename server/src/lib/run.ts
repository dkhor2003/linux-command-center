import { execFile } from "node:child_process";
import { promisify } from "node:util";

// promisify turns execFile into one that returns a Promise,
// so it can be awaited.
const execFileAsync = promisify(execFile)

export interface RunResult {
    ok: boolean
    stdout: string
    stderr: string
}

// Runs a program directly, without a shell. Arguments are passed as an array,
// so nothing in them can be interpret as extra commands
export async function run(command: string, args: string[], timeoutMs=10_000): Promise<RunResult> {
    try {
        const { stdout, stderr } = await execFileAsync(command, args, { timeout: timeoutMs })
        return { ok: true, stdout, stderr }
    }
    catch(error) {
        const failed = error as { stdout?: string; stderr?: string; message: string }
        return { ok: false, stdout: failed.stdout ?? '', stderr: failed.stderr || failed.message }
    }
}