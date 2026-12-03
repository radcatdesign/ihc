"""Make a sweepstakes rules page (unlisted, noindex) from the rules .docx.

  pandoc rules.docx -t html --wrap=none -o /tmp/rules.html
  python3 scripts/sweepstakes-page.py /tmp/rules.html . <slug> "<Title>" "Official Rules"

Writes sweepstakes/<slug>.html using the site header from 404.html. Needs bs4.
"""
import re, sys, html
from bs4 import BeautifulSoup

src, root, slug, title, subtitle = sys.argv[1:6]
soup = BeautifulSoup(open(src).read(), 'html.parser')

# Drop reviewer highlights but keep their text.
for m in soup.find_all('mark') + soup.select('span.mark'):
    m.unwrap()

paras = [p for p in soup.find_all('p') if p.get_text(strip=True)]
dates = paras[0].get_text(strip=True)
paras = paras[1:]

sections, closing = [], []
for p in paras:
    first = p.find(True)
    lead = first.get_text() if first is not None and first.name == 'strong' else ''
    m = re.match(r'^\s*([A-Z][A-Z &]+[A-Z])\s*:?\s*$', lead)
    starts_label = bool(m) and p.contents and p.contents[0] is first
    if starts_label:
        label = m.group(1).strip()
        first.extract()
        # strip a leading ':' left in the next text node (e.g. **DISPUTES**: ...)
        if p.contents and isinstance(p.contents[0], str):
            p.contents[0].replace_with(re.sub(r'^\s*:?\s*', '', p.contents[0]))
        sections.append({'label': label, 'paras': [p]})
    elif sections and not (p is paras[-1] and 'in no way sponsored' in p.get_text()):
        sections[-1]['paras'].append(p)
    else:
        closing.append(p)

def inner(p):
    out = ''.join(str(c) for c in p.contents).strip()
    # Merge back-to-back bold runs Word split up.
    out = re.sub(r'</strong>(\s*)<strong>', r'\1', out)
    return out

def anchor(label):
    return re.sub(r'[^a-z0-9]+', '-', label.lower()).strip('-')

def nice(label):
    small = {'and', 'to', 'of'}
    return ' '.join(w.capitalize() if i == 0 or w.lower() not in small else w.lower()
                    for i, w in enumerate(label.split()))

index = '\n'.join(
    f'          <li><a href="#{anchor(s["label"])}">{html.escape(nice(s["label"]))}</a></li>' for s in sections)
body = '\n'.join(
    f'        <section class="p-rules__sec" id="{anchor(s["label"])}">\n'
    f'          <h2 class="p-rules__h">{html.escape(nice(s["label"]))}</h2>\n'
    + '\n'.join(f'          <p>{inner(p)}</p>' for p in s['paras'])
    + '\n        </section>' for s in sections)
note = '\n'.join(f'          <p>{inner(p)}</p>' for p in closing)

BLOB = ('<svg class="p-rules__blob" viewBox="0 0 231 203" aria-hidden="true"><path d="M115.458 0.18335C79.2784 0.510589 48.6094 7.91921 29.263 25.3022C9.53704 42.3579 1.14629 69.401 0.779785 101.313C1.14629 133.226 9.55013 160.269 29.263 177.324C48.6094 194.72 79.2653 202.116 115.458 202.443C151.638 202.116 182.307 194.707 201.653 177.324C221.379 160.269 229.769 133.226 230.136 101.313C229.769 69.401 221.366 42.3579 201.653 25.3022C182.307 7.90612 151.651 0.497499 115.458 0.18335Z"/></svg>')

STYLE = '''
    <style>
      .p-rules { background: #fff; color: #000; }
      .p-rules__hero { background: #ff142d; color: #fff; padding: 168px 24px 96px; text-align: center; }
      .p-rules__badge { position: relative; display: inline-grid; place-items: center; width: 176px; aspect-ratio: 231 / 203; margin-bottom: 28px; }
      .p-rules__blob { position: absolute; inset: 0; width: 100%; height: 100%; fill: #ffb728; }
      .p-rules__badge span { position: relative; font-family: FoundersGroteskXCondensed, sans-serif; font-weight: 700; text-transform: uppercase; color: #ff142d; font-size: 40px; line-height: .86; }
      .p-rules__title { margin: 0 auto; max-width: 14ch; font-family: FoundersGroteskXCondensed, sans-serif; font-weight: 700; text-transform: uppercase; font-size: clamp(56px, 9vw, 132px); line-height: .88; letter-spacing: 0; }
      .p-rules__dates { display: inline-block; margin-top: 32px; padding: 10px 20px; border-radius: 999px; background: #fff; color: #000; font-family: Archivo, sans-serif; font-weight: 600; font-size: 16px; line-height: 1.2; }
      .p-rules__wrap { display: grid; grid-template-columns: 220px minmax(0, 680px); justify-content: center; gap: 72px; padding: 88px 24px 120px; }
      .p-rules__index { position: sticky; top: 132px; align-self: start; }
      .p-rules__index ol { list-style: none; margin: 0; padding: 0; counter-reset: none; }
      .p-rules__index li + li { margin-top: 2px; }
      .p-rules__index a { display: block; padding: 6px 0; color: #000; text-decoration: none; font-family: Archivo, sans-serif; font-size: 15px; line-height: 1.3; }
      .p-rules__index a:hover, .p-rules__index a[aria-current] { color: #ff142d; }
      .p-rules__text { font-family: Archivo, sans-serif; font-size: 17px; line-height: 1.65; }
      .p-rules__text p { margin: 0 0 1em; }
      .p-rules__text strong { font-weight: 700; }
      .p-rules__text a { color: #004fff; text-decoration: underline; text-underline-offset: 2px; overflow-wrap: anywhere; }
      .p-rules__sec { scroll-margin-top: 120px; }
      .p-rules__sec + .p-rules__sec { margin-top: 48px; }
      .p-rules__h { margin: 0 0 14px; font-family: FoundersGroteskXCondensed, sans-serif; font-weight: 700; text-transform: uppercase; font-size: 40px; line-height: .95; color: #ff142d; }
      .p-rules__note { margin-top: 56px; padding: 26px 30px; border-radius: 28px; background: #ffb728; }
      .p-rules__note p { margin: 0; }
      .p-rules a:focus-visible { outline: 3px solid #004fff; outline-offset: 3px; border-radius: 4px; }
      @media (max-width: 991px) {
        .p-rules__wrap { grid-template-columns: minmax(0, 680px); gap: 40px; padding-top: 56px; }
        .p-rules__index { position: static; }
        .p-rules__index ol { display: flex; flex-wrap: wrap; gap: 8px; }
        .p-rules__index li + li { margin-top: 0; }
        .p-rules__index a { padding: 7px 14px; border-radius: 999px; background: #f2f2f2; font-size: 14px; }
      }
      @media (max-width: 479px) {
        .p-rules__hero { padding: 128px 16px 72px; }
        .p-rules__badge { width: 136px; margin-bottom: 22px; }
        .p-rules__badge span { font-size: 32px; }
        .p-rules__wrap { padding: 40px 16px 88px; }
        .p-rules__text { font-size: 16px; }
        .p-rules__h { font-size: 34px; }
        .p-rules__note { padding: 22px 20px; border-radius: 22px; }
      }
      @media (prefers-reduced-motion: no-preference) { html { scroll-behavior: smooth; } }
    </style>'''

MAIN = f'''    <main class="p-rules">
      <header class="p-rules__hero">
        <div class="p-rules__badge">{BLOB}<span>{html.escape(subtitle)}</span></div>
        <h1 class="p-rules__title">{html.escape(title)}</h1>
        <div class="p-rules__dates">{html.escape(dates)}</div>
      </header>
      <div class="p-rules__wrap">
        <nav class="p-rules__index" aria-label="Sections">
          <ol>
{index}
          </ol>
        </nav>
        <article class="p-rules__text">
{body}
        <div class="p-rules__note">
{note}
        </div>
        </article>
      </div>
    </main>
    <script>
      (function () {{
        var links = document.querySelectorAll('.p-rules__index a');
        if (!('IntersectionObserver' in window) || !links.length) return;
        var byId = {{}};
        links.forEach(function (a) {{ byId[a.getAttribute('href').slice(1)] = a; }});
        var io = new IntersectionObserver(function (es) {{
          es.forEach(function (e) {{
            if (!e.isIntersecting) return;
            links.forEach(function (a) {{ a.removeAttribute('aria-current'); }});
            var a = byId[e.target.id]; if (a) a.setAttribute('aria-current', 'true');
          }});
        }}, {{ rootMargin: '-30% 0px -60% 0px' }});
        document.querySelectorAll('.p-rules__sec').forEach(function (s) {{ io.observe(s); }});
      }})();
    </script>
'''

t = open(f'{root}/404.html').read()
full_title = f'{title} {subtitle}'
t = t.replace(' data-ihc-page="6634e4f8c53943aeb4930792"', '', 1)
t = t.replace('<title>Not Found</title>', f'<title>{html.escape(full_title)} | IHEARTCOMIX</title>\n    <meta name="robots" content="noindex, nofollow" />', 1)
t = t.replace('<meta content="Not Found" property="og:title" />', f'<meta content="{html.escape(full_title)}" property="og:title" />', 1)
t = t.replace('<meta content="Not Found" name="twitter:title" />', f'<meta content="{html.escape(full_title)}" name="twitter:title" />', 1)
t = t.replace('</head>', STYLE + '\n  </head>', 1)
t = t.replace('<body class="p-404">', '<body class="p-rules-page">', 1)

# Swap the 404 content for the rules.
a = t.index('<div class="p-404__c">')
b = t.index('<div id="c-page-transition"')
t = t[:a] + MAIN + '    ' + t[b:]

# Remove the 404-only scripts (bouncing balls, mouse trail).
def cut_embed(t, needle):
    i = t.index(needle)
    s = t.rindex('<div class="embed-script w-embed w-script">', 0, i)
    depth, j = 0, s
    for m in re.finditer(r'<(/?)div\b', t[s:]):
        depth += -1 if m.group(1) else 1
        if depth == 0:
            j = s + m.end()
            j = t.index('>', j) + 1
            break
    return t[:s] + t[j:]
t = cut_embed(t, 'function heroBalls')
t = cut_embed(t, 'function initMouseTrail')
assert 'heroBalls' not in t and 'initMouseTrail' not in t and 'p-404' not in t, 'leftover 404 bits'

import os
os.makedirs(f'{root}/sweepstakes', exist_ok=True)
open(f'{root}/sweepstakes/{slug}.html', 'w').write(t)
print('sections:', [s['label'] for s in sections], '| closing paras:', len(closing), '| dates:', dates)
