/**
 * Google Apps Script: starts the "Seat Alerts" GitHub workflow every 10 minutes, for free.
 * GitHub's own schedule only runs a few times a day, which is too slow for seat alerts.
 *
 * Setup, once:
 *  1. GitHub > Settings > Developer settings > Fine-grained tokens. Create a token for the
 *     conuplanner repository only, with the "Actions: Read and write" permission.
 *  2. script.google.com > New project. Paste this file.
 *  3. Project Settings > Script properties. Add GITHUB_TOKEN with that token as its value.
 *     Never paste the token into the code.
 *  4. Run setup() once and approve the permissions.
 */
function startSeatCheck() {
  const token = PropertiesService.getScriptProperties().getProperty('GITHUB_TOKEN');
  const res = UrlFetchApp.fetch(
    'https://api.github.com/repos/Mishra1208/conuplanner/actions/workflows/seat-alerts.yml/dispatches',
    {
      method: 'post',
      contentType: 'application/json',
      headers: { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json' },
      payload: JSON.stringify({ ref: 'main' }),
      muteHttpExceptions: true,
    }
  );
  // Throwing makes Google email you that the trigger is failing.
  if (res.getResponseCode() >= 300) throw new Error('GitHub returned HTTP ' + res.getResponseCode());
}

function setup() {
  ScriptApp.getProjectTriggers()
    .filter((t) => t.getHandlerFunction() === 'startSeatCheck')
    .forEach((t) => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('startSeatCheck').timeBased().everyMinutes(10).create();
  startSeatCheck();
}
