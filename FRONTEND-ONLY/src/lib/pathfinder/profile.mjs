// Changes to the student's profile. Every function returns a new profile.
import { DEFAULT_PROFILE, assumedCourses, groupsFor, officialPace, requirements } from './planner.mjs';
import { secondOf } from './jmsb.mjs';
import { getProgram, isJmsb } from './programs.mjs';
import { canChoose, course } from './rules.mjs';

const OLD_MINORS = {
  'btm-minor': 'm-btm', 'economics-minor': 'm-economics', 'finance-minor': 'm-finance', 'hrm-minor': 'm-hrm', 'international-business-minor': 'm-ib', 'management-minor': 'm-management',
  'marketing-minor': 'm-marketing', 'supply-chain-minor': 'm-supply', 'standalone-minors-minor-assurance': 'm-assurance', 'standalone-minors-minor-entrepreneurship': 'm-entrepreneurship',
  'standalone-minors-minor-is-audit': 'm-audit', 'standalone-minors-minor-real-estate': 'm-estate',
};
const without = (list, code) => list.filter((c) => c !== code);
const codesIn = (profile) => requirements(profile, profile.info).items.filter((i) => i.code).map((i) => i.code);

export const newProfile = (start) => ({ ...structuredClone(DEFAULT_PROFILE), info: {}, start });

export function setProgram(profile, programId) {
  if (profile.programId === programId) return profile;
  const program = getProgram(programId);
  const next = { ...newProfile(profile.start), programId, entry: program.entry ? profile.entry : 'regular', summer: profile.summer, cap: officialPace(programId) };
  return defaults(next);
}

export function setEntry(profile, entry) {
  const choices = Object.fromEntries(Object.entries(profile.choices).filter(([g]) => !g.startsWith('ecp-')));
  return defaults({ ...profile, entry, choices, at: {} });
}

// Adds a minor or a second major to a JMSB major, or takes it away with ''.
export function setSecond(profile, second) {
  const choices = Object.fromEntries(Object.entries(profile.choices).filter(([g]) => !g.startsWith('2-') && g !== 'shared'));
  // SCOM 492 needs BANA 450, so it is picked here as well.
  if (second === 'supply' && profile.programId !== 'analytics') choices['2-elec'] = ['BANA 450'];
  return { ...profile, second, choices, at: {}, hold: null };
}

// Chemical Engineering needs CHEM 206 for CHEM 221, so it is the sensible natural science choice.
function defaults(profile) {
  // SCOM 492 is required and needs BANA 450, which the calendar lists only as an elective.
  if (profile.programId === 'supply' && !profile.choices.elec) return { ...profile, choices: { ...profile.choices, elec: ['BANA 450'] } };
  if (profile.programId !== 'chemical' || profile.entry === 'regular' || profile.choices['ecp-science']) return profile;
  return { ...profile, choices: { ...profile.choices, 'ecp-science': ['CHEM 206'] } };
}

const remember = (profile, code, facts) => (course(code) || !facts ? profile.info : { ...profile.info, [code]: facts });

export function choose(profile, groupId, code, facts) {
  return { ...profile, info: remember(profile, code, facts), choices: { ...profile.choices, [groupId]: [...(profile.choices[groupId] ?? []), code] } };
}

export function removeCourse(profile, code) {
  const strip = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, without(v, code)]).filter(([, v]) => v.length));
  const { [code]: _, ...notBefore } = profile.notBefore;
  const { [code]: __, ...at } = profile.at ?? {};
  const { [code]: ___, ...when } = profile.when ?? {};
  return { ...profile, choices: strip(profile.choices), added: strip(profile.added), letter: without(profile.letter, code), done: without(profile.done, code), exempt: without(profile.exempt, code), notBefore, at, when };
}

export function setStatus(profile, code, status) {
  const { [code]: term, ...when } = profile.when ?? {};
  return {
    ...profile,
    when,
    // A course that is not finished after all goes back to the term it was in.
    at: term && status === 'plan' ? { ...profile.at, [code]: term } : profile.at,
    done: status === 'done' ? [...new Set([...profile.done, code])] : without(profile.done, code),
    exempt: status === 'exempt' ? [...new Set([...profile.exempt, code])] : without(profile.exempt, code),
  };
}

// The elective group with room that accepts this course, or null.
export function groupFor(profile, code) {
  const { groups, items } = requirements(profile, profile.info);
  const taken = items.filter((i) => i.code && !(i.code === code && i.group === 'letter')).map((i) => i.code);
  const fits = groups.filter((g) => !g.req && g.id !== 'letter' && g.need - g.have > 0.24 && canChoose(g, code, taken, profile.choices[g.id] ?? []).ok);
  return (fits.find((g) => g.from) ?? fits.find((g) => g.rule !== 'advisor') ?? null)?.id ?? null;
}

export function addCourse(profile, code, facts, term) {
  if (codesIn(profile).includes(code)) return { profile, where: 'already' };
  const group = groupFor(profile, code);
  if (group) {
    const next = choose(profile, group, code, facts);
    return { profile: term ? { ...next, notBefore: { ...next.notBefore, [code]: term } } : next, where: group };
  }
  const info = remember(profile, code, facts);
  if (term) return { profile: { ...profile, info, added: { ...profile.added, [term]: [...(profile.added[term] ?? []), code] } }, where: 'extra' };
  return { profile: { ...profile, info, letter: [...profile.letter, code] }, where: 'extra' };
}

// Applies what the student confirmed from the offer letter: [{ code, kind: must | credit | exempt, facts }].
export function applyLetter(profile, rows) {
  const unused = [];
  for (const { code, kind, facts } of rows) {
    const assumed = assumedCourses(profile).includes(code);
    const inPlan = codesIn(profile).includes(code);
    if (kind === 'must') {
      profile = setStatus(profile, code, 'plan');
      if (!inPlan) {
        profile = { ...profile, info: remember(profile, code, facts), letter: [...profile.letter, code] };
        // JMSB lets a CEGEP student take a missing course inside the 90 credits, as an elective (calendar 61.20).
        const inside = isJmsb(getProgram(profile.programId)) ? groupFor(profile, code) : null;
        if (inside) profile = choose(profile, inside, code, facts);
      }
    } else if (kind === 'credit' || kind === 'exempt') {
      // Kept even when we already assume the course, in case the student switches to ECP afterwards.
      if (!inPlan && !assumed) {
        const group = kind === 'credit' ? groupFor(profile, code) : null;
        if (!group) { unused.push(code); continue; }
        profile = choose(profile, group, code, facts);
      }
      profile = setStatus(profile, code, kind === 'credit' ? 'done' : 'exempt');
    }
  }
  return { profile, unused };
}

const OLD_IDS = {
  'cs-general': 'cs', building: 'building', chemical: 'chemical', civil: 'civil', 'computer-eng': 'computer', 'computer-science-minor': 'cs-minor',
  'cs-computation-arts': 'cs-arts', cybersecurity: 'cyber-bsc', 'cs-data-science': 'cs-data', 'cs-health': 'cs-health', 'cybersecurity-eng': 'cyber-eng',
  'elec-eng': 'electrical', 'indu-eng': 'industrial', 'mech-eng': 'mechanical', 'cert-sci-tech': 'cert', soen: 'software',
  accountancy: 'accountancy', btm: 'btm', economics: 'economics', finance: 'finance', hrm: 'hrm', 'international-business': 'ib', management: 'management', marketing: 'marketing', 'supply-chain': 'supply',
};

// Opens a saved plan. Returns null when it cannot be used; `old` marks one from the previous Pathfinder.
export function openSaved(saved, fallbackStart) {
  if (saved?.v === 2) {
    if (!getProgram(saved.programId)) return null;
    const profile = { ...newProfile(fallbackStart) };
    for (const key of Object.keys(profile)) if (saved[key] !== undefined) profile[key] = saved[key];
    return { profile, old: false };
  }
  const id = OLD_IDS[saved?.selectedProgramId];
  if (!id) return null; // aerospace plans never stored their option, so it has to be picked again
  const season = { Winter: 'W', Summer: 'S', Fall: 'F' }[saved.startTerm] ?? 'F';
  let profile = setProgram(newProfile(`${saved.startYear || Number(fallbackStart.slice(0, 4))}${season}`), id);
  if (saved.includeMathProfile && getProgram(id).entry) profile = setEntry(profile, 'ecp');
  const minor = OLD_MINORS[saved.selectedMinorId];
  if (minor && secondOf({ second: minor }, getProgram(id))) profile = setSecond(profile, minor);
  for (const code of Object.values(saved.electiveChoices ?? {})) {
    if (typeof code !== 'string' || codesIn(profile).includes(code)) continue;
    const group = groupFor(profile, code);
    if (group) profile = choose(profile, group, code);
  }
  const known = new Set(codesIn(profile));
  const done = Object.values(saved.completedCourses ?? {}).filter((c) => known.has(c));
  return { profile: { ...profile, done }, old: true };
}

export const isValid = (profile) => !!getProgram(profile.programId) && groupsFor(profile).length > 0 && /^\d{4}[FWS]$/.test(profile.start);
