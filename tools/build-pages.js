/* Updates the story pages and the shelf pages from the story data in index.html.
   Run after adding or changing a story:  node tools/build-pages.js
   It never changes story words. It stops if a story page and index.html do not have the same words.
   A new story still needs its own <slug>.html first (copy a recent one), then this fills in the pictures and links. */
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), SITE = 'https://tansleytales.com/';
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const write = (f, s) => fs.writeFileSync(path.join(ROOT, f), s);

const index = read('index.html');
const chunk = index.slice(index.indexOf('const STORIES'), index.indexOf('const PAGES'));
const fns = index.slice(index.indexOf('function extras('), index.indexOf('function readerHead('));
const {STORIES, TEXT, ALT, SLUGS, SHOW_FIRST, extras} = new Function('document',
  chunk + fns + ';return {STORIES,TEXT,ALT,SLUGS,SHOW_FIRST,extras}')({getElementById: () => null, querySelector: () => null});

const esc = s => s.replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const unesc = s => s.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#x?27;|&#39;/g, "'").replace(/&amp;/g, '&');
const squash = s => s.replace(/\s+/g, ' ').trim();
const plain = h => squash(unesc(h.replace(/<[^>]+>/g, ' ')));
const pageWords = p => squash(p.filter(Boolean).map(l => l[0] === '@' ? l.slice(1).replace(': ', ' ') : /^[~?^!#]/.test(l) ? l.slice(1) : l).join(' '));

const ready = STORIES.filter(s => s.ready);
const byId = id => ready.find(s => s.id === id);
const rank = s => { const i = SHOW_FIRST.indexOf(s.id); return i < 0 ? 99 : i; };
const ordered = [...ready].sort((a, b) => rank(a) - rank(b));
const fullTitle = s => s.title + (s.id === 'knights' ? ' (short read)' : s.id === 'knights-long' ? ' (longer read)' : '');
const isChristmas = s => /Christmas/.test(s.theme);
const isFaith = s => s.shelf === 'faith';
const coverOf = s => s.cover || byId('knights').cover;
const coverAltOf = s => s.coverAlt || byId('knights').coverAlt;
const description = s => unesc(read(SLUGS[s.id] + '.html').match(/name="description" content="([^"]*)"/)[1]);

const SHELVES = [
  {slug: 'christmas-stories-for-kids', link: 'Christmas stories', h1: 'Free Christmas stories for kids',
   title: 'Free Christmas Stories for Kids to Read or Watch | Tansley Tales',
   desc: 'Free Christmas stories for kids, with pictures. Read them online together or watch Tania read them aloud. Every one has a dyslexia-friendly version.',
   intro: ['Cosy Christmas stories to read together, or to watch and listen to as I read them aloud. Some are funny, some are gentle, and one is a mystery to solve.',
           'Every story is free, with all its pictures. There are no sign-ups, and every one has a dyslexia-friendly version, one tap away.'],
   pick: isChristmas},
  {slug: 'christian-stories-for-kids', link: 'Faith stories', h1: 'Free Christian stories for kids',
   title: 'Free Christian Stories for Kids to Read or Watch | Tansley Tales',
   desc: 'Free Christian stories for kids, with pictures. Gentle faith stories to read online together or watch read aloud, each with a dyslexia-friendly version.',
   intro: ['Gentle stories with a Bible verse or Christian message, to read together or to watch and listen to as I read them aloud.',
           'Every story is free, with all its pictures. There are no sign-ups, and every one has a dyslexia-friendly version, one tap away.'],
   pick: isFaith},
  {slug: 'dyslexia-friendly-stories-for-kids', link: 'Dyslexia-friendly stories', h1: 'Free dyslexia-friendly stories for kids',
   title: 'Free Dyslexia-Friendly Stories for Kids to Read Online | Tansley Tales',
   desc: 'Free dyslexia-friendly stories for kids to read online. One button gives bigger words, wider spacing and a calm cream page, or watch each story read aloud.',
   intro: ['One button gives any story bigger words, wider spacing and a calm cream page. You can also watch and listen as I read aloud, or switch between the two whenever you need.',
           'You won’t find ages on these stories, and that’s on purpose. Every child is ready for different stories at different times, and every child should feel proud of the book they love.',
           'Every story is free, and there are no sign-ups.'],
   pick: s => s.id !== 'knights-long'},
  {slug: 'free-read-aloud-stories-for-schools', link: 'Stories for teachers', h1: 'Free read-aloud stories for the classroom',
   title: 'Free Read-Aloud Stories for the Classroom | Tansley Tales',
   desc: 'Free read-aloud stories for teachers, homeschoolers and libraries, sorted by how long they take. Read them on the board or play the video. No sign-ups.',
   intro: ['I’m a teacher too, so I know how it goes. Sometimes you have five minutes before the bell, and sometimes you have a whole wet afternoon. These stories are sorted by how long they take to read.',
           'Put one up on the board and read it together, or play the video and let me read it to your class. One button gives bigger words, wider spacing and a calm cream page for children who need it.',
           'Every story is free, with all its pictures. There are no sign-ups.'],
   note: ['World Read Aloud Day is Wednesday 3 February 2027', 'Pick a story below, gather everyone together and read it out loud. You can also add your class to the national count on the <a href="https://nalibali.org/wrad/" target="_blank" rel="noopener">Nal’ibali World Read Aloud Day page</a>.'],
   groups: [['About five minutes', s => s.minutes <= 5], ['Six to ten minutes', s => s.minutes > 5 && s.minutes <= 10], ['A longer story, or one to share over a few days', s => s.minutes > 10]],
   talk: ['Three questions that work with any story', ['Which part would you like to hear again?', 'How do you think they felt, and how could you tell?', 'What would you have done?']],
   pick: s => !isChristmas(s)}
];

/* square pictures sit in the middle of a wide cream image, so they get a square frame that hides only the empty cream sides */
const SQUARE = ['amelia-', 'baubles-', 'bramble1-', 'bramble2-', 'dumi-', 'hyrax-', 'ivy-', 'lantern-', 'pickle-', 'ruby-', 'wrens-'];
const WIDE = ['bramble1-17.webp'];

const EXTRA_CSS = `<style id="tt-page-css">
.story figure{margin:0;aspect-ratio:1200/670;background:var(--pic-paper);border-radius:14px;overflow:hidden}
.story figure.sq{aspect-ratio:1;width:min(100%,560px);margin:0 auto}
.story figure img{display:block;width:100%;height:100%;object-fit:cover}
.more .shelf{margin:0 0 10px}
nav.more a{color:var(--ink)}   /* the menu's pale link colour was hiding these on the cream page */
nav.more .book{padding:0;border-radius:14px}
nav.more li a{padding:8px 0;border-radius:0;text-decoration:underline;text-underline-offset:3px}
.shelf-links a{display:inline-block;padding:6px 0}
h2.length{margin:34px 0 14px}
.book .say{margin:0;font-size:1rem;line-height:1.6}
</style>`;

const tags = s => `<span class="tag">${esc(s.readOccasion || s.occasion)}</span><span class="tag">${esc(s.theme)}</span><span class="tag">${s.minutes} min read</span>`;
const card = (s, say, h) => `<a class="book" href="${SLUGS[s.id]}"><div class="cover has-img"><img src="${coverOf(s)}" alt="${esc(coverAltOf(s))}" width="800" height="600" loading="lazy"></div><div class="info"><${h}>${esc(s.title)}</${h}>${say ? `<p class="say">${esc(description(s))}</p>` : ''}<div class="meta">${tags(s)}</div></div></a>`;
const shelfLinks = `<span class="shelf-links"><strong>Story shelves:</strong> ${SHELVES.map(x => `<a href="${x.slug}">${x.link}</a>`).join(' · ')}</span>`;

/* three stories to read next: same series first, then same shelf or theme, then the rest */
function next(s){
  const words = t => t.theme.toLowerCase().split(/ and | /);
  const score = t => (t.series && s.series && t.title.split(/[ ’]/)[0] === s.title.split(/[ ’]/)[0] ? 8 : 0)
    + (isChristmas(t) ? (isChristmas(s) ? 3 : -4) : 0) + (isFaith(t) && isFaith(s) ? 2 : 0)
    + words(t).filter(w => w !== 'christmas' && words(s).includes(w)).length;
  return ordered.filter(t => t !== s && t.id !== 'knights-long' && !(s.id === 'knights-long' && t.id === 'knights'))
    .map((t, i) => [score(t), -i, t]).sort((a, b) => b[0] - a[0] || b[1] - a[1]).slice(0, 3).map(x => x[2]);
}

function put(html, re, value, what){
  if (!re.test(html)) throw new Error('Could not find ' + what);
  return html.replace(re, () => value);
}

for (const s of ready){
  const file = SLUGS[s.id] + '.html';
  let h = read(file);
  h = h.replace(/<style id="tt-page-css">[\s\S]*?<\/style>\n?/, '').replace('</head>', () => EXTRA_CSS + '\n</head>');

  const start = h.indexOf('<div class="sheet"><div class="story">'), end = h.indexOf('<nav class="more"');
  if (start < 0 || end < 0) throw new Error(file + ': story sheet or More stories not found');
  let last = 0;
  const secs = [...h.slice(start, end).split('<div class="sheet"><div class="story extra">')[0].matchAll(/<section>([\s\S]*?)<\/section>/g)]
    .map(m => m[1].replace(/<figure[^>]*>[\s\S]*?<\/figure>/, ''));
  if (secs.length !== TEXT[s.id].length) throw new Error(file + ': page count differs from index.html');
  const story = secs.map((x, i) => {
    if (plain(x) !== pageWords(TEXT[s.id][i])) throw new Error(`${file}: words differ from index.html on page ${i + 1}`);
    const pic = s.picMap ? s.picMap[i] : i + 1;
    if (pic === last) return `<section>${x}</section>`;
    last = pic;
    const src = `${s.pics}${String(pic).padStart(2, '0')}.webp`;
    if (!fs.existsSync(path.join(ROOT, src))) throw new Error(file + ': missing ' + src);
    const sq = SQUARE.includes(s.pics) && !WIDE.includes(src);
    const fig = `<figure${sq ? ' class="sq"' : ''}><img src="${src}" alt="${esc(ALT[s.id][pic - 1] || '')}" width="1200" height="670" loading="lazy"></figure>`;
    const ch = x.match(/^\s*<h2 class="chapter">[\s\S]*?<\/h2>/);   /* the chapter title stays above its picture */
    return `<section>${ch ? ch[0] + fig + x.slice(ch[0].length) : fig + x}</section>`;
  }).join('');
  h = h.slice(0, start) + `<div class="sheet"><div class="story">${story}</div></div>\n  ${extras(s.id).replace(/\s*\n\s*/g, '')}\n  ` + h.slice(end);

  const more = `<nav class="more" aria-label="More stories"><h2>More stories</h2><div class="shelf">${next(s).map(t => card(t, false, 'h3')).join('')}</div><ul>${
    ordered.filter(t => t !== s).map(t => `<li><a href="${SLUGS[t.id]}">${esc(fullTitle(t))}</a></li>`).join('')}</ul></nav>`;
  h = put(h, /<nav class="more"[\s\S]*?<\/nav>/, more, file + ' More stories');
  h = h.replace(/\s*<span class="shelf-links">[\s\S]*?<\/span>/, '');
  h = put(h, /<footer><div class="inner">/, `<footer><div class="inner">\n  ${shelfLinks}`, file + ' footer');
  write(file, h);
}

/* shelf pages: same head styles, masthead and footer as a story page */
const base = read('the-lantern-in-the-lane.html');
const styles = [...base.matchAll(/<style[^>]*>[\s\S]*?<\/style>/g)].map(m => m[0]).join('\n');
const header = base.match(/<header class="sky">[\s\S]*?<\/header>/)[0];
const footer = base.match(/<footer>[\s\S]*?<\/footer>/)[0];
for (const x of SHELVES){
  const list = ordered.filter(x.pick), url = SITE + x.slug, img = SITE + coverOf(list[0]);
  const ld = {'@context': 'https://schema.org', '@type': 'CollectionPage', name: x.h1, url, description: x.desc, inLanguage: 'en-GB', isAccessibleForFree: true,
    publisher: {'@type': 'Organization', name: 'Tansley Tales', url: SITE},
    mainEntity: {'@type': 'ItemList', numberOfItems: list.length, itemListElement: list.map((s, i) => ({'@type': 'ListItem', position: i + 1, name: s.title, url: SITE + SLUGS[s.id]}))}};
  write(x.slug + '.html', `<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="icon" type="image/png" href="favicon.png">
<link rel="apple-touch-icon" href="favicon.png">
<title>${esc(x.title)}</title>
<meta name="description" content="${esc(x.desc)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Tansley Tales">
<meta property="og:title" content="${esc(x.h1)}">
<meta property="og:description" content="${esc(x.desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${img}">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify(ld)}</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600&family=Lexend:wght@300;400;600&display=swap">
${styles}
</head>
<body>
${header}

<main id="view">
<article class="reader story-page">
  <div class="reader-head">
    <p class="crumbs"><a href="./#library">← All stories</a></p>
    <h1>${esc(x.h1)}</h1>
  </div>
  <div class="prose">${x.intro.map(p => `<p>${esc(p)}</p>`).join('')}</div>
  ${x.note ? `<div class="prose"><h2>${esc(x.note[0])}</h2><p>${x.note[1]}</p></div>` : ''}
  ${x.groups ? x.groups.map(([name, test]) => `<h2 class="length">${esc(name)}</h2>\n  <div class="shelf">${list.filter(test).map(s => card(s, true, 'h3')).join('\n')}</div>`).join('\n  ')
    : `<div class="shelf">${list.map(s => card(s, true, 'h2')).join('\n')}</div>`}
  ${x.talk ? `<div class="prose"><h2>${esc(x.talk[0])}</h2><ul>${x.talk[1].map(q => `<li>${esc(q)}</li>`).join('')}</ul></div>` : ''}
</article>
</main>

${footer}
</body>
</html>
`);
}

/* home page: shelf links in the footer, and who the site is for Google */
const orgLd = `<script type="application/ld+json" id="tt-site">${JSON.stringify({'@context': 'https://schema.org', '@graph': [
  {'@type': 'WebSite', '@id': SITE + '#website', name: 'Tansley Tales', url: SITE, inLanguage: 'en-GB', publisher: {'@id': SITE + '#org'}},
  {'@type': 'Organization', '@id': SITE + '#org', name: 'Tansley Tales', url: SITE, logo: SITE + 'favicon.png', founder: {'@type': 'Person', name: 'Tania Jacobs'}, sameAs: ['https://www.youtube.com/@TansleyTales']}]})}</script>`;
let home = index.replace(/<script type="application\/ld\+json" id="tt-site">[\s\S]*?<\/script>\n?/, '').replace(/<span class="shelf-links">[\s\S]*?<\/span>/, '');
home = put(home, /<link rel="preconnect" href="https:\/\/fonts\.googleapis\.com">/, orgLd + '\n<link rel="preconnect" href="https://fonts.googleapis.com">', 'home page head');
home = put(home, /<nav class="inner story-links"([^>]*)>/, home.match(/<nav class="inner story-links"[^>]*>/)[0] + shelfLinks, 'home page footer');
write('index.html', home);

/* sitemap: every page in it is listed once; changed pages are dated by hand or with --date=YYYY-MM-DD */
const date = (process.argv.find(a => a.startsWith('--date=')) || '').slice(7);
let map = read('sitemap.xml');
for (const slug of ['', ...ready.map(s => SLUGS[s.id]), ...SHELVES.map(x => x.slug)]){
  const loc = `<loc>${SITE}${slug}</loc>`, at = map.indexOf(loc + '<lastmod>');
  if (at < 0) map = map.replace('</urlset>', `  <url>${loc}<lastmod>${date || new Date().toISOString().slice(0, 10)}</lastmod></url>\n</urlset>`);
  else if (date) map = map.slice(0, at + loc.length + 9) + date + map.slice(at + loc.length + 19);
}
write('sitemap.xml', map);
console.log(`Done: ${ready.length} story pages, ${SHELVES.length} shelf pages.`);
