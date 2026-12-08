# État réel et reste à faire
## Fait ET vérifié (tests automatiques + smoke HTTP)
Schéma PostGIS + migration · catalogue (recherche texte, filtres, tri en liste blanche, pagination, proximité) · créneaux (règles hebdo, exceptions, fuseau Casablanca) · demande de réservation idempotente · réponse partenaire (accepter/refuser/contre-proposer/terminer) · contre-proposition acceptée/refusée par le voyageur · concurrence de capacité · expiration · autorisation par objet (IDOR → 404) · inscription/connexion/déconnexion (Argon2id) · i18n FR/EN/AR/DE (mêmes clés, test) · en-têtes de sécurité.
## Fait mais NON vérifié
Rendu visuel et accessibilité réels (aucun test navigateur/lecteur d'écran/RTL visuel) · carte Google Maps (pas de clé) · installation PWA · mise en page mobile.
## Pas encore fait
- **Lot 2** : portail partenaire — création/édition d'offres, calendrier et exceptions, brouillon→soumission ; tableau de bord et indicateurs ; commissions/déclarations.
- **Lot 3** : console admin (validation partenaires/offres, utilisateurs, taxonomies), signalements/modération, journal d'audit consultable, MFA admin.
- Vérification e-mail, mot de passe oublié, e-mails de notification (les notifications sont enregistrées en base mais **aucune page ni envoi**), suppression/export de données, consentements.
- Itinéraires (tables et UI), avis après expérience, contenu voyageur, campagnes, gamification.
- Médias (upload, stockage S3, miniatures), géolocalisation « près de moi » (le filtre existe côté API/service, pas de bouton).
- Limiteur de débit partagé (actuel : mémoire d'une instance), tâche planifiée d'expiration (actuel : à la lecture), lint/CI/scan de dépendances, tests E2E navigateur, monitoring, sauvegardes.
- Annulation/litige/remboursement : règles à valider avant toute implémentation.
