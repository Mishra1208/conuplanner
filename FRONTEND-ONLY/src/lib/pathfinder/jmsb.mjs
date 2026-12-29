// John Molson programs, 2026-27 undergraduate calendar (sections 61.20 to 61.160).
// Groups work as in programs.mjs. Two more fields: `after` = when open boxes of this group make sense, `note` = shown to the student.
// Where a department flowchart lists other courses (BTM, Supply Chain), the calendar and the 2026-27 worksheet decide.
const list = (s) => s.split(', ');
const range = (subject, s) => s.split(' ').map((n) => `${subject} ${n}`);

const CORE = { id: 'core', name: 'JMSB core', cr: 48, req: range('COMM', '205 211 213 214 216 217 219 221 223 225 226 227 229 305 309 316 320 401') };
const OUTSIDE = { id: 'outside', name: 'Electives from outside JMSB', cr: 6, rule: 'nonbusiness' };
const FREE = { id: 'free', name: 'Open electives', cr: 12, rule: 'jmsbopen' };

const ACCO = range('ACCO', '350 355 360 365 420 425 435 440 455 465 470');
const FINA4 = range('FINA', '402 405 408 409 410 411 412 413 415 416 420 421 455 465 470 471 481 482');
const MANA34 = range('MANA', '343 366 369 374 443 444 445 446 447 451 461 463 466 477 478 479 480 481 482 493 498 499');
const MARK4 = range('MARK', '444 451 452 453 454 456 457 458 460 463 465 485 486 491 492 493');
const ECON3 = range('ECON', '301 302 303 304 311 324 325 326 330 331 332 333 334 337 340 350 361 362 377 379 381 382 386 391 392 393 398 399');
const ECON4 = range('ECON', '401 403 409 410 413 414 421 422 423 425 430 432 433 436 437 440 442 443 450 461 462 463 464 465 481 482 483 485 491 492 493 496 497 498 499');
const IB_A = list('IBUS 370, IBUS 382, IBUS 465, IBUS 471, IBUS 493, MANA 374');
const IB_B = list('ECON 319, POLI 305, POLI 311, POLI 315, POLI 394');
const CPA = 'Planning on the CPA? Concordia lists ACCO 360, 420, 435, 440 and 465 for it. The two that do not fit here can go in your open electives.';

const major = (id, name, req, elec) => ({
  id, name, field: id, degree: 'BComm', credits: 90, entry: 'jmsb', faculty: 'jmsb', second: true,
  groups: [CORE, { id: 'major', name: `${name} major`, cr: req.length * 3, req }, ...(elec ? [{ id: 'elec', name: `${name} electives`, cr: 24 - req.length * 3, ...elec }] : []), OUTSIDE, FREE],
});
const honours = (id, field, name, groups) => ({
  id, name, field, option: 'Honours', degree: 'BComm', credits: 90, entry: 'jmsb', faculty: 'jmsb', groups: [CORE, ...groups, OUTSIDE, { ...FREE, cr: 6 }],
});

const BUSINESS = range('COMM', '205 211 213 214 216 217 221 223 225 227');
const PREPARED = list('MATH 208, MATH 209, ECON 201, ECON 203');
// Printed this way in the calendar: the course is asked for, but is not part of the program.
const NO_219 = 'The calendar asks for COMM 219 before or with COMM 223, and it is not part of this program. Ask your advisor how this applies to you.';
const small = (o) => ({ entry: null, faculty: 'jmsb', credits: 30, ...o });

export const JMSB_PROGRAMS = [
  major('accountancy', 'Accountancy', range('ACCO', '310 320 330 340 400'), { from: ACCO, after: ['ACCO 320'], note: CPA }),
  major('analytics', 'Business Analytics', list('BANA 300, BANA 440, BANA 450, BANA 477, BANA 478, BANA 491, BANA 492, BTM 382')),
  major('btm', 'Business Technology Management', range('BTM', '380 382 385 481 496'), { from: list('BANA 450, BANA 478, BTM 387, BTM 430, BTM 440, BTM 450, BTM 460, BTM 480, BTM 490, BTM 495'), after: ['COMM 225', 'COMM 226'] }),
  major('economics', 'Economics', range('ECON', '301 302 303 304'), { from: ECON4, after: ['ECON 302', 'ECON 304'], note: 'Concordia accepts COMM 214 in place of ECON 222 for BComm students.' }),
  major('finance', 'Finance', range('FINA', '385 395'), { from: FINA4, after: ['FINA 385', 'FINA 395'] }),
  major('hrm', 'Human Resource Management', range('MANA', '341 366 420 443 444 445 446 463')),
  major('ib', 'International Business', range('IBUS', '466 492'), { from: [...IB_A, ...IB_B], max: [{ n: 2, of: IB_B }], after: ['COMM 211', 'COMM 223'], note: 'At most two of these can come from Economics and Political Science.' }),
  major('management', 'Management', list('MANA 341, MANA 420, IBUS 492'), { from: MANA34, after: ['COMM 229'] }),
  major('marketing', 'Marketing', range('MARK', '301 302 305 495'), { from: MARK4, after: ['MARK 302', 'MARK 305'], note: 'Concordia strongly recommends MARK 302 and MARK 305 before these.' }),
  major('supply', 'Supply Chain Operations Management', range('SCOM', '361 363 372 374 492 498'), { from: list('BANA 450, SCOM 362, SCOM 491'), after: ['COMM 225'], note: 'SCOM 492 is required and needs BANA 450 first, so we picked it for you.' }),

  honours('accountancy-honours', 'accountancy', 'Accountancy', [
    { id: 'major', name: 'Accountancy honours', cr: 21, req: range('ACCO', '310 320 330 340 400 496 497') },
    { id: 'elec', name: 'Accountancy electives', cr: 9, from: ACCO, after: ['ACCO 320'], note: CPA },
  ]),
  honours('finance-honours', 'finance', 'Finance', [
    { id: 'major', name: 'Finance honours', cr: 12, req: range('FINA', '385 395 495') },
    { id: 'elec', name: 'Finance electives', cr: 18, from: FINA4, after: ['FINA 385', 'FINA 395'] },
  ]),
  honours('management-honours', 'management', 'Management', [
    { id: 'major', name: 'Management honours', cr: 15, req: range('MANA', '341 343 390 420 490') },
    { id: 'pick', name: 'Honours list electives', cr: 6, from: range('MANA', '369 451 478 481'), after: ['COMM 316', 'COMM 320'] },
    { id: 'elec', name: 'Management electives', cr: 9, from: MANA34.filter((c) => c !== 'MANA 343'), after: ['COMM 229'] },
  ]),

  small({ id: 'business-minor', name: 'Business Studies', degree: 'Minor', assume: PREPARED, load: { F: 6, W: 6, S: 6 }, waive: ['COMM 219'], about: `This minor is for students in another faculty. Concordia allows at most 6 JMSB credits per term. ${NO_219}`, groups: [
    { id: 'core', name: 'Required courses', cr: 27, req: BUSINESS },
    { id: 'pick', name: 'JMSB elective', cr: 3, rule: 'jmsbcourse', after: ['COMM 217'] },
  ] }),
  small({ id: 'business-cert', name: 'Business Studies', degree: 'Certificate', assume: PREPARED, waive: ['COMM 219'], about: NO_219, groups: [
    { id: 'core', name: 'Required courses', cr: 27, req: BUSINESS },
    { id: 'pick', name: 'JMSB elective', cr: 3, rule: 'jmsbcourse', after: ['COMM 217'] },
  ] }),
  small({ id: 'foundations-cert', name: 'Foundations for Business', degree: 'Certificate', about: 'ACCO 230, FINA 230 and MANA 201 cannot be transferred to a business degree. If you plan to apply to the BComm, choose other courses.', groups: [
    { id: 'core', name: 'Economics and maths', cr: 12, req: list('ECON 201, ECON 203, MATH 208, MATH 209') },
    { id: 'pick', name: 'Business courses', cr: 18, from: list('ACCO 230, COMM 205, COMM 211, COMM 213, COMM 219, COMM 227, FINA 200, FINA 230, MANA 201, MARK 201') },
  ] }),
  small({ id: 'accountancy-cert', name: 'Accountancy', degree: 'Certificate', assume: [...PREPARED, 'COMM 213', 'COMM 217', 'COMM 305'], waive: ['COMM 205', 'COMM 214', 'COMM 401'], about: 'You need a bachelor’s degree to enter. The calendar also asks for COMM 205 and COMM 214 with COMM 216, and for COMM 401 with ACCO 435. They are not part of the certificate, so ask your advisor how this applies to you.', groups: [
    { id: 'core', name: 'Required courses', cr: 30, req: list('ACCO 310, ACCO 320, ACCO 330, ACCO 340, ACCO 360, ACCO 420, ACCO 435, ACCO 440, ACCO 465, COMM 216, COMM 316') },
  ] }),
];

const SHORT = { 'm-assurance': 'Assurance and Fraud Prevention', 'm-audit': 'Systems Audit and Risk', 'm-analysts': 'Accounting' };
const minor = (id, name, ...groups) => ({ id, name, groups: groups.map((g) => ({ ...g, name: `${SHORT[id] ?? name} ${g.req ? 'minor' : 'minor electives'}` })) });
const req = (codes) => ({ id: '2-core', cr: codes.length * 3, req: codes });
const from = (cr, codes, after) => ({ id: '2-elec', cr, from: codes, after });
export const JMSB_MINORS = [
  minor('m-analysts', 'Accounting for Financial Analysts', req(range('ACCO', '310 320 355')), from(3, ACCO.filter((c) => c !== 'ACCO 355').concat('ACCO 330', 'ACCO 340', 'ACCO 400'), ['ACCO 320'])),
  minor('m-assurance', 'Assurance, Fraud Prevention and Investigative Services', req(range('ACCO', '350 360 455 465'))),
  minor('m-analytics', 'Business Analytics', req(range('BANA', '440 450 477 478'))),
  minor('m-btm', 'Business Technology Management', req(range('BTM', '380 385 481')), from(3, range('BTM', '382 387 430 440 450 460 480'), ['COMM 226'])),
  minor('m-economics', 'Economics', req(range('ECON', '318 319')), from(6, ECON3, ['ECON 318'])),
  minor('m-entrepreneurship', 'Entrepreneurship', from(12, range('MANA', '447 451 478 480 481 482'), ['COMM 316', 'COMM 320'])),
  minor('m-finance', 'Finance', req(range('FINA', '385 395')), from(6, FINA4, ['FINA 385', 'FINA 395'])),
  minor('m-hrm', 'Human Resource Management', from(12, range('MANA', '366 443 444 445 446 463'), ['COMM 229'])),
  minor('m-audit', 'Information Systems Audit and Risk Management', from(12, list('ACCO 350, ACCO 360, ACCO 455, BTM 382, BTM 430, BTM 440'), ['COMM 226', 'COMM 305'])),
  minor('m-ib', 'International Business', req(range('IBUS', '466 492')), from(6, IB_A, ['COMM 211', 'COMM 223'])),
  minor('m-management', 'Management', req(range('MANA', '341 420')), from(6, MANA34, ['COMM 229'])),
  minor('m-marketing', 'Marketing', req(range('MARK', '302 305')), from(6, MARK4, ['MARK 302', 'MARK 305'])),
  minor('m-estate', 'Real Estate', req(['FINA 210']), from(9, list('FINA 310, FINA 320, FINA 355, FINA 420, MANA 477, URBS 230'), ['FINA 210', 'COMM 309'])),
  minor('m-supply', 'Supply Chain Operations Management', req(range('SCOM', '361 363 372 374'))),
];

// What a student can add to a major: a minor in the 12 open credits, or a second major (102 credits).
export const minorsFor = (program) => (program?.second ? JMSB_MINORS.filter((m) => m.id !== `m-${program.field}`) : []);
export const secondMajorsFor = (program) => (program?.second ? JMSB_PROGRAMS.filter((p) => p.second && p.id !== program.id) : []);
export const secondOf = (profile, program) => minorsFor(program).find((m) => m.id === profile.second) ?? secondMajorsFor(program).find((p) => p.id === profile.second) ?? null;
export const secondLabel = (second) => (second ? (second.degree ? `second major in ${second.name}` : `minor in ${second.name}`) : '');

// The groups of a major once a minor or second major is added. A course required by both counts once.
export function combine(program, second) {
  const base = program.groups.filter((g) => g.id !== 'free');
  if (!second) return program.groups;
  const extra = second.degree
    ? second.groups.filter((g) => ['major', 'elec'].includes(g.id)).map((g) => ({ ...g, id: g.id === 'major' ? '2-core' : '2-elec' }))
    : second.groups;
  const first = new Set(base.flatMap((g) => g.req ?? []));
  const shared = extra.flatMap((g) => g.req ?? []).filter((c) => first.has(c));
  const kept = extra.map((g) => (g.req ? { ...g, req: g.req.filter((c) => !first.has(c)), cr: g.cr - 3 * g.req.filter((c) => first.has(c)).length } : g)).filter((g) => g.cr > 0);
  if (shared.length) kept.push({ id: 'shared', name: 'Credits to replace shared courses', cr: shared.length * 3, rule: 'advisor', note: `${shared.join(' and ')} ${shared.length > 1 ? 'are' : 'is'} required by both and can only be taken once. Ask your advisor what to take instead.` });
  return [...base.filter((g) => g.id !== 'outside'), ...kept, ...base.filter((g) => g.id === 'outside')];
}

const FOUNDATION = { id: 'ecp-core', name: 'Maths and economics', cr: 12, req: PREPARED };
export const JMSB_ENTRY = {
  ecp: [FOUNDATION, { id: 'ecp-english', name: 'English course', cr: 3, from: ['ENGL 210', 'ENGL 212'], note: 'Concordia places you in one of these with an English test. Take it in your first year.' }, { id: 'ecp-outside', name: 'First-year electives from outside JMSB', cr: 15, rule: 'nonbusiness' }],
  mature: [FOUNDATION, { id: 'ecp-outside', name: 'First-year electives from outside JMSB', cr: 6, rule: 'nonbusiness' }],
};
