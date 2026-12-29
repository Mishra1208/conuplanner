// What may be used for each kind of elective, and which pairs cannot both count.
import COURSES from './courses.mjs';

const set = (s) => new Set(s.split(', '));
const subject = (code) => code.split(' ')[0];

const GENED_SUBJECTS = set('ANTH, FPST, HIST, PHIL, RELI, SOCI, THEO, WSDB, ARTE, ARTH, JHIS, MHIS');
const GENED_EXTRA = set('COMS 360, EDUC 230, ENCS 483, ENGL 224, ENGL 233, GEOG 220, INST 250, LING 222, LING 300, URBS 230');
const GENED_BANNED = set('ANTH 315, PHIL 214, PHIL 316, PHIL 317, SOCI 212, SOCI 213, SOCI 310');
const GINA_CODY = set('AERO, BCEE, BLDG, CHME, CIVI, COEN, COMP, ELEC, EMAT, ENCS, ENGR, INDU, INSE, MECH, MIAE, SOEN');
const FINE_ARTS = set('ARTE, ARTH, ARTT, ATRP, CART, CATS, CERA, CURA, DANC, DART, DFAR, DISP, DRAW, DTHY, FASS, FBRS, FFAR, FMAN, FMPR, FMST, IMCA, INTM, JAZZ, JHIS, MHIS, MUSI, PERC, PHOT, PRIN, PTNG, SCUL, THEA, VDEO, VISA');
const GENERAL_BANNED = set('BCEE 231, BIOL 322, BTM 380, BTM 382, CART 315, COMM 215, EXCI 322, GEOG 264, INTE 296, MIAE 215, PHYS 235, PHYS 236, SOCI 212');
const GENERAL_BANNED_CS = set('MAST 221, MAST 333');
const GENERAL_BANNED_CYBER = set('BIOL 200, BTM 200, COMP 218, MATH 208, MATH 209');
const ECP_BANNED = set('BIOL 200, BTM 200, BTM 380, BTM 382, COMP 218, ENGL 206, ENGL 207, ENGL 208, EXCI 202, EXCI 204, EXCI 206, EXCI 218, FINA 200, GEOG 264, MATH 208, MATH 209, PHYS 235, PHYS 236');
const FRENCH_LIMIT = set('FRAN 211, FRAN 212, FRAN 215');

export const NO_DOUBLE_CREDIT = [
  ['COMP 339', 'MATH 339'], ['COMP 361', 'MAST 334'], ['COMP 367', 'MAST 332'], ['BLDG 212', 'CIVI 212'],
  ['COMP 228', 'SOEN 228'], ['COEN 231', 'COMP 232'], ['COEN 243', 'COMP 248'], ['COEN 243', 'MIAE 215'], ['COMP 248', 'MIAE 215'],
  ['COEN 352', 'COMP 352'], ['COEN 346', 'COMP 346'], ['COEN 244', 'COMP 249'], ['ELEC 273', 'ELEC 275'], ['COMP 233', 'MAST 221'], ['CART 214', 'DART 221'],
  // John Molson: courses listed twice, and older or outside courses that cover the same ground.
  ['FINA 370', 'IBUS 370'], ['FINA 470', 'IBUS 370'], ['FINA 370', 'FINA 470'], ['FINA 382', 'IBUS 382'], ['FINA 482', 'IBUS 382'], ['FINA 382', 'FINA 482'],
  ['IBUS 465', 'MARK 465'], ['IBUS 466', 'MANA 466'], ['IBUS 492', 'MARK 492'], ['IBUS 493', 'MANA 493'], ['FINA 409', 'FINA 410'], ['MATH 203', 'MATH 209'],
  ...['BIOL 322', 'COMM 215', 'ECON 221', 'ECON 222', 'GEOG 362', 'MAST 333', 'PSYC 316', 'SOCI 213', 'STAT 360'].map((c) => ['COMM 214', c]),
  ['COMM 205', 'COMM 212'], ['COMM 220', 'COMM 221'], ['COMM 222', 'COMM 227'], ['COMM 223', 'COMM 224'], ['COMM 223', 'MARK 201'], ['COMM 226', 'COMM 301'], ['COMM 229', 'MANA 362'],
  ['COMM 305', 'ACCO 240'], ['COMM 308', 'COMM 309'], ['COMM 315', 'COMM 316'], ['COMM 310', 'COMM 401'],
];

const JMSB = set('ACCO, BANA, BSTA, BTM, COMM, DESC, FINA, IBUS, MANA, MARK, SCOM');
// "John Molson School of Business students may not take this course for credit."
const NOT_FOR_JMSB = set('ACCO 220, ACCO 230, ACCO 240, FINA 230, MANA 201, MANA 202, MANA 298, MANA 300');
const HONOURS_ONLY = set('ACCO 496, ACCO 497, FINA 495, MANA 390, MANA 490');

const no = (why) => ({ ok: false, why });
const yes = (warn) => ({ ok: true, warn });
const PERMISSION = 'You need written permission before this one can count.';
const isLanguage = (code) => ['ESL', 'ESLX'].includes(subject(code)) || /^ENGL 20[678]$/.test(code);

export const RULE_TEXT = {
  gened: 'Any course in Anthropology, First Peoples Studies, History, Philosophy, Religions, Sociology, Theology, Women’s Studies, Art Education, Art History, Jazz or Music History, plus a few named courses such as ENCS 483 and INST 250. Language-learning courses do not count.',
  general: 'Almost any university course counts. A few courses that repeat maths, statistics or programming do not.',
  generalcyber: 'Almost any university course counts. A few courses that repeat maths, statistics or programming do not.',
  ecp: 'Courses from outside the Gina Cody School. Eighteen courses on the official exclusion list do not count.',
  ecpdata: 'Courses from outside Gina Cody and outside Mathematics and Statistics. Courses on the official exclusion list do not count.',
  ecparts: 'Courses from outside Gina Cody and outside Design and Computation Arts. Courses on the official exclusion list do not count.',
  finearts: 'DART courses or other Fine Arts electives.',
  nonbusiness: 'Any course from outside John Molson. Pick something that rounds out your degree, such as a language, psychology or computing.',
  jmsbopen: 'Any business or non-business course you have the prerequisites for.',
  jmsbcourse: 'A course offered by John Molson. Choose it with an advisor.',
  advisor: 'Choose these with your advisor. The calendar limits what can count.',
};

function byRule(rule, code) {
  const s = subject(code);
  if (rule === 'gened') {
    if (GENED_BANNED.has(code)) return no('The calendar excludes this course from General Education.');
    if (GENED_SUBJECTS.has(s) || GENED_EXTRA.has(code)) return yes();
    return no('This is not on the General Education list.');
  }
  if (rule === 'general' || rule === 'generalcyber') {
    if (isLanguage(code)) return no('English as a second language courses do not count.');
    if (GENERAL_BANNED.has(code) || (rule === 'general' ? GENERAL_BANNED_CS : GENERAL_BANNED_CYBER).has(code)) return no('The calendar says this course cannot be a general elective.');
    if (s === 'COMP' && Number(code.slice(5, 8)) < 325) return no('Introductory computing courses do not count as general electives.');
    if (['COEN', 'INTE'].includes(s)) return yes(PERMISSION);
    if (GINA_CODY.has(s) && !['COMP', 'SOEN', 'ENCS'].includes(s)) return yes('Courses from another engineering program may need permission. Ask your advisor first.');
    return yes(FRENCH_LIMIT.has(code) ? 'At most 6 credits of FRAN 211, 212 and 215 can count.' : undefined);
  }
  if (rule.startsWith('ecp')) {
    if (GINA_CODY.has(s)) return no('These credits must come from outside the Gina Cody School.');
    if (ECP_BANNED.has(code) || isLanguage(code)) return no('This course is on the official ECP exclusion list.');
    if (rule === 'ecpdata' && ['MATH', 'MAST', 'STAT', 'ACTU', 'MACF'].includes(s)) return no('Data Science students cannot use Mathematics and Statistics courses here.');
    if (rule === 'ecparts' && ['CART', 'DART'].includes(s)) return no('Computation Arts students cannot use Design and Computation Arts courses here.');
    return yes(s === 'INTE' ? PERMISSION : undefined);
  }
  if (rule === 'nonbusiness' || rule === 'jmsbopen' || rule === 'jmsbcourse') {
    if (JMSB.has(s)) {
      if (rule === 'nonbusiness') return no('These credits must come from outside John Molson.');
      if (NOT_FOR_JMSB.has(code)) return no(rule === 'jmsbcourse' ? 'This introductory course repeats what the program already covers.' : 'John Molson students get no credit for this course.');
      if (HONOURS_ONLY.has(code)) return no('Only honours students can take this course.');
      if (rule === 'jmsbcourse') return yes('Confirm this choice with your advisor.');
      return yes(code[code.length - 3] === '2' && !['FINA 200', 'FINA 210'].includes(code) ? 'It may repeat a core course. Ask your advisor first.' : undefined);
    }
    if (rule === 'jmsbcourse') return no('Choose a course offered by John Molson.');
    return yes(s === 'ESL' ? 'At most 6 ESL credits count, unless your offer says you must take ESL.' : undefined);
  }
  if (rule === 'finearts') return FINE_ARTS.has(s) ? yes(s === 'DART' ? undefined : 'Check with your advisor that this Fine Arts course can count.') : no('Choose a DART course or another Fine Arts course.');
  return yes('Confirm this choice with your advisor.');
}

// Can `code` be used in `group`? `taken` = every other course already in the plan,
// `inGroup` = the other courses already chosen for this group.
export function canChoose(group, code, taken = [], inGroup = []) {
  if (taken.includes(code)) return no('This course is already in your plan.');
  if (group.own?.includes(code)) return no('We assume you already have this course. If your offer says you must take it, add it under your offer letter.');
  if (group.ban?.includes(code)) return no('The calendar says Finance students get no credit for this course.');
  const known = [...taken, ...(group.own ?? [])];
  const clash = NO_DOUBLE_CREDIT.find((pair) => pair.includes(code) && known.includes(pair.find((c) => c !== code)));
  if (clash) return no(`You cannot get credit for both ${clash[0]} and ${clash[1]}.`);
  if (group.from) {
    // Taken before it left the calendar: still counts, but is never offered.
    if (group.past?.includes(code)) return yes('This course is no longer in the calendar. It counts only if you already took it.');
    if (!group.from.includes(code)) return no('This course is not on the official list for this requirement.');
    for (const { n, of } of group.max ?? []) {
      if (of.includes(code) && inGroup.filter((c) => of.includes(c)).length >= n) return no(`The calendar allows at most ${n === 1 ? 'one' : n} of ${of.join(', ')}.`);
    }
    return yes();
  }
  return group.rule ? byRule(group.rule, code) : no('This group has fixed courses.');
}

export const course = (code) => COURSES[code];
