"""Validate static math and deliberate loading hints in the generated site."""
from pathlib import Path
from html.parser import HTMLParser
import re
ROOT=Path(__file__).resolve().parents[1]/'public'
class Tags(HTMLParser):
    def __init__(self,html):
        super().__init__();self.tags=[];self.feed(html)
    def handle_starttag(self,tag,attrs):self.tags.append((tag,dict(attrs)))
count=pages=0
for file in ROOT.rglob('*.html'):
    html=file.read_text()
    if 'data-static-math="true"' not in html:continue
    tags=Tags(html).tags
    expected=sum(int(a['data-math-prerendered']) for t,a in tags if 'data-math-prerendered' in a)
    containers=[a for t,a in tags if t=='mjx-container']
    assert len(containers)==expected,(file,expected,len(containers))
    assert sum(t=='math' for t,a in tags)==expected,file
    assert all('data-tex' in a for a in containers)
    assert not any(t=='mjx-merror' for t,a in tags)
    assert not any(t=='script' and '/third-party/math/mathjax.js' in a.get('src','') for t,a in tags)
    styles=[a for t,a in tags if t=='link' and 'data-static-math-style' in a]
    assert len(styles)==(1 if expected else 0)
    if expected:assert (ROOT/styles[0]['href'].lstrip('/')).is_file()
    count+=expected;pages+=1
assert pages>=8 and count>=150
model=Tags((ROOT/'2026/11/06/architecture-performance-equations/index.html').read_text()).tags
assert any(t=='details' and 'open' not in a for t,a in model)
asv=Tags((ROOT/'2026/10/14/agent-step-value/index.html').read_text()).tags
video=next(a for t,a in asv if t=='video')
assert video['preload']=='none' and video['width']=='967' and video['height']=='544' and 'controls' in video
home=Tags((ROOT/'index.html').read_text()).tags
assert any(t=='source' and 'home-portrait-mobile-' in a.get('srcset','') for t,a in home)
assert not any(t=='link' and a.get('rel')=='preload' and '/ambient/' in a.get('href','') for t,a in home)
assert sum(t=='h1' and a.get('id')=='home-name' for t,a in home)==1
assert not any('ambient-halo' in a.get('class','').split() for _,a in home)
assert any(t=='header' and a.get('class')=='clock-head' for t,a in home)
assert any(t=='footer' and a.get('class')=='clock-foot' for t,a in home)
icons=[a['href'] for t,a in home if t=='link' and a.get('rel') in ('icon','apple-touch-icon')]
assert len(icons)==3 and all(path.endswith('.png') for path in icons)
for icon in icons:
    assert (ROOT/icon.lstrip('/')).read_bytes().startswith(b'\x89PNG\r\n\x1a\n'),icon
assert {'/archives/','/photography/','/about/','/atom.xml'} <= {a.get('href') for t,a in home if t=='a'}
assert sum(t=='a' and a.get('class')=='cover-news' for t,a in home)==1
prints=[a for t,a in home if t=='a' and a.get('class')=='cover-photo']
thumbs=[a for t,a in home if t=='img' and a.get('srcset')]
frames=[a for t,a in home if t=='figure']
assert len(prints)==len(thumbs)==len(frames)>0
assert 'hidden' not in frames[0] and all('hidden' in a for a in frames[1:])
assert thumbs[0].get('fetchpriority')=='high' and thumbs[0].get('loading')!='lazy'
assert all(a.get('loading')=='lazy' and a.get('fetchpriority')!='high' for a in thumbs[1:])
for img,link in zip(thumbs,prints):
    assert img['alt'] and img['width'] and img['height'] and img['sizes']
    for path in [img['src'],link['href']]:
        assert (ROOT/path.lstrip('/')).is_file(),path
for tag,attrs in home:
    if tag in ['source','img'] and attrs.get('srcset'):
        for candidate in attrs['srcset'].split(','):
            assert (ROOT/candidate.split()[0].lstrip('/')).is_file(),candidate
# These are finished album exports. A second watermark pass would also re-encode them.
for original in (ROOT.parent/'source/images/cover').glob('*.webp'):
    assert original.read_bytes()==(ROOT/'images/cover'/original.name).read_bytes(),original
style=next(a['href'] for t,a in home if t=='link' and 'data-studio-style' in a)
assert style.startswith('/assets/studio/cover.')
css=(ROOT/style.lstrip('/')).read_text()
assert '@view-transition' in css and 'prefers-reduced-motion' in css
assert 'data:image/webp' not in css
for font in re.findall(r'url\("(/fonts/[^"]+)"\)',css):
    assert (ROOT/font.lstrip('/')).is_file(),font
print(f'Passed: {count} static expressions across {pages} pages, MathML/TeX, local math CSS, TOC, video, {len(prints)} cover photographs and reduced-motion navigation.')
