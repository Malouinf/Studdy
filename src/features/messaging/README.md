# Messagerie locale — style DM

L’interface est intégrée à l’application Expo existante. La navigation générale reste visible. Les anciennes conversations, leurs identifiants et leurs liens vers les fiches sont conservés par une migration additive.

## Ordre de lecture / implémentation

1. `types.ts` et `data/migrations.ts` : modèle compatible avec les messages existants.
2. `data/MessagingRepository.ts` et `data/LocalMessagingRepository.ts` : accès, pagination, écriture, réactions et suppression.
3. `services/mediaStorage.ts` et `.web.ts` : fichiers natifs et blobs IndexedDB, séparés du JSON des messages.
4. `services/mediaService.ts` : sélection et validation (20 Mo maximum), enregistrement vocal.
5. `hooks/useMessaging.ts` et `theme.tsx` : accès au dépôt, réseau web, thème et réduction des animations.
6. `components/` : avatar, conversation, bulle, média, compositeur et enregistrement vocal.
7. `screens/MessagingScreen.tsx` : conversations, recherche, non-lus, groupes et chat.
8. `App.tsx` : écran à hauteur disponible, sans ScrollView externe, navigation conservée.

## Dépendances

Ajoutées et verrouillées : expo-linear-gradient, expo-audio, expo-video et expo-image-picker (réservé à une future sélection via la galerie). La sélection actuelle utilise expo-document-picker déjà présent. Les plugins audio et vidéo sont déclarés dans app.config.ts. Une nouvelle compilation native est nécessaire pour prendre en compte les permissions/plugins.

## Fonctionnement réel

Messages, médias, réactions, citations, annulation locale, brouillons texte et thème persistent sur cet appareil. Le double tap ajoute/retire un cœur ; un appui long ou le bouton « ··· » ouvre les actions. Le glissement vers la droite permet de répondre. Les GIF sont importés depuis un fichier, sans fournisseur externe. Les vidéos utilisent les codecs pris en charge par l’appareil. Les médias sélectionnés mais non envoyés sont retirés lorsque le compositeur est fermé.

La liste des messages est virtualisée, avec fenêtres progressives de 40 messages. Le dépôt local expose également une pagination par curseur. La base JSON locale est chargée en mémoire : ce mode est destiné au prototype, pas à un historique serveur illimité.

Aucun message n’est transmis à un ami. « Enregistré ici » signifie une sauvegarde locale, jamais une livraison. Pas de présence, de « Vu », de saisie distante, de temps réel ni de notifications push simulés. Le filtre non-lu utilise les compteurs déjà présents dans les données de démonstration. Effacer les données du navigateur supprime aussi les médias ; l’export JSON du profil ne contient pas leurs octets.

## Branchement futur d’un serveur

Implémenter MessagingRepository et le sélectionner dans useMessaging. Ajouter une authentification et contrôler côté serveur l’appartenance aux conversations, les blocages et les droits des fiches. Utiliser l’ID du message comme clé d’idempotence lors des tentatives répétées. Remplacer le stockage média local par des téléversements privés avec contrôle MIME/taille et URL temporaires. Ajouter ensuite les abonnements temps réel, accusés, pagination distante, présence et saisie avec expiration. Les notifications nécessitent des jetons d’appareil, les permissions et un service d’envoi serveur. Ces fonctionnalités nécessitent un backend à créer, puisqu’aucun n’a été fourni.

## Validation

`npm run typecheck`, `npm test`, `npm run build:web`. Les tests couvrent migration, pagination sans doublons, blocage, réaction, annulation et reprise après erreur d’écriture. Les exports natifs vérifient le bundling ; microphone et codecs doivent aussi être vérifiés sur appareils physiques.
