# Fluid — Typescale & Color Scheme

Outil web pour tester rapidement la typographie et les couleurs d'un site ou d'une application, puis exporter des tokens CSS prêts à l'emploi.

Pensé pour les graphistes, webdesigners et intégrateurs qui veulent une échelle typographique **fluide** (`clamp()`) sans faire les calculs à la main.

## Fonctionnalités

- **Polices** : recherche dans le catalogue Google Fonts (~1 900 familles), choix de la graisse, ou import d'une police locale (`.ttf`, `.otf`, `.woff`, `.woff2`) pour les titres et le texte courant.
- **Échelle fluide** : viewport min/max, taille de base min/max, ratio d'échelle mobile et desktop. Calcul automatique des tailles H1 → Small.
- **Clamps** : chaque niveau affiche sa formule `clamp()` en `rem` + `vw`, copiable en un clic.
- **Couleurs** : 5 couleurs système (primary, secondary, accent, text, background) avec pastille + champ HEX synchronisés, et 5 presets.
- **Preview live** : maquette de site rendue en Desktop, Tablette (768px) ou Mobile (375px). La preview utilise les container queries (`cqi`) pour simuler la largeur réelle.
- **Export** : `@import` Google Fonts avec seulement les graisses utilisées, variables `:root` et règles de base, copiables en un clic.

## Utilisation

Démo en ligne : https://mrgggabriel.github.io/fluid/

En local : aucune installation, aucun build. Ouvre `index.html` dans un navigateur.

```bash
git clone https://github.com/MrGGGabriel/fluid.git
cd fluid
open index.html       # macOS
```

Une connexion internet est nécessaire pour Tailwind CSS (CDN), Font Awesome et Google Fonts.

## Exemple d'export

```css
:root {
  --font-heading: 'Plus Jakarta Sans', system-ui, sans-serif;
  --font-body: 'Inter', system-ui, sans-serif;

  --font-size-body: clamp(1.0000rem, 0.9482rem + 0.2210vw, 1.1250rem);
  --font-size-h1: clamp(2.0736rem, 1.4610rem + 2.6137vw, 3.5520rem);
}

h1 { font-size: var(--font-size-h1); }
```

## Structure

```
index.html             Interface et maquette de preview
css/fluid_v1.css       Scrollbars
js/fluid_v1.js         Calculs clamp(), couleurs, preview, export
js/font-picker.js      Recherche et chargement à la volée des Google Fonts
js/google-fonts.js     Catalogue Google Fonts (famille, catégorie, graisses)
js/tailwind.config.js  Configuration Tailwind (CDN)
```

## Feuille de route

- [ ] Testeur de contraste (WCAG AA/AAA)
- [ ] Générateur de palettes

## Licence

Distribué sous licence MIT. Voir [LICENSE](LICENSE).
