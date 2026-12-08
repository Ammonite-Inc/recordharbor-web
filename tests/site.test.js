// Checks for the Record Harbor site. No dependencies. Run: node --test
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const SITE = 'https://recordharbor.net';
const SLUGS = ['', 'product', 'pricing', 'about', 'contact'];
const BOOKING = 'https://calendar.app.google/Xuroctwc4dwtrzGy5';
const ADDRESS = '8498 Highland Drive, Kewaskum, Wisconsin 53040';
const CAPTION = 'Product previews with sample data. Names, places and numbers are made up.';

const file = (slug) => path.join(ROOT, slug, 'index.html');
const read = (p) => fs.readFileSync(p, 'utf8');
const urlOf = (slug) => SITE + '/' + (slug ? slug + '/' : '');
const pages = Object.fromEntries(SLUGS.map((s) => [s, read(file(s))]));

function meta(html, attr, key) {
  const re = new RegExp('<meta\\s+' + attr + '="' + key + '"\\s+content="([^"]*)"', 's');
  const m = html.match(re);
  return m ? m[1].replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#x27;/g, "'") : null;
}
function jsonld(html) {
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  assert.equal(blocks.length, 1, 'exactly one JSON-LD block');
  return JSON.parse(blocks[0][1])['@graph'];
}
function visibleText(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/g, ' ')
    .replace(/<style[\s\S]*?<\/style>/g, ' ')
    .replace(/<head>[\s\S]*?<\/head>/, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&#x27;/g, "'")
    .replace(/\s+/g, ' ');
}

test('every page exists, plus the 404 page', () => {
  for (const s of SLUGS) assert.ok(fs.existsSync(file(s)), 'missing ' + s);
  assert.ok(fs.existsSync(path.join(ROOT, '404.html')));
  for (const gone of ['privacy', 'terms']) {
    assert.ok(!fs.existsSync(path.join(ROOT, gone)), gone + ' page must not exist yet (no draft legal text)');
  }
});

for (const s of SLUGS) {
  const label = s || 'home';
  const html = pages[s];

  test(label + ': SEO standard', () => {
    const title = html.match(/<title>([^<]*)<\/title>/)[1];
    assert.ok(title.length < 60, 'title under 60: ' + title.length);
    const desc = meta(html, 'name', 'description');
    assert.ok(desc && desc.length < 155 && desc.length > 60, 'description under 155: ' + (desc || '').length);
    assert.equal((html.match(/<h1[\s>]/g) || []).length, 1, 'one h1');
    const canon = [...html.matchAll(/<link rel="canonical" href="([^"]+)"/g)];
    assert.equal(canon.length, 1, 'one canonical');
    assert.equal(canon[0][1], urlOf(s));
    assert.ok(meta(html, 'property', 'og:title'));
    assert.ok(meta(html, 'property', 'og:description'));
    assert.equal(meta(html, 'property', 'og:url'), urlOf(s));
    assert.ok(meta(html, 'name', 'twitter:title'));
    assert.ok(meta(html, 'name', 'twitter:description'));
    assert.match(html, /<link rel="alternate" type="text\/markdown" href="\/llms\.txt"/);
    assert.match(html, /<link rel="describedby" href="\/llms\.txt"/);
  });

  test(label + ': JSON-LD parses and uses the stable ids', () => {
    const g = jsonld(html);
    const ids = g.map((n) => n['@id']);
    assert.ok(ids.includes(SITE + '/#organization'));
    assert.ok(ids.includes(SITE + '/#website'));
    const wp = g.find((n) => /(^|)(WebPage|AboutPage|ContactPage)$/.test(n['@type']));
    assert.equal(wp['@id'], urlOf(s) + '#webpage');
    assert.equal(wp.url, urlOf(s));
    const org = g.find((n) => n['@type'] === 'Organization');
    assert.equal(org.address.postalCode, '53040');
    if (s) assert.ok(g.some((n) => n['@type'] === 'BreadcrumbList'), 'breadcrumb on inner pages');
  });

  test(label + ': footer has the company, mailing address and email', () => {
    const footer = html.match(/<footer[\s\S]*<\/footer>/)[0];
    assert.ok(footer.includes('Ammonite Intelligence, Inc.'));
    assert.ok(footer.includes(ADDRESS));
    assert.ok(footer.includes('support@recordharbor.net'));
    assert.ok(!/privacy|terms/i.test(footer.replace(/Public records remain/g, '')), 'no legal links in the footer');
  });

  test(label + ': copy rules (no dashes, no banned claims, no prices, no customers)', () => {
    const text = visibleText(html);
    assert.ok(!text.includes('—'), 'no em dash');
    assert.ok(!/(?<!\d)–|–(?!\d)/.test(text), 'no en dash except in number ranges');
    assert.ok(!/\bbecause\b/i.test(text), 'no because clauses');
    assert.ok(!/\$\s?\d/.test(text), 'no prices');
    assert.ok(!/\b(Stewart|Essex)\b/.test(text), 'no named customers');
    assert.ok(!/\bSOC ?2\b|HIPAA|ISO ?27001|certified|compliant|compliance/i.test(text), 'no compliance claims');
    assert.ok(!/\b(guarantee[sd]?|insured|fraud-proof|tamper-proof|real-time|nationwide|post-quantum)\b/i.test(text), 'no banned claims');
    assert.ok(!/coming[- ]soon|no on-site form|in preparation/i.test(html), 'old status wording gone');
    assert.ok(!/RecordHarbor/.test(text), 'brand is two words: Record Harbor');
    assert.ok(!/GEOCEL|OCEL|object-centric/i.test(text), 'no engine words');
    assert.ok(!/sign from your phone|upload and sign/i.test(text), 'signing is not built');
    assert.ok(!/class="paper/.test(html), 'document-reading preview removed');
    assert.ok(!/\b(appraiser|inspector)s?\b/i.test(text), 'Nov 11 sections stay held');
    assert.ok(!/href="[^"]*\/(privacy|terms)/.test(html), 'no legal links');
  });

  test(label + ': header menu and demo button', () => {
    for (const h of ['/product/', '/pricing/', '/about/', '/contact/']) {
      assert.ok(html.includes('href="' + h + '"'), 'menu link ' + h);
    }
    assert.ok(html.includes('href="/contact/#demo"'));
    assert.match(html, /Schedule a demo/);
  });
}

test('home: hero, Wisconsin line, FAQ and sample-data caption', () => {
  const html = pages[''];
  assert.match(html, /Every property fact,\s*<br \/>\s*<em>traced to its source\.<\/em>/);
  assert.match(visibleText(html), /Every property fact, traced to its source\./);
  assert.match(visibleText(html), /Opening to early partners\. Public access is not open yet\./);
  assert.ok(visibleText(html).includes(
    'Coverage starts in Wisconsin. Tell us the counties you close in, and we will show you what we hold there today.'));
  assert.ok(html.includes(CAPTION));
  const faq = jsonld(html).find((n) => n['@type'] === 'FAQPage');
  assert.equal(faq.mainEntity.length, 6);
  const text = visibleText(html);
  for (const q of faq.mainEntity) {
    assert.ok(text.includes(q.name), 'FAQ question is visible: ' + q.name);
    assert.ok(text.includes(q.acceptedAnswer.text), 'FAQ answer is visible: ' + q.name);
  }
});

test('product: previews carry the caption, SoftwareApplication has no offers', () => {
  const html = pages.product;
  assert.ok(html.includes(CAPTION));
  assert.equal((html.match(/<figure class="window"/g) || []).length, 3, 'lineage, folders, auditor');
  const app = jsonld(html).find((n) => n['@type'] === 'SoftwareApplication');
  assert.ok(app);
  for (const k of ['offers', 'price', 'aggregateRating', 'review', 'availability']) assert.ok(!(k in app), k);
  assert.ok(!/"(offers|price|aggregateRating)"/.test(html));
});

test('pricing: contact only, FAQ matches the page, no numbers', () => {
  const html = pages.pricing;
  const faq = jsonld(html).find((n) => n['@type'] === 'FAQPage');
  assert.equal(faq.mainEntity.length, 2);
  const text = visibleText(html);
  for (const q of faq.mainEntity) assert.ok(text.includes(q.name) && text.includes(q.acceptedAnswer.text));
  assert.ok(!/"(offers|price)"/.test(html));
  assert.ok(!/\b\d[\d,.]*\s?(\/|per)\s?(mo|month|year|user|seat)/i.test(text), 'no price per unit');
});

test('contact: booking link, form fields, honeypot, Turnstile, no secrets', () => {
  const html = pages.contact;
  assert.ok(html.includes('href="' + BOOKING + '" target="_blank" rel="noopener"'));
  assert.ok(html.includes('id="demo"'));
  assert.ok(html.includes(ADDRESS));
  for (const name of ['name', 'email', 'company', 'role', 'counties', 'message', 'website', 'source']) {
    assert.ok(html.includes('name="' + name + '"'), 'field ' + name);
  }
  assert.match(html, /name="website" type="text" tabindex="-1" autocomplete="off"/);
  assert.match(html, /class="cf-turnstile" data-sitekey="0x[A-Za-z0-9_-]+"/);
  assert.match(html, /data-endpoint="https:\/\/[^"]+\/contact"/);
  assert.match(html, /<form id="contact-form"[^>]*\bhidden\b/, 'form is hidden until JS runs');
  assert.match(html, /<noscript>[\s\S]*support@recordharbor\.net/);
  assert.ok(html.includes('maxlength="2000"'));
  assert.ok(!/secret|api[_-]?key|AKIA/i.test(html + read(path.join(ROOT, 'contact.js'))), 'no secrets');
  const scripts = [...html.matchAll(/<script[^>]*>/g)].map((m) => m[0]);
  assert.equal(scripts.length, 3, 'JSON-LD, Turnstile, contact.js');
});

test('contact.js has every message from the copy doc and posts JSON', () => {
  const js = read(path.join(ROOT, 'contact.js'));
  for (const m of [
    'Thanks. Your message is on its way. We will write back to you.',
    'Please fill in your name, work email and company.',
    'Please check your email address.',
    'Please complete the check below, then send again.',
    'Too many messages from this connection. Please wait a minute and try again, or email us at',
    'Sorry, we could not send your message. Please email us at',
  ]) assert.ok(js.includes(m), m);
  assert.ok(js.includes('support@recordharbor.net'));
  assert.ok(js.includes("'Content-Type': 'application/json'"));
  assert.ok(!/console\./.test(js), 'does not log what people type');
  new Function(js); // parses
});

test('the other pages load no scripts except JSON-LD', () => {
  for (const s of ['', 'product', 'pricing', 'about']) {
    const scripts = [...pages[s].matchAll(/<script[^>]*>/g)].map((m) => m[0]);
    assert.deepEqual(scripts, ['<script type="application/ld+json">'], s || 'home');
  }
});

test('sitemap lists exactly the five pages; llms.txt lists them too', () => {
  const sm = read(path.join(ROOT, 'sitemap.xml'));
  const locs = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.deepEqual(locs, SLUGS.map(urlOf));
  const llms = read(path.join(ROOT, 'llms.txt'));
  for (const s of SLUGS) assert.ok(llms.includes('](' + urlOf(s) + ')'), 'llms.txt lists ' + urlOf(s));
  assert.ok(!/coming-soon|no on-site form/i.test(llms + read(path.join(ROOT, 'AGENTS.md'))));
  assert.match(read(path.join(ROOT, 'robots.txt')), /Sitemap: https:\/\/recordharbor\.net\/sitemap\.xml/);
});

test('internal links and anchors resolve', () => {
  const ids = {};
  for (const s of SLUGS) ids[s] = new Set([...pages[s].matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
  for (const s of SLUGS) {
    for (const m of pages[s].matchAll(/href="(\/[^"]*)"/g)) {
      const [p, frag] = m[1].split('#');
      if (/\.(css|png|txt|md)$/.test(p)) {
        assert.ok(fs.existsSync(path.join(ROOT, p)), 'asset ' + p);
        continue;
      }
      const slug = p.replace(/^\/|\/$/g, '');
      assert.ok(SLUGS.includes(slug), 'page ' + p + ' linked from ' + (s || 'home'));
      if (frag) assert.ok(ids[slug].has(frag), p + '#' + frag + ' exists');
    }
    for (const m of pages[s].matchAll(/src="(\/[^"]+)"/g)) assert.ok(fs.existsSync(path.join(ROOT, m[1])), m[1]);
  }
});
