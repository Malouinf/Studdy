# Où est mon pote — Dossier de conception

Proposition du 26 septembre 2026. Périmètre : un lycée français. Ce document décrit l’architecture cible, distincte du prototype local maintenant présent dans le dépôt. Le README précise les fonctionnalités implémentées et les services non connectés ; ce dossier ne constitue pas une certification RGPD. Les chiffres de rétention, quotas et seuils ci-dessous sont des choix de conception à valider avec le lycée.

## 1. Architecture technique

### Stack retenue

- **Mobile : React Native + TypeScript + Expo avec development builds.** Un code partagé pour les fiches, comptes et messages ; géolocalisation standard du téléphone pour la V3. Les éventuels modules Kotlin/Swift de positionnement intérieur précis sont reportés à une évolution ultérieure. Les development builds acceptent les dépendances natives nécessaires ([Expo](https://docs.expo.dev/develop/development-builds/introduction/)).
- **API : Node.js LTS + NestJS, REST et passerelle WebSocket.** Monolithe modulaire, déployé en conteneur : Identité, Amis, Fiches, Modération ; Messages en V2 ; Localisation en V3. Un seul moteur d’autorisation pour les lectures, écritures et événements évite les divergences entre REST et temps réel.
- **Identité : Keycloak, OIDC Authorization Code + PKCE**, fédéré à l’ENT par OIDC ou SAML. Pas de mots de passe applicatifs en base métier. Si le lycée ne fournit pas de fédération : activation à usage unique sur une liste d’élèves validée par l’établissement, puis compte local Keycloak. Une adresse avec le bon domaine ne suffit pas à vérifier une scolarisation active. MFA obligatoire pour les modérateurs.
- **Base métier : PostgreSQL + PostGIS**, migrations SQL versionnées. Recherche plein texte PostgreSQL, sans moteur externe pour un seul lycée. Transactions pour droits, likes et signalements.
- **Fichiers : stockage S3 compatible privé**, en région UE, téléchargement via l’API après vérification des droits. Objets opaques, jamais de bucket public. Traitement asynchrone par un worker : vérification MIME réelle, taille, antivirus, suppression EXIF et génération d’aperçus.
- **Redis en V2** pour limites de débit et coordination WebSocket ; **instance distincte sans persistance en V3** pour les positions à expiration courte. Aucune sauvegarde, AOF, RDB ou journal de commandes contenant les coordonnées sur cette instance.
- **Back-office : React + TypeScript**, réservé aux personnels habilités. Validation de comptes, file de modération, recours et suspension. Il existe dès V1.
- **Hébergement UE**, secrets dans un gestionnaire dédié, TLS, chiffrement des volumes, sauvegardes métier chiffrées et restauration testée. Journaux techniques sans corps de messages, fichiers ou coordonnées. Notifications APNs/FCM génériques en V2, sans texte de message sur écran verrouillé par défaut.

Ces choix privilégient des règles d’accès centralisées et une exploitation simple. Ni microservices ni moteur de recherche séparé ne sont nécessaires au démarrage. Le choix définitif des versions et prestataires sera figé lors de l’implémentation ; disponibilité de l’ENT, contrats et résidence effective des données restent à confirmer.

### Schéma des services

```mermaid
flowchart TD
  M[Application React Native] -->|OIDC + PKCE| I[Keycloak / ENT]
  M -->|HTTPS + jeton| A[API NestJS et autorisations]
  B[Back-office de modération] -->|HTTPS + MFA| A
  A -->|données métier| P[(PostgreSQL + PostGIS)]
  A -->|upload en quarantaine / lecture contrôlée| S[(S3 privé)]
  W[Worker fichiers et modération] --> S
  W --> P
  M <-->|WebSocket authentifié V2/V3| G[Passerelle : mêmes autorisations]
  G --> P
  G <--> R[(Redis : coordination V2)]
  G <--> L[(Redis éphémère : positions V3)]
  A -->|révocations et invalidations| G
  W -->|notifications génériques V2| N[APNs / FCM]
```

### Contrats d’accès, dès V1

Toute requête exige une session valide, un compte actif et une appartenance vérifiée, non expirée, au lycée. Le serveur déduit l’identité et l’établissement ; il ne fait pas confiance aux identifiants envoyés par le client. Les UUID ne remplacent jamais une autorisation.

Une fiche est lisible si elle est publiée, non masquée et si le lecteur est son auteur, ou un membre autorisé du même lycée avec visibilité publique, ou un ami accepté avec visibilité amis. Le blocage dans l’un ou l’autre sens interdit les interactions et retire la visibilité sociale. Les modérateurs disposent d’un accès distinct, limité aux dossiers traités et audité. « Public » signifie exclusivement **comptes vérifiés du lycée**, jamais Internet.

Le moteur applique ces règles aux listes, résultats de recherche, compteurs, aperçus, fichiers, likes, classement et conversations liées. Un objet S3 privé est servi par un proxy autorisé à chaque requête, sans cache partagé. Un retrait d’amitié coupe les nouvelles lectures et les flux actifs ; aucun système ne peut effacer une capture ou un fichier déjà reçu.

Amis : une demande A → B acceptée par B crée une relation mutuelle unique ; deux demandes croisées ne sont pas nécessaires. Refus, retrait et blocage sont possibles sans notifier le motif. Les sollicitations sont limitées et un refus impose un délai avant une nouvelle demande.

Publication : brouillon → fichier en quarantaine → vérification → publié. Tags obligatoires, consentement aux règles de contenu, visibilité publique explicite dans l’aperçu final ; case « Amis seulement » disponible avant publication. Texte rendu avec échappement/sanitation, images et PDF jamais exécutés. Les likes sont uniques et les auto-likes interdits. Le classement par matière additionne les likes de fiches actuellement publiques et publiées ; les auteurs bloqués sont filtrés pour le lecteur. Passage en privé ou masquage : retrait immédiat des contributions correspondantes au score.

Modération : signalement depuis fiche/profil puis message/carte ; auteur du signalement confidentiel. Proposition : 3 signalements actifs de comptes vérifiés distincts masquent une fiche jusqu’à revue humaine, transactionnellement. Pas de suppression automatique, recours possible et contrôle des campagnes de faux signalements. Les mots-clés sont une aide au tri ; ils ne prouvent pas une infraction et ne détectent pas les corrigés dans tous les PDF/images. Une règle explicite interdit les corrigés d’évaluations en cours. Une personne et un délai de traitement doivent être désignés avant lancement.

### V2 : messages

Messages directs entre amis acceptés ; invitations de groupe acceptées explicitement. Groupes de classe à adhésion contrôlée, groupes de matière sur invitation. Être dans un groupe n’accorde jamais l’accès à une fiche privée. « Discuter de cette fiche » ouvre une conversation dédiée : droits sur la fiche recontrôlés à chaque accès, message et diffusion ; si la fiche est masquée, supprimée ou devient inaccessible, la conversation est suspendue pour le lecteur concerné.

Messages persistés avant acquittement ; identifiant client unique pour éviter les doublons ; pagination et reprise sur curseur après reconnexion. Les membres sortis ne reçoivent plus de nouveaux messages. Un blocage interdit les DM et invitations ; dans un groupe partagé, les contenus entre les deux comptes sont masqués dans les deux sens et le départ du groupe reste accessible. Le filtrage lexical côté serveur est versionné et complété par le signalement. Chiffrement transport et au repos ; **pas de promesse de chiffrement de bout en bout**, incompatible avec le filtrage serveur proposé sans autre conception.

### V3 : positions et confidentialité

**Choix retenu : géolocalisation classique du téléphone pour la première version de la carte.** Utiliser la position fournie par le système sur Android et iOS, sans intégration Aruba, RTT, BLE dédié, calibration RSSI ou fusion inertielle développée sur mesure. Le positionnement intérieur précis viendra ensuite ; il ne bloque pas la V3.

Le contrat de position reste indépendant de la technologie : latitude, longitude, précision estimée en mètres et date de mesure, avec `source=system`. Une future source indoor pourra compléter ce contrat sans modifier les règles de partage.

La carte conserve un plan simplifié géoréférencé du lycée, avec zones nommées. Afficher l’incertitude autour de la position ; ne pas attribuer automatiquement une salle ou un étage à partir de la géolocalisation standard. Les champs d’étage et de coordonnées locales restent absents dans cette première version. Si la mesure ne permet pas de confirmer la présence dans le périmètre, suspendre le partage et afficher « Position trop imprécise pour être partagée ». Le clustering porte uniquement sur les positions autorisées : les personnes invisibles ne contribuent ni aux groupes ni aux compteurs.

**Chaîne d’émission proposée :**

1. Acquisition et partage sont distincts. Acquisition désactivée et visibilité privée à la création du compte. Permission OS ≠ consentement au partage. Aucun code, permission ou SDK de localisation actif en V1.
2. Le téléphone évalue le géofencing avant toute émission. Hors périmètre, position trop ancienne ou incertitude débordant de la limite : aucun envoi de coordonnées, aucune file de rattrapage. Un événement de retrait sans coordonnées peut supprimer la présence précédente.
3. Même dans le lycée, mode privé/Ghost ou consentement retiré : aucune coordonnée envoyée. Cette minimisation est plus protectrice que stocker les positions pour ensuite les filtrer.
4. Le serveur ne croit jamais `geofence_status` envoyé par le client : il vérifie aussi le polygone PostGIS, l’incertitude et la fraîcheur. Il rejette un point hors périmètre sans le persister ni le journaliser et efface l’état antérieur. Une app modifiée peut envoyer un point illicite au réseau : l’absence de transmission est garantie par le client officiel, pas par le seul serveur.
5. Une position autorisée remplace la précédente dans Redis, TTL proposé de 60 s. Le téléphone émet au maximum toutes les 5 s quand cela est utile ; valeurs à ajuster par mesure batterie. Lecteurs vérifient aussi l’expiration, et retirent les avatars périmés même en cas de perte réseau.
6. À chaque diffusion : session et lycée valides, consentement, visibilité, Ghost, délai de réapparition, blocage, amitié, expiration et génération des droits. Aucun canal public brut contenant toutes les positions. Quotas de lecture, abonnement et débit ; pas d’export de positions.
7. Toute révocation incrémente `policy_version`, invalide les caches, retire les événements en attente et envoie un retrait aux clients concernés. Réautoriser juste avant l’envoi, pas uniquement à l’abonnement. Si le moteur d’autorisation est indisponible, couper la diffusion.

**Machine d’état Ghost :** activation immédiate, suppression de la présence et annulation de toute réapparition prévue. Désactivation : `ghost_mode=false`, `reveal_after=heure_serveur+30 secondes`, aucune visibilité avant cette date. Retour à Ghost pendant le délai : annulation. À échéance, recontrôler tous les droits et exiger une nouvelle position ; ne jamais republier l’ancienne. Le bandeau « Ta position est visible par tout le lycée » reste affiché lorsque le réglage de base est public ; si Ghost est actif, ajouter explicitement « Ghost actif : tu es actuellement invisible ».

Le délai demandé ne résout pas à lui seul l’observation abusive : un utilisateur invisible peut encore regarder les autres si le produit le permet. **Proposition additionnelle à valider :** aucune lecture des positions d’autrui en privé/Ghost ou pendant les 30 s. Elle modifie le comportement produit et n’est donc pas une exigence implicite. Même avec cette réciprocité, les captures et l’observation humaine ne peuvent être éliminées.

L’activation H24 est une préférence, pas une garantie d’échantillonnage continu : suspension OS, économie d’énergie et permissions arrière-plan peuvent interrompre les mesures. Préférer une veille géofencée et une acquisition standard adaptée au besoin au lycée. Aucune permission arrière-plan avant V3 et avant explication de sa finalité.

### Données de mineurs et exploitation

Identifier le responsable de traitement, les sous-traitants et le DPO avant ouverture. Définir les bases légales séparément pour compte scolaire, publication, messages et localisation. Pour un service en ligne fondé sur le consentement, le seuil français est 15 ans ; en dessous, prévoir le consentement conjoint du mineur et du titulaire de l’autorité parentale. Ne pas extrapoler cette règle à tous les traitements scolaires ([CNIL](https://www.cnil.fr/fr/recommandation-4-rechercher-le-consentement-dun-parent-pour-les-mineurs-de-moins-de-15-ans)). Minimiser la preuve d’âge : tranche attestée plutôt que copie de pièce d’identité.

Localisation de mineurs : analyse d’impact avec le DPO avant V3, et validation du mode public lycée compte tenu du risque. Consentements granulaires, révocables ; aucune pénalisation scolaire en cas de refus. Information accessible aux élèves et parents, procédure d’accès/export/suppression et gestion des incidents. Héberger en UE ne suffit pas : examiner aussi contrats, accès support, SDK, transferts et sauvegardes. [Recommandations CNIL sur la géolocalisation](https://www.cnil.fr/fr/geolocalisation-applications-mobiles-quelles-regles).

Proposition de rétention à valider : positions 60 s maximum ; quarantaine abandonnée 24 h ; messages 90 jours glissants ; journaux techniques 14 jours ; dossiers de modération 90 jours après clôture, prolongation seulement documentée ; fiches jusqu’à retrait ou fin de compte ; sauvegardes métier 30 jours. Une restauration rejoue les suppressions. Pas de positions dans les backups, analytics, traces, rapports de crash ou notifications. Révocation d’inscription à la sortie du lycée, avec campagne de renouvellement annuelle.

## 2. Schéma de données complet — modèle logique

Notation : `PK` clé primaire, `FK` clé étrangère, `UQ` unique, `?` nullable. Identifiants en UUID, dates en `timestamptz` UTC, texte en `text`, compteurs en entier, drapeaux en booléen. Les champs sont obligatoires sauf `?`. Ceci est un schéma de conception, pas une migration exécutée. Les secrets et sessions d’authentification restent dans Keycloak.

### Identité, établissement et droits — V1

```text
schools(id PK, name, timezone, academic_year, created_at)
users(id PK, oidc_issuer, oidc_subject, display_name, avatar_asset_id? FK assets,
      status[active/suspended/deletion_pending], created_at, updated_at,
      UQ(oidc_issuer, oidc_subject))
school_memberships(id PK, school_id FK schools, user_id FK users,
      role[student/moderator/admin], status[pending/verified/revoked],
      verification_method[oidc/saml/invitation], verified_at?, expires_at?,
      age_band[under15/15plus/unknown], age_attested_at?, created_at,
      UQ(school_id,user_id))
enrollment_invitations(id PK, school_id FK schools, token_hash UQ,
      recipient_hash, expires_at, consumed_by? FK users, consumed_at?,
      issued_by FK users, created_at)
levels(code PK [seconde/premiere/terminale], label)
classes(id PK, school_id FK schools, level_code FK levels,
      label, academic_year, UQ(school_id,academic_year,label))
class_memberships(class_id FK classes, user_id FK users, joined_at, left_at?,
      PK(class_id,user_id))
consent_events(id PK, user_id FK users, purpose[location/friends_location/public_location],
      action[grant/revoke], notice_version, actor[student/guardian],
      guardian_verification_ref?, recorded_at)
friendships(school_id FK schools, user_low FK users, user_high FK users,
      requested_by FK users, status[pending/accepted/declined/removed],
      requested_at, accepted_at?, ended_at?, next_request_after?,
      PK(school_id,user_low,user_high))
blocks(blocker_id FK users, blocked_id FK users, created_at,
      PK(blocker_id,blocked_id))
user_policy_versions(user_id PK FK users, version bigint, updated_at)
```

Contraintes : `user_low < user_high`, demandeur dans la paire, pas d’auto-blocage ; les deux membres d’une amitié sont vérifiés dans le même lycée. Rôle et scolarisation sont attribués par un processus serveur, jamais par le profil éditable. Les traces de consentement restent séparées des réglages courants ; un consentement parental n’est pas une chaîne libre remplie par l’élève.

### Fiches, fichiers et contribution — V1

```text
subjects(id PK, school_id FK schools, name, UQ(school_id,name))
chapters(id PK, subject_id FK subjects, level_code FK levels, name,
      UQ(subject_id,level_code,name), UQ(id,subject_id,level_code))
assets(id PK, school_id FK schools, owner_id FK users, object_key UQ,
      purpose[sheet/avatar/message], detected_mime, size_bytes, sha256,
      scan_state[pending/clean/rejected], created_at, expires_at?)
sheets(id PK, school_id FK schools, author_id FK users, title,
      subject_id FK subjects, chapter_id, level_code,
      format[text/pdf/photo], body_text?, visibility[public/friends] DEFAULT public,
      state[draft/scanning/published/hidden/deleted], created_at, updated_at,
      published_at?, deleted_at?, search_vector tsvector,
      FK(chapter_id,subject_id,level_code) -> chapters(id,subject_id,level_code))
sheet_assets(sheet_id FK sheets, asset_id FK assets, ordinal,
      PK(sheet_id,asset_id), UQ(sheet_id,ordinal))
sheet_likes(sheet_id FK sheets, user_id FK users, created_at,
      PK(sheet_id,user_id))
sheet_bookmarks(sheet_id FK sheets, user_id FK users, created_at,
      PK(sheet_id,user_id))
```

`body_text` requis pour une fiche texte ; au moins un fichier propre pour PDF/photo avant publication. Vérifier la présence des tags même pour les imports. Les objets et sujets appartiennent au même établissement que la fiche. Pas de `fichier_url` public : une clé privée suffit. `likes_count` et classement sont des vues calculées, sans compteur modifiable par le client. Le compteur d’une fiche peut être matérialisé plus tard, mais doit être mis à jour dans la transaction du like et réconcilié.

### Modération, administration et maintenance — V1

```text
reports(id PK, school_id FK schools, reporter_id FK users,
      target_user_id? FK users, target_sheet_id? FK sheets,
      target_message_id? FK messages, target_conversation_id? FK conversations,
      surface[profile/sheet/message/map/group], reason_code, details?,
      status[open/reviewing/upheld/dismissed], created_at, closed_at?,
      assigned_to? FK users)
moderation_actions(id PK, report_id? FK reports, actor_id FK users,
      target_user_id? FK users, target_sheet_id? FK sheets,
      target_message_id? FK messages, action[hide/restore/warn/suspend/revoke],
      rationale, created_at, expires_at?)
appeals(id PK, action_id FK moderation_actions, appellant_id FK users,
      reason, status[open/accepted/rejected], reviewed_by? FK users,
      created_at, resolved_at?)
moderation_rules(id PK, school_id FK schools, scope[sheet/message],
      pattern, action[flag/reject], enabled, version, updated_by FK users, updated_at)
audit_events(id PK, actor_id? FK users, event_type, target_type, target_id?,
      occurred_at, request_id, minimal_metadata jsonb)
data_requests(id PK, user_id FK users, kind[access/export/delete],
      status[open/processing/completed/refused], created_at, completed_at?,
      export_asset_id? FK assets, refusal_reason?)
jobs(id PK, kind[scan/purge/export/notify], target_id,
      status[pending/running/done/failed], attempts, available_at, locked_until?, last_error_code?)
outbox_events(id PK, school_id FK schools, kind, aggregate_id,
      policy_version?, created_at, processed_at?)
```

Un signalement vise exactement une cible (CHECK `num_nonnulls(...) = 1`) ; pour la carte, il vise un compte, sans copie de position. Index uniques partiels par reporter et cible empêchant plusieurs signalements actifs identiques. Compter des reporters distincts ; verrouiller la fiche pour appliquer le seuil sans course. Les cibles des actions sont soumises à la même règle d’unicité. Les métadonnées d’audit sont limitées par schéma : aucun contenu sensible libre.

Les colonnes ciblant messages/conversations sont ajoutées en V2. Les tâches ont un bail et des tentatives bornées ; les événements outbox sont écrits dans la transaction métier et consommés de façon idempotente. Ils ne contiennent aucune coordonnée.

### Conversations — V2

```text
conversations(id PK, school_id FK schools, kind[direct/group/sheet],
      title?, created_by FK users, sheet_id? FK sheets,
      class_id? FK classes, subject_id? FK subjects,
      state[active/closed], created_at)
direct_pairs(conversation_id PK FK conversations, user_low FK users,
      user_high FK users, UQ(user_low,user_high))
conversation_members(conversation_id FK conversations, user_id FK users,
      role[member/owner/moderator], state[invited/active/left/removed],
      invited_by? FK users, joined_at?, left_at?, last_read_message_id? FK messages,
      PK(conversation_id,user_id))
messages(id PK, conversation_id FK conversations, sender_id FK users,
      client_message_id UUID, body_text?, linked_sheet_id? FK sheets,
      state[published/hidden/deleted], created_at, edited_at?, deleted_at?,
      UQ(sender_id,client_message_id), UQ(conversation_id,id))
message_assets(message_id FK messages, asset_id FK assets, PK(message_id,asset_id))
device_tokens(id PK, user_id FK users, platform[ios/android], token_ciphertext,
      token_hash UQ, enabled, created_at, last_used_at)
```

Une conversation directe correspond exactement à deux participants ; une conversation de fiche exige `sheet_id` (unique si une seule discussion par fiche). Les membres des groupes classe doivent avoir une scolarisation compatible, sans inscription forcée à une discussion. Le curseur de lecture doit référencer un message de la même conversation, via FK composite. Écriture et lecture des messages liées à l’appartenance active ; pas de notification donnant accès à un extrait après révocation. Un message exige texte, fichier propre ou fiche liée accessible. Le hash d’un jeton évite les doublons sans journaliser le secret.

### Configuration de localisation — V3 classique et extension indoor ultérieure

```text
campus_geofences(id PK, school_id FK schools, version, polygon geometry(MultiPolygon,4326),
      active, updated_at, UQ(school_id,version))
campus_floors(id PK, school_id FK schools, building, label, ordinal,
      plan_asset_id FK assets, transform_to_wgs84 jsonb, plan_version)
campus_zones(id PK, floor_id FK campus_floors, name, polygon_local geometry(Polygon))
location_settings(user_id PK FK users, school_id FK schools,
      acquisition_enabled bool DEFAULT false,
      visibility[private/friends/public] DEFAULT private,
      ghost_mode bool DEFAULT false, reveal_after?,
      policy_version bigint, updated_at)
```

Extension indoor différée : les tables suivantes ne sont pas nécessaires à la V3 classique.

```text
positioning_anchors(id PK, school_id FK schools, floor_id FK campus_floors,
      technology[ftm/ble], radio_identifier, x_m, y_m, z_m,
      configuration_version, surveyed_at)
calibration_sessions(id PK, school_id FK schools, operator_id FK users,
      floor_id FK campus_floors, device_model, plan_version, created_at)
calibration_points(id PK, session_id FK calibration_sessions,
      x_m, y_m, orientation_degrees, observed_at)
calibration_observations(point_id FK calibration_points, anchor_id FK positioning_anchors,
      rssi_dbm, sample_count, deviation_db, PK(point_id,anchor_id))

```

État éphémère utilisé dès la V3 classique ; champs indoor optionnels réservés à la suite.

```text
Redis dédié : location:{school_id}:{user_id}, TTL 60 s
  { lat, lng, floor_id?, x_m?, y_m?, accuracy_m, source,
    observed_at, received_at, expires_at, policy_version }
```

En V3 classique, seuls le géofence et les réglages de localisation sont nécessaires parmi ces tables ; le plan géoréférencé peut être un asset statique. Les tables d’étages et de zones détaillées sont reportées avec le positionnement indoor.

Les coordonnées et `geofence_status` ne sont pas persistés dans `location_settings`. Absence de clé Redis = position indisponible ; elle ne permet pas de déduire ni d’exposer « hors lycée ». Une éventuelle UI personnelle de géofence utilise l’état local. `accuracy_m > 0`, latitude/longitude bornées, timestamps non futurs et non périmés ; cohérence étage/établissement contrôlée. Le schéma `assets.purpose` sera étendu à `plan/export` pour les usages concernés.

### Intégrité, index et suppressions

- FK et contraintes pour les relations simples ; FK composites établissement/id partout où elles peuvent empêcher une relation entre lycées. Pour les invariants multi-tables (amis, publication, participant direct, fichiers propres), transaction serveur et contraintes différées/triggers à implémenter explicitement.
- Index : fiches `(school_id,state,visibility,subject_id,level_code,published_at DESC,id)` et GIN sur `search_vector` ; amis `(user_low,status)` et `(user_high,status)` ; blocages inverse `(blocked_id,blocker_id)` ; messages `(conversation_id,created_at DESC,id)` ; membres `(user_id,state)` ; signalements `(status,created_at)` ; GiST sur géofence.
- Recherche et pagination filtrent les droits **avant** limites et agrégats. Pas de cache global de fiches privées ou de scores personnalisés.
- Suppression de fiche : invalider lectures et conversation associée, puis supprimer fichiers et aperçus par job. Suppression de compte : révocation immédiate des sessions, relations, présence et jetons ; effacement/anonymisation des contenus selon politique annoncée ; isoler les seuls éléments de modération conservés pour un motif documenté.
- FK `CASCADE` adaptées aux likes, favoris et associations ; ne pas cascader aveuglément les dossiers de modération. Conserver temporairement un identifiant cible pseudonymisé si nécessaire. Le service DB métier n’est pas superutilisateur ; aucune table accessible directement depuis le mobile.

## 3. Écrans MVP V1, dans l’ordre de priorité

### P0 — nécessaires au lancement

1. **Bienvenue et connexion établissement.** Présentation simple, connexion ENT ou activation, erreurs et récupération. Aucun écran ni demande de permission GPS.
2. **Vérification et profil minimal.** Statut d’appartenance, prénom/pseudonyme affiché, niveau/classe validés, règles d’usage et information adaptée à l’âge. État « en attente » sans accès au contenu.
3. **Accueil des fiches et recherche.** Recherche texte, filtres matière/niveau/chapitre, pagination, onglet amis. Exclusion serveur des contenus interdits ; états vides, hors ligne et erreurs utiles.
4. **Lecture d’une fiche.** Texte, photo ou PDF, auteur et tags, visibilité, « cette fiche m’a aidé », favori, signalement et blocage. Aucun bouton de discussion actif avant V2.
5. **Créer/modifier une fiche.** Photo, PDF ou texte ; tags obligatoires ; visibilité publique lycée clairement affichée ; case amis ; progression de traitement et reprise du brouillon. Aperçu final et rappel de l’interdiction des corrigés en cours.
6. **Mes fiches et favoris.** Brouillons, publiées, en analyse et masquées ; modification de visibilité, suppression, motif de modération et recours.
7. **Amis et invitations.** Recherche de comptes vérifiés limitée, demandes, acceptation/refus et retrait. Nécessaire en V1 pour que les fiches privées fonctionnent réellement.
8. **Confidentialité, sécurité et aide.** Comptes bloqués, gestion des sessions, déconnexion, export/suppression du compte, contact de modération. Pas de réglage de localisation sans fonctionnalité correspondante.
9. **Signalement et suivi.** Motif, précision facultative, confirmation, suivi sans révéler les autres reporters ; recours séparé pour les auteurs.
10. **Back-office web.** Comptes à vérifier, file de signalements, masquage/restauration, suspension, recours et journal d’actions. Obligatoire avant accès des élèves.

### P1 — après validation du parcours principal

11. **Classement par matière.** Contributions publiques seulement ; règles de score visibles, retrait instantané des fiches privées/masquées et absence d’auto-likes.
12. **Profil contributeur.** Publications autorisées et score public, sans coordonnées, emploi du temps ni liste d’amis publique.

Navigation mobile proposée : **Fiches · Publier · Amis · Profil**. Carte et Messages apparaissent uniquement lors des versions correspondantes.

Critères de passage V1 : un non-vérifié ne lit rien ; une fiche amis reste inaccessible par URL/aperçu/recherche à un tiers ; retrait/blocage coupe l’accès ; 3 reporters distincts masquent une fiche ; un fichier refusé ne devient jamais public ; suppression et reprise des jobs fonctionnent. Tests d’autorisation et concurrence sur comptes synthétiques, sans données réelles d’élèves. Aucun de ces tests n’a encore été exécuté : il s’agit des critères du futur développement.

## 4. Questions réseau — géolocalisation classique puis précision indoor

### Pour la V3 classique

Confirmer le périmètre autorisé et les zones exclues, obtenir un plan géoréférencé utilisable, vérifier l’accès HTTPS/WSS et organiser des essais de géolocalisation standard sur Android/iOS. Mesurer la disponibilité, l’incertitude, la batterie et le comportement près des limites du lycée. Aucune réponse sur les bornes Aruba ou les licences Meridian n’est nécessaire pour développer cette version.

### Audit Aruba reporté à l’évolution indoor

Les 18 questions ci-dessous sont conservées pour plus tard : elles ne sont plus des prérequis à la V3 classique.

### Inventaire et compatibilité

1. Pouvez-vous fournir la référence exacte de chaque modèle d’AP, sa quantité, version firmware, mode Instant/contrôleur/AOS 10, et versions de Central ou AirWave ? Existe-t-il une matrice constructeur confirmant le mode **FTM responder** pour ces références et firmwares ?
2. Le FTM/802.11mc est-il activé sur les radios et profils concernés ? Peut-on obtenir un export de configuration expurgé des secrets et le confirmer par mesure sur un Android compatible ? Ne pas confondre RTT, 802.11k/v et fonctions de roaming.
3. Quelles bandes, largeurs de canal et radios peuvent répondre au FTM ? Le réglage est-il par AP, SSID ou profil ? Y a-t-il des limites ou un impact sur les cours nécessitant une fenêtre de changement ?
4. Disposez-vous de Meridian/Open Locate, de quelles licences, versions SDK et fonctions sous contrat ? La documentation Meridian consultée qualifie FTM de bêta Android : quelles garanties et quel support s’appliquent à notre parc ?

### Plans et couverture

5. Disposez-vous de plans autorisés à être intégrés dans l’app, à l’échelle, par bâtiment/étage, avec positions XYZ des AP, hauteur, système de coordonnées et précision du relevé ?
6. Trois AP compatibles ou davantage sont-ils mesurables dans chaque zone ciblée ? Quelles zones ont des murs épais, cages d’escalier, sous-sols, cours découvertes ou niveaux superposés difficiles à distinguer ?
7. Quel est le périmètre exact autorisé ? Quelles zones sont exclues : infirmerie, bureaux, logements, trottoirs ou espaces voisins ? Peut-on mesurer une marge intérieure de sécurité aux limites ?
8. Qui valide et met à jour les plans et calibrations après déplacement d’une borne ou réaménagement ? Quels créneaux permettent une calibration sans élèves ?

### Téléphones et iOS

9. Quels modèles Android/iPhone et versions OS sont réellement utilisés, et quelle proportion Android prend en charge RTT ? Peut-on constituer un échantillon de test représentatif avec appareils volontaires ?
10. Pour iOS, existe-t-il un déploiement BLE/Meridian ou une inscription Apple Indoor Maps exploitable, avec couverture vérifiée ? Quelles licences, balises, autorisations et conditions d’éligibilité manquent ?
11. Si seul le RSSI Android est disponible, autorisez-vous une calibration multi-appareils et des mesures répétées ? L’isolation client, le MDM ou les restrictions de scan affectent-ils cette option ?

### Accès réseau et flux de données

12. Quels SSID/VLAN les élèves utilisent-ils, avec quelle authentification (802.1X, portail captif) ? Quels mécanismes de roaming et mises en veille peuvent interrompre l’application ?
13. HTTPS/WSS vers l’API et notifications APNs/FCM sont-ils autorisés ? Quels proxy, inspection TLS, DNS filtrant, délais d’inactivité et limites de débit s’appliquent ?
14. La solution calcule-t-elle la position sur le téléphone ou côté infrastructure/cloud ? Collecte-t-elle BSSID, MAC, identifiants appareils ou positions hors lycée indépendamment de l’app ? Peut-on désactiver les historiques et exports de localisation ?
15. Pour toute API Central/Meridian envisagée : quels endpoints, scopes en lecture, quotas, fréquence de rafraîchissement, localisation des données et règles de conservation ? Aucun compte administrateur réseau ni secret Central ne doit être livré dans l’app.

### Pilote et décision de lancement

16. Qui valide les changements radio, la sécurité, le DPO et l’usage du mode public ? Qui exploite les alertes et peut couper immédiatement le service de localisation ?
17. Peut-on organiser un pilote autorisé sur volontaires, mesurant erreur médiane/P95, erreur d’étage, latence, batterie, disponibilité et fausses émissions près du géofence, aux heures creuses et de forte affluence ?
18. Quels critères rendent une zone publiable, approximative ou indisponible ? Les cibles 1–3 m RTT et 3–8 m RSSI doivent être confirmées sur place ; quels budget et délai de maintenance sont acceptables si elles ne sont pas atteintes ?

Les documents HPE décrivent un mode responder configurable, mais ne prouvent pas qu’il est disponible sur les bornes de ce lycée : [HPE Open Locate](https://arubanetworking.hpe.com/techdocs/aos/loc-serv/open-locate/deployment/) et [Aruba 802.11mc](https://arubanetworking.hpe.com/techdocs/Archived/Instant-AOS-8/Instant_8.11.1_WebHelp/Content/instant-ug/services/802.11mc.htm).

**Décision de départ :** développer la V1 avec comptes vérifiés, fiches, amis et modération. La V2 ajoute les conversations avec le même moteur d’accès. La V3 utilise la géolocalisation classique du téléphone, avec validation du géofence sur appareils réels, analyse d’impact et validation de la confidentialité. Le pilote Aruba, la calibration et le positionnement intérieur précis sont reportés à une évolution ultérieure.


## Annexe — pistes de positionnement précis différées

Ces éléments sont conservés pour préparer la suite, hors périmètre de la première carte.

**Correction technique :** CoreLocation n’est pas une API publique de mesure Wi-Fi RTT apparue avec iOS 14. Il peut exploiter plusieurs sources internes, mais ne donne pas à une app un accès générique au scan RSSI ou aux distances FTM des bornes. Le FTM Meridian documenté est réservé au SDK Android. Voir [Apple CoreLocation](https://developer.apple.com/documentation/corelocation), [Apple Wi-Fi APIs](https://developer.apple.com/documentation/technotes/tn3111-ios-wifi-api-overview) et [Meridian FTM](https://docs.meridianapps.com/hc/en-us/articles/16513446747799-Using-Fine-Time-Measurement-FTM-Beta).

Android : module Kotlin Wi-Fi RTT sur téléphone et bornes compatibles, permissions runtime et limites OS respectées ; au moins trois bornes bien positionnées pour une estimation 2D utile. Les 1–3 m sont une cible à mesurer, pas un engagement. Fallback RSSI uniquement après campagne de calibration, précision 3–8 m à démontrer. Les restrictions de scan et d’arrière-plan limitent la fréquence ([Android RTT](https://developer.android.com/develop/connectivity/wifi/wifi-rtt)).

iOS : CoreLocation à l’extérieur ; expérimentation BLE/Meridian ou Apple Indoor Maps si le lycée est éligible. Sans solution validée, afficher une zone approximative ou « position indisponible ». Ne pas promettre le même niveau de précision que sur Android. Apple décrit un positionnement indoor par fingerprinting géré dans son programme, distinct du scan RSSI libre par l’app ([Apple Indoor Maps](https://developer.apple.com/videos/play/wwdc2019/245/)).

Fusion **sur le téléphone** : estimateur pondérant précision, fraîcheur et source, avec inertiel et contraintes du plan. L’inertiel dérive : il lisse entre observations, sans inventer une position durable. Détection d’étage avec confiance séparée. Aucune télémétrie des signaux bruts d’élèves. Outil Android de calibration réservé au personnel, relevés en points connus, plusieurs orientations et appareils, versionnement et revalidation après modification radio.

La carte est un plan vectoriel du lycée, étages et zones nommées. Clustering après filtrage des destinataires : les personnes invisibles ne contribuent ni aux groupes ni aux compteurs. Afficher une zone/incertitude quand la précision est insuffisante ; ne pas laisser croire qu’un avatar est exact au mètre.



## État du prototype et établissement retenu

Le prototype Expo local cible Saint-Érembert, 7 rue Salomon Reinach, 78100 Saint-Germain-en-Laye. Il rend les parcours fiches, amis, messages et carte testables sans serveur, avec des profils fictifs. Il ne constitue pas le déploiement multi-utilisateur des versions ci-dessus.

À la demande du porteur du projet, l’espace développeur permet de voir sa propre position GPS hors du lycée et de régler un périmètre de test sur une grande carte. Aucune position d’un autre utilisateur n’est disponible et aucune exception hors lycée n’est accordée aux élèves. Le sélecteur de rôle local sera remplacé par des autorisations serveur lors de la connexion des comptes.
