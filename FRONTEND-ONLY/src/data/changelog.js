// What's new on ConU Planner, newest first. `area` is the filter it appears under.
const EXTENSION = 'https://chromewebstore.google.com/detail/conuplanner-ultimate/klkkheopnkioincbkkkoanbgaffenoic';

export const AREAS = ['Seats', 'Degree', 'Planning', 'Professors', 'Extension'];

export const CHANGELOG = [
    {
        date: 'December 29, 2026', version: '4.2', area: 'Seats', title: 'Seat Finder', badge: 'BETA 1',
        summary: 'Know what “Open” really means before you try to register.',
        features: [
            'Reserved seats, quoted from Concordia’s own class notes',
            'How many people are waiting, even when a class says Open',
            'Which tutorials go with which lecture, and a warning when they are nearly full',
            'What happened in your course: when a full class or its waitlist opened up',
        ],
        next: { name: 'BETA 2', text: 'Coming soon: when waitlists usually move, and how long open seats last.' },
        link: '/pages/seat-finder', linkLabel: 'Open Seat Finder',
    },
    {
        date: 'December 29, 2026', version: '4.1', area: 'Degree', title: 'Degree Pathfinder, rebuilt',
        summary: 'Gina Cody and John Molson degrees, term by term, from the 2026–27 calendar.',
        features: [
            'Move or swap a course, with prerequisites and offered terms checked',
            'Minors and second majors for John Molson',
            'Extended Credit and Mature Entry programs',
            'Concordia’s official PDFs next to your plan',
        ],
        link: '/pages/degree-tracker', linkLabel: 'Open Degree Pathfinder',
    },
    {
        date: 'June 4, 2026', version: '4.0', area: 'Degree', title: 'Degree Pathfinder',
        summary: 'A full course sequence for your program, starting with Gina Cody and John Molson.',
        features: ['Major and minor requirements in one plan', 'Prerequisite order checked', 'Download your roadmap as a PDF'],
        link: '/pages/degree-tracker', linkLabel: 'Open Degree Pathfinder',
    },
    {
        date: 'March 20, 2026', version: '2.6', area: 'Seats', title: 'Seat alerts by email',
        summary: 'Get an email when a full class opens.',
        features: ['Alerts for classes that are closed or have a waitlist', 'One email when a waitlist spot opens', 'One email when a seat opens'],
        link: '/pages/seat-finder', linkLabel: 'Set an alert',
    },
    {
        date: 'March 15, 2026', version: '2.5', area: 'Extension', title: 'More reliable sync',
        summary: 'Planned courses and grades sync more dependably.',
        features: ['Planned courses save to your account', 'Grades load when you open the page', 'The extension copes better with changes to Concordia’s portal'],
        link: EXTENSION, linkLabel: 'Get the extension',
    },
    {
        date: 'February 26, 2026', version: '2.4', area: 'Extension', title: 'Transcripts and grade insights',
        summary: 'The Chrome extension learned to read your unofficial transcript.',
        features: ['Sync your unofficial transcript to your dashboard', 'Grade distributions from the community', 'RateMyProfessors ratings inside Visual Schedule Builder'],
        link: EXTENSION, linkLabel: 'Get the extension',
    },
    {
        date: 'February 20, 2026', version: '2.1', area: 'Professors', title: 'Professor comparison',
        summary: 'Compare professors side by side before you choose a section.',
        features: ['Difficulty and “would take again” together', 'Scorecards based on student reviews'],
        link: '/pages/professor-comparison', linkLabel: 'Compare professors',
    },
    {
        date: 'January 15, 2026', version: '1.0', area: 'Extension', title: 'Schedule export',
        summary: 'The first version of the extension: your schedule, in your calendar.',
        features: ['Send your schedule from Visual Schedule Builder to Google Calendar', 'Download it as an .ics file'],
        link: EXTENSION, linkLabel: 'Get the extension',
    },
    {
        date: 'December 10, 2025', version: 'Beta', area: 'Seats', title: 'First seat checks',
        summary: 'The first version of checking full classes for open seats.',
        features: ['Checks on full classes', 'Email when a seat opens'],
        link: '/pages/seat-finder', linkLabel: 'Open Seat Finder',
    },
    {
        date: 'November 1, 2025', version: 'Launch', area: 'Planning', title: 'ConU Planner goes live',
        summary: 'Where it started: planning tools to replace the spreadsheet.',
        features: ['Prerequisite tree', 'GPA calculator', 'Multi-year course planner', 'Searchable course catalog'],
        link: '/pages/courses', linkLabel: 'Browse courses',
    },
];
