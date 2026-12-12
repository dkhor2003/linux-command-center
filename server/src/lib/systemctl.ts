
// Parses the output of `systemctl show <unit> --property=A,B,C`, which looks like:
//   ActiveState=active
//   SubState=running 
export function parseShow(output: string): Record<string, string> {
    const result: Record<string, string> = {}
    for (const line of output.split('\n')) {
        const index = line.indexOf('=')
        if (index > 0) result[line.slice(0, index)] = line.slice(index + 1).trim()
    }
    return result
}