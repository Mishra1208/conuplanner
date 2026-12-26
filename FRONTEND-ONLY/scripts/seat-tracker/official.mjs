// Reads Concordia's official schedule file and compares it with what we saw live.
const COLUMNS = {
    cap: 'Enrollment Capacity',
    enrolled: 'Current Enrollment',
    waitCap: 'Waitlist Capacity',
    waitlisted: 'Current Waitlist Total',
};

function splitLine(line) {
    return [...line.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g)].map((m) => (m[1] ?? m[2]).replaceAll('""', '"').trim());
}

/** { 'COMP 248|1234': { cap, enrolled, waitCap, waitlisted } } for the given term and courses. */
export function readOfficial(text, term, courses) {
    const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/);
    const header = splitLine(lines[0]);
    const at = (name) => {
        const index = header.indexOf(name);
        if (index === -1) throw new Error(`column "${name}" is missing`);
        return index;
    };
    const [termAt, subjectAt, numberAt, classAt] = ['Term Code', 'Subject', 'Catalog Nbr', 'Class Nbr'].map(at);
    const valueAt = Object.entries(COLUMNS).map(([key, name]) => [key, at(name)]);
    const classes = {};
    for (const line of lines.slice(1)) {
        if (!line.includes(term)) continue;
        const row = splitLine(line);
        const course = `${row[subjectAt]} ${row[numberAt]}`;
        if (row[termAt] !== term || !courses.includes(course)) continue;
        classes[`${course}|${row[classAt]}`] = Object.fromEntries(valueAt.map(([key, index]) => [key, row[index]]));
    }
    return classes;
}

/** Plain sentences: what changed since the last official file, and whether it agrees with the live site. */
export function compareOfficial(current, previous, live) {
    const lines = [];
    if (previous) {
        const changes = [];
        for (const [key, values] of Object.entries(current)) {
            for (const name of Object.keys(COLUMNS)) {
                const before = previous[key]?.[name];
                if (before !== undefined && before !== values[name]) changes.push(`${key.replace('|', ' class ')} ${name}: ${before} -> ${values[name]}`);
            }
        }
        lines.push(`${changes.length} numbers changed since the last official file`, ...changes);
    }
    let same = 0;
    const different = [];
    for (const [key, values] of Object.entries(current)) {
        for (const name of Object.keys(COLUMNS)) {
            const now = live[key]?.[name];
            if (now === undefined) continue;
            if (now === values[name]) same++;
            else different.push(`${key.replace('|', ' class ')} ${name}: official ${values[name]}, live ${now}`);
        }
    }
    lines.push(`compared with the live site: ${same} numbers match, ${different.length} differ`, ...different);
    return lines;
}
