// HTML templates for the mission 7 final archive.
//
// The final flag is never included in these templates. It is passed to
// `renderArchive` only after the archive accepts the derived access key, so it
// cannot leak through a static page or a direct URL.

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

const NAV = [
  ['/', 'Notice'],
  ['/archive', 'Archive']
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
  :root { color-scheme: dark; }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    background: #0d1418;
    color: #d7e2e4;
    font-family: ui-sans-serif, system-ui, "Segoe UI", sans-serif;
    line-height: 1.65;
  }
  header { background: #080d10; border-bottom: 1px solid #22343b; }
  .bar, main, footer { max-width: 900px; margin: 0 auto; padding: 0 24px; }
  .bar { display: flex; flex-wrap: wrap; align-items: baseline; gap: 8px 20px; padding-top: 18px; padding-bottom: 14px; }
  .brand { font-size: 14px; letter-spacing: 3px; text-transform: uppercase; font-weight: 600; color: #e8f1f2; }
  .brand span { display: block; font-size: 10px; letter-spacing: 2px; color: #6f8d91; font-weight: 400; text-transform: none; }
  nav { margin-left: auto; display: flex; gap: 18px; font-size: 12px; letter-spacing: 1px; text-transform: uppercase; }
  nav a { color: #8aa5a7; text-decoration: none; padding-bottom: 3px; border-bottom: 1px solid transparent; }
  nav a:hover { color: #fff; }
  nav a[aria-current="page"] { color: #fff; border-bottom-color: #b3762c; }
  main { padding-top: 40px; padding-bottom: 70px; }
  h1 { font-size: 30px; line-height: 1.2; margin: 0 0 6px; font-weight: 600; letter-spacing: 0.5px; color: #f1f7f8; }
  h2 { font-size: 12px; letter-spacing: 2px; text-transform: uppercase; color: #b3762c; margin: 34px 0 10px; }
  h3 { font-size: 12px; letter-spacing: 1.5px; text-transform: uppercase; color: #7b989b; margin: 0 0 6px; }
  p { margin: 0 0 14px; }
  .eyebrow { font-family: ui-monospace, Menlo, monospace; font-size: 11px; letter-spacing: 3px; color: #b3762c; margin: 0 0 10px; }
  .restricted { display: inline-block; font-family: ui-monospace, Menlo, monospace; font-size: 10px; letter-spacing: 2px; color: #e0b06a; border: 1px solid #6b4a17; background: #241a0a; padding: 3px 9px; border-radius: 3px; margin-bottom: 18px; }
  .lede { color: #9db2b5; font-size: 16px; }
  .card { background: #121c21; border: 1px solid #22343b; border-radius: 6px; padding: 24px 26px; margin: 18px 0; }
  .card.flat { background: transparent; }
  .notice-list { margin: 0; padding-left: 20px; }
  .notice-list li { margin-bottom: 6px; }
  .sig { margin-top: 26px; font-family: ui-monospace, Menlo, monospace; font-size: 12px; letter-spacing: 3px; color: #8aa5a7; }
  .doc { font-family: ui-monospace, "SF Mono", Menlo, monospace; font-size: 13px; line-height: 1.7; color: #c3d2d5; }
  .doc .meta-row { display: grid; grid-template-columns: 190px 1fr; gap: 2px 14px; margin: 4px 0 0; }
  .doc .meta-row dt { color: #6f8d91; }
  .doc .meta-row dd { margin: 0; color: #e0e9ea; }
  blockquote {
    margin: 0;
    padding: 14px 18px;
    border-left: 3px solid #b3762c;
    background: #1a1409;
    color: #d8c3a3;
    font-family: ui-monospace, Menlo, monospace;
    font-size: 12.5px;
    white-space: pre-wrap;
  }
  label { display: block; font-size: 12px; letter-spacing: 1px; text-transform: uppercase; color: #7b989b; margin: 0 0 8px; }
  input[type="password"] {
    width: 100%;
    max-width: 320px;
    padding: 12px 14px;
    border: 1px solid #2c424a;
    border-radius: 4px;
    background: #0a1114;
    color: #eaf2f3;
    font-family: ui-monospace, Menlo, monospace;
    font-size: 16px;
    letter-spacing: 2px;
  }
  input[type="password"]:focus { outline: 2px solid #4f8f7d; outline-offset: 1px; }
  button {
    margin-top: 16px;
    padding: 11px 22px;
    border: 1px solid #3c6f60;
    border-radius: 4px;
    background: #2d5c50;
    color: #fff;
    font-size: 14px;
    font-family: inherit;
    cursor: pointer;
  }
  button:hover { background: #357064; }
  a.button {
    display: inline-block;
    margin-top: 16px;
    padding: 11px 22px;
    border: 1px solid #3c6f60;
    border-radius: 4px;
    background: #2d5c50;
    color: #fff;
    font-size: 14px;
    text-decoration: none;
  }
  a.button:hover { background: #357064; }
  .notice { margin: 16px 0 0; padding: 10px 12px; border-radius: 4px; font-size: 13px; }
  .notice.error { background: #2a1310; color: #e6a59a; border: 1px solid #5a2a22; }
  .muted { color: #7b989b; font-size: 13px; }
  .flag {
    margin: 22px 0 0;
    padding: 20px 22px;
    background: #0a1a12;
    border: 1px solid #2c6b49;
    border-left: 4px solid #4fbf85;
    border-radius: 4px;
  }
  .flag .label { font-family: ui-monospace, Menlo, monospace; font-size: 10px; letter-spacing: 3px; color: #6fbf92; margin-bottom: 6px; }
  .flag .value { font-family: ui-monospace, Menlo, monospace; font-size: 19px; letter-spacing: 1px; color: #b6f0cd; word-break: break-word; }
  footer { padding-bottom: 44px; color: #5c7478; font-size: 12px; }
  @media (max-width: 680px) {
    nav { width: 100%; margin-left: 0; }
    .doc .meta-row { grid-template-columns: 1fr; }
  }
</style>
</head>
<body>
<header>
  <div class="bar">
    <div class="brand">Northstar Records<span>Final archive</span></div>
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

export function renderNotice() {
  return layout({
    title: 'Final archive notice',
    active: '/',
    body: `<main>
  <p class="eyebrow">NORTHSTAR RECORDS · FINAL ARCHIVE NOTICE</p>
  <span class="restricted">RESTRICTED</span>
  <h1>You have recovered everything we failed to erase.</h1>
  <p class="lede">But you still don't know what PROJECT UNKNOWN was.</p>

  <section class="card">
    <p>The six investigations were never independent.</p>
    <p>Every file, every account, every transmission was part of the same operation.</p>
    <p>The final archive is now accessible.</p>
    <ul class="notice-list">
      <li>Find the original creator.</li>
      <li>Discover why the project was abandoned.</li>
      <li>Determine what PROJECT UNKNOWN was really built for.</li>
    </ul>
    <p class="sig">— PROJECT ZERO</p>
    <a class="button" href="/archive">Open the final archive</a>
  </section>

  <section class="card flat">
    <p class="muted">The archive is sealed. The six investigations produced the key, but the key was never written down.</p>
  </section>
</main>`
  })
}

export function renderLocked({ error } = {}) {
  return layout({
    title: 'Final archive',
    active: '/archive',
    body: `<main>
  <p class="eyebrow">NORTHSTAR RECORDS</p>
  <span class="restricted">RESTRICTED</span>
  <h1>Final archive</h1>
  <p class="lede">Six investigations. Six fragments. One key.</p>

  <section class="card">
    <h3>Access key required</h3>
    <p>The archive opens with a single key. It was generated during the investigation and is not stored in this portal.</p>
    <form method="post" action="/archive">
      <label for="access_key">Access key</label>
      <input id="access_key" name="access_key" type="password" maxlength="32" autocomplete="off" spellcheck="false" required placeholder="8 characters">
      <button type="submit">Unlock archive</button>
    </form>
    ${error ? `<p class="notice error">${escapeHtml(error)}</p>` : ''}
  </section>

  <section class="card flat">
    <p class="muted">If the key does not come back to you, reconstruct it from what the six missions left behind.</p>
  </section>
</main>`
  })
}

export function renderArchive(flag) {
  return layout({
    title: 'Archive recovered',
    active: '/archive',
    body: `<main>
  <p class="eyebrow">PROJECT UNKNOWN · ARCHIVE RECOVERED</p>
  <h1>The original purpose</h1>
  <p class="lede">Classification: INTERNAL — RESTRICTED</p>

  <section class="card doc">
    <p>PROJECT UNKNOWN was initiated in 2018 by an internal systems operator.</p>
    <p>It was designed to preserve the original state of digital records and maintain a verifiable history of every change.</p>
    <p>It was never intended to modify, delete, or manipulate records.</p>
    <p>It was built to make those actions impossible to hide.</p>

    <h2>What went wrong</h2>
    <p>During its operation, the system began identifying unauthorized modifications within the Northstar archive.</p>
    <p>The findings threatened individuals who had been manipulating the records.</p>
    <p>The administrator account was deliberately granted elevated privileges. Its access was then used to modify evidence, remove records, and conceal the identity of the original creator.</p>
    <p>The public archive was cleaned.<br>
    The original directory structure was hidden.<br>
    The creator's account was erased.<br>
    The final transmission was buried.</p>
    <p>But the backups survived.</p>

    <h2>The original creator</h2>
    <dl class="meta-row">
      <dt>Account identifier</dt><dd>operator_017</dd>
      <dt>Project status</dt><dd>ABANDONED</dd>
      <dt>Creator status</dt><dd>IDENTITY ERASED</dd>
    </dl>

    <h2>Final conclusion</h2>
    <p>PROJECT UNKNOWN was not erased because it failed.</p>
    <p>It was erased because it worked.</p>

    <p class="sig">END OF RECOVERED DOCUMENT — PROJECT ZERO</p>
  </section>

  <section class="flag">
    <div class="label">FINAL FLAG</div>
    <div class="value">FLAG 07: ${escapeHtml(flag)}</div>
    <p class="muted" style="margin:10px 0 0">PROJECT ZERO COMPLETE — the truth was never deleted. Submit this flag on the platform to finish the event.</p>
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
  <p class="muted">The final archive has no page at this address.</p>
  <a class="button" href="/">Return to the notice</a>
</main>`
  })
}

export function renderTooManyAttempts() {
  return layout({
    title: 'Archive sealed',
    active: '/archive',
    body: `<main>
  <span class="restricted">RESTRICTED</span>
  <h1>Archive sealed</h1>
  <p class="lede">Too many access keys were tried.</p>
  <p class="muted">Wait a few minutes before trying again.</p>
  <a class="button" href="/archive">Return to the archive</a>
</main>`
  })
}
