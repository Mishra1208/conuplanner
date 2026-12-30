// Real plans from the Degree Pathfinder, for the home page. They follow the same rules, so they never go out of date on their own.
import { buildPlan, termName } from './pathfinder/planner.mjs';
import { isJmsb, getProgram } from './pathfinder/programs.mjs';
import { newProfile, setProgram } from './pathfinder/profile.mjs';

const PROGRAMS = ['cs', 'software', 'mechanical', 'finance', 'marketing'];
const TERMS_SHOWN = 4; // the first two years

let made = null; // { start, plans }: building them takes a moment, so each start term is built once

/** The first two years of a few popular programs, starting next fall. */
export function examplePlans(now = new Date()) {
    const start = `${now.getFullYear() + (now.getMonth() > 8 ? 1 : 0)}F`;
    if (made?.start === start) return made.plans;
    const plans = PROGRAMS.map((id) => {
        const program = getProgram(id);
        const terms = buildPlan(setProgram(newProfile(start), id)).terms.filter((t) => t.items.length > 0);
        const shown = terms.slice(0, TERMS_SHOWN);
        const codes = new Set(shown.flatMap((t) => t.items.map((x) => x.item.code)));
        return {
            id,
            name: program.name,
            degree: program.degree,
            credits: program.credits,
            termCount: terms.length,
            href: `/pages/degree-tracker/${isJmsb(program) ? 'jmsb' : 'gina-cody'}`,
            terms: shown.map((t) => ({
                name: termName(t.key),
                credits: t.items.reduce((sum, x) => sum + x.cr, 0),
                courses: t.items.map(({ item }) => ({ key: item.key, code: item.code ?? null, title: item.title, after: item.pre.flat().filter((code) => codes.has(code)) })),
            })),
        };
    });
    made = { start, plans };
    return plans;
}
