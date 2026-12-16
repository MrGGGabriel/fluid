#!/usr/bin/env python3
"""Génère js/google-fonts.js et js/fontshare-fonts.js.

Sources :
  - Google : catalogue existant (js/google-fonts.js : famille, catégorie, graisses)
    + tags de classification https://github.com/google/fonts/tree/main/tags/all/families.csv
  - Fontshare : https://api.fontshare.com/v2/fonts?limit=200 (catégorie officielle)
    + sous-classes attribuées à la main (FONTSHARE_SUBS ci-dessous).

Usage : python3 tools/build_catalogs.py families.csv fontshare.json
"""
import csv, json, re, sys, collections, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
THRESHOLD = 50  # score minimum d'un tag Google (0-100)

# Tag Google -> (catégorie principale, sous-classe)
TAG_MAP = {
    '/Sans/Geometric': ('sans', 'geometric'), '/Sans/Grotesque': ('sans', 'grotesque'),
    '/Sans/Neo Grotesque': ('sans', 'neo-grotesque'), '/Sans/Humanist': ('sans', 'humanist'),
    '/Sans/Rounded': ('sans', 'rounded'), '/Sans/Superellipse': ('sans', 'superellipse'),
    '/Sans/Glyphic': ('sans', 'glyphic'),
    '/Serif/Humanist Venetian': ('serif', 'venetian'), '/Serif/Old Style Garalde': ('serif', 'garalde'),
    '/Serif/Transitional': ('serif', 'transitional'), '/Serif/Didone': ('serif', 'didone'),
    '/Serif/Modern': ('serif', 'modern'), '/Serif/Scotch': ('serif', 'scotch'),
    '/Serif/Fat Face': ('serif', 'fat-face'),
    '/Slab/Clarendon': ('slab', 'clarendon'), '/Slab/Geometric': ('slab', 'geometric'),
    '/Slab/Humanist': ('slab', 'humanist'),
    '/Script/Formal': ('script', 'formal'), '/Script/Handwritten': ('script', 'handwritten'),
    '/Script/Informal': ('script', 'informal'), '/Script/Upright Script': ('script', 'upright'),
    '/Monospace/Monospace': ('mono', None),
}
THEMES = {
    '/Theme/Art Deco': 'art-deco', '/Theme/Art Nouveau': 'art-nouveau', '/Theme/Blackletter': 'blackletter',
    '/Theme/Blobby': 'blobby', '/Theme/Brush': 'brush', '/Theme/Distressed': 'distressed',
    '/Theme/Inline': 'inline', '/Theme/Medieval': 'medieval', '/Theme/Pixel': 'pixel',
    '/Theme/Shaded': 'shaded', '/Theme/Stencil': 'stencil', '/Theme/Techno': 'techno',
    '/Theme/Tuscan': 'tuscan', '/Theme/Wacky': 'wacky', '/Theme/Woodtype': 'woodtype',
}
BASE_CAT = {'sans-serif': 'sans', 'serif': 'serif', 'display': 'display',
            'handwriting': 'script', 'monospace': 'mono'}

# Fontshare : catégories principales + sous-classes (jugement éditorial)
FONTSHARE_SUBS = {
    'kihim': 'display:', 'gambarino': 'serif,display:', 'synonym': 'sans:grotesque',
    'comico': 'script:informal', 'gambetta': 'serif:transitional', 'general-sans': 'sans:neo-grotesque',
    'rowan': 'serif:transitional', 'technor': 'sans:superellipse,techno', 'sentient': 'serif:transitional',
    'boska': 'serif,display:didone', 'switzer': 'sans:neo-grotesque', 'tabular': 'sans:grotesque',
    'tanker': 'display:', 'expose': 'sans:grotesque', 'boxing': 'display:', 'striper': 'display:inline',
    'pilcrow-rounded': 'sans:rounded', 'melodrama': 'serif,display:didone', 'kohinoor-zerone': 'display:',
    'new-title': 'sans,display:grotesque', 'aktura': 'display:blackletter', 'alpino': 'sans:geometric',
    'amulya': 'sans:humanist', 'array': 'display:techno', 'author': 'sans:grotesque',
    'bespoke-sans': 'sans:grotesque', 'bespoke-serif': 'serif:transitional', 'bespoke-slab': 'slab:geometric',
    'bespoke-stencil': 'sans,display:stencil', 'clash-grotesk': 'sans:grotesque',
    'clash-display': 'sans,display:grotesque', 'chubbo': 'display:', 'chillax': 'sans:geometric',
    'cabinet-grotesk': 'sans:grotesque', 'britney': 'display:', 'bonny': 'serif,display:',
    'bevellier': 'display:', 'archivo': 'sans:grotesque', 'poppins': 'sans:geometric',
    'anton': 'sans,display:grotesque', 'dancing-script': 'script:informal', 'bebas-neue': 'sans,display:grotesque',
    'beVietnam-pro': 'sans:neo-grotesque', 'azeret-mono': 'mono:', 'epilogue': 'sans:grotesque',
    'plus-jakarta-sans': 'sans:geometric', 'public-sans': 'sans:neo-grotesque', 'nunito': 'sans:rounded',
    'crimson-pro': 'serif:garalde', 'spline-sans': 'sans:grotesque', 'asap': 'sans:humanist',
    'manrope': 'sans:geometric', 'work-sans': 'sans:grotesque', 'outfit': 'sans:geometric',
    'oswald': 'sans,display:grotesque', 'jet-brains-mono': 'mono:', 'montserrat': 'sans:geometric',
    'fira-sans': 'sans:humanist', 'lora': 'serif:transitional', 'familjen-grotesk': 'sans:grotesque',
    'kalam': 'script:handwritten', 'hoover': 'slab:geometric', 'roundo': 'sans:rounded',
    'erode': 'serif:transitional', 'panchang': 'sans:geometric', 'neco': 'serif:transitional',
    'excon': 'sans:geometric', 'nippo': 'display:', 'pally': 'sans:rounded', 'pencerio': 'script:handwritten',
    'kola': 'display:', 'hind': 'sans:humanist', 'space-grotesk': 'sans:grotesque', 'styro': 'display:',
    'segment': 'display:techno', 'recia': 'serif:transitional', 'rajdhani': 'sans:superellipse,techno',
    'zina': 'display:', 'zodiak': 'serif:didone', 'rx-100': 'display:techno', 'supreme': 'sans:grotesque',
    'satoshi': 'sans:geometric', 'plein': 'sans:grotesque', 'khand': 'sans:superellipse',
    'sharpie': 'display:', 'telma': 'script:informal', 'stardom': 'serif,display:', 'ranade': 'sans:humanist',
    'paquito': 'slab:', 'trench-slab': 'slab:', 'rosaline': 'script:formal', 'quilon': 'sans:grotesque',
    'pramukh-rounded': 'sans:rounded', 'red-hat-display': 'sans:geometric', 'sora': 'sans:geometric',
    'literata': 'serif:transitional', 'merriweather-sans': 'sans:humanist', 'quicksand': 'sans:rounded',
    'teko': 'sans:superellipse', 'karma': 'serif:transitional',
}
FS_CAT = {'sans': 'sans', 'serif': 'serif', 'slab': 'slab', 'display': 'display', 'script': 'script',
          'handwritten': 'script', 'blackletter': 'display'}


def js_array(rows):
    return '[\n' + ',\n'.join(json.dumps(r, ensure_ascii=False) for r in rows) + '\n]'


def build_google(tags_csv):
    src = (ROOT / 'js/google-fonts.js').read_text()
    rows = [json.loads(m) for m in re.findall(r'^(\[".*\]),?$', src, re.M)]
    scores = collections.defaultdict(dict)
    for r in csv.reader(open(tags_csv, encoding='utf-8')):
        if len(r) >= 4 and r[1] == '':
            try:
                scores[r[0]][r[2]] = float(r[3])
            except ValueError:
                pass
    out = []
    for name, category, weights, *_ in rows:
        cats, subs = [], []
        for tag, score in scores.get(name, {}).items():
            if score < THRESHOLD:
                continue
            if tag in TAG_MAP:
                c, s = TAG_MAP[tag]
                cats.append(c)
                if s:
                    subs.append(s)
            elif tag in THEMES:
                subs.append(THEMES[tag])
        if category == 'display':
            cats.append('display')
        if category == 'handwriting':
            cats.append('script')
        if category == 'monospace':
            cats.append('mono')
        if not cats:
            cats.append(BASE_CAT.get(category, 'sans'))
        cats = sorted(set(cats), key=['sans', 'serif', 'slab', 'display', 'script', 'mono'].index)
        out.append([name, category, weights, ','.join(cats), ','.join(sorted(set(subs)))])
    return out


def build_fontshare(fs_json):
    fonts = json.load(open(fs_json, encoding='utf-8'))['fonts']
    out, missing = [], []
    for f in sorted(fonts, key=lambda f: -f.get('views', 0)):
        slug = f['slug']
        weights = sorted({s['weight']['number'] for s in f['styles'] if not s['is_italic']
                          and s['weight']['number'] % 100 == 0 and 100 <= s['weight']['number'] <= 900})
        if slug in FONTSHARE_SUBS:
            cats, subs = FONTSHARE_SUBS[slug].split(':')
        else:
            missing.append(slug)
            cats = ','.join(sorted({FS_CAT.get(c.strip().lower(), 'display')
                                    for c in f['category'].split(',') if c.strip()}))
            subs = ''
        out.append([f['name'], slug, ','.join(map(str, weights)), cats, subs])
    if missing:
        print('Fontshare sans sous-classe (catégorie API utilisée) :', ', '.join(missing), file=sys.stderr)
    return out


if __name__ == '__main__':
    tags_csv, fs_json = sys.argv[1:3]
    g = build_google(tags_csv)
    (ROOT / 'js/google-fonts.js').write_text(
        '// Catalogue Google Fonts : [famille, catégorie Google, graisses, catégories, sous-classes].\n'
        '// Trié par popularité. Classement : tags officiels google/fonts (score >= 50).\n'
        '// Généré par tools/build_catalogs.py\n'
        'window.GOOGLE_FONTS = ' + js_array(g) + ';\n')
    fs = build_fontshare(fs_json)
    (ROOT / 'js/fontshare-fonts.js').write_text(
        '// Catalogue Fontshare : [famille, slug, graisses, catégories, sous-classes].\n'
        '// Trié par popularité. Sous-classes attribuées à la main (jugement éditorial).\n'
        '// Généré par tools/build_catalogs.py\n'
        'window.FONTSHARE_FONTS = ' + js_array(fs) + ';\n')
    print(len(g), 'Google,', len(fs), 'Fontshare')
