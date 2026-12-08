# Refonte du frontend « Premium Maroc » — état réel

## Fait et vérifié
- Design system (`src/app/globals.css`) : palette teal/or/sable imposée, titres serif + corps sans-serif, boutons or, cartes arrondies, vagues, polices de repli si pas de réseau.
- Layout partagé : en-tête, navigation (desktop + barre basse mobile), footer. Logo et illustrations vectorielles (`Logo.tsx`, `Scenery.tsx`).
- Pages : accueil, explorer (filtres, grille/liste, tri, pagination), fiche expérience (réservation), destinations (liste + détail), carte complète, assistant (état « bientôt »), connexion/inscription, réservations (onglets par statut), détail réservation (confirmation d'envoi), favoris, profil, espace partenaire, admin (lecture seule).
- 4 langues : mêmes clés partout (test), chaque `t('…')` du code existe (test), RTL arabe en HTML.
- Services en lecture seule ajoutés (`src/server/overview.ts`) : aucun changement de schéma, de migration, d'authentification ni de contrat d'API existant.
- Vérifié : typecheck, 41 tests (PostgreSQL réel + mode mémoire), build, rendu HTTP de toutes les routes × 4 langues × 3 rôles, parcours voyageur → partenaire dans les deux modes (sans base et PostgreSQL).

## Vérification
Voir `docs/PHASE2-QA.md` (rendu réel mesuré, accessibilité, contraste, clavier, PWA) et `docs/ASSETS-NEEDED.md` (logo officiel et photos à fournir).

## Volontairement absent (le backend n'existe pas — rien n'est simulé)
Notes et avis, disponibilité par date dans les filtres, galerie photo, restaurants/hébergements/infos pratiques d'une destination, modification du profil et photo, notifications (stockées, sans page), assistant IA, création/édition d'offres, calendrier de disponibilités, statistiques d'évolution et revenus, actions d'administration (validation, modération).
Photos : aucune image n'est fournie ; les illustrations vectorielles les remplacent. `Media` accepte une `photo` pour les superposer (droits à confirmer).

## Écarts avec la demande
- Tailwind CSS : le projet n'utilise pas Tailwind (CSS maison). Je ne l'ai pas ajouté (« pas de dépendance inutile »).
- Le logo est une reconstruction vectorielle d'après la maquette : remplacer par le fichier officiel (docs/ASSETS-NEEDED.md).
