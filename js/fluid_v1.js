document.addEventListener('DOMContentLoaded', () => {

    // Color Presets Database
    const PRESETS = {
        'modern-indigo': { primary: '#4F46E5', secondary: '#06B6D4', accent: '#F43F5E', text: '#0F172A', bg: '#F8FAFC' },
        'emerald-forest': { primary: '#059669', secondary: '#10B981', accent: '#F59E0B', text: '#064E3B', bg: '#F0FDF4' },
        'sunset-vibes': { primary: '#EA580C', secondary: '#DB2777', accent: '#8B5CF6', text: '#431407', bg: '#FFF7ED' },
        'cyberpunk': { primary: '#8B5CF6', secondary: '#06B6D4', accent: '#F43F5E', text: '#0F172A', bg: '#F1F5F9' },
        'minimal-mono': { primary: '#18181B', secondary: '#52525B', accent: '#6366F1', text: '#09090B', bg: '#FFFFFF' }
    };

    // DOM Elements
    const headingFontSelect = document.getElementById('heading-font-select');
    const headingWeightSelect = document.getElementById('heading-weight-select');
    const headingFileInput = document.getElementById('heading-file-input');
    const headingFileName = document.getElementById('heading-file-name');

    const bodyFontSelect = document.getElementById('body-font-select');
    const bodyWeightSelect = document.getElementById('body-weight-select');
    const bodyFileInput = document.getElementById('body-file-input');
    const bodyFileName = document.getElementById('body-file-name');

    const minViewportInput = document.getElementById('min-viewport');
    const maxViewportInput = document.getElementById('max-viewport');
    const minBaseSizeInput = document.getElementById('min-base-size');
    const maxBaseSizeInput = document.getElementById('max-base-size');
    const minScaleRatioSelect = document.getElementById('min-scale-ratio');
    const maxScaleRatioSelect = document.getElementById('max-scale-ratio');

    // 5 Colors Swatches & Text Inputs
    const colors = ['primary', 'secondary', 'accent', 'text', 'bg'];
    const colorPickers = {};
    const colorTexts = {};

    colors.forEach(c => {
        colorPickers[c] = document.getElementById(`picker-${c}`);
        colorTexts[c] = document.getElementById(`text-${c}`);
    });

    const previewStylesTag = document.getElementById('preview-styles');
    const previewFrame = document.getElementById('preview-frame');
    const previewWidthLabel = document.getElementById('preview-width-label');
    const hierarchyCardsContainer = document.getElementById('hierarchy-cards-container');

    const modal = document.getElementById('export-modal');
    const modalCssTextarea = document.getElementById('modal-css-textarea');

    let customHeadingFontName = null;
    let customBodyFontName = null;

    // Tab Navigation
    const tabButtons = document.querySelectorAll('.tab-btn');
    tabButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            tabButtons.forEach(b => {
                b.classList.remove('active', 'bg-slate-800', 'text-slate-200');
                b.classList.add('text-slate-400');
            });
            btn.classList.add('active', 'bg-slate-800', 'text-slate-200');
            btn.classList.remove('text-slate-400');

            const tabName = btn.dataset.tab;
            document.getElementById('tab-content-type').classList.toggle('hidden', tabName !== 'type');
            document.getElementById('tab-content-colors').classList.toggle('hidden', tabName !== 'colors');
            document.getElementById('tab-content-hierarchy').classList.toggle('hidden', tabName !== 'hierarchy');
        });
    });

    // Viewport Switcher Buttons
    const viewButtons = document.querySelectorAll('.view-btn');
    viewButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            viewButtons.forEach(b => {
                b.classList.remove('active', 'bg-slate-800', 'text-indigo-400', 'border', 'border-slate-700');
                b.classList.add('text-slate-400');
            });
            btn.classList.add('active', 'bg-slate-800', 'text-indigo-400', 'border', 'border-slate-700');
            btn.classList.remove('text-slate-400');

            const viewMode = btn.dataset.view;
            if (viewMode === 'mobile') {
                previewFrame.style.maxWidth = '375px';
                previewWidthLabel.textContent = '375px (Mobile)';
            } else if (viewMode === 'tablet') {
                previewFrame.style.maxWidth = '768px';
                previewWidthLabel.textContent = '768px (Tablette)';
            } else {
                previewFrame.style.maxWidth = '100%';
                previewWidthLabel.textContent = '100% (Desktop)';
            }
        });
    });

    // Menu burger de la preview (visible sous 768px de largeur de cadre)
    const pvBurger = document.getElementById('pv-burger');
    const pvMenu = document.getElementById('pv-menu');
    function setPreviewMenu(open) {
        pvMenu.classList.toggle('is-open', open);
        pvBurger.setAttribute('aria-expanded', String(open));
        pvBurger.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
        pvBurger.innerHTML = `<i class="fa-solid ${open ? 'fa-xmark' : 'fa-bars'}"></i>`;
    }
    pvBurger.addEventListener('click', () => setPreviewMenu(!pvMenu.classList.contains('is-open')));
    pvMenu.addEventListener('click', (e) => {
        if (e.target.closest('a')) { e.preventDefault(); setPreviewMenu(false); }
    });
    viewButtons.forEach(btn => btn.addEventListener('click', () => setPreviewMenu(false)));

    // Local Font Upload Handlers (FontFace API)
    headingFileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (event) => {
                const font = new FontFace('CustomHeadingFont', event.target.result);
                font.load().then((loadedFont) => {
                    document.fonts.add(loadedFont);
                    customHeadingFontName = 'CustomHeadingFont';
                    headingFileName.classList.remove('hidden');
                    generateSystem();
                });
            };
            reader.readAsArrayBuffer(file);
        }
    });

    bodyFileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (event) => {
                const font = new FontFace('CustomBodyFont', event.target.result);
                font.load().then((loadedFont) => {
                    document.fonts.add(loadedFont);
                    customBodyFontName = 'CustomBodyFont';
                    bodyFileName.classList.remove('hidden');
                    generateSystem();
                });
            };
            reader.readAsArrayBuffer(file);
        }
    });

    // Google Fonts search (js/font-picker.js)
    const WEIGHT_NAMES = {
        100: 'Thin', 200: 'ExtraLight', 300: 'Light', 400: 'Regular', 500: 'Medium',
        600: 'SemiBold', 700: 'Bold', 800: 'ExtraBold', 900: 'Black'
    };

    // Keep only the weights the font offers; keep the current one, else the closest.
    function setWeightOptions(select, font) {
        if (!font) return;
        const current = Number(select.value);
        const closest = font.weights.reduce((a, b) => Math.abs(b - current) < Math.abs(a - current) ? b : a);
        select.innerHTML = font.weights
            .map(w => `<option value="${w}"${w === closest ? ' selected' : ''}>${w} - ${WEIGHT_NAMES[w] || w}</option>`)
            .join('');
    }

    function setupFontPicker(prefix, valueInput, weightSelect, fileInput, fileNameLabel, clearCustomFont) {
        FontPicker.create({
            input: document.getElementById(`${prefix}-font-search`),
            list: document.getElementById(`${prefix}-font-results`),
            value: valueInput,
            onSelect: (font) => {
                // A Google font replaces a previously uploaded local font
                clearCustomFont();
                fileInput.value = '';
                fileNameLabel.classList.add('hidden');
                setWeightOptions(weightSelect, font);
                generateSystem();
            }
        });
        setWeightOptions(weightSelect, FontPicker.get(valueInput.value));
    }

    setupFontPicker('heading', headingFontSelect, headingWeightSelect, headingFileInput, headingFileName,
        () => { customHeadingFontName = null; });
    setupFontPicker('body', bodyFontSelect, bodyWeightSelect, bodyFileInput, bodyFileName,
        () => { customBodyFontName = null; });

    // Bidirectional Color Synchronization (Picker <-> Text Input)
    colors.forEach(c => {
        // Color picker input event
        colorPickers[c].addEventListener('input', (e) => {
            colorTexts[c].value = e.target.value.toUpperCase();
            generateSystem();
        });

        // Manual HEX Text input event
        colorTexts[c].addEventListener('input', (e) => {
            let val = e.target.value.trim();
            if (!val.startsWith('#')) val = '#' + val;
            if (/^#[0-9A-Fa-f]{6}$/.test(val)) {
                colorPickers[c].value = val;
                generateSystem();
            }
        });
    });

    // Preset Buttons Handler
    document.querySelectorAll('.preset-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const presetKey = btn.dataset.preset;
            const preset = PRESETS[presetKey];
            if (preset) {
                colors.forEach(c => {
                    colorPickers[c].value = preset[c];
                    colorTexts[c].value = preset[c].toUpperCase();
                });
                generateSystem();
            }
        });
    });

    // Fluid Clamp Calculation Formula Helper
    function calculateClamp(minPx, maxPx, minVw, maxVw, unit = 'vw') {
        const minRem = minPx / 16;
        const maxRem = maxPx / 16;
        const minVwRem = minVw / 16;
        const maxVwRem = maxVw / 16;

        const slope = (maxRem - minRem) / (maxVwRem - minVwRem);
        const yAxisIntersection = -minVwRem * slope + minRem;

        const slopeVal = (slope * 100).toFixed(4);
        const interVal = yAxisIntersection.toFixed(4);

        return `clamp(${minRem.toFixed(4)}rem, ${interVal}rem + ${slopeVal}${unit}, ${maxRem.toFixed(4)}rem)`;
    }

    // Core Engine: Calculates formulas, renders preview, updates list
    function generateSystem() {
        const headingFont = customHeadingFontName || headingFontSelect.value;
        const headingWeight = headingWeightSelect.value;
        const bodyFont = customBodyFontName || bodyFontSelect.value;
        const bodyWeight = bodyWeightSelect.value;

        const minVw = parseFloat(minViewportInput.value) || 375;
        const maxVw = parseFloat(maxViewportInput.value) || 1280;
        const minBase = parseFloat(minBaseSizeInput.value) || 16;
        const maxBase = parseFloat(maxBaseSizeInput.value) || 18;
        const minRatio = parseFloat(minScaleRatioSelect.value) || 1.2;
        const maxRatio = parseFloat(maxScaleRatioSelect.value) || 1.333;

        // Color HEX values
        const cPrimary = colorPickers.primary.value;
        const cSecondary = colorPickers.secondary.value;
        const cAccent = colorPickers.accent.value;
        const cText = colorPickers.text.value;
        const cBg = colorPickers.bg.value;

        // Typescale Steps Definitions
        const steps = [
            { label: 'Display H1', key: 'h1', step: 4, minPx: minBase * Math.pow(minRatio, 4), maxPx: maxBase * Math.pow(maxRatio, 4) },
            { label: 'Section H2', key: 'h2', step: 3, minPx: minBase * Math.pow(minRatio, 3), maxPx: maxBase * Math.pow(maxRatio, 3) },
            { label: 'Title H3',   key: 'h3', step: 2, minPx: minBase * Math.pow(minRatio, 2), maxPx: maxBase * Math.pow(maxRatio, 2) },
            { label: 'Sub H4',      key: 'h4', step: 1, minPx: minBase * Math.pow(minRatio, 1), maxPx: maxBase * Math.pow(maxRatio, 1) },
            { label: 'Body (p)',   key: 'body', step: 0, minPx: minBase, maxPx: maxBase },
            { label: 'Small',      key: 'small', step: -1, minPx: minBase * Math.pow(minRatio, -1), maxPx: maxBase * Math.pow(maxRatio, -1) }
        ];

        const exportClamps = {};
        const previewClamps = {};

        steps.forEach(s => {
            // Export Clamps use 'vw'
            exportClamps[s.key] = calculateClamp(s.minPx, s.maxPx, minVw, maxVw, 'vw');
            // Preview Clamps use 'cqi' so container query inline size works when scaling to 375px!
            previewClamps[s.key] = calculateClamp(s.minPx, s.maxPx, minVw, maxVw, 'cqi');
        });

        /* -----------------------------------------------------------------
           1. Inject Live Preview Styles using 'cqi' Container Units
        ----------------------------------------------------------------- */
        const injectedStyle = `
            .preview-root {
                --pv-bg: ${cBg};
                font-family: '${bodyFont}', system-ui, sans-serif;
                font-weight: ${bodyWeight};
                background-color: ${cBg};
                color: ${cText};
            }
            .preview-h1, .preview-h2, .preview-h3, .preview-h4 {
                font-family: '${headingFont}', system-ui, sans-serif;
                font-weight: ${headingWeight};
                color: ${cText};
            }
            .preview-hero {
                background-color: ${cBg};
            }
            .preview-badge {
                background-color: ${cPrimary}15;
                color: ${cPrimary};
            }
            .preview-btn-primary {
                background-color: ${cPrimary};
                color: #ffffff;
            }
            .preview-btn-secondary {
                border-color: ${cText}30;
                color: ${cText};
            }
            .preview-text-primary { color: ${cPrimary}; }
            .preview-border-primary { border-color: ${cPrimary}; }
            .preview-bg-primary { background-color: ${cPrimary}; }
            .preview-bg-secondary { background-color: ${cSecondary}; }
            .preview-bg-accent { background-color: ${cAccent}; }

            .preview-h1 { font-size: ${previewClamps.h1}; }
            .preview-h2 { font-size: ${previewClamps.h2}; }
            .preview-h3 { font-size: ${previewClamps.h3}; }
            .preview-h4 { font-size: ${previewClamps.h4}; }
            .preview-body { font-size: ${previewClamps.body}; }
            .preview-lead { font-size: ${previewClamps.h4}; opacity: 0.85; }
            .preview-small { font-size: ${previewClamps.small}; opacity: 0.75; }
        `;
        previewStylesTag.textContent = injectedStyle;

        /* -----------------------------------------------------------------
           2. Render Sidebar Hierarchy Cards (H1 -> Small)
        ----------------------------------------------------------------- */
        hierarchyCardsContainer.innerHTML = '';
        steps.forEach(s => {
            const minRem = (s.minPx / 16).toFixed(2);
            const maxRem = (s.maxPx / 16).toFixed(2);
            const clampFormula = exportClamps[s.key];

            const card = document.createElement('div');
            card.className = 'p-3 bg-slate-900 border border-slate-800 rounded-xl space-y-2';
            card.innerHTML = `
                <div class="flex items-center justify-between">
                    <span class="text-xs font-bold text-slate-200 uppercase tracking-wide">${s.label}</span>
                    <span class="text-[10px] font-mono text-slate-400">${s.minPx.toFixed(1)}px (${minRem}rem) → ${s.maxPx.toFixed(1)}px (${maxRem}rem)</span>
                </div>
                <div class="flex items-center justify-between gap-2 bg-slate-950 p-2 rounded-lg border border-slate-800/80">
                    <code class="text-[10px] font-mono text-emerald-400 overflow-x-auto whitespace-nowrap block flex-1">${clampFormula}</code>
                    <button class="copy-single-clamp-btn text-slate-400 hover:text-white text-xs p-1 rounded transition" title="Copier ce clamp">
                        <i class="fa-regular fa-copy"></i>
                    </button>
                </div>
            `;

            // Copy single clamp formula
            const copySingleBtn = card.querySelector('.copy-single-clamp-btn');
            copySingleBtn.addEventListener('click', () => {
                copyToClipboard(clampFormula);
                copySingleBtn.innerHTML = '<i class="fa-solid fa-check text-emerald-400"></i>';
                setTimeout(() => {
                    copySingleBtn.innerHTML = '<i class="fa-regular fa-copy"></i>';
                }, 1800);
            });

            hierarchyCardsContainer.appendChild(card);
        });

        /* -----------------------------------------------------------------
           3. Prepare Full Export CSS Tokens Code
        ----------------------------------------------------------------- */
        // Google Fonts import: chosen weights (+ bold for body text, used by <strong>)
        const fontImportUrl = FontPicker.importUrl([
            ...(customHeadingFontName ? [] : [{ name: headingFont, weights: [headingWeight] }]),
            ...(customBodyFontName ? [] : [{ name: bodyFont, weights: [bodyWeight, 700] }])
        ]);
        const localFontNote = (customHeadingFontName || customBodyFontName)
            ? '/* Police locale importée : ajoutez sa règle @font-face. */\n'
            : '';
        const fontImport = (fontImportUrl ? `@import url('${fontImportUrl}');\n` : '') + localFontNote;

        const fullCssOutput = `${fontImport ? fontImport + '\n' : ''}:root {
  /* Typography Families & Weights */
  --font-heading: '${headingFont}', system-ui, sans-serif;
  --font-weight-heading: ${headingWeight};
  --font-body: '${bodyFont}', system-ui, sans-serif;
  --font-weight-body: ${bodyWeight};

  /* Realtime 5 Colors System */
  --color-primary: ${cPrimary};
  --color-secondary: ${cSecondary};
  --color-accent: ${cAccent};
  --color-text: ${cText};
  --color-bg: ${cBg};

  /* Fluid Typescale Clamps (${minVw}px -> ${maxVw}px) */
  --font-size-small: ${exportClamps.small};
  --font-size-body: ${exportClamps.body};
  --font-size-h4: ${exportClamps.h4};
  --font-size-h3: ${exportClamps.h3};
  --font-size-h2: ${exportClamps.h2};
  --font-size-h1: ${exportClamps.h1};
}

/* Global Application Styles */
body {
  font-family: var(--font-body);
  font-weight: var(--font-weight-body);
  background-color: var(--color-bg);
  color: var(--color-text);
  font-size: var(--font-size-body);
}

h1, h2, h3, h4 {
  font-family: var(--font-heading);
  font-weight: var(--font-weight-heading);
}

h1 { font-size: var(--font-size-h1); }
h2 { font-size: var(--font-size-h2); }
h3 { font-size: var(--font-size-h3); }
h4 { font-size: var(--font-size-h4); }
small { font-size: var(--font-size-small); }`;

        modalCssTextarea.value = fullCssOutput;
    }

    // Clipboard Action Helper
    function copyToClipboard(text) {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        document.body.appendChild(textarea);
        textarea.select();
        try {
            document.execCommand('copy');
            showToast('Copié dans le presse-papier !');
        } catch (err) {
            showToast('Erreur de copie.');
        }
        document.body.removeChild(textarea);
    }

    function showToast(msg) {
        const toast = document.getElementById('toast');
        document.getElementById('toast-msg').textContent = msg;
        toast.classList.remove('translate-y-20', 'opacity-0');
        toast.classList.add('translate-y-0', 'opacity-100');
        setTimeout(() => {
            toast.classList.remove('translate-y-0', 'opacity-100');
            toast.classList.add('translate-y-20', 'opacity-0');
        }, 2200);
    }

    // Event Listeners for Live Updates
    const inputs = [
        headingFontSelect, headingWeightSelect, bodyFontSelect, bodyWeightSelect,
        minViewportInput, maxViewportInput, minBaseSizeInput, maxBaseSizeInput,
        minScaleRatioSelect, maxScaleRatioSelect
    ];
    inputs.forEach(input => {
        input.addEventListener('input', generateSystem);
        input.addEventListener('change', generateSystem);
    });

    // Modal Handlers
    document.getElementById('export-modal-btn').addEventListener('click', () => {
        modal.classList.remove('hidden');
    });
    document.getElementById('close-modal-btn').addEventListener('click', () => {
        modal.classList.add('hidden');
    });
    document.getElementById('copy-css-quick-btn').addEventListener('click', () => {
        copyToClipboard(modalCssTextarea.value);
    });
    document.getElementById('modal-copy-btn').addEventListener('click', () => {
        copyToClipboard(modalCssTextarea.value);
    });

    // Initial Generation Run
    generateSystem();
});
