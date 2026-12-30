/** The same random-looking number for the same index every time, so the server and the browser draw the same picture. */
export function scatter(i) {
    let n = Math.imul(i + 1, 0x9e3779b1);
    n = Math.imul(n ^ (n >>> 15), 0x85ebca6b);
    n = Math.imul(n ^ (n >>> 13), 0xc2b2ae35);
    return (n ^ (n >>> 16)) >>> 0;
}
