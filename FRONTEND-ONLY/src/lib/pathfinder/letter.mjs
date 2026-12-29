// Reads course codes from an offer letter. Runs only in the browser: nothing is sent or logged.
// It only suggests; the student confirms every course.
const HEADINGS = [
  ['exempt', /exempt/i],
  ['credit', /transfer(red)? credits?|advanced standing|credits? (granted|awarded|given)|(granted|awarded|given) credits?|equivalen/i],
  ['must', /deficienc|prerequisites? (course|to)|must (also )?(complete|take|pass|include)|required to (complete|take)|additional courses?/i],
];
const CODE = /\b([A-Z]{3,4})[\s-]*(\d{3})(?!\d)/g;

export function parseLetter(text, isCourse = () => true) {
  const found = new Map();
  let section = null;
  // PDFs often split "MATH" and "203" over two lines.
  const lines = text.replace(/\u00a0/g, ' ').replace(/\b([A-Z]{3,4})\s*\n\s*(\d{3})\b/g, '$1 $2').split(/\n|(?<=[.;])\s+(?=[A-Z][a-z])/);
  for (const line of lines) {
    if (/not (be )?exempt|no exemption/i.test(line)) section = null;
    else section = HEADINGS.find(([, re]) => re.test(line))?.[0] ?? section;
    for (const [, subject, number] of line.matchAll(CODE)) {
      const code = `${subject} ${number}`;
      if (!isCourse(code)) continue;
      // The same course under two headings is ambiguous: let the student decide.
      found.set(code, found.has(code) && found.get(code) !== section ? null : section);
    }
  }
  const entry = /extended credit|\bECP\b/i.test(text) ? 'ecp' : /mature entry|mature student/i.test(text) ? 'mature' : null;
  return { entry, courses: [...found].map(([code, kind]) => ({ code, kind })) };
}
