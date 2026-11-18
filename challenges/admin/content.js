// Templates for the mission 4 portal.
//
// Nothing here is dynamic apart from escaped values passed in by the server.
// The page intentionally has no scripts: the token tools are plain forms, so
// the whole challenge works with one browser and no developer tools.

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

function layout({ title, body, signedIn, isAdmin }) {
  const nav = signedIn
    ? `<nav>
        <a href="/dashboard" aria-current="page">Overview</a>
        <a href="/admin" class="${isAdmin ? '' : 'locked'}">Administrator</a>
        <a href="/logout" class="quiet">Sign out</a>
      </nav>`
    : ''

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)} — Northstar Records Access Portal</title>
<style>
  :root { color-scheme: light; }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    background: #eef1f4;
    color: #1d2733;
    font-family: ui-sans-serif, system-ui, "Segoe UI", sans-serif;
    line-height: 1.6;
  }
  header {
    background: #1b2430;
    color: #e9edf1;
    padding: 16px 0 0;
  }
  .bar, main, .login-wrap {
    max-width: 880px;
    margin: 0 auto;
    padding: 0 24px;
  }
  .bar { display: flex; flex-wrap: wrap; align-items: baseline; gap: 8px 18px; }
  .brand { font-size: 15px; letter-spacing: 2px; text-transform: uppercase; font-weight: 600; }
  .brand span { display: block; font-size: 11px; letter-spacing: 1px; color: #9fb0c0; font-weight: 400; text-transform: none; }
  nav { margin-left: auto; display: flex; gap: 18px; font-size: 13px; padding-bottom: 14px; }
  nav a { color: #cfd9e2; text-decoration: none; }
  nav a:hover { color: #fff; }
  nav a.locked { color: #8f9aa6; }
  nav a.locked::before { content: "\\1F512  "; font-size: 11px; }
  nav a.quiet { color: #8f9aa6; }
  main { padding-top: 30px; padding-bottom: 60px; }
  h1 { font-size: 24px; margin: 0 0 4px; font-weight: 600; }
  h2 { font-size: 14px; letter-spacing: 1px; text-transform: uppercase; color: #55657a; margin: 0 0 12px; }
  h3 { font-size: 12px; letter-spacing: 1px; text-transform: uppercase; color: #6b7b8d; margin: 18px 0 6px; }
  p { margin: 0 0 12px; }
  .banner {
    margin: 18px 0 0;
    padding: 10px 14px;
    border-left: 3px solid #c98a3c;
    background: #f7efe2;
    font-size: 13px;
    color: #6a4a1f;
  }
  .card {
    background: #fff;
    border: 1px solid #d5dce3;
    border-radius: 6px;
    padding: 20px 22px;
    margin: 18px 0;
  }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; align-items: start; }
  dl { display: grid; grid-template-columns: 120px 1fr; gap: 6px 12px; margin: 0; font-size: 14px; }
  dt { color: #6b7b8d; }
  dd { margin: 0; font-weight: 500; }
  .role { display: inline-block; padding: 2px 10px; border-radius: 999px; font-size: 12px; letter-spacing: 1px; text-transform: uppercase; background: #e4e9ee; color: #3c4c5e; }
  .role.admin { background: #f7e3c7; color: #7a4d12; }
  pre, textarea {
    font-family: ui-monospace, "SF Mono", Menlo, monospace;
    font-size: 12.5px;
    background: #f5f7f9;
    border: 1px solid #d5dce3;
    border-radius: 4px;
    padding: 10px 12px;
    margin: 0 0 8px;
    width: 100%;
    overflow-x: auto;
    white-space: pre;
  }
  pre { white-space: pre-wrap; word-break: break-word; }
  textarea { resize: vertical; min-height: 92px; white-space: pre; }
  label { display: block; font-size: 13px; color: #55657a; margin: 14px 0 6px; }
  input[type="text"], input[type="password"] {
    width: 100%;
    padding: 10px 12px;
    border: 1px solid #c4ced8;
    border-radius: 4px;
    font-size: 14px;
    background: #fff;
  }
  button {
    margin-top: 12px;
    padding: 9px 18px;
    border: 0;
    border-radius: 4px;
    background: #24445f;
    color: #fff;
    font-size: 14px;
    cursor: pointer;
  }
  button:hover { background: #1b3348; }
  button.secondary { background: #55657a; }
  .notice { margin: 12px 0 0; padding: 10px 12px; border-radius: 4px; font-size: 13px; }
  .notice.error { background: #fbe8e6; color: #7d2c22; }
  .notice.ok { background: #e6f2ea; color: #245c39; }
  .login-wrap { max-width: 420px; padding-top: 8vh; }
  .login-card { background: #fff; border: 1px solid #d5dce3; border-radius: 8px; padding: 26px 26px 22px; margin-top: 18px; }
  .muted { color: #6b7b8d; font-size: 13px; }
  blockquote {
    margin: 14px 0;
    padding: 10px 16px;
    border-left: 3px solid #c98a3c;
    background: #faf6ef;
    color: #4c4638;
    font-style: italic;
    font-size: 14px;
  }
  blockquote cite { display: block; font-style: normal; font-size: 12px; color: #7d7461; margin-top: 6px; }
  .flag {
    font-family: ui-monospace, Menlo, monospace;
    font-size: 16px;
    letter-spacing: 1px;
    background: #eef7f0;
    border: 1px solid #bfdcc6;
    color: #1f5c33;
    padding: 14px 16px;
    border-radius: 4px;
    margin: 16px 0 0;
  }
  .crumbs { font-size: 13px; margin-bottom: 14px; }
  .crumbs a { color: #3c5a76; }
  form { margin: 0; }
  footer { max-width: 880px; margin: 0 auto; padding: 0 24px 40px; color: #7d8894; font-size: 12px; }
  @media (max-width: 700px) {
    .grid { grid-template-columns: 1fr; }
    nav { width: 100%; margin-left: 0; padding-bottom: 12px; }
  }
</style>
</head>
<body>
<header>
  <div class="bar">
    <div class="brand">Northstar Records<span>Legacy access portal</span></div>
    ${nav}
  </div>
</header>
${body}
<footer>Restored from backup for the PROJECT UNKNOWN investigation. Test environment; no production records are held here.</footer>
</body>
</html>`
}

export function renderLogin({ error } = {}) {
  return layout({
    title: 'Sign in',
    signedIn: false,
    body: `<main class="login-wrap">
  <h1>Sign in</h1>
  <p class="muted">Legacy access portal, restored from backup.</p>
  <div class="banner">Test environment. Records and accounts are fictional.</div>
  <div class="login-card">
    <form method="post" action="/login">
      <label for="username">Username</label>
      <input id="username" name="username" type="text" autocomplete="username" required>
      <label for="password">Password</label>
      <input id="password" name="password" type="password" autocomplete="current-password" required>
      <button type="submit">Sign in</button>
    </form>
    ${error ? `<p class="notice error">${escapeHtml(error)}</p>` : ''}
    <p class="muted" style="margin-top:16px">Guest credentials are supplied with the investigation brief.</p>
  </div>
</main>`
  })
}

function roleBadge(role) {
  const cls = role === 'admin' ? 'role admin' : 'role'
  return `<span class="${cls}">${escapeHtml(role)}</span>`
}

function sessionPanel({ header, payload, token }) {
  return `<section class="card">
    <h2>Session</h2>
    <p>This portal represents your signed-in session as a JSON Web Token (JWT). The token has three sections separated by dots.</p>

    <h3>Header</h3>
    <pre>${escapeHtml(JSON.stringify(header, null, 2))}</pre>

    <h3>Payload</h3>
    <pre>${escapeHtml(JSON.stringify(payload, null, 2))}</pre>

    <h3>Signature</h3>
    <pre>${escapeHtml(token.split('.')[2] ?? '')}</pre>

    <h3>Raw token</h3>
    <textarea readonly rows="4">${escapeHtml(token)}</textarea>
  </section>`
}

export function renderDashboard({
  account,
  header,
  payload,
  token,
  sampleToken,
  notice,
  noticeKind,
  payloadText,
  restoreText
}) {
  const pretty = JSON.stringify(payload, null, 2)
  const admin = payload.role === 'admin'

  return layout({
    title: 'Account overview',
    signedIn: true,
    isAdmin: admin,
    body: `<main>
  <h1>Account overview</h1>
  <p class="muted">Signed in as ${escapeHtml(account.username)}.</p>

  <div class="grid">
    <section class="card">
      <h2>Account</h2>
      <dl>
        <dt>Username</dt><dd>${escapeHtml(account.username)}</dd>
        <dt>Employee</dt><dd>${escapeHtml(account.sub)}</dd>
        <dt>Role</dt><dd>${roleBadge(payload.role ?? 'unknown')}</dd>
      </dl>
      <p class="muted" style="margin-top:16px">${admin
        ? 'This account holds the administrator role. The restricted area is open.'
        : 'Administrator tools are restricted. The locked section stays visible so operators know it exists.'}</p>
    </section>

    ${sessionPanel({ header, payload, token })}
  </div>

  <section class="card">
    <h2>Session tools</h2>
    <p>Edit the payload below and rebuild the token. Rebuilding keeps the existing signature segment unchanged, so the token can be restored exactly as it is written here.</p>
    <form method="post" action="/session/rebuild">
      <label for="payload">Token payload (JSON)</label>
      <textarea id="payload" name="payload" rows="8" required>${escapeHtml(payloadText ?? pretty)}</textarea>
      <button type="submit">Rebuild token</button>
    </form>
    ${notice ? `<p class="notice ${noticeKind === 'ok' ? 'ok' : 'error'}">${escapeHtml(notice)}</p>` : ''}
    <form method="post" action="/session/restore">
      <label for="token">Restore session from token</label>
      <textarea id="token" name="token" rows="4" required>${escapeHtml(restoreText ?? token)}</textarea>
      <button type="submit" class="secondary">Restore this session</button>
    </form>
  </section>

  <section class="card">
    <h2>Authentication reference</h2>
    <p>A token contains three sections:</p>
    <ul>
      <li><strong>Header</strong> — describes how the token was produced.</li>
      <li><strong>Payload</strong> — the claims about the account, including its role.</li>
      <li><strong>Signature</strong> — intended to let the server check that the token has not been altered.</li>
    </ul>
    <blockquote>
      “The account’s permissions are represented in its token. But permissions are only meaningful if the system verifies who issued them.”
      <cite>Recovered operator note, incident #004</cite>
    </blockquote>
    <h3>Example token — another account</h3>
    <p class="muted">Issued to a different employee so operators can read the format without touching their own session.</p>
    <textarea readonly rows="4">${escapeHtml(sampleToken)}</textarea>
  </section>
</main>`
  })
}

export function renderAdmin({ account, flag }) {
  return layout({
    title: 'Administrator area',
    signedIn: true,
    isAdmin: true,
    body: `<main>
  <div class="crumbs"><a href="/dashboard">Overview</a> / Administrator</div>
  <h1>Administrator area</h1>
  <p class="muted">Restricted to accounts holding the administrator role.</p>

  <section class="card">
    <h2>Recovered security incident #004</h2>
    <pre>Account:   ${escapeHtml(account.username)} (${escapeHtml(account.sub)})
Recorded role: administrator
Grant recorded: none

The operator stated that the account was never granted administrator
access. The audit log contains no grant entry.

The portal trusted the permissions written in the session token instead
of verifying who issued them.

Restricted material follows.</pre>
    <p class="flag">FLAG 04: ${escapeHtml(flag)}</p>
  </section>

  <section class="card">
    <h2>Next</h2>
    <p class="muted">The archive is not the only system that was left running. A transmission was intercepted during the migration and never decoded.</p>
  </section>
</main>`
  })
}

export function renderForbidden({ payload }) {
  const role = payload?.role ?? 'unknown'

  return layout({
    title: 'Restricted',
    signedIn: true,
    body: `<main>
  <div class="crumbs"><a href="/dashboard">Overview</a> / Administrator</div>
  <h1>Administrator access required</h1>
  <p>Your session is authenticated${payload?.username ? ` as <strong>${escapeHtml(payload.username)}</strong>` : ''} with role ${roleBadge(String(role))}. This area is restricted to accounts holding the administrator role.</p>
  <p class="muted">If you believe this is a mistake, contact the archive operator. Access grants are recorded in the audit log.</p>
  <p><a href="/dashboard">Back to account overview</a></p>
</main>`
  })
}

export function renderBadRequest(message) {
  return layout({
    title: 'Session error',
    signedIn: false,
    body: `<main class="login-wrap">
  <h1>Session error</h1>
  <div class="banner">${escapeHtml(message)}</div>
  <p style="margin-top:20px"><a href="/login">Return to sign in</a></p>
</main>`
  })
}

export function renderNotFound() {
  return layout({
    title: 'Not found',
    signedIn: false,
    body: `<main class="login-wrap">
  <h1>Page not found</h1>
  <p class="muted">The portal has no page at this address.</p>
  <p><a href="/login">Return to sign in</a></p>
</main>`
  })
}
