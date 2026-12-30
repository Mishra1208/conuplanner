// Places the stops of a prerequisite map in rows, so that a line never runs through a stop it does not serve.

/** Rows from the first courses down to the course itself. A slot is { stop } or { pass: key }, a gap where the line of `key` runs through. */
export function rowsOf({ stops, lines }, perRow) {
    const order = new Map(stops.map((s, i) => [s.key, i]));
    const up = [[stops[0].key]]; // built from the bottom row up
    const top = Math.max(...stops.map((s) => s.level));
    for (let level = 1; level <= top; level++) {
        const below = up.at(-1);
        const at = (key) => {
            const spots = lines.filter((l) => l.from === key).map((l) => below.indexOf(l.to)).filter((i) => i >= 0);
            return spots.length ? spots.reduce((a, b) => a + b) / spots.length : below.length / 2;
        };
        const keys = stops.filter((s) => s.level === level).map((s) => s.key).sort((a, b) => at(a) - at(b) || order.get(a) - order.get(b));
        const rows = Math.ceil(keys.length / perRow);
        for (let r = 0, start = 0; r < rows; r++) {
            const size = Math.ceil((keys.length - start) / (rows - r));
            up.push(keys.slice(start, start + size));
            start += size;
        }
    }
    const rows = up.reverse();
    const rowOf = new Map(rows.flatMap((row, i) => row.map((key) => [key, i])));
    const slots = rows.map((row) => row.map((key) => ({ stop: key })));
    // A line that skips rows gets a gap in each of them, next to where it is going.
    for (const from of new Set(lines.map((l) => l.from))) {
        const last = Math.max(...lines.filter((l) => l.from === from).map((l) => rowOf.get(l.to)));
        for (let r = rowOf.get(from) + 1; r < last; r++) {
            const left = rows[rowOf.get(from)].indexOf(from) < rows[rowOf.get(from)].length / 2;
            slots[r][left ? 'unshift' : 'push']({ pass: from });
        }
    }
    return { slots, rowOf };
}

/** Straight down, across just above the next stop, and down again, with round corners. */
export function bend([x1, y1], [x2, y2], across) {
    const dx = x2 - x1;
    if (Math.abs(dx) < 1.5) return `L ${x2} ${y2}`;
    const r = Math.min(11, Math.abs(dx) / 2, Math.max(0, across - y1), Math.max(0, y2 - across));
    const s = Math.sign(dx);
    return `L ${x1} ${across - r} Q ${x1} ${across} ${x1 + s * r} ${across} L ${x2 - s * r} ${across} Q ${x2} ${across} ${x2} ${across + r} L ${x2} ${y2}`;
}
