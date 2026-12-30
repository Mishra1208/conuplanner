import { TOOLS } from './tools';

export const EXTENSION = 'https://chromewebstore.google.com/detail/conuplanner-ultimate/klkkheopnkioincbkkkoanbgaffenoic';

// What the home page says about each tool of the menu, in one line.
const SAYS = {
    '/pages/seat-finder': 'Who is waiting, what is reserved, and an email when a seat opens',
    '/pages/courses': 'Find any Concordia course by code or by name',
    '/pages/tree': 'What you need first, and what comes after',
    '/pages/professor-comparison': 'Student ratings, two or three side by side',
    '/pages/degree-tracker': 'Your Gina Cody or John Molson degree, term by term',
    '/pages/planner': 'Your own list of courses for each term',
    '/pages/gpa': 'Your GPA, and the grades you need to raise it',
    '/insights': 'How past classes really did',
};

/** Everything on the site: [name, what it does, address]. "clara" opens the chat. A tool added to the menu shows up here too. */
export const OFFERS = [
    ...TOOLS.flatMap(([, tools]) => tools.map(([name, does, href]) => [name, SAYS[href] ?? does, href])),
    ['Course descriptions', 'Pick a topic and see every course about it', '/pages/courses/descriptions'],
    ['Clara', 'Ask her about courses, seats, professors or dates', 'clara'],
    ['Chrome extension', 'Professor ratings inside Concordia’s schedule builder', EXTENSION],
    ['Student reviews', 'What students say, and room for yours', '/reviews'],
];
