// Pure rules for seat alerts: no network, so they are easy to test.
import { termLabel } from '../../src/lib/terms.mjs';

/**
 * Decides what to do with one alert, given the section's live status.
 *   { notify: 'open' | 'waitlist' }  email the student, then remove the alert
 *   { remember: 'closed' | ... }     save the status so the next change is noticed
 *   {}                               nothing changed
 */
export function decide(alert, liveStatus) {
    const status = liveStatus.toLowerCase();
    if (status === 'open') return { notify: 'open' };
    if (status !== 'closed' && status !== 'waitlist') return {};

    // Alerts saved before lastStatus existed recorded waitlisted sections as "closed",
    // so their first check only sets a baseline instead of sending a false alert.
    if (status === 'waitlist' && alert.lastStatus === 'closed') return { notify: 'waitlist' };
    return alert.lastStatus === status ? {} : { remember: status };
}

/** Alerts come from a public form, so check every field before using it. */
export function isValidAlert(alert) {
    return /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(alert.email ?? '')
        && /^[A-Z]{3,4}$/.test(alert.subject ?? '')
        && /^\d{3,4}[A-Z]?$/.test(alert.courseNumber ?? '')
        && /^\d{1,6}$/.test(alert.classNumber ?? '')
        && /^\d{4}$/.test(alert.term ?? '');
}

/** Groups alerts so each course is only looked up once. */
export function groupByCourse(alerts) {
    const groups = new Map();
    for (const alert of alerts) {
        const key = `${alert.term} ${alert.subject} ${alert.courseNumber}`;
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(alert);
    }
    return groups;
}

export function buildEmail(alert, kind) {
    const course = `${alert.subject} ${alert.courseNumber}`;
    const isWaitlist = kind === 'waitlist';
    const spot = isWaitlist ? 'waitlist spot' : 'seat';
    const p = 'margin:0 0 15px;font-size:15px;line-height:1.4;color:#3c4149';
    return {
        subject: isWaitlist
            ? `⏳ Waitlist Alert: ${course} has a WAITLIST spot!`
            : `⏰ Seat Alert: ${course} is now OPEN!`,
        html: `<!DOCTYPE html><html lang="en"><body style="margin:0;background:#ffffff;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif">
<div style="max-width:560px;margin:0 auto;padding:20px 16px 48px">
<p style="text-align:center;padding:24px 0;margin:0"><img src="https://www.conuplanner.com/logo.png" width="180" alt="ConU Planner"></p>
<h1 style="font-size:24px;font-weight:400;line-height:1.3;color:#484848">${isWaitlist ? '⏳ Waitlist Alert' : '🚨 Seat Alert'}: ${course}</h1>
<p style="${p}">Great news! A ${spot} just opened up for <strong>${course}</strong> (Class # ${alert.classNumber}) for ${termLabel(alert.term)}.</p>
<p style="${p}">Because seats fill up fast, we recommend heading to your Concordia Student Hub immediately to register.</p>
<p style="text-align:center;margin:32px 0"><a href="https://hub.concordia.ca" style="background:#912338;border-radius:8px;color:#ffffff;font-size:15px;font-weight:bold;text-decoration:none;display:inline-block;padding:12px 24px">Go to Student Hub</a></p>
<p style="${p}">Thanks,<br><strong>Team ConUPlanner.com</strong></p>
<hr style="border:none;border-top:1px solid #e6ebf1;margin:20px 0">
<p style="color:#8898aa;font-size:12px;line-height:16px">This alert was generated automatically by ConU Planner's Seat Finder.<br>Your alert is now complete. If the spot is taken before you register, you can set a new alert on <a href="https://www.conuplanner.com/pages/seat-finder" style="color:#8898aa">ConU Planner</a>.</p>
</div></body></html>`,
    };
}
