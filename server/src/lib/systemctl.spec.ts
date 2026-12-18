import { describe, expect, it } from "vitest";
import { parseShow } from "./systemctl";

describe('parseShow', () => {
    it('reads key=value lines', () => {
        const output = 'LoadState=loaded\nActiveState=active\nDescription=A=B service\n'
        expect(parseShow(output)).toEqual({
            LoadState: 'loaded',
            ActiveState: 'active',
            Description: 'A=B service' // only the first = splits
        })
    })
})