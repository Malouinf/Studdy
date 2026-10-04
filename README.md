# Où est mon pote ?

Application React Native / Expo pour **Saint-Érembert**, 7 rue Salomon Reinach, 78100 Saint-Germain-en-Laye. Première version interactive locale, disponible sur le Web et préparée pour iOS/Android.

## Lancer l’application

Node.js 22.13+ (testé avec Node 24), npm.

```sh
npm ci
npm run web
```

Ouvrir http://localhost:8081. Les données de démonstration sont chargées au premier démarrage. Aucun compte ou secret n’est nécessaire.

Pour un appareil mobile : `npm start`, puis ouvrir le projet avec une version d’Expo Go compatible avec le SDK 57, sur le même réseau. `npm run ios` ou `npm run android` peuvent ouvrir un simulateur installé. Les exports JavaScript des deux plateformes ont été vérifiés ; aucun binaire signé ni essai sur téléphone physique n’a encore été réalisé.

## Fonctionnalités disponibles

- Bibliothèque de fiches, recherche titre/matière/chapitre, filtres matière et niveau, tris récent/populaire.
- Publication texte, PDF ou photo, tags obligatoires, visibilité publique/amis, suppression de ses fiches.
- Import local des pièces jointes (3 Mo maximum), aperçu image et téléchargement/partage du fichier.
- Favoris, likes sans auto-like, classement des contributions publiques.
- Demandes d’amis, acceptation/refus, retrait, blocage et déblocage.
- Discussions directes, groupes fictifs et conversations associées aux fiches ; saisie et conservation des messages.
- Signalements locaux avec contrôle des doublons, consultation depuis le profil.
- Profil, export JSON des données hors contenu des pièces jointes, réinitialisation.
- Carte interactive, GPS standard sur demande, contrôle privé/amis/lycée et Ghost avec compte à rebours de 30 secondes.
- Interface adaptée aux petits écrans et aux ordinateurs, polices et illustrations intégrées.

Les noms et contenus initiaux sont fictifs. Les fiches, amis, messages et signalements sont stockés uniquement sur l’appareil : **aucun échange entre utilisateurs n’est encore connecté**. Les contrôles d’accès locaux servent au prototype ; ils ne remplacent pas les autorisations serveur décrites dans `docs/conception.md`.

## Espace développeur et carte

L’application démarre dans le profil développeur local. Cliquer sur **Espace développeur** en haut, ou **Profil → Espace développeur → Ouvrir la carte** sur mobile.

1. **La carte** ouvre directement le plan sur toute la surface disponible, avec la barre de navigation conservée.
2. **Voir ma position** demande la permission du téléphone/navigateur.
3. La propre position du développeur est affichable même hors lycée, avec cercle d’incertitude.
4. **Plan / Vue aérienne** bascule entre OpenStreetMap adapté aux écrans haute résolution et les photographies aériennes IGN sur le Web (fond hybride natif sur mobile). Le bouton de réglages ouvre les options dans une fenêtre dédiée.
5. Changer latitude, longitude et rayon ; ou activer « Placer le centre sur la carte », puis cliquer/toucher le fond.
6. **Enregistrer** conserve le périmètre de test localement ; **Rétablir Saint-Érembert** remet les valeurs proposées, à enregistrer ensuite.

Le centre proposé (48.895811, 2.099729) provient de la [fiche géographique de l’établissement](https://fr.wikipedia.org/wiki/%C3%89cole_Saint-%C3%89rembert). Le rayon de 95 m est une **hypothèse de test**, pas une limite officielle. Il faut relever et valider un polygone avant le partage réel.

Le sélecteur développeur est un outil de prévisualisation locale, pas une authentification ni un rôle sécurisé. Il n’existe aucune API pour obtenir les positions d’autres personnes. Un futur rôle développeur serveur doit rester limité à ses propres positions ou à des données de test, sans contourner le géofence des élèves.

### Vie privée de la localisation

- Aucune demande GPS au lancement ; pas de localisation en arrière-plan.
- La mesure est conservée en mémoire uniquement, jamais dans AsyncStorage.
- Arrêt du suivi au départ de l’écran, passage en arrière-plan, annulation ou arrêt manuel.
- Une position de plus de 60 secondes disparaît de l’affichage.
- En vue élève, un point hors du cercle ou dont l’incertitude déborde n’est pas affiché.
- Les réglages de visibilité sont simulés ; aucune coordonnée n’est envoyée au backend (il n’est pas connecté).
- Privé par défaut et au rechargement. Ghost prioritaire avec délai de réapparition de 30 secondes.
- Sur le Web, Leaflet affiche des tuiles OpenStreetMap ou les photographies aériennes IGN ([service WMTS](https://cartes.gouv.fr/aide/fr/guides-utilisateur/utiliser-les-services-de-la-geoplateforme/diffusion/wmts/)) : le fournisseur reçoit les requêtes des zones affichées et l’adresse IP. Sur mobile natif, le fournisseur de carte dépend de la plateforme. Les fonds externes sont chargés à l’ouverture de l’onglet Carte ; le fond aérien uniquement si on le sélectionne.
- Les fournisseurs cartographiques peuvent déduire une zone de consultation : ne pas assimiler l’absence de backend applicatif à une absence totale de requêtes réseau. Pour un service réel de mineurs, faire valider ce fournisseur et envisager le plan du lycée hébergé par l’établissement.

La géolocalisation Web nécessite localhost ou HTTPS et l’accord du navigateur/OS. Depuis un téléphone, une URL LAN HTTP n’est généralement pas un contexte sécurisé : utiliser Expo Go ou une prévisualisation HTTPS.

Pour une compilation Android autonome, configurer une clé Google Maps restreinte au package/certificat dans l’environnement de build via `GOOGLE_MAPS_ANDROID_API_KEY`. La carte native iOS utilise le fournisseur système. La prévisualisation Web ne nécessite aucune clé.

## Vérifications

```sh
npm run typecheck
npm test
npm run build:web
npx expo export --platform ios --platform android --output-dir dist-native
```

Les tests couvrent géofence, incertitude, fraîcheur, consentement, compte vérifié, Ghost, retrait d’amitié, blocage, classement et révocation d’accès aux discussions liées. Ils testent les fonctions de décision ; ils ne prouvent pas une implémentation serveur ni la précision réelle du GPS.

Contrôles manuels effectués dans le navigateur : bibliothèque, filtre matière, lecture, like/favori, conversation liée, envoi local, création d’une fiche, carte, Ghost et affichage à 390 px et 1440 px. La réception d’une vraie mesure GPS et les permissions natives restent à tester sur les appareils cibles.

Une surcharge ciblée `xcode → uuid ^11.1.1` corrige la dépendance transitive signalée par npm, sans rétrograder Expo. `npm audit` ne signalait plus de vulnérabilité après installation.

## Structure

- `App.tsx` : navigation et disposition responsive.
- `src/screens/` : fiches, amis, messages, profil et carte.
- `src/components/` : composants, formulaires et cartes Web/native.
- `src/domain/privacy.ts` : règles d’accès et de géofence testables.
- `src/store.tsx` : stockage de démonstration, sans positions.
- `src/data.ts` : contenus fictifs.
- `tests/` : tests des règles de confidentialité.
- `docs/conception.md` : architecture cible et modèle de données.

## Avant une utilisation entre élèves

Il reste à implémenter/connecter l’authentification établissement, le backend NestJS/PostgreSQL, l’autorisation serveur, le stockage privé avec validation antivirus, les invitations réelles, la messagerie temps réel, la modération humaine et le partage de positions avec révocation serveur. Les règles client ne doivent jamais être réutilisées comme seule protection en production. La démo ne doit pas être présentée comme un réseau social déjà opérationnel ou conforme RGPD.

Les données locales peuvent être effacées par le navigateur ou le système. L’export JSON n’inclut pas les octets des pièces jointes : conserver les originaux. Les grandes pièces jointes peuvent dépasser le quota du navigateur ; une erreur de sauvegarde est alors affichée.

### Carte immersive

La barre latérale sur ordinateur et la navigation inférieure sur mobile restent accessibles. La carte remplit le reste de l’écran, sans défilement de page ni panneau permanent. Ghost, recentrage, GPS et changement de fond sont superposés ; le périmètre et les réglages sont accessibles à la demande. Le fond est plus net sur les écrans haute densité grâce aux tuiles du niveau supérieur ; cela ne change pas la précision de la géolocalisation.
