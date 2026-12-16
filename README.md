# Fluid — Typescale & Color Scheme

Outil web pour tester rapidement la typographie et les couleurs d'un site ou d'une application, puis exporter des tokens CSS prêts à l'emploi.

Pensé pour les graphistes, webdesigners et intégrateurs qui veulent une échelle typographique **fluide** (`clamp()`) sans faire les calculs à la main.

## Fonctionnalités

- **Polices** : pour les titres et le texte courant, au choix :
  - **Google Fonts** (~1 950 familles) ou **Fontshare** (100 familles, gratuites en usage commercial) ;
  - filtres par catégorie (Sans, Serif, Slab, Display, Script, Mono) puis par sous-classe (géométrique, grotesque, néo-grotesque, humaniste, garalde, didone, gothique/blackletter…) ;
  - recherche dès 3 lettres, avec aperçu de chaque police dans sa propre fonte ;
  - ou import d'une police locale (`.ttf`, `.otf`, `.woff`, `.woff2`).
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
index.html               Interface et maquette de preview
css/fluid_v1.css         Scrollbars et responsive de la preview (container queries)
js/fluid_v1.js           Calculs clamp(), couleurs, preview, export
js/font-picker.js        Sélecteur de polices Google / Fontshare / local
js/google-fonts.js       Catalogue Google Fonts (généré)
js/fontshare-fonts.js    Catalogue Fontshare (généré)
js/tailwind.config.js    Configuration Tailwind (CDN)
tools/build_catalogs.py  Régénère les deux catalogues
```

## Classement des polices

- **Google Fonts** : sous-classes issues des [tags officiels de Google](https://github.com/google/fonts/tree/main/tags/all) (ceux qui alimentent les filtres de fonts.google.com), retenus à partir d'un score de 50/100. ~87 % du catalogue est classé.
- **Fontshare** : l'API ne fournit qu'une catégorie générale ; les sous-classes sont attribuées à la main dans `tools/build_catalogs.py`.

Pour mettre les catalogues à jour :

```bash
curl -sL https://raw.githubusercontent.com/google/fonts/main/tags/all/families.csv -o families.csv
curl -s "https://api.fontshare.com/v2/fonts?limit=200" -o fontshare.json
python3 tools/build_catalogs.py families.csv fontshare.json
```

## Feuille de route

- [ ] Testeur de contraste (WCAG AA/AAA)
- [ ] Générateur de palettes

## Licence

Distribué sous licence MIT. Voir [LICENSE](LICENSE).
