// HTML templates for the mission 6 forensic portal.
//
// The flag is never included in these templates. It is passed to
// `renderRecovered` only after the recovery console accepts the original
// accession identifier, so it cannot leak through a view-source or a static page.

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

const ACCESS_LOG = `NORTHSTAR ACCESS LOG
DATE: 17-04-2018

09:12:04 | archive_operator | LOGIN  | SUCCESS
09:18:31 | guest_104        | LOGIN  | SUCCESS
09:23:17 | archive_operator | VIEW   | RECORD_021
09:26:42 | system_admin     | LOGIN  | SUCCESS
09:28:03 | system_admin     | MODIFY | RECORD_022
09:29:46 | system_admin     | MODIFY | RECORD_023
09:31:08 | system_admin     | VIEW   | RECORD_024
09:33:22 | system_admin     | DELETE | RECORD_024
09:35:51 | system_admin     | LOGOUT | SUCCESS`

const MODIFICATION_HISTORY = `NORTHSTAR MODIFICATION HISTORY
DATE: 17-04-2018

RECORD_021 | 09:23:17 | archive_operator | VIEW
RECORD_022 | 09:28:03 | system_admin     | MODIFY
RECORD_023 | 09:29:46 | system_admin     | MODIFY
RECORD_024 | 09:31:08 | system_admin     | VIEW
UkVDT1JEXzAyNQ== | 09:34:10 | ???????? | DELETE

TOTAL MODIFICATIONS: 2
TOTAL DELETIONS: 1`

const ARCHIVE_SNAPSHOT = `NORTHSTAR ARCHIVE SNAPSHOT

RECORD_021 | INTACT
RECORD_022 | MODIFIED
RECORD_023 | MODIFIED
RECORD_024 | INTACT
RECORD_025 | MISSING

ARCHIVE STATUS: PARTIAL

BACKUP STATUS:
RECORD_021 -> AVAILABLE
RECORD_022 -> AVAILABLE
RECORD_023 -> AVAILABLE
RECORD_024 -> AVAILABLE
RECORD_025 -> BACKUP_PENDING`

const ARCHIVE_MANIFEST = `NORTHSTAR ARCHIVE MANIFEST
SNAPSHOT 17-04-2018
ORIGINAL ACCESSION IDENTIFIERS

RECORD_021 | A-2018-007
RECORD_022 | A-2018-008
RECORD_023 | A-2018-009
RECORD_024 | A-2018-010
RECORD_025 | A-2018-017
RECORD_026 | A-2018-011
RECORD_027 | A-2018-012
RECORD_028 | A-2018-013
RECORD_029 | A-2018-014
RECORD_030 | A-2018-015

Accession numbers are not sequential. They were assigned
before the archive records were renumbered.`

const NAV = [
  ['/', 'Incident'],
  ['/evidence', 'Evidence'],
  ['/snapshot', 'Snapshot'],
  ['/backup', 'Backup'],
  ['/report', 'Worksheet']
]

function layout({ title, body, active }) {
  const links = NAV.map(
    ([href, label]) =>
      `<a href="${href}"${href === active ? ' aria-current="page"' : ''}>${label}</a>`
  ).join('\n        ')

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)} — Northstar Records</title>
<style>
  :root { color-scheme: light; }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    background: #eceff1;
    color: #1e2a30;
    font-family: ui-sans-serif, system-ui, "Segoe UI", sans-serif;
    line-height: 1.6;
  }
  header { background: #14262b; color: #e7eef0; border-bottom: 3px solid #4f8f7d; }
  .bar, main, footer { max-width: 940px; margin: 0 auto; padding: 0 24px; }
  .bar { display: flex; flex-wrap: wrap; align-items: baseline; gap: 8px 20px; padding-top: 16px; }
  .brand { font-size: 15px; letter-spacing: 2px; text-transform: uppercase; font-weight: 600; }
  .brand span { display: block; font-size: 11px; letter-spacing: 1px; color: #97b3b0; font-weight: 400; text-transform: none; }
  nav { margin-left: auto; display: flex; flex-wrap: wrap; gap: 16px; font-size: 13px; padding-bottom: 12px; }
  nav a { color: #c9dcd7; text-decoration: none; padding-bottom: 2px; border-bottom: 2px solid transparent; }
  nav a:hover { color: #fff; }
  nav a[aria-current="page"] { color: #fff; border-bottom-color: #6fae9b; }
  main { padding-top: 30px; padding-bottom: 60px; }
  h1 { font-size: 25px; margin: 0 0 4px; font-weight: 600; }
  h2 { font-size: 13px; letter-spacing: 1.5px; text-transform: uppercase; color: #4c6570; margin: 26px 0 10px; }
  h3 { font-size: 12px; letter-spacing: 1px; text-transform: uppercase; color: #5d737c; margin: 18px 0 6px; }
  p { margin: 0 0 12px; }
  .eyebrow { font-family: ui-monospace, Menlo, monospace; font-size: 11px; letter-spacing: 2px; color: #4f8f7d; margin: 0 0 6px; }
  .lede { color: #4f626b; }
  .banner {
    margin: 20px 0;
    padding: 12px 16px;
    border-left: 4px solid #b3762c;
    background: #f9f1e3;
    font-size: 14px;
    color: #6b4a17;
  }
  .card { background: #fff; border: 1px solid #cdd8da; border-radius: 6px; padding: 20px 22px; margin: 16px 0; }
  .meta { display: grid; grid-template-columns: 150px 1fr; gap: 4px 14px; margin: 0; font-size: 14px; }
  .meta dt { color: #5d737c; }
  .meta dd { margin: 0; font-weight: 500; }
  pre {
    font-family: ui-monospace, "SF Mono", Menlo, monospace;
    font-size: 12.5px;
    line-height: 1.55;
    background: #f4f7f7;
    border: 1px solid #d3dedd;
    border-left: 3px solid #7aa99a;
    border-radius: 4px;
    padding: 12px 14px;
    margin: 0;
    overflow-x: auto;
    white-space: pre;
  }
  .file { font-family: ui-monospace, Menlo, monospace; font-size: 11px; color: #5d737c; letter-spacing: 1px; margin: 0 0 6px; }
  table { width: 100%; border-collapse: collapse; font-size: 14px; }
  th, td { text-align: left; padding: 9px 12px; border-bottom: 1px solid #dde5e5; }
  th { font-size: 11px; letter-spacing: 1px; text-transform: uppercase; color: #5d737c; }
  tr:last-child td { border-bottom: 0; }
  .status { font-family: ui-monospace, Menlo, monospace; font-size: 11px; letter-spacing: 1px; padding: 2px 8px; border-radius: 999px; background: #e4eceb; color: #34544c; white-space: nowrap; }
  .status.warn { background: #f8ead2; color: #7c5318; }
  .status.bad { background: #f8e2df; color: #7c2f24; }
  .status.ok { background: #e2f0e7; color: #245c39; }
  .locked { color: #6b7c84; font-size: 13px; }
  blockquote {
    margin: 16px 0;
    padding: 12px 18px;
    border-left: 3px solid #b3762c;
    background: #faf6ee;
    color: #4f4a3d;
    font-family: ui-monospace, Menlo, monospace;
    font-size: 12.5px;
    white-space: pre-wrap;
  }
  label { display: block; font-size: 13px; color: #4c6570; margin: 16px 0 6px; }
  input[type="text"] {
    width: 100%;
    max-width: 260px;
    padding: 10px 12px;
    border: 1px solid #b9c8cb;
    border-radius: 4px;
    font-family: ui-monospace, Menlo, monospace;
    font-size: 15px;
    letter-spacing: 2px;
    background: #fff;
  }
  input[type="text"]:focus { outline: 2px solid #7aa99a; outline-offset: 1px; }
  button {
    margin-top: 12px;
    padding: 10px 20px;
    border: 0;
    border-radius: 4px;
    background: #2d5c50;
    color: #fff;
    font-size: 14px;
    cursor: pointer;
  }
  button:hover { background: #214639; }
  .notice { margin: 14px 0 0; padding: 10px 12px; border-radius: 4px; font-size: 13px; }
  .notice.error { background: #f9e5e2; color: #7c2f24; }
  .muted { color: #63777f; font-size: 13px; }
  .actions { margin-top: 24px; }
  .actions a { color: #2d5c50; font-weight: 500; }
  .flag {
    margin: 18px 0 0;
    padding: 16px 18px;
    background: #e9f5ee;
    border: 1px solid #b9dcc6;
    border-left: 4px solid #3c7d59;
    color: #1f5c33;
    font-family: ui-monospace, Menlo, monospace;
    font-size: 17px;
    letter-spacing: 1px;
  }
  .worksheet { display: grid; gap: 16px; margin-top: 6px; }
  .question { border-top: 1px solid #e0e7e7; padding-top: 14px; }
  .question:first-child { border-top: 0; padding-top: 0; }
  .question p { font-size: 14px; margin-bottom: 4px; }
  footer { padding-bottom: 40px; color: #7a8b91; font-size: 12px; }
  @media (max-width: 680px) {
    nav { width: 100%; margin-left: 0; }
    .meta { grid-template-columns: 1fr; }
    .meta dd { margin-bottom: 8px; }
  }
</style>
</head>
<body>
<header>
  <div class="bar">
    <div class="brand">Northstar Records<span>Internal security division</span></div>
    <nav>
        ${links}
    </nav>
  </div>
</header>
${body}
<footer>Fictional investigation environment built for PROJECT UNKNOWN. No real records, people or systems are represented here.</footer>
</body>
</html>`
}

export function renderReport() {
  return layout({
    title: 'Incident report',
    active: '/',
    body: `<main>
  <p class="eyebrow">INCIDENT REPORT #2018-04</p>
  <h1>Investigation open</h1>
  <p class="lede">17 April 2018 · Internal Security Division</p>

  <div class="banner">Anomalous activity detected in the archive. The archive is now read-only while the investigation is open.</div>

  <section class="card">
    <h2>Summary</h2>
    <ul>
      <li>Multiple records were modified.</li>
      <li>Administrator privileges were used unexpectedly.</li>
      <li>One archive record is missing.</li>
      <li>A partial backup snapshot survived.</li>
    </ul>
    <p>Your assignment: reconstruct the incident and recover the missing record.</p>
    <div class="actions"><a href="/evidence">Open the evidence files →</a></div>
  </section>

  <section class="card">
    <h2>How to work</h2>
    <p>Compare the four evidence files. Establish what happened, which record left the archive, and what the backup system needs before it will release a copy. Not every file was written by the same system, and not every line can be read at face value. Record your findings on the worksheet before using the recovery console.</p>
  </section>
</main>`
  })
}

export function renderEvidence() {
  return layout({
    title: 'Evidence files',
    active: '/evidence',
    body: `<main>
  <p class="eyebrow">EVIDENCE FILES</p>
  <h1>Recovered evidence</h1>
  <p class="lede">Four files survived the cleanup. Read them together.</p>

  <section class="card">
    <p class="file">EVIDENCE A · access_logs.txt</p>
    <pre>${escapeHtml(ACCESS_LOG)}</pre>
  </section>

  <section class="card">
    <p class="file">EVIDENCE B · modification_history.txt</p>
    <pre>${escapeHtml(MODIFICATION_HISTORY)}</pre>
  </section>

  <section class="card">
    <p class="file">EVIDENCE C · archive_snapshot.txt</p>
    <pre>${escapeHtml(ARCHIVE_SNAPSHOT)}</pre>
  </section>

  <section class="card">
    <p class="file">EVIDENCE D · archive_manifest.idx</p>
    <pre>${escapeHtml(ARCHIVE_MANIFEST)}</pre>
  </section>

  <div class="actions"><a href="/snapshot">View the snapshot summary →</a></div>
</main>`
  })
}

export function renderSnapshot() {
  const rows = [
    ['RECORD_021', 'INTACT', 'AVAILABLE', 'ok'],
    ['RECORD_022', 'MODIFIED', 'AVAILABLE', 'warn'],
    ['RECORD_023', 'MODIFIED', 'AVAILABLE', 'warn'],
    ['RECORD_024', 'INTACT', 'AVAILABLE', 'ok'],
    ['RECORD_025', 'MISSING', 'BACKUP_PENDING', 'bad']
  ]

  const tableRows = rows
    .map(
      ([record, status, backup, kind]) =>
        `<tr><td>${record}</td><td><span class="status ${kind}">${status}</span></td><td><span class="status ${kind}">${backup}</span></td></tr>`
    )
    .join('\n      ')

  return layout({
    title: 'Archive snapshot',
    active: '/snapshot',
    body: `<main>
  <p class="eyebrow">ARCHIVE SNAPSHOT</p>
  <h1>Archive status</h1>
  <p class="lede">Captured after the administrator session ended.</p>

  <section class="card">
    <table>
      <thead><tr><th>Record</th><th>Archive status</th><th>Backup status</th></tr></thead>
      <tbody>
      ${tableRows}
      </tbody>
    </table>
    <p class="muted" style="margin-top:16px">Source: backup controller snapshot, captured outside the archive host. Archive status: PARTIAL.</p>
  </section>

  <div class="actions"><a href="/backup">Open the backup repository →</a></div>
</main>`
  })
}

export function renderBackup({ error } = {}) {
  return layout({
    title: 'Backup repository',
    active: '/backup',
    body: `<main>
  <p class="eyebrow">NORTHSTAR BACKUP SYSTEM</p>
  <h1>Backup repository</h1>
  <p class="lede">Online · Recovery archive · Snapshot 17-04-2018</p>

  <section class="card">
    <table>
      <thead><tr><th>Backup file</th><th>State</th></tr></thead>
      <tbody>
        <tr><td>A-2018-007.bak</td><td><span class="status ok">AVAILABLE</span></td></tr>
        <tr><td>A-2018-008.bak</td><td><span class="status ok">AVAILABLE</span></td></tr>
        <tr><td>A-2018-009.bak</td><td><span class="status ok">AVAILABLE</span></td></tr>
        <tr><td>A-2018-010.bak</td><td><span class="status ok">AVAILABLE</span></td></tr>
        <tr><td>A-2018-011.bak</td><td><span class="status ok">AVAILABLE</span></td></tr>
        <tr><td>A-2018-012.bak</td><td><span class="status ok">AVAILABLE</span></td></tr>
        <tr><td>A-2018-013.bak</td><td><span class="status ok">AVAILABLE</span></td></tr>
        <tr><td>A-2018-014.bak</td><td><span class="status ok">AVAILABLE</span></td></tr>
        <tr><td>A-2018-015.bak</td><td><span class="status ok">AVAILABLE</span></td></tr>
        <tr><td>A-2018-017.bak</td><td><span class="status ok">AVAILABLE</span></td></tr>
      </tbody>
    </table>
    <p class="muted" style="margin-top:16px">Backups are listed by original accession identifier.</p>
  </section>

  <section class="card">
    <h3>Backup maintenance note</h3>
    <blockquote>BACKUP MAINTENANCE NOTE

Backup files are indexed by the record's original accession
identifier, not by its current archive number.

Deleted archive records are not automatically removed
from the backup repository.

Use the original accession identifier to request recovery.</blockquote>
  </section>

  <section class="card">
    <h2>Recovery console</h2>
    <p>Enter the original accession identifier to retrieve its backup.</p>
    <form method="post" action="/recover">
      <label for="reference">Recovery reference (accession)</label>
      <input id="reference" name="reference" type="text" maxlength="16" autocomplete="off" required placeholder="A-2018-000">
      <p class="muted" style="margin-top:6px">The archive record number is not a recovery reference.</p>
      <button type="submit">Request recovery</button>
    </form>
    ${error ? `<p class="notice error">${escapeHtml(error)}</p>` : ''}
  </section>
</main>`
  })
}

export function renderRecovered(flag) {
  return layout({
    title: 'Record 025',
    active: '',
    body: `<main>
  <p class="eyebrow">NORTHSTAR RECORDS</p>
  <h1>RECORD_025 — Restricted</h1>
  <p class="lede">Recovery status: successful</p>

  <section class="card">
    <pre>The administrator account was deliberately granted
elevated privileges.

The modifications were not made to destroy the archive.

They were made to hide the identity of the person
who originally created PROJECT UNKNOWN.

The operator responsible for the modifications
used a secondary identity.

Their original account identifier:

[REDACTED]</pre>
    <p class="flag">FLAG 06: ${escapeHtml(flag)}</p>
  </section>

  <section class="card">
    <h2>Next</h2>
    <p class="muted">RECORD_025 is the last surviving copy. The archive can be closed once this recovery is recorded on the platform.</p>
    <div class="actions"><a href="/">Return to the incident report</a></div>
  </section>
</main>`
  })
}

export function renderReportWorksheet() {
  return layout({
    title: 'Investigation report',
    active: '/report',
    body: `<main>
  <p class="eyebrow">INVESTIGATION REPORT</p>
  <h1>Worksheet</h1>
  <p class="lede">Record your findings before requesting recovery.</p>

  <section class="card">
    <div class="worksheet">
      <div class="question">
        <p>1. Which account performed the suspicious modifications?</p>
        <input type="text" aria-label="Answer 1" autocomplete="off">
      </div>
      <div class="question">
        <p>2. Which record is actually missing from the archive?</p>
        <input type="text" aria-label="Answer 2" autocomplete="off">
      </div>
      <div class="question">
        <p>3. What is its original accession identifier?</p>
        <input type="text" aria-label="Answer 3" autocomplete="off">
      </div>
    </div>
    <p class="muted" style="margin-top:18px">This worksheet stays in your browser. It is not submitted; the recovery console is the system that checks your answer. The manifest holds the accession map.</p>
  </section>

  <section class="card">
    <h2>Timeline</h2>
    <p class="muted">Build the order of events from the access log and the modification history. A record that disappeared from the archive may still exist in the backup repository.</p>
    <div class="actions"><a href="/backup">Go to the recovery console →</a></div>
  </section>
</main>`
  })
}

export function renderNotFound() {
  return layout({
    title: 'Not found',
    active: '',
    body: `<main>
  <h1>Page not found</h1>
  <p class="muted">The investigation portal has no page at this address.</p>
  <div class="actions"><a href="/">Return to the incident report</a></div>
</main>`
  })
}

export function renderTooManyAttempts() {
  return layout({
    title: 'Recovery paused',
    active: '/backup',
    body: `<main>
  <h1>Recovery paused</h1>
  <div class="banner">Too many recovery references were tried. Wait a few minutes before trying again.</div>
  <div class="actions"><a href="/backup">Return to the recovery console</a></div>
</main>`
  })
}
