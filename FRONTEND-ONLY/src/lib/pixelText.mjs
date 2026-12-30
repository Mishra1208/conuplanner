// Letters 3 dots wide and 5 tall, one row per number (4 is the left dot, 1 the right one).
const GLYPHS = {
    A: [2, 5, 7, 5, 5], B: [6, 5, 6, 5, 6], C: [7, 4, 4, 4, 7], D: [6, 5, 5, 5, 6], E: [7, 4, 6, 4, 7], F: [7, 4, 6, 4, 4], G: [7, 4, 5, 5, 7],
    H: [5, 5, 7, 5, 5], I: [7, 2, 2, 2, 7], J: [1, 1, 1, 5, 7], K: [5, 5, 6, 5, 5], L: [4, 4, 4, 4, 7], M: [5, 7, 7, 5, 5], N: [6, 5, 5, 5, 5],
    O: [7, 5, 5, 5, 7], P: [7, 5, 7, 4, 4], Q: [7, 5, 5, 7, 1], R: [6, 5, 6, 5, 5], S: [7, 4, 7, 1, 7], T: [7, 2, 2, 2, 2], U: [5, 5, 5, 5, 7],
    V: [5, 5, 5, 5, 2], W: [5, 5, 7, 7, 5], X: [5, 5, 2, 5, 5], Y: [5, 5, 2, 2, 2], Z: [7, 1, 2, 4, 7],
    0: [7, 5, 5, 5, 7], 1: [2, 6, 2, 2, 7], 2: [7, 1, 7, 4, 7], 3: [7, 1, 7, 1, 7], 4: [5, 5, 7, 1, 1], 5: [7, 4, 7, 1, 7], 6: [7, 4, 7, 5, 7], 7: [7, 1, 1, 1, 1], 8: [7, 5, 7, 5, 7], 9: [7, 5, 7, 1, 7],
    '+': [0, 2, 7, 2, 0], '.': [0, 0, 0, 0, 2],
};

/** Which dots of a grid spell the text, centred, as a set of positions counted row by row. Text that is too long is cut. */
export function pixelText(text, columns, rows) {
    const strips = []; // one entry per column of dots: five on or off values
    for (const letter of text.toUpperCase().trim()) {
        const glyph = GLYPHS[letter];
        if (!glyph && letter !== ' ') continue;
        const next = glyph ? [4, 2, 1].map((bit) => glyph.map((row) => (row & bit) > 0)) : [];
        const gap = strips.length ? 1 : 0;
        if (strips.length + gap + next.length > columns) break;
        if (gap) strips.push([]);
        strips.push(...next);
    }
    const left = Math.floor((columns - strips.length) / 2);
    const top = Math.floor((rows - 5) / 2);
    return new Set(strips.flatMap((strip, x) => strip.flatMap((on, y) => (on ? [(top + y) * columns + left + x] : []))));
}
