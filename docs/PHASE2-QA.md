# Phase 2 — Raffinement visuel et contrôle qualité (état vérifié)

Outils de contrôle (hors projet, dans /tmp, aucune dépendance ajoutée à DORA) : Chromium 158 sans interface (puppeteer-core), axe-core, scripts de mesure maison.

## Vérifié automatiquement sur le dernier code
| Contrôle | Périmètre | Résultat |
|---|---|---|
| Mise en page | 16 variantes de routes (15 routes + liste d'exploration) × fr/ar × 5 tailles (360, 390, 820, 1024, 1440) + en/de × 360 et 1440 = 224 rendus | 0 débordement horizontal (comparé à la largeur demandée), 0 erreur console, 0 image cassée, 200 partout |
| Accessibilité automatique (axe-core, WCAG 2.0/2.1/2.2 A+AA + bonnes pratiques) | toutes routes × fr/ar × desktop + mobile (visiteur, voyageur, partenaire, admin) | 0 violation |
| Contraste réel | 121 mesures, 37 types de texte (hero, en-têtes, cartes de destination, badges, logo, footer…) contre le fond réellement rendu (dégradés et illustrations inclus) | 0 sous 4,5:1 (3:1 grand texte) |
| Clavier | explorer desktop (30 tabulations) et mobile fr/ar | 0 élément focalisé sans indicateur visible ; ordre logique ; lien d'évitement → `#main` ; bouton de filtres : Entrée et Espace |
| PWA | manifeste, 4 icônes (tailles déclarées = tailles réelles), service worker `dora-v2` activé, cache, serveur coupé → page hors ligne DORA | OK |
| typecheck / tests / build | 41 tests (PostgreSQL réel + mode mémoire), build de production | OK, build sans avertissement |
| Parcours bout en bout | voyageur → demande → idempotence → CSRF → partenaire accepte → double acceptation 409 | OK (serveur neuf ; un serveur saturé de tests renvoie 429 : limiteur de débit) |

## Limites de cette vérification
Chromium uniquement (pas Safari/iOS/Firefox, pas d'appareil réel). Pas de lecteur d'écran : axe n'automatise qu'une partie des critères WCAG. Polices Playfair Display / Amiri absentes de l'environnement de test (repli serif) : le rendu exact des titres et de l'arabe n'est pas vérifié. Google Maps non testé (pas de clé). Installation PWA non testée sur appareil.
