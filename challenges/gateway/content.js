// Archive contents for the mission 2 sandbox.
//
// Everything here is fictional. There is no filesystem access, no database and
// no user input in this file: records are a fixed in-memory map so the service
// cannot be used to read anything from the host it runs on.

const RECORDS = [
  {
    id: 'record001',
    title: 'Access Log',
    body:
      'ARCHIVE ACCESS LOG\n' +
      '\n' +
      'Date: 17-04-2018\n' +
      'Operator: archive_operator\n' +
      'Access level: READ_ONLY\n' +
      '\n' +
      'Last successful operation:\n' +
      'RECORD_003_RETRIEVED\n' +
      '\n' +
      'Session terminated unexpectedly.'
  },
  {
    id: 'record002',
    title: 'System Note',
    body:
      'PERSONAL NOTE — ARCHIVE OPERATOR\n' +
      '\n' +
      'The archive was never meant to be\n' +
      'accessed through the main interface.\n' +
      '\n' +
      'Each record has its own identifier.\n' +
      'The index only displays records that\n' +
      'were recovered successfully.\n' +
      '\n' +
      'Do not assume the visible list\n' +
      'contains everything.'
  },
  {
    id: 'record003',
    title: 'Archive Index',
    body:
      'ARCHIVE INDEX\n' +
      '\n' +
      'RECORD_001 — ACCESS LOG\n' +
      'RECORD_002 — SYSTEM NOTE\n' +
      'RECORD_003 — ARCHIVE INDEX\n' +
      '\n' +
      'FINAL TRANSMISSION:\n' +
      'The entry immediately following\n' +
      'RECORD_003 was never recovered.\n' +
      '\n' +
      'The original numbering was preserved.\n' +
      'No records were renumbered.'
  }
]

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

function layout(title, content, extra = '') {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<style>
  :root { color-scheme: dark; }
  body {
    margin: 0; padding: 60px 8%;
    background: #10110f; color: #d9d6cb;
    font-family: ui-monospace, "DM Mono", monospace;
    line-height: 1.7;
  }
  h1 { font-size: 20px; letter-spacing: 2px; color: #e0bd78; }
  h2 { font-size: 14px; letter-spacing: 1px; color: #a5a397; font-weight: 400; }
  a { color: #c9a35e; }
  .panel { border: 1px solid #39352e; padding: 22px 26px; margin: 22px 0; }
  .muted { color: #77776e; font-size: 12px; letter-spacing: 1px; }
  pre { white-space: pre-wrap; word-break: break-word; margin: 0; }
</style>
</head>
<body>
<h1>PROJECT UNKNOWN // ARCHIVE NODE</h1>
${content}
${extra}
</body>
</html>`
}

export function buildRecords(flag) {
  const sealed = {
    id: 'record004',
    title: 'Final Transmission',
    body:
      'PROJECT UNKNOWN\n' +
      'FINAL TRANSMISSION — RECOVERED\n' +
      '\n' +
      'You found the missing record.\n' +
      '\n' +
      'Some information was never deleted.\n' +
      'It was simply excluded from the index.\n' +
      '\n' +
      'The next investigation begins\n' +
      'where the records were altered.\n' +
      '\n' +
      'FLAG: ' + flag
  }

  return [...RECORDS, sealed]
}

export function renderDecoy() {
  return layout(
    'Access Denied',
    '<div class="panel"><pre>You need to find another way to enter this ' +
      'challenge, the path leads to current year.</pre></div>'
  )
}

export function renderIndex(records) {
  const visible = records.filter(record => record.id !== 'record004')

  const links = visible
    .map(
      record =>
        `    <li><a href="?archive=${escapeHtml(record.id)}">` +
        `${escapeHtml(record.id)} — ${escapeHtml(record.title)}</a></li>`
    )
    .join('\n')

  return layout(
    'Archive Index',
    `<div class="panel">
  <h2>INDEXED RECORDS</h2>
  <ul>
${links}
  </ul>
  <p class="muted">${visible.length} of 4 records available.</p>
</div>`
  )
}

export function renderRecord(record) {
  return layout(
    record.title,
    `<div class="panel">
  <h2>${escapeHtml(record.id)} // ${escapeHtml(record.title)}</h2>
  <pre>${escapeHtml(record.body)}</pre>
  <p class="muted"><a href="/">back to index</a></p>
</div>`
  )
}

export function renderNotFound() {
  return layout(
    'Record Not Found',
    '<div class="panel"><pre>No such record.</pre>' +
      '<p class="muted">The index only lists what survived the cleanup.</p></div>'
  )
}
