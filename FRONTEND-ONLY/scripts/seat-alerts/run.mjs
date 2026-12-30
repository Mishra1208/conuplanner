// Checks every watched course, emails students when a seat opens, and records seat history.
// Runs in GitHub Actions (.github/workflows/seat-alerts.yml), so it uses no Vercel CPU.
//
//   node scripts/seat-alerts/run.mjs            check and send emails
//   node scripts/seat-alerts/run.mjs --dry-run  check only: no emails, no database changes
//
// The repo is public and so are these logs: never print emails or alert ids.
import { fetchSeats } from '../../scraper/concordiaHttp.mjs';
import { historyId, recordStatuses } from '../../src/lib/seatHistory.mjs';
import { loadTerms } from '../../scraper/concordiaTerms.mjs';
import { TERMS, isTermOpen } from '../../src/lib/terms.mjs';
import { connect } from './firestore.mjs';
import { buildEmail, decide, groupByCourse, isValidAlert } from './rules.mjs';

const PARALLEL_LOOKUPS = 3;
// Courses stay tracked after their alerts are done. The cap keeps us inside Firestore's free reads.
const MAX_TRACKED_COURSES = 100;
const PAUSE_BETWEEN_EMAILS_MS = 600; // Resend's free plan allows 2 requests per second.
const dryRun = process.argv.includes('--dry-run');

function requireEnv(name) {
    const value = process.env[name];
    if (!value) throw new Error(`Missing ${name}. Add it under GitHub > Settings > Secrets and variables > Actions.`);
    return value;
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function sendEmail(apiKey, alert, kind) {
    const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
            // Stops a duplicate email if the alert could not be removed last time.
            'Idempotency-Key': `seat-alert-${alert.id}-${kind}`,
        },
        body: JSON.stringify({
            from: 'ConU Planner Alerts <alerts@conuplanner.com>',
            to: [alert.email],
            ...buildEmail(alert, kind),
        }),
    });
    if (!res.ok) throw new Error(`Resend returned HTTP ${res.status}`);
}

async function lookUpCourses(keys) {
    const queue = [...keys];
    const courses = new Map();
    let failed = 0;
    const worker = async () => {
        for (let key = queue.shift(); key; key = queue.shift()) {
            const [term, subject, number] = key.split(' ');
            try {
                courses.set(key, await fetchSeats(term, subject, number));
            } catch (error) {
                failed++;
                console.error(`Could not check ${key}: ${error.message}`);
            }
        }
    };
    await Promise.all(Array.from({ length: PARALLEL_LOOKUPS }, worker));
    return { courses, failed };
}

/** Keeps history problems away from alerts: a failure here is reported, never thrown. */
async function loadHistory(db, openTerms) {
    try {
        return await db.listHistory(openTerms);
    } catch (error) {
        console.error(`Could not load seat history: ${error.message}`);
        return null;
    }
}

async function saveHistory(db, histories, courses) {
    let saved = 0;
    let errors = 0;
    for (const [key, sections] of courses) {
        const id = historyId(...key.split(' '));
        const next = recordStatuses(histories.get(id), sections);
        if (!next) continue;
        try {
            if (!dryRun) await db.saveHistory(id, next);
            saved++;
        } catch (error) {
            errors++;
            console.error(`Could not save history for ${key}: ${error.message}`);
        }
    }
    console.log(`History ${dryRun ? 'that would be ' : ''}updated for ${saved} of ${courses.size} courses.`);
    return errors;
}

async function main() {
    const resendKey = dryRun ? null : requireEnv('RESEND_API_KEY');
    await loadTerms();
    const openTerms = TERMS.filter((t) => isTermOpen(t.code)).map((t) => t.code);
    if (openTerms.length === 0) return console.log('No term is open for adding courses. Nothing to check.');

    const db = await connect(requireEnv('FIREBASE_CLIENT_EMAIL'), requireEnv('FIREBASE_PRIVATE_KEY'));
    const all = await db.listAlerts(openTerms);
    const alerts = all.filter(isValidAlert).sort((a, b) => (a.createdAt ?? '').localeCompare(b.createdAt ?? ''));
    const groups = groupByCourse(alerts);
    console.log(`${alerts.length} alerts across ${groups.size} courses (${all.length - alerts.length} skipped as invalid).`);

    const histories = await loadHistory(db, openTerms);
    // Watched courses come first, so students' alerts never wait for history.
    const tracked = [...(histories?.keys() ?? [])].map((id) => id.replaceAll('_', ' '));
    const keys = [...new Set([...groups.keys(), ...tracked.slice(0, MAX_TRACKED_COURSES)])];
    const { courses, failed } = await lookUpCourses(keys);
    const totals = { open: 0, waitlist: 0, remembered: 0, sectionMissing: 0 };
    let emailErrors = 0;

    for (const [key, group] of groups) {
        if (!courses.has(key)) continue;
        const sections = new Map(courses.get(key).map((s) => [s.classNbr, s.status]));
        for (const alert of group) {
            const live = sections.get(alert.classNumber);
            if (!live) {
                totals.sectionMissing++;
                continue;
            }
            const { notify, remember } = decide(alert, live);
            if (remember) {
                totals.remembered++;
                if (!dryRun) await db.saveStatus(alert.id, remember);
            }
            if (!notify) continue;
            if (!dryRun) {
                try {
                    await sendEmail(resendKey, alert, notify);
                } catch (error) {
                    // Keep the alert so the next run tries again.
                    emailErrors++;
                    console.error(`Email for ${key} failed: ${error.message}`);
                    continue;
                }
                await db.deleteAlert(alert.id);
                await sleep(PAUSE_BETWEEN_EMAILS_MS);
            }
            totals[notify]++;
        }
    }

    console.log(`${dryRun ? 'DRY RUN, would send' : 'Sent'}: ${totals.open} seat, ${totals.waitlist} waitlist.`,
        `Statuses saved: ${totals.remembered}. Sections no longer listed: ${totals.sectionMissing}.`,
        `Failed lookups: ${failed}. Failed emails: ${emailErrors}.`);

    const historyErrors = histories ? await saveHistory(db, histories, courses) : 1;

    // Fail loudly: GitHub emails the repo owner when a run goes red.
    if (emailErrors > 0 || historyErrors > 0 || failed > keys.length / 2) process.exitCode = 1;
}

await main();
