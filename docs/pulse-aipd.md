# Pulse — description du traitement (pour AIPD / DPO)

Document de travail destiné au DPO. Il décrit le traitement « Pulse » (baromètre hebdomadaire anonyme du climat au travail, proposé par Byound). Il ne constitue pas l’analyse d’impact elle-même.

## 1. Responsables

- **Responsable de traitement (espace entreprise)** : l’organisation cliente, pour la consultation des **moyennes d’équipe**.
- **Sous-traitant / opérateur de la plateforme** : Byound, pour l’hébergement, l’envoi des e-mails, le calcul des agrégats et l’espace salarié.
- **Personne concernée** : le salarié utilisateur de Byound.

## 2. Finalités

1. Permettre au salarié de suivre **son** climat de travail (historique personnel).
2. Permettre à l’organisation de voir une **température d’équipe anonyme** afin d’agir collectivement (charge, reconnaissance, soutien).
3. Proposer, **sur initiative du salarié**, un accès à une aide (professionnel extérieur, ou demande d’échange nominative au manager).

Répondre est **facultatif**. Aucune question sur la santé, le sommeil, les traitements, la vie privée ou l’intention de démissionner.

## 3. Base juridique (à valider par le DPO)

- Intérêt légitime / mesures sociales collectives, sous réserve d’information-consultation du CSE le cas échéant.
- Le premier envoi n’a lieu qu’après confirmation entreprise (`cse_confirmed`).
- Consentement contextuel pour la note libre personnelle et pour l’échange nominatif au manager.

## 4. Données

| Jeu | Contenu | Identité |
| --- | --- | --- |
| `pulse_participation` | `user_id`, `org_id`, `week` | Qui a répondu, **sans notes** |
| `pulse_inbox` puis `pulse_responses` | notes 1–5, `org_id`, `team_id`, `week` | **Aucun `user_id`**, pas d’horodatage précis, pas d’IP |
| `pulse_private_history` | notes + note libre **chiffrées** (AES-256-GCM, clé serveur dérivée par `user_id`) | Visible seulement par `auth.uid() = user_id` |
| `pulse_settings` | activation super-admin, confirmation CSE | Organisation |
| `pulse_reminder_prefs` | opt-out rappels | Salarié |
| `pulse_card_seen` | carte entreprise déjà vue cette semaine | Admin |
| `pulse_email_log` | idempotence des envois | Destinataire du mail, pas les notes |
| `pulse_mail_tokens` | lien visage à usage unique jusqu’au vendredi 23h59 | Préremplit la question 1, n’écrit pas les notes |

## 5. Anonymisation technique

- Séparation stricte identité / réponses.
- Insertion des notes via RPC `submit_pulse` dans `pulse_inbox`, puis job horaire `flush_pulse_inbox` qui copie vers `pulse_responses` **dans un ordre aléatoire** (nouvelle UUID) pour limiter le recoupement temporel avec `pulse_participation`.
- Lecture entreprise **uniquement** via `get_pulse_aggregates` (rôle `authenticated` n’a pas `SELECT` sur `pulse_responses`).
- Seuil **k = 5**. Toute moyenne (globale, équipe, semaine, dimension) est masquée sinon (`suppressed: true`).
- Protection par **soustraction** : s’il ne reste qu’une équipe masquée alors que d’autres sont publiées, on masque aussi la plus petite équipe restante.
- Arrondi à 1 décimale. Pas de filtre croisé. Aucun texte libre remonté à l’entreprise.
- Historique salarié chiffré : même un accès `service_role` à la table ne donne pas le clair sans `PULSE_HISTORY_KEY`.

## 6. Destinataires

- Salarié : son historique déchiffré dans son espace.
- Admins entreprise : agrégats k-anonymes des **semaines closes** uniquement.
- Super-admin Byound : interrupteur d’activation. **Pas** d’écran de lecture des réponses individuelles.
- E-mails : « L’équipe Byound », sans nom de l’entreprise cliente dans les mails salariés. En production actuelle, les envois sont restreints aux organisations / adresses de test.

## 7. Conservation

- `pulse_responses` : 24 mois, puis suppression (job horaire).
- `pulse_private_history` : jusqu’à suppression par le salarié (« Supprimer mon historique ») ou fin de compte (`ON DELETE CASCADE`).
- `pulse_participation` : aligné sur la durée de vie du compte / de la semaine ; ne contient pas les notes.
- Jetons mail : expiration vendredi 23h59, usage unique.

## 8. Droits

- Accès et suppression de l’historique personnel dans l’UI.
- Opposition aux rappels (lien dans l’e-mail, réglage dans Pulse).
- Contact : contact@byound.fr.
- La demande d’échange au manager est **nominative** et distincte du baromètre anonyme.

## 9. Transferts / sous-traitants techniques

- Hébergement applicatif et base (Supabase / Vercel selon l’infra Byound).
- E-mail transactionnel (Resend).

## 10. Risques résiduels à traiter dans l’AIPD

1. Le rôle `service_role` **contourne le RLS**. Un opérateur avec cette clé peut lire `pulse_responses` (anonymes) et `pulse_participation` (identités) **séparément**. Le mélangeur horaire réduit, mais ne supprime pas, une corrélation si le lot est petit ou immédiat.
2. `team_id` est un hash du libellé de département : une équipe de 5 personnes très identifiables reste un risque de ré-identification contextuelle malgré k = 5.
3. L’historique chiffré dépend de `PULSE_HISTORY_KEY` côté serveur : compromission de la clé + dump = historique lisible.
4. Les liens e-mail « visage » portent un jeton lié à l’utilisateur : ils préremplissent la question 1 mais **n’écrivent pas** les notes dans `pulse_responses` avant le submit complet (choix d’anonymat).
5. Participation visible (`n / effectif`) peut, dans une toute petite organisation, informer sur qui n’a pas répondu, sans révéler les notes.

## 11. Mesures prévues

- Pas de policy SELECT entreprise/super sur les notes.
- Fenêtre lundi–vendredi, résultats RH sur semaines **closes**.
- Confirmation CSE avant tout e-mail / carte salarié.
- Tests automatisés (k-anonymat, soustraction, colonnes, CSE, cartes, intent RLS).
- Journal d’envoi idempotent, cron protégé par `CRON_SECRET`.
- Aucun secret dans le dépôt.
