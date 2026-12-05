"""Builds the v2 pages from one shared header and footer.
Run: python3 v2/_build.py   (writes v2/*.html; edit copy here, not in the output)."""
import html, pathlib

OUT = pathlib.Path(__file__).parent
EMAIL = 'jsejaldesigns@gmail.com'
LINKEDIN = 'https://www.linkedin.com/in/jain-sejal'
RESUME = 'resume.pdf'
e = html.escape


def head(title, desc):
    return f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
<meta name="theme-color" content="#FBF7EC">
<link rel="preload" href="assets/fonts/Geist.woff" as="font" type="font/woff" crossorigin>
<link rel="stylesheet" href="assets/css/site.css">
<script>document.documentElement.classList.add('js')</script>
</head>
<body>
<a class="sr-only" href="#main">Skip to content</a>'''


def header(active):
    items = [('Work', 'index.html#work'), ('About', 'about.html'), ('Other work', 'other-work.html'), ('Resume', RESUME)]
    links = []
    for name, href in items:
        cur = ' aria-current="page"' if name == active else ''
        ext = ' target="_blank" rel="noopener"' if href == RESUME else ''
        links.append(f'<a href="{href}"{cur}{ext}>{name}</a>')
    return f'''<header class="head wrap">
  <a class="mark" href="index.html" aria-label="Sejal Jain, home">Sejal Jain</a>
  <nav class="pill-nav" aria-label="Main">{''.join(links)}</nav>
  <a class="head-cta" href="#contact">Contact</a>
</header>'''


def footer():
    return f'''<footer class="foot wrap" id="contact">
  <p class="label rv">Contact</p>
  <h2 class="foot-line rv">Available for brand strategy and marketing roles.</h2>
  <div class="foot-cols rv">
    <div><b>Email</b><a href="mailto:{EMAIL}">{EMAIL}</a><button class="copy-btn" type="button" data-copy="{EMAIL}">Copy</button></div>
    <div><b>LinkedIn</b><a href="{LINKEDIN}" target="_blank" rel="noopener">jain-sejal ↗</a></div>
    <div><b>Resume</b><a href="{RESUME}" target="_blank" rel="noopener">View resume ↗</a></div>
    <div><b>Local time</b><span data-time>Mumbai, India</span></div>
  </div>
  <div class="foot-base">
    <span><span class="dot" aria-hidden="true"></span>Open to brand strategy and marketing roles</span>
    <span>© 2026 Sejal Jain</span>
  </div>
</footer>
<script src="assets/js/site.js" defer></script>
</body>
</html>
'''


def page(name, title, desc, active, main, extra_js=''):
    s = head(title, desc) + '\n' + header(active) + '\n<main id="main">\n' + main + '\n</main>\n' + footer()
    if extra_js:
        s = s.replace('<script src="assets/js/site.js" defer></script>', '<script src="assets/js/site.js" defer></script>\n' + extra_js)
    (OUT / name).write_text(s)


def stats(rows):
    return '<div class="stats">' + ''.join(f'<div class="stat rv"><b>{n}</b><span>{t}</span></div>' for n, t in rows) + '</div>'


# ---------------------------------------------------------------- home
WORK = [
    dict(href='case-linen.html', img='assets/img/work/linen.jpg', alt='Product pages for a block-printed cotton table linen brand',
         title='Winning back search for a D2C home linen brand',
         blurb='A replatform had cut the brand off from Google. I found why, set its positioning and voice, and rebuilt the pages people land on. Six months later it had its best search month on record.',
         proof=['+80% clicks from product searches', 'Top 3 on Google for core products', '2.6× clicks to collection pages']),
    dict(href='case-blog.html', img='assets/img/work/blog.jpg', alt='Blog design system for a B2B SaaS company',
         title='Designing a B2B blog for buyers, not traffic',
         blurb='Three years shaping how a SaaS blog looked, read and was built: three design systems across two rebrands, and a structure that held its buyers when search moved to AI.',
         proof=['92% of ready-to-buy readers kept', 'AI tools now send more readers than backlinks', 'Three systems in three years']),
]


def work_card(w, h='h3'):
    proof = ''.join(f'<li>{e(p)}</li>' for p in w['proof'])
    return f'''<a class="work-card rv" href="{w['href']}">
      <div class="media"><img src="{w['img']}" alt="{e(w['alt'])}" loading="lazy" width="1920" height="1200"><{h}>{e(w['title'])}</{h}></div>
      <div class="work-body">
        <p class="label">Case study</p>
        <div><p>{e(w['blurb'])}</p><ul class="work-proof">{proof}</ul><span class="more">View case study</span></div>
      </div>
    </a>'''


HOW = [('Diagnose', 'Test every assumption against the data, the people closest to the problem and what customers do.'),
       ('Define', 'Find the root cause with the people who know the business best, then rank each fix by its impact.'),
       ('Build', 'Positioning, frameworks and systems the team keeps using after launch.'),
       ('Measure', 'Track how the work performs, and let each result shape the next decision.')]
DO = [('Positioning and messaging', 'What the brand stands for, said so people can repeat it'),
      ('Brand voice and naming', 'Frameworks a whole team can write with'),
      ('Content and search strategy', 'Pages that rank on Google and appear in AI answers'),
      ('Research and insight', 'Customer, competitor and data research behind every decision'),
      ('Measurement', 'Clean tracking, baselines and dashboards leadership can trust'),
      ('Design and creative direction', 'Systems, campaigns and collateral that carry the strategy through')]
LOGOS = [('g20', 'G20 India 2023', 46), ('mahe', 'MAHE Bengaluru', 48), ('vizury', 'Vizury, powered by Affle', 62),
         ('goa-airport', 'Manohar International Airport, Goa', 32), ('ledure', 'Ledure', 56), ('oxford-bookstore', 'Oxford Bookstore', 36)]

home = f'''<section class="hero wrap">
  <h1 class="rv">I find the real problem behind a brand, and build what fixes it.</h1>
  <div class="hero-meta label rv"><span>Sejal Jain</span><span>Brand and marketing strategist, Mumbai</span></div>
</section>

<div class="wrap">
  <div class="media reel rv" data-reel>
    <video muted playsinline preload="metadata" poster="assets/img/work/linen.jpg" aria-label="Work from both case studies">
      <source src="assets/video/work-linen.mp4" type="video/mp4">
    </video>
  </div>
</div>

<section class="sec wrap" data-bg="ink" aria-labelledby="results-h">
  <div class="sec-head"><h2 id="results-h" class="rv">Results</h2></div>
  {stats([('+80%', 'Google clicks from product searches, six months after rebuilding a D2C brand’s voice and pages'),
          ('92%', 'Of ready-to-buy readers kept on a B2B blog, while overall traffic halved as search moved to AI'),
          ('+46%', 'Store sales across every channel, over two quarters')])}
</section>

<section class="sec wrap" id="work" aria-labelledby="work-h">
  <div class="sec-head"><h2 id="work-h" class="rv">Selected work</h2></div>
  <div class="work-list">
    {''.join(work_card(w) for w in WORK)}
  </div>
</section>

<section class="sec wrap" aria-labelledby="how-h">
  <div class="sec-head"><h2 id="how-h" class="rv">How I work</h2></div>
  <div class="rows">
    {''.join(f'<div class="row rv"><span class="n">0{i+1}</span><h3>{t}</h3><p>{d}</p></div>' for i, (t, d) in enumerate(HOW))}
  </div>
</section>

<section class="sec wrap" aria-labelledby="do-h">
  <div class="sec-head"><h2 id="do-h" class="rv">What I do</h2></div>
  <div class="rows two">
    {''.join(f'<div class="row rv"><h3>{t}</h3><p>{d}</p></div>' for t, d in DO)}
  </div>
</section>

<section class="sec wrap" aria-labelledby="brands-h">
  <div class="sec-head small"><h2 id="brands-h" class="rv">Brands I’ve worked with</h2></div>
  <div class="logos rv">
    {''.join(f'<span class="logo"><img style="width:{w}%" src="assets/img/logos/{k}.png" alt="{e(a)}" loading="lazy"></span>' for k, a, w in LOGOS)}
  </div>
  <p class="label logos-more rv">and more</p>
</section>'''
page('index.html', 'Sejal Jain, brand and marketing strategist',
     'Brand and marketing strategist in Mumbai. I find the real problem behind a brand, and build what fixes it.', None, home)


# ---------------------------------------------------------------- case studies
def summary(rows):
    return '<dl class="summary rv">' + ''.join(f'<div><dt>{k}</dt><dd>{v}</dd></div>' for k, v in rows) + '</dl>'


def chapter(label, h2, body, aside=''):
    return f'''<section class="chapter wrap">
  <div><span class="label rv">{label}</span><h2 class="rv">{h2}</h2>{aside}</div>
  <div class="prose rv">{body}</div>
</section>'''


def ul(items):
    return '<ul class="list">' + ''.join(f'<li>{i}</li>' for i in items) + '</ul>'


def media(src, alt, cls='case-media'):
    return f'<div class="wrap"><div class="media {cls} rv"><img src="{src}" alt="{e(alt)}" loading="lazy"></div></div>'


def next_card(href, title):
    return f'''<div class="wrap"><a class="next" href="{href}">
  <span class="label">Next case study</span>
  <h2>{title}</h2>
  <span class="more">View case study</span>
</a></div>'''


def case_hero(title, rows):
    return f'''<section class="case-hero wrap">
  <p class="label rv">Case study</p>
  <h1 class="rv">{title}</h1>
  {summary(rows)}
</section>'''


linen = case_hero('Winning back search for a D2C home linen brand', [
    ('Problem', 'A website move cut the brand off from Google, and sales from search collapsed'),
    ('My role', 'Co-led a six-month engagement with one partner'),  # TODO(Sejal): add the parts she led, in one line
    ('Client', 'D2C home linen brand, India · May to October 2026'),
    ('Result', '+80% clicks from product searches · Top 3 on Google for core products · +46% store sales across channels')]) + '\n' + \
    media('assets/img/case/linen-hero.jpg', 'The linen brand’s rebuilt product pages') + '\n' + \
    chapter('Problem', 'The brand had a point of view, and the website hid it.',
            '<p>The brand makes block-printed cotton table linen that wipes clean and doesn’t slide. In early 2025 it moved to a new platform. Sales from search fell to a fraction, and the paid team began buying ads on the brand’s own name. Nobody knew why.</p>') + '\n' + \
    chapter('What I found', 'Five problems, each hiding the next.',
            ul(['95% of the old links tested led to “page not found”.',
                'The team was reading a report that showed no pages at all.',
                'Tracking recorded 3.5% of sales; 99.5% of orders had no source.',
                'Dozens of products shared one title, and dozens of pages were missing from Google.',
                'An audit said AI tools were blocked. I tested it: they weren’t.']) +
            '<p>I matched analytics, the store and the payment gateway until revenue agreed within <strong>0.72%</strong>, so every decision after that rested on numbers the team could trust.</p>') + '\n' + \
    chapter('Positioning', 'Functional yet beautiful.',
            '<p>The founder built the brand because she couldn’t find table linen that was both beautiful and practical. Online, that promise was buried in a bullet list.</p>'
            '<p>In a working session with her, we arrived at one principle, <strong>functional yet beautiful</strong>, and one core customer: someone who hosts, and wants a home that looks good but is lived in.</p>'
            '<p>I listed what makes buyers hesitate (is it really cotton, will turmeric stain it, which size) and answered each one honestly.</p>') + '\n' + \
    media('assets/img/case/linen-panel.jpg', 'Description framework, claim badges and naming system') + '\n' + \
    chapter('What I built', 'The positioning, as tools the team can use.',
            ul(['<strong>A description framework:</strong> mood, where it fits, one pairing, the practical promise last.',
                '<strong>Claim badges:</strong> wipeable, anti-slip, 100% cotton.',
                '<strong>A naming system:</strong> every print evokes a place, ingredient, colour or memory.',
                '<strong>Product page design:</strong> key features as icons, one link to the size guide, short sections. 70% less noise on a page.',
                '<strong>New categories</strong> set up for search before launch. Bedding sold on its first day.'])) + '\n' + \
    chapter('Six decisions', 'Six decisions that kept the work on what sells.',
            ul(['Cause first.', 'Fix before building.', 'One page per search.', 'Test small.',
                'Skip buyers who won’t buy (“waterproof table cover” shoppers want vinyl at a fifth of the price).',
                'Claim only what the product does.'])) + '\n' + \
    chapter('Results', 'Six months later, its best search month on record.',
            stats([('+80%', 'Google clicks from product searches; brand-name clicks barely moved, so growth came from new buyers'),
                   ('79%', 'Of Google clicks now come from product searches, up from 71%'),
                   ('2.6×', 'Clicks to collection pages; shoppers land on the page for what they searched'),
                   ('+46%', 'Store sales across every channel over two quarters (the festive season helped, so search leads this story)'),
                   ('2.4×', 'Revenue per visit from search; 3.8× visits from AI assistants, with first orders from them')]),
            aside='<div class="media chapter-media rv"><img src="assets/img/case/linen-results.jpg" alt="Search results after the rebuild" loading="lazy"></div>') + '\n' + \
    f'''<section class="sec wrap learned">
  <span class="label rv">What I learned</span>
  <p class="pull rv">A traffic problem is often a positioning problem underneath. And data you can’t trust is worse than none: fixing the tracking came before any fix to the brand.</p>
</section>''' + '\n' + next_card('case-blog.html', 'Designing a B2B blog for buyers, not traffic')
page('case-linen.html', 'Winning back search for a D2C linen brand · Sejal Jain',
     'Case study: diagnosis, positioning and product pages that won back search for a D2C home linen brand.', 'Work', linen)

blog = case_hero('Designing a B2B blog for buyers, not traffic', [
    ('Problem', 'Long, dense finance content on the blog buyers used to find the product'),
    ('My role', 'I owned how the blog looked, read and was built, working with writers, SEO and developers'),
    ('Client', 'B2B SaaS, expense management for US businesses · July 2023 to now'),
    ('Result', '92% of ready-to-buy readers kept as traffic halved · AI tools now send more readers than backlinks')]) + '\n' + \
    media('assets/img/case/blog-hero.jpg', 'The blog design system') + '\n' + \
    chapter('Problem', 'Finance content buyers want to read.',
            '<p>The blog was one of the main ways buyers found the product, and the team’s goal was qualified leads. The posts were long walls of text on dense topics.</p>'
            '<p>The question I worked on for three years: how do you make finance content something buyers want to read?</p>') + '\n' + \
    chapter('Approach', 'Design for reading, then build it as a system.',
            '<p>Each rebuild answered a reading problem, and each became a system the team could reuse.</p>') + '\n' + \
    chapter('Three systems', 'Three systems in three years.',
            ul(['<strong>2023 to 2024.</strong> Built the first blog design system and started using infographics to explain a process in one picture instead of five paragraphs. Two of the largest companies in the category later adopted the format.',
                '<strong>2024 to 2025.</strong> Rebuilt the system with a brand refresh, aiming for a look readers recognise before the logo. Added a progress bar, FAQs and a table of contents, each answering one reading problem.',
                '<strong>2025 to now.</strong> Rebuilt it a third time after an acquisition rebrand, and turned recurring visuals into reusable CMS components: faster to update, readable on phones, visible to search engines, and measurable.'])) + '\n' + \
    media('assets/img/case/blog-panel.jpg', 'Infographics and reusable CMS components') + '\n' + \
    chapter('When search moved to AI', 'The readers who mattered stayed.',
            '<p>The structure had gone live about 18 months before the company had an AI-search strategy.</p>' +
            stats([('92%', 'Of ready-to-buy readers kept coming as overall traffic halved'),
                   ('AI > backlinks', 'AI tools overtook backlinks as a source of readers')])) + '\n' + \
    chapter('Measurement', 'Measure from the start.',
            '<p>My first attempt to measure the work failed, because visuals were images and couldn’t be tracked. Components fixed that.</p>'
            '<p>I built a registry of every feature, a clean baseline across data sources, and a dashboard with a deck for leadership.</p>'
            '<p>It pointed to mobile as the next problem: <strong>19%</strong> of mobile readers reach halfway, against <strong>33%</strong> on desktop.</p>',
            aside='<div class="media chapter-media rv"><img src="assets/img/case/blog-components.jpg" alt="Reusable blog components" loading="lazy"></div>') + '\n' + \
    chapter('An honest miss', 'The annual benchmark report.',
            '<p>I designed the 2025 annual benchmark report end to end. It was well made and still underperformed, because it mostly reached people already on the site.</p>') + '\n' + \
    f'''<section class="sec wrap learned">
  <span class="label rv">What I learned</span>
  <p class="pull rv">Readability compounds: what helps people read also helps machines read. Build systems, not one-offs. Measure from the start. And reach is part of the design.</p>
</section>''' + '\n' + next_card('case-linen.html', 'Winning back search for a D2C home linen brand')
page('case-blog.html', 'Designing a B2B blog for buyers · Sejal Jain',
     'Case study: three years of design systems for a B2B SaaS blog, and how it held its buyers when search moved to AI.', 'Work', blog)

# ---------------------------------------------------------------- about
about = f'''<section class="about wrap">
  <div>
    <h1 class="rv">Sejal Jain</h1>
    <p class="lead rv">I’m a brand and marketing strategist in Mumbai, trained as a designer. I work close to the problem: in the data, with the customer, and with the people who know the business best. I decide what a brand should stand for, and I make sure the work carries it, down to how it looks on the page.</p>
    <a class="more rv" href="{RESUME}" target="_blank" rel="noopener">View resume</a>
  </div>
  <div class="media portrait rv"><img src="assets/img/me.jpg" alt="Sejal Jain" width="800" height="1000"></div>
</section>'''
page('about.html', 'About · Sejal Jain', 'Sejal Jain, brand and marketing strategist in Mumbai, trained as a designer.', 'About', about)

# ---------------------------------------------------------------- other work
PROJECTS = [  # kept anonymous where the case studies are
    ('annual-report', 5, 'Report, landing page, socials', 'Annual benchmark report', '2025'),
    ('g20', 3, 'Reports and collateral', 'G20', '2023'),
    ('tedx', 6, 'Event identity', 'TEDx', '2024'),
    ('mahe', 4, 'Identity system', 'MAHE Bengaluru', '2024'),
    ('gox', 5, 'Brand work', 'GOx', '2024'),
    ('ledure', 3, 'Lighting packaging', 'Ledure', '2023'),
    ('arcade', 6, 'Brand identity', 'Arcade brand', '2023'),
    ('beverage', 4, '3D product models', 'Beverage brand', ''),
]


def line(role, brand, yr):
    return ' <span aria-hidden="true">•</span> '.join(x for x in (role, brand, yr) if x)


cards = []
for i, (k, n, role, brand, yr) in enumerate(PROJECTS):
    srcs = [f'assets/img/backyard/{k}.jpg'] + [f'assets/img/backyard/{k}-{j}.jpg' for j in range(1, n)]
    cards.append(f'''<button class="ow-card rv" type="button" data-srcs="{'|'.join(srcs)}" data-line="{e(line(role, brand, yr))}">
      <span class="media"><img src="{srcs[0]}" alt="{e(role + ', ' + brand)}" loading="lazy" width="800" height="1000"></span>
      <span class="ow-line">{line(role, brand, yr)}</span>
    </button>''')

other = f'''<section class="hero wrap ow-hero">
  <h1 class="rv">Other work</h1>
  <div class="hero-meta label rv"><span>Identity, packaging, events and print, 2023 to 2025</span></div>
</section>
<section class="wrap ow-grid" aria-label="Projects">
  {''.join(cards)}
</section>
<div class="lb" role="dialog" aria-modal="true" aria-label="Project pictures" hidden>
  <button class="lb-close" type="button" aria-label="Close">Close</button>
  <figure class="lb-fig"><img alt=""><figcaption><span class="lb-line"></span><span class="lb-count"></span></figcaption></figure>
  <button class="lb-nav lb-prev" type="button" aria-label="Previous picture">←</button>
  <button class="lb-nav lb-next" type="button" aria-label="Next picture">→</button>
</div>
<div style="height:clamp(40px,5vw,80px)"></div>'''
page('other-work.html', 'Other work · Sejal Jain', 'Identity, packaging, events and print, 2023 to 2025.', 'Other work', other)
print('built', sorted(p.name for p in OUT.glob('*.html')))
