// Northstar Records — the fictional site for mission 3.
//
// Every page is a fixed string held in memory. There is no filesystem access,
// no database and no user input reflected back, so the service cannot be used
// to read anything from the host it runs on.
//
// The only dynamic value is the flag, which is injected from the environment
// when the site is built.

const SITE_NAME = 'Northstar Records'

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

const NAV = [
  { href: '/', label: 'Home' },
  { href: '/about', label: 'About' },
  { href: '/public-records', label: 'Public Records' }
]

function layout({ title, active, body }) {
  const nav = NAV.map(item => {
    const current = item.href === active ? ' aria-current="page"' : ''
    return `<a href="${item.href}"${current}>${item.label}</a>`
  }).join('\n        ')

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)} — ${SITE_NAME}</title>
<style>
  :root { color-scheme: light; }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    background: #f5f2e9;
    color: #2c2a25;
    font-family: "Iowan Old Style", Georgia, "Times New Roman", serif;
    line-height: 1.65;
  }
  header, main, footer { max-width: 760px; margin: 0 auto; padding: 0 24px; }
  header { padding-top: 28px; padding-bottom: 18px; border-bottom: 1px solid #d8d2c3; }
  .mark { font-size: 20px; letter-spacing: 3px; text-transform: uppercase; margin: 0; }
  .mark small { display: block; letter-spacing: 1px; text-transform: none; font-size: 12px; color: #7a7466; margin-top: 4px; }
  nav { margin-top: 18px; font-family: ui-sans-serif, system-ui, sans-serif; font-size: 14px; }
  nav a { color: #4a463d; text-decoration: none; margin-right: 22px; padding-bottom: 3px; border-bottom: 1px solid transparent; }
  nav a:hover { border-bottom-color: #9a927f; }
  nav a[aria-current="page"] { border-bottom-color: #2c2a25; }
  main { padding-top: 34px; padding-bottom: 56px; }
  h1 { font-size: 28px; font-weight: 400; margin: 0 0 6px; letter-spacing: 0.5px; }
  h2 { font-size: 16px; letter-spacing: 1px; text-transform: uppercase; color: #6d6759; margin: 34px 0 10px; font-weight: 400; }
  p { margin: 0 0 14px; }
  .lede { color: #6d6759; font-style: italic; margin-bottom: 26px; }
  ul { padding-left: 20px; }
  li { margin-bottom: 6px; }
  table { width: 100%; border-collapse: collapse; font-family: ui-sans-serif, system-ui, sans-serif; font-size: 14px; margin: 10px 0 18px; }
  th { text-align: left; font-weight: 600; color: #6d6759; border-bottom: 1px solid #d8d2c3; padding: 8px 10px 8px 0; }
  td { border-bottom: 1px solid #e4dfd2; padding: 9px 10px 9px 0; vertical-align: top; }
  td a { color: #4a463d; }
  .note { background: #efeadd; border-left: 3px solid #c9bfa4; padding: 14px 16px; margin: 22px 0; font-size: 15px; }
  .crumbs { font-family: ui-sans-serif, system-ui, sans-serif; font-size: 13px; color: #7a7466; margin-bottom: 16px; }
  .crumbs a { color: #4a463d; }
  footer { border-top: 1px solid #d8d2c3; padding-top: 18px; padding-bottom: 40px; font-family: ui-sans-serif, system-ui, sans-serif; font-size: 12px; color: #8a8477; }
  footer p { margin: 0 0 4px; }
  @media (max-width: 520px) {
    h1 { font-size: 24px; }
    nav a { display: inline-block; margin-bottom: 8px; }
    table, thead, tbody, tr, td, th { display: block; }
    thead { display: none; }
    td { border: 0; padding: 3px 0; }
    tr { border-bottom: 1px solid #e4dfd2; padding: 10px 0; }
  }
</style>
</head>
<body>
<header>
  <p class="mark">Northstar Records<small>Digitised historical documents · Reading room and catalogue</small></p>
  <nav>
        ${nav}
  </nav>
</header>
<main>
${body}
</main>
<footer>
  <p>Northstar Records · Reading room open Monday to Thursday, by appointment.</p>
  <p>Catalogue entries are revised as material is conserved. Absence from the catalogue is not evidence of absence.</p>
</footer>
</body>
</html>`
}

function plain(text) {
  return text
}

export function buildSite(flag) {
  const pages = new Map()

  pages.set('/', {
    type: 'html',
    body: layout({
      title: 'Catalogue',
      active: '/',
      body: `<h1>Northstar Records</h1>
<p class="lede">A digitised collection of ledgers, correspondence and administrative papers.</p>
<p>The reading room holds material transferred from regional offices between 2018 and 2024. Selected items have been catalogued for online consultation; the remainder can be requested by appointment.</p>
<p>Cataloguing is ongoing. Entries are published as conservation review is completed, and the catalogue does not always reflect everything held in storage.</p>

<h2>Recently catalogued</h2>
<ul>
  <li>Estate ledgers, 1971–1989 — 412 items</li>
  <li>Regional survey correspondence, 1954–1966 — 208 items</li>
  <li>Oral history transcripts, 1990–2001 — 96 items</li>
</ul>

<div class="note">Enquiries about uncatalogued material should be directed to the archivist. The reading room does not answer requests for records that are still under review.</div>`
    })
  })

  pages.set('/about', {
    type: 'html',
    body: layout({
      title: 'About',
      active: '/about',
      body: `<h1>About the archive</h1>
<p class="lede">Established in 2018 to preserve regional administrative records.</p>
<p>Northstar Records holds digitised copies of documents produced by regional offices, together with a small collection of oral histories. Material is stored as plain text and facsimile image, and the original directory structure is retained wherever possible.</p>

<h2>Arrangement</h2>
<p>Records are arranged by series and assigned sequential identifiers. The numbering is never reused: when a series is revised, the original numbers are preserved even if the corresponding entries no longer appear in the catalogue.</p>

<h2>Conservation</h2>
<p>Items that fail conservation review are excluded from the public catalogue rather than destroyed. The operator has asked that the original files be left untouched, and that request has been honoured since the 2024 migration.</p>

<h2>Access</h2>
<p>The reading room is open Monday to Thursday. Material that is not listed online may still be consulted in person, subject to review.</p>`
    })
  })

  pages.set('/public-records', {
    type: 'html',
    body: layout({
      title: 'Public Records',
      active: '/public-records',
      body: `<h1>Public records</h1>
<p class="lede">Catalogued material available for online consultation.</p>
<table>
  <thead>
    <tr><th>Collection</th><th>Period</th><th>Items</th></tr>
  </thead>
  <tbody>
    <tr><td>Estate ledgers</td><td>1971–1989</td><td>412</td></tr>
    <tr><td>Regional survey correspondence</td><td>1954–1966</td><td>208</td></tr>
    <tr><td>Oral history transcripts</td><td>1990–2001</td><td>96</td></tr>
    <tr><td>Administrative minutes</td><td>2012–2017</td><td>154</td></tr>
  </tbody>
</table>
<p>Collections are listed once every item in the series has been reviewed. Partial series are held back until review is complete, which can take several years.</p>
<div class="note">If a collection you expect to see is missing, it has not necessarily been lost. Contact the reading room with the series reference.</div>`
    })
  })

  pages.set('/robots.txt', {
    type: 'text',
    body: plain(`User-agent: *
Allow: /
Disallow: /archive/
Disallow: /archive/old-records/

# ARCHIVE MAINTENANCE NOTE
# Legacy records were moved, not deleted.
# Original directory structure was preserved.
# The note is kept with the legacy directory.
# See /archive/maintenance.txt
`)
  })

  pages.set('/archive', {
    type: 'html',
    body: layout({
      title: 'Archive directory',
      active: '',
      body: `<div class="crumbs"><a href="/">Catalogue</a> / archive</div>
<h1>Archive directory</h1>
<p class="lede">Legacy material moved during the 2024 migration.</p>
<p>This directory holds series that were transferred out of the public catalogue. The material was moved, not deleted, and the original directory structure was preserved.</p>
<p>Directory listings are not linked from the catalogue. Records that are still under review remain accessible on disk but are not advertised.</p>
<div class="note">Operators are reminded that <code>robots.txt</code> is a request to search engines, not an access control mechanism.</div>`
    })
  })

  pages.set('/archive/maintenance.txt', {
    type: 'text',
    body: plain(`ARCHIVE MAINTENANCE NOTE

Legacy records were moved, not deleted.

Original directory structure was preserved.

The hidden directory must remain publicly accessible.
robots.txt is not an authentication or authorization mechanism.
`)
  })

  const recordDate = {
    'record_01.txt': '17 Apr 2018',
    'record_02.txt': '12 Aug 2024',
    'record_03.txt': '03 Sep 2024'
  }

  pages.set('/archive/old-records', {
    type: 'html',
    body: layout({
      title: 'Index of /archive/old-records',
      active: '',
      body: `<div class="crumbs"><a href="/">Catalogue</a> / <a href="/archive/">archive</a> / old-records</div>
<h1>Index of /archive/old-records/</h1>
<p class="lede">Three recovered records. Original numbering preserved.</p>
<table>
  <thead>
    <tr><th>Name</th><th>Description</th><th>Last modified</th></tr>
  </thead>
  <tbody>
    <tr>
      <td><a href="record_01.txt">record_01.txt</a></td>
      <td>System documentation</td>
      <td>${recordDate['record_01.txt']}</td>
    </tr>
    <tr>
      <td><a href="record_02.txt">record_02.txt</a></td>
      <td>Maintenance note</td>
      <td>${recordDate['record_02.txt']}</td>
    </tr>
    <tr>
      <td><a href="record_03.txt">record_03.txt</a></td>
      <td>Final operator record</td>
      <td>${recordDate['record_03.txt']}</td>
    </tr>
  </tbody>
</table>
<p class="lede">3 files · plain text · 1.2 KB</p>
<div class="note">This directory is not listed in the public catalogue. Records are retained exactly as recovered; do not renumber the surviving entries.</div>`
    })
  })

  pages.set('/archive/old-records/record_01.txt', {
    type: 'text',
    body: plain(`NORTHSTAR RECORDS
SYSTEM DOCUMENTATION

The archive was established in 2018.

Its purpose was to preserve records related to the UNKNOWN project.

All records were assigned sequential identifiers.
`)
  })

  pages.set('/archive/old-records/record_02.txt', {
    type: 'text',
    body: plain(`MAINTENANCE NOTE

The public archive was cleaned during the migration.

Some records were intentionally excluded from the main navigation.

The operator requested that the original files remain untouched.
`)
  })

  pages.set('/archive/old-records/record_03.txt', {
    type: 'text',
    body: plain(`FINAL OPERATOR RECORD

The archive was never the final destination.

The records were only a way to preserve what happened.

If you have reached this file, you have followed the trail correctly.

FLAG 03: ${flag}

One final note:

The next investigation concerns an account that should never have had administrator access.
`)
  })

  return pages
}

export function renderNotFound() {
  return layout({
    title: 'Page not found',
    active: '',
    body: `<h1>Page not found</h1>
<p class="lede">The catalogue entry you requested is not available.</p>
<p>It may have been moved during the 2024 migration, or it may never have been catalogued. Return to the catalogue and try another reference.</p>
<p><a href="/">Back to the catalogue</a></p>`
  })
}
