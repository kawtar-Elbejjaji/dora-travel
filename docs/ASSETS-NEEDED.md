# Assets manquants (à fournir — rien n'a été inventé ni téléchargé)

## 1. Logo officiel DORA — BLOQUANT pour la marque
Aucun fichier de logo n'existe dans le projet (seulement deux maquettes PNG où il apparaît sur fond teal).
Le logo actuel (`src/components/Logo.tsx`, `public/icon.svg`, icônes PWA) est une **reconstruction vectorielle** d'après la maquette : « D » en itinéraire pointillé, 3 repères (point, grand point, épingle), mot « DORA » en sans-serif doré, « your travelmate » en ivoire.
À fournir :
- logo complet en **SVG** (fond transparent), variantes : or sur teal, teal sur ivoire, monochrome ;
- **repère seul** (le « D ») en SVG pour favicon et icônes d'application ;
- police exacte du mot « DORA » (ou tracés vectoriels) et règles de zone de protection / taille minimale.
Alternative (nécessite ton accord) : recadrer le logo de la maquette — déconseillé : raster basse résolution, fond incrusté, maquette générée.

## 2. Photographies (licenciées, avec droits écrits)
Les illustrations vectorielles originales (`src/components/Scenery.tsx`) tiennent lieu de photos. Pour des photos réelles :
| Usage | Prise de vue | Format |
|---|---|---|
| Hero d'accueil | Front de mer fortifié au coucher du soleil (Souss-Massa) | paysage 16:9, ≥ 1920 px |
| Destinations | Agadir (baie / kasbah), Taghazout (village de surf), Tafraout (rochers de granit rose) | 4:3, ≥ 1200 px |
| 6 catégories | Surf, nature/randonnée, culture/artisanat, gastronomie, bien-être, aventure | 16:10, ≥ 1200 px |
| Chaque expérience | Fournies par le partenaire, droits confirmés (`media_assets.rights_confirmed`) | 16:10, plusieurs |
Pour chaque image : auteur, licence/contrat, texte alternatif FR/EN/AR/DE, autorisation des personnes visibles.
**Branchement** : le composant `Media` accepte une prop `photo` ; les photos par expérience nécessitent de lire `media_assets` dans le catalogue (lecture seule, aucun changement de schéma) — **à approuver**.

## 3. Polices
Playfair Display, Poppins, Amiri sont chargées via Google Fonts (`<link>` dans `layout.tsx`), avec repli système. Décision à prendre : les auto-héberger (licences SIL OFL, pas de requête vers Google à chaque visite — pertinent pour la Loi 09-08). Non fait.

## 4. Autres
- Relecture des traductions arabe et allemande par des locuteurs natifs.
- Clé Google Maps (sans clé, la carte schématique sert de repli).
