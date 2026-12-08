# Décisions et hypothèses (à valider)
| # | Décision / hypothèse | Pourquoi / impact |
|---|---|---|
| D1 | Next.js full-stack (pas de NestJS séparé) | Un seul déploiement pour le MVP ; la couche `src/server` reste extractible. |
| D2 | SQL brut + `pg` (pas d'ORM) | PostGIS, verrous advisory et requêtes de capacité maîtrisés. |
| D3 | Sessions opaques en base (hash SHA-256), cookie HttpOnly/SameSite=Lax + contrôle `Origin` | Révocables ; pas de JWT. |
| D4 | Seul `confirmed` consomme de la capacité ; vérifié sous verrou advisory à l'acceptation | Évite le surbooking sans bloquer les demandes. |
| D5 | **H3** Expiration d'une demande sans réponse : 48 h (`BOOKING_EXPIRY_HOURS`) | À valider (arbitrage 10). |
| D6 | **H4** Préavis minimum de réservation : 12 h | À valider. |
| D7 | Prix en centimes, MAD, affiché tel quel (HT/TTC non tranché) | Arbitrage 9. |
| D8 | Annulation voyageur permise avant exécution ; **aucune conséquence financière codée** | Règles contractuelles non approuvées (arbitrage 6/10). |
| D9 | État `expired` ajouté aux états recommandés | Nécessaire pour les demandes sans réponse. |
| D10 | Pas de photos : vignettes dégradées par catégorie | Aucune image sans droits confirmés. |
| D11 | Traductions AR/DE rédigées par l'IA | **À faire relire** avant usage public. |
| D12 | Palette « Premium Maroc » : teal profond #073F3B / #0B514A, or champagne #E9B875, sable #F3D9B7, ivoire #FFF7EB, fond #FAF5ED, texte #183C38. Texte sur fond sombre : ivoire ou or ; texte sur fond or : teal profond. Contraste vérifié (voir docs/PHASE2-QA.md). | Remplace l'ancienne palette bleu/turquoise/orange (phase 1). |
| D13 | Service worker : cache statique seulement, jamais d'API ni de HTML | Évite toute fuite entre comptes ; hors-ligne = page générique. |
