// Undergraduate subjects by faculty: [code, name, shorter name for the spine of its book].
// Names and faculties follow the course pages of Concordia's 2026-2027 Undergraduate Calendar.
export const FACULTIES = [
    {
        id: 'gina-cody', name: 'Gina Cody', subjects: [
            ['COMP', 'Computer Science'], ['SOEN', 'Software Engineering'], ['COEN', 'Computer Engineering'], ['ELEC', 'Electrical Engineering'],
            ['MECH', 'Mechanical Engineering'], ['MIAE', 'Mechanical and Industrial Engineering', 'Mechanical, Industrial'], ['INDU', 'Industrial Engineering'], ['AERO', 'Aerospace Engineering'],
            ['CIVI', 'Civil Engineering'], ['BLDG', 'Building Engineering'], ['BCEE', 'Building, Civil and Environmental Engineering', 'Building and Civil'],
            ['CHME', 'Chemical and Materials Engineering', 'Chemical, Materials'], ['ENGR', 'Engineering'], ['ENCS', 'Engineering and Computer Science', 'Engineering, Computing'], ['IADI', 'Aerospace Design and Innovation', 'Aerospace Design'],
        ],
    },
    {
        id: 'john-molson', name: 'John Molson', subjects: [
            ['COMM', 'Business core courses', 'Business core'], ['ACCO', 'Accountancy'], ['FINA', 'Finance'], ['MARK', 'Marketing'], ['MANA', 'Management'],
            ['BTM', 'Business Technology Management', 'Business Technology'], ['SCOM', 'Supply Chain Operations Management', 'Supply Chain'], ['IBUS', 'International Business'], ['BSTA', 'Business Analytics'],
        ],
    },
    {
        id: 'arts-science', name: 'Arts and Science', subjects: [
            ['ACTU', 'Actuarial Mathematics'], ['ADED', 'Adult Education'], ['ANTH', 'Anthropology'], ['AHSC', 'Applied Human Sciences'], ['MARA', 'Arabic'], ['CATA', 'Athletic Therapy'], ['BIOL', 'Biology'],
            ['BLST', 'Black and African Diaspora Studies', 'Black Studies'], ['CHEM', 'Chemistry and Biochemistry', 'Chemistry'], ['MCHI', 'Chinese'], ['CLAS', 'Classics'], ['KCEP', 'Clinical Exercise Physiology', 'Clinical Exercise'],
            ['COMS', 'Communication Studies'], ['ECON', 'Economics'], ['EDUC', 'Education'], ['ENGL', 'English'], ['ESL', 'English as a Second Language', 'English, 2nd language'], ['EXCI', 'Exercise Science'], ['FPST', 'First Peoples Studies'],
            ['FRAN', 'French as a second language', 'French, 2nd language'], ['FRAI', 'French immersion'], ['FRAA', 'French language and linguistics', 'French linguistics'], ['FLIT', 'French literature'],
            ['GEOG', 'Geography'], ['GEOL', 'Geology'], ['GERM', 'German'], ['MGRK', 'Modern Greek'], ['HEBR', 'Hebrew'], ['HIST', 'History'], ['ILBE', 'Indigenous Land-Based Education', 'Indigenous Land-Based'],
            ['INST', 'Information Studies'], ['INOV', 'Innovation Mindset'], ['INTE', 'Interdisciplinary'], ['SSDB', 'Interdisciplinary Studies in Sexuality', 'Sexuality Studies'], ['IRST', 'Irish Studies'], ['ITAL', 'Italian'], ['JOUR', 'Journalism'],
            ['LAWS', 'Law and Society'], ['LBCL', 'Liberal Arts College'], ['LING', 'Linguistics'], ['LOYC', 'Loyola College'], ['MACF', 'Mathematical and Computational Finance', 'Mathematical Finance'], ['MATH', 'Mathematics'], ['MAST', 'Mathematics and Statistics', 'Maths and Statistics'],
            ['MODL', 'Modern Languages'], ['NEUR', 'Neuroscience'], ['PHIL', 'Philosophy'], ['PHYS', 'Physics'], ['POLI', 'Political Science'], ['PSYC', 'Psychology'], ['SCPA', 'Community and Public Affairs', 'Public Affairs'],
            ['RELI', 'Religions and Cultures'], ['MRUS', 'Russian'], ['SCOL', 'Science College'], ['SFYX', 'Science First-Year Experience', 'Science First Year'], ['SOCI', 'Sociology'], ['SPAN', 'Spanish'], ['STAT', 'Statistics'],
            ['TESL', 'Teaching English as a Second Language', 'Teaching English'], ['THEO', 'Theological Studies'], ['FTRA', 'Translation'], ['URBS', 'Urban Planning and Urban Studies', 'Urban Studies'], ['WSDB', 'Women’s Studies', "Women's Studies"],
        ],
    },
    {
        id: 'fine-arts', name: 'Fine Arts', subjects: [
            ['ACTT', 'Acting for the Theatre'], ['ARTE', 'Art Education'], ['ARTH', 'Art History'], ['ARTX', 'Art Studio'], ['ARTT', 'Art Theory'], ['CERA', 'Ceramics'], ['CART', 'Computation Arts'], ['DANC', 'Contemporary Dance'], ['DART', 'Design'], ['DRAW', 'Drawing'],
            ['EAST', 'Electroacoustic Studies', 'Electroacoustics'], ['FBRS', 'Fibres and Material Practices', 'Fibres and Materials'], ['FMAN', 'Film Animation'], ['FMST', 'Film and Moving Image Studies', 'Film Studies'], ['FMPR', 'Film Production'], ['FAFS', 'Fine Arts Field School', 'Field School'],
            ['FFAR', 'Interdisciplinary Fine Arts', 'Interdisciplinary Arts'], ['IMCA', 'Intermedia'], ['JHIS', 'Jazz History'], ['JPER', 'Jazz Performance'], ['JAZZ', 'Jazz Studies'], ['MUSI', 'Music'], ['MHIS', 'Music History'], ['MPER', 'Music Performance'], ['MPRD', 'Music Production'],
            ['PTNG', 'Painting'], ['PERC', 'Performance Creation'], ['PHOT', 'Photography'], ['PRIN', 'Print Media'], ['SCEN', 'Scenography'], ['SCUL', 'Sculpture'], ['FASS', 'Sexuality and the Arts'], ['VDEO', 'Video'],
        ],
    },
];

export const facultyOf = (subject) => FACULTIES.find((f) => f.subjects.some(([code]) => code === subject));
export const subjectName = (subject) => facultyOf(subject)?.subjects.find(([code]) => code === subject)[1];
