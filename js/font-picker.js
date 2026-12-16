// Sélecteur de polices : Google Fonts / Fontshare / fichier local.
// Dépend de window.GOOGLE_FONTS (js/google-fonts.js) et window.FONTSHARE_FONTS (js/fontshare-fonts.js).
(function () {
    const MIN_CHARS = 3;
    const MAX_RESULTS = 60;

    const CATEGORIES = [
        ['sans', 'Sans'], ['serif', 'Serif'], ['slab', 'Slab'],
        ['display', 'Display'], ['script', 'Script'], ['mono', 'Mono']
    ];
    const SUB_LABELS = {
        'geometric': 'Géométrique', 'grotesque': 'Grotesque', 'neo-grotesque': 'Néo-grotesque',
        'humanist': 'Humaniste', 'rounded': 'Arrondie', 'superellipse': 'Superellipse', 'glyphic': 'Glyphique',
        'venetian': 'Vénitienne', 'garalde': 'Garalde', 'transitional': 'Transitionnelle', 'didone': 'Didone',
        'modern': 'Moderne', 'scotch': 'Scotch', 'fat-face': 'Fat face', 'clarendon': 'Clarendon',
        'formal': 'Formelle', 'handwritten': 'Manuscrite', 'informal': 'Informelle', 'upright': 'Script droit',
        'blackletter': 'Gothique (blackletter)', 'art-deco': 'Art déco', 'art-nouveau': 'Art nouveau',
        'blobby': 'Blobby', 'brush': 'Brush', 'distressed': 'Usée', 'inline': 'Inline', 'medieval': 'Médiévale',
        'pixel': 'Pixel', 'shaded': 'Ombrée', 'stencil': 'Pochoir', 'techno': 'Techno', 'tuscan': 'Toscane',
        'wacky': 'Fantaisie', 'woodtype': 'Bois'
    };
    // Sous-classes proposées pour chaque catégorie (les styles décoratifs restent sous Display).
    const SUB_GROUPS = {
        sans: ['geometric', 'grotesque', 'neo-grotesque', 'humanist', 'rounded', 'superellipse', 'glyphic'],
        serif: ['venetian', 'garalde', 'transitional', 'didone', 'modern', 'scotch', 'fat-face'],
        slab: ['clarendon', 'geometric', 'humanist'],
        script: ['formal', 'handwritten', 'informal', 'upright'],
        display: ['blackletter', 'art-deco', 'art-nouveau', 'stencil', 'inline', 'shaded', 'techno', 'pixel',
            'brush', 'distressed', 'woodtype', 'tuscan', 'medieval', 'blobby', 'wacky'],
        mono: []
    };
    const SOURCE_LABELS = { google: 'Google Fonts', fontshare: 'Fontshare' };

    const list = (s) => (s ? String(s).split(',').filter(Boolean) : []);
    const toFont = (source, [name, extra, weights, cats, subs]) => ({
        source,
        name,
        lower: name.toLowerCase(),
        slug: source === 'fontshare' ? extra : null,
        weights: list(weights).map(Number),
        cats: list(cats),
        subs: list(subs)
    });

    const CATALOGS = {
        google: (window.GOOGLE_FONTS || []).map(r => toFont('google', r)),
        fontshare: (window.FONTSHARE_FONTS || []).map(r => toFont('fontshare', r))
    };
    const INDEX = {
        google: new Map(CATALOGS.google.map(f => [f.name, f])),
        fontshare: new Map(CATALOGS.fontshare.map(f => [f.name, f]))
    };

    function get(source, name) {
        return INDEX[source]?.get(name);
    }

    function genericFamily(font) {
        if (!font) return 'sans-serif';
        if (font.cats.includes('mono')) return 'monospace';
        if (font.cats.includes('serif') || font.cats.includes('slab')) return 'serif';
        if (font.cats.includes('script')) return 'cursive';
        return 'sans-serif';
    }

    function escapeHtml(s) {
        return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    }

    /* ---------- Chargement des feuilles de style ---------- */
    const loaded = new Set();
    function addStylesheet(href) {
        if (loaded.has(href)) return;
        loaded.add(href);
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = href;
        document.head.appendChild(link);
    }
    const gParam = (name) => encodeURIComponent(name).replace(/%20/g, '+');
    const fsParam = (font, weights) => `f[]=${encodeURIComponent(font.slug)}` + (weights.length ? '@' + weights.join(',') : '');

    function googleUrl(families) {
        return 'https://fonts.googleapis.com/css2?' +
            families.map(([font, w]) => `family=${gParam(font.name)}` + (w.length ? `:wght@${w.join(';')}` : '')).join('&') +
            '&display=swap';
    }
    function fontshareUrl(families) {
        return 'https://api.fontshare.com/v2/css?' + families.map(([font, w]) => fsParam(font, w)).join('&') + '&display=swap';
    }

    // Toutes les graisses d'une famille (police choisie).
    const loadedFamilies = new Set();
    function loadFamily(font) {
        if (!font) return;
        const key = font.source + ':' + font.name;
        if (loadedFamilies.has(key)) return;
        loadedFamilies.add(key);
        addStylesheet(font.source === 'google' ? googleUrl([[font, font.weights]]) : fontshareUrl([[font, font.weights]]));
    }

    // Aperçu dans la liste : Google ne charge que les lettres du nom ; Fontshare charge une graisse, en un seul appel groupé.
    const previewed = new Set();
    function loadPreviews(fonts) {
        const fs = [];
        for (const f of fonts) {
            const key = f.source + ':' + f.name;
            if (previewed.has(key) || loadedFamilies.has(key)) continue;
            previewed.add(key);
            if (f.source === 'google') {
                addStylesheet(`https://fonts.googleapis.com/css2?family=${gParam(f.name)}&text=${encodeURIComponent(f.name)}&display=swap`);
            } else {
                const w = f.weights.includes(400) ? [400] : f.weights.slice(0, 1);
                fs.push([f, w]);
            }
        }
        for (let i = 0; i < fs.length; i += 20) addStylesheet(fontshareUrl(fs.slice(i, i + 20)));
    }

    /* ---------- Filtrage ---------- */
    function filter(source, { query, cat, sub }) {
        const q = query.trim().toLowerCase();
        const useQuery = q.length >= MIN_CHARS;
        const starts = [], contains = [];
        for (const f of CATALOGS[source]) {
            if (cat && !f.cats.includes(cat)) continue;
            if (sub && !f.subs.includes(sub)) continue;
            if (useQuery) {
                const i = f.lower.indexOf(q);
                if (i === 0) starts.push(f);
                else if (i > 0) contains.push(f);
            } else {
                starts.push(f);
            }
        }
        return starts.concat(contains);
    }

    function subsFor(source, cat) {
        const counts = new Map();
        for (const f of CATALOGS[source]) {
            if (!f.cats.includes(cat)) continue;
            f.subs.forEach(s => counts.set(s, (counts.get(s) || 0) + 1));
        }
        const allowed = SUB_GROUPS[cat] || [];
        return [...counts].filter(([s]) => allowed.includes(s)).sort((a, b) => b[1] - a[1]);
    }

    /* ---------- Composant ---------- */
    /**
     * options: { prefix, accent, initial: { source, name }, onSelect(font), onSource(source) }
     * Éléments attendus (ids) : <prefix>-source, -current, -panel-catalog, -panel-local, -cats, -subs,
     * -font-search, -font-results, -font-hint, -font-select (input caché).
     */
    function create({ prefix, initial, onSelect }) {
        const $ = (id) => document.getElementById(`${prefix}-${id}`);
        const els = {
            source: $('source'), current: $('current'), catalog: $('panel-catalog'), local: $('panel-local'),
            cats: $('cats'), subs: $('subs'), input: $('font-search'), list: $('font-results'),
            hint: $('font-hint'), value: $('font-select')
        };
        const state = { tab: initial.source, query: '', cat: '', sub: '', results: [], active: -1 };
        let selected = get(initial.source, initial.name) || CATALOGS.google[0];
        els.value.value = selected.name;
        loadFamily(selected);

        function renderCurrent(localName) {
            const name = localName || selected.name;
            const badge = localName ? 'Fichier local' : SOURCE_LABELS[selected.source];
            const family = localName ? `'${localName}', sans-serif` : `'${selected.name}', ${genericFamily(selected)}`;
            els.current.innerHTML = `
                <span class="text-base text-slate-100 truncate" style="font-family:${escapeHtml(family)}">${escapeHtml(name)}</span>
                <span class="text-[10px] text-slate-500 shrink-0">${badge}</span>`;
        }

        function renderTabs() {
            els.source.querySelectorAll('button').forEach(b => {
                const on = b.dataset.source === state.tab;
                b.setAttribute('aria-pressed', String(on));
                b.classList.toggle('bg-slate-700', on);
                b.classList.toggle('text-white', on);
                b.classList.toggle('text-slate-400', !on);
            });
            els.catalog.classList.toggle('hidden', state.tab === 'local');
            els.local.classList.toggle('hidden', state.tab !== 'local');
        }

        const chip = (value, label, on, attr) =>
            `<button type="button" ${attr}="${value}" aria-pressed="${on}"
                class="px-2.5 py-1 rounded-full text-[11px] font-medium border transition ${on
                    ? 'bg-slate-100 text-slate-900 border-slate-100'
                    : 'border-slate-700 text-slate-300 hover:border-slate-500'}">${label}</button>`;

        function renderChips() {
            if (state.tab === 'local') return;
            const available = new Set(CATALOGS[state.tab].flatMap(f => f.cats));
            els.cats.innerHTML = chip('', 'Toutes', !state.cat, 'data-cat') +
                CATEGORIES.filter(([c]) => available.has(c)).map(([c, l]) => chip(c, l, state.cat === c, 'data-cat')).join('');
            const subs = state.cat ? subsFor(state.tab, state.cat) : [];
            els.subs.classList.toggle('hidden', !subs.length);
            els.subs.innerHTML = subs.length
                ? chip('', 'Toutes', !state.sub, 'data-sub') + subs.map(([s, n]) =>
                    chip(s, `${SUB_LABELS[s]} <span class="opacity-50">${n}</span>`, state.sub === s, 'data-sub')).join('')
                : '';
        }

        function renderList() {
            if (state.tab === 'local') return;
            const q = state.query.trim();
            const filtering = q.length >= MIN_CHARS || state.cat;
            if (!filtering) {
                state.results = [];
                els.list.classList.add('hidden');
                els.hint.textContent = `Tapez au moins ${MIN_CHARS} lettres ou choisissez une catégorie (${CATALOGS[state.tab].length.toLocaleString('fr-FR')} polices)`;
                return;
            }
            const all = filter(state.tab, state);
            state.results = all.slice(0, MAX_RESULTS);
            if (state.active >= state.results.length) state.active = state.results.length ? 0 : -1;
            els.hint.textContent = all.length
                ? `${all.length.toLocaleString('fr-FR')} police${all.length > 1 ? 's' : ''}` + (all.length > MAX_RESULTS ? ` · ${MAX_RESULTS} premières affichées, affinez la recherche` : '')
                : (q.length >= MIN_CHARS ? `Aucune police ne contient « ${q} » ici` : 'Aucune police dans cette catégorie');
            els.list.classList.toggle('hidden', !state.results.length);
            els.list.innerHTML = state.results.map((f, i) => {
                const isSel = f.source === selected.source && f.name === selected.name;
                const group = SUB_GROUPS[state.cat || f.cats[0]] || [];
                const label = (state.sub && SUB_LABELS[state.sub]) || f.subs.filter(s => group.includes(s)).map(s => SUB_LABELS[s])[0]
                    || (CATEGORIES.find(([c]) => c === f.cats[0]) || [, ''])[1];
                return `<li role="option" id="${prefix}-opt-${i}" data-index="${i}" aria-selected="${isSel}"
                    class="font-option px-3 py-2 cursor-pointer flex items-center justify-between gap-2 ${i === state.active ? 'bg-slate-800' : 'hover:bg-slate-800/70'}">
                    <span class="text-[15px] truncate ${isSel ? 'text-white' : 'text-slate-200'}" style="font-family:'${escapeHtml(f.name)}', ${genericFamily(f)}">${escapeHtml(f.name)}</span>
                    <span class="text-[10px] shrink-0 ${isSel ? 'text-emerald-400' : 'text-slate-500'}">${isSel ? '✓ ' : ''}${escapeHtml(label)}</span>
                </li>`;
            }).join('');
            els.input.setAttribute('aria-activedescendant', state.active >= 0 ? `${prefix}-opt-${state.active}` : '');
            loadPreviews(state.results);
        }

        function renderAll() { renderTabs(); renderChips(); renderList(); }

        function choose(font) {
            selected = font;
            els.value.value = font.name;
            loadFamily(font);
            renderCurrent();
            renderList();
            onSelect(font);
        }

        els.source.addEventListener('click', (e) => {
            const b = e.target.closest('button[data-source]');
            if (!b || b.dataset.source === state.tab) return;
            state.tab = b.dataset.source;
            state.cat = state.sub = '';
            state.active = -1;
            renderAll();
        });
        els.cats.addEventListener('click', (e) => {
            const b = e.target.closest('button[data-cat]');
            if (!b) return;
            state.cat = b.dataset.cat;
            state.sub = '';
            state.active = -1;
            renderChips(); renderList();
        });
        els.subs.addEventListener('click', (e) => {
            const b = e.target.closest('button[data-sub]');
            if (!b) return;
            state.sub = b.dataset.sub;
            state.active = -1;
            renderChips(); renderList();
        });
        els.input.addEventListener('input', () => {
            state.query = els.input.value;
            state.active = -1;
            renderList();
        });
        els.input.addEventListener('keydown', (e) => {
            const n = state.results.length;
            if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && n) {
                e.preventDefault();
                state.active = (state.active + (e.key === 'ArrowDown' ? 1 : -1) + n) % n;
                renderList();
                document.getElementById(`${prefix}-opt-${state.active}`)?.scrollIntoView({ block: 'nearest' });
            } else if (e.key === 'Enter') {
                e.preventDefault();
                const f = state.results[state.active >= 0 ? state.active : 0];
                if (f) choose(f);
            } else if (e.key === 'Escape') {
                els.input.value = state.query = '';
                renderList();
            }
        });
        els.list.addEventListener('click', (e) => {
            const li = e.target.closest('.font-option');
            if (li) choose(state.results[Number(li.dataset.index)]);
        });

        renderCurrent();
        renderAll();
        return {
            get font() { return selected; },
            showLocal(familyName) { renderCurrent(familyName); },
            showSelected() { renderCurrent(); }
        };
    }

    /**
     * URLs @import pour l'export, une par service, avec seulement les graisses utilisées.
     * uses: [{ font, weights: [400, 700] }]
     */
    function importUrls(uses) {
        const by = { google: new Map(), fontshare: new Map() };
        for (const { font, weights } of uses) {
            if (!font || !by[font.source]) continue;
            const map = by[font.source];
            const set = map.get(font.name)?.[1] || new Set();
            weights.map(Number).filter(w => font.weights.includes(w)).forEach(w => set.add(w));
            map.set(font.name, [font, set]);
        }
        const sorted = (map) => [...map.values()].map(([f, set]) => [f, [...set].sort((a, b) => a - b)]);
        const urls = [];
        if (by.google.size) urls.push(googleUrl(sorted(by.google)));
        if (by.fontshare.size) urls.push(fontshareUrl(sorted(by.fontshare)));
        return urls;
    }

    window.FontPicker = { create, get, loadFamily, importUrls, genericFamily, SUB_LABELS };
})();
