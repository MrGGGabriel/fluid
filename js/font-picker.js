// Recherche et chargement à la volée des polices Google Fonts.
// Dépend de window.GOOGLE_FONTS (js/google-fonts.js).
(function () {
    const MIN_CHARS = 3;
    const MAX_RESULTS = 40;

    const CATEGORY_LABELS = {
        'sans-serif': 'Sans serif',
        'serif': 'Serif',
        'display': 'Display',
        'handwriting': 'Manuscrite',
        'monospace': 'Monospace'
    };

    // Index : nom en minuscules -> { name, category, weights[] }
    const FONTS = (window.GOOGLE_FONTS || []).map(([name, category, weights]) => ({
        name,
        lower: name.toLowerCase(),
        category,
        weights: weights.split(',').map(Number)
    }));
    const BY_NAME = new Map(FONTS.map(f => [f.name, f]));

    const loadedFamilies = new Set();
    const loadedPreviews = new Set();

    function familyParam(name) {
        return encodeURIComponent(name).replace(/%20/g, '+');
    }

    function addStylesheet(href) {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = href;
        document.head.appendChild(link);
    }

    // Charge toutes les graisses disponibles d'une famille.
    function loadFamily(name) {
        const font = BY_NAME.get(name);
        if (!font || loadedFamilies.has(name)) return;
        loadedFamilies.add(name);
        addStylesheet(`https://fonts.googleapis.com/css2?family=${familyParam(name)}:wght@${font.weights.join(';')}&display=swap`);
    }

    // Charge seulement les lettres du nom, pour afficher l'aperçu dans la liste.
    function loadPreview(name) {
        if (loadedFamilies.has(name) || loadedPreviews.has(name)) return;
        loadedPreviews.add(name);
        addStylesheet(`https://fonts.googleapis.com/css2?family=${familyParam(name)}&text=${encodeURIComponent(name)}&display=swap`);
    }

    function search(query) {
        const q = query.trim().toLowerCase();
        if (q.length < MIN_CHARS) return [];
        const starts = [];
        const contains = [];
        for (const f of FONTS) {
            const i = f.lower.indexOf(q);
            if (i === 0) starts.push(f);
            else if (i > 0) contains.push(f);
        }
        return starts.concat(contains).slice(0, MAX_RESULTS);
    }

    function escapeHtml(s) {
        return s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    }

    /**
     * Transforme un champ texte en recherche de police.
     * options: { input, list, value (hidden input), initial, onSelect(font) }
     */
    function createFontPicker({ input, list, value, onSelect }) {
        let results = [];
        let active = -1;

        input.value = value.value;
        loadFamily(value.value);

        function close() {
            list.classList.add('hidden');
            input.setAttribute('aria-expanded', 'false');
            active = -1;
        }

        function render(message) {
            if (message) {
                list.innerHTML = `<li class="px-3 py-2 text-[11px] text-slate-500">${message}</li>`;
            } else {
                list.innerHTML = results.map((f, i) => `
                    <li role="option" data-index="${i}" aria-selected="${i === active}"
                        class="font-option px-3 py-2 cursor-pointer flex items-center justify-between gap-2 ${i === active ? 'bg-indigo-600/30' : 'hover:bg-slate-800'}">
                        <span class="text-sm text-slate-100 truncate" style="font-family: '${escapeHtml(f.name)}', ${f.category === 'monospace' || f.category === 'serif' ? f.category : 'sans-serif'};">${escapeHtml(f.name)}</span>
                        <span class="text-[10px] text-slate-500 shrink-0">${CATEGORY_LABELS[f.category] || ''}</span>
                    </li>`).join('');
                results.forEach(f => loadPreview(f.name));
            }
            list.classList.remove('hidden');
            input.setAttribute('aria-expanded', 'true');
        }

        function update() {
            const q = input.value.trim();
            if (q.length < MIN_CHARS) {
                results = [];
                render(`Tapez au moins ${MIN_CHARS} lettres (${FONTS.length.toLocaleString('fr-FR')} polices)`);
                return;
            }
            results = search(q);
            active = results.length ? 0 : -1;
            render(results.length ? null : `Aucune police ne contient « ${escapeHtml(q)} »`);
        }

        function choose(font) {
            value.value = font.name;
            input.value = font.name;
            close();
            loadFamily(font.name);
            onSelect(font);
        }

        input.addEventListener('focus', () => {
            input.select();
            update();
        });
        input.addEventListener('input', update);
        input.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                if (!results.length) return;
                e.preventDefault();
                active = (active + (e.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length;
                render();
                list.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' });
            } else if (e.key === 'Enter') {
                e.preventDefault();
                if (results[active]) choose(results[active]);
            } else if (e.key === 'Escape') {
                input.value = value.value;
                close();
                input.blur();
            }
        });
        // mousedown pour sélectionner avant que le champ perde le focus
        list.addEventListener('mousedown', (e) => {
            const li = e.target.closest('.font-option');
            if (!li) return;
            e.preventDefault();
            choose(results[Number(li.dataset.index)]);
        });
        input.addEventListener('blur', () => {
            input.value = value.value;
            close();
        });
    }

    /**
     * URL Google Fonts pour un @import, avec seulement les graisses utilisées.
     * uses: [{ name, weights: [400, 700] }, ...] — les polices hors catalogue sont ignorées.
     */
    function importUrl(uses) {
        const byFamily = new Map();
        for (const { name, weights } of uses) {
            const font = BY_NAME.get(name);
            if (!font) continue;
            const set = byFamily.get(name) || new Set();
            weights.map(Number).filter(w => font.weights.includes(w)).forEach(w => set.add(w));
            byFamily.set(name, set);
        }
        if (!byFamily.size) return '';
        const families = [...byFamily].map(([name, set]) => {
            const w = [...set].sort((a, b) => a - b);
            return `family=${familyParam(name)}` + (w.length ? `:wght@${w.join(';')}` : '');
        });
        return `https://fonts.googleapis.com/css2?${families.join('&')}&display=swap`;
    }

    window.FontPicker = { create: createFontPicker, get: name => BY_NAME.get(name), loadFamily, importUrl };
})();
