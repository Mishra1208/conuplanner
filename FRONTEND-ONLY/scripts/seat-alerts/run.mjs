// Checks every watched course and emails students when a seat opens.
// Runs in GitHub Actions (.github/workflows/seat-alerts.yml), so it uses no Vercel CPU.
//
//   node scripts/seat-alerts/run.mjs            check and send emails
//   node scripts/seat-alerts/run.mjs --dry-run  check only: no emails, no database changes
//
// The repo is public and so are these logs: never print emails or alert ids.
import { fetchSeats } from '../../scraper/concordiaHttp.mjs';
import { TERMS, isTermOpen } from '../../src/lib/terms.mjs';
import { connect } from './firestore.mjs';
import { buildEmail, decide, groupByCourse, isValidAlert } from './rules.mjs';

const PARALLEL_LOOKUPS = 3;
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

async function lookUpCourses(groups) {
    const queue = [...groups.keys()];
    const statuses = new Map();
    let failed = 0;
    const worker = async () => {
        for (let key = queue.shift(); key; key = queue.shift()) {
            const [term, subject, number] = key.split(' ');
            try {
                const sections = await fetchSeats(term, subject, number);
                statuses.set(key, new Map(sections.map((s) => [s.classNbr, s.status])));
            } catch (error) {
                failed++;
                console.error(`Could not check ${key}: ${error.message}`);
            }
        }
    };
    await Promise.all(Array.from({ length: PARALLEL_LOOKUPS }, worker));
    return { statuses, failed };
}

async function main() {
    const resendKey = dryRun ? null : requireEnv('RESEND_API_KEY');
    const openTerms = TERMS.filter((t) => isTermOpen(t.code)).map((t) => t.code);
    if (openTerms.length === 0) return console.log('No term is open for adding courses. Nothing to check.');

    const db = await connect(requireEnv('FIREBASE_CLIENT_EMAIL'), requireEnv('FIREBASE_PRIVATE_KEY'));
    const all = await db.listAlerts(openTerms);
    const alerts = all.filter(isValidAlert).sort((a, b) => (a.createdAt ?? '').localeCompare(b.createdAt ?? ''));
    const groups = groupByCourse(alerts);
    console.log(`${alerts.length} alerts across ${groups.size} courses (${all.length - alerts.length} skipped as invalid).`);

    const { statuses, failed } = await lookUpCourses(groups);
    const totals = { open: 0, waitlist: 0, remembered: 0, sectionMissing: 0 };
    let emailErrors = 0;

    for (const [key, group] of groups) {
        const sections = statuses.get(key);
        if (!sections) continue;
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

    // Fail loudly: GitHub emails the repo owner when a run goes red.
    if (emailErrors > 0 || (groups.size > 0 && failed > groups.size / 2)) process.exitCode = 1;
}

await main();
