# Panneau administrateur de développement

Projet : Appli_lycée. Le rôle est détenu dans `oemp_private.admins`, attribué uniquement à `hovine.mael@gmail.com`. Les métadonnées éditables du profil ne donnent aucun droit. AdminGate redirige le compte après connexion ; chaque opération serveur revérifie les droits dans la base.

Carte : lecture toutes les 3 secondes ; envoi GPS au plus une fois toutes les 5 secondes. Les utilisateurs acceptent le partage dans Profil. Une autorisation est limitée à 30 minutes, au premier plan et à cet écran. Le mode Fantôme arrête l’envoi. La dernière position est remplacée, sans historique, et n’est plus visible après 60 secondes. L’arrêt global supprime les positions et révoque les autorisations, y compris lors d’une réactivation. Les autorisations expirées sont purgées à la prochaine requête. Une perte réseau arrête l’envoi ; la dernière position peut rester visible jusqu’au délai de 60 secondes.

Les coordonnées sont stockées dans un schéma privé, inaccessible directement aux clients. Une fonction privilégiée privée contrôle l’utilisateur authentifié et ses droits ; l’API publique est une fonction SECURITY INVOKER autorisée aux seuls comptes connectés. Toutes les tables privées ont RLS activé et aucun accès direct pour anon/authenticated.

Les comptes sont listés dans le panneau. Une suppression nécessite de recopier leur e-mail ; les comptes administrateurs sont protégés. La fonction Edge valide la session via getUser, le rôle via RPC puis utilise la clé serveur fournie par Supabase. Aucun secret serveur dans l’application. La suppression logique Auth est irréversible dans l’interface et ne supprime pas les données encore stockées sur les appareils. Aucun compte réel n’a été supprimé pour tester.

Le test caméra est un aperçu LOCAL sur l’appareil qui l’ouvre, avec autorisation système, sans enregistrement ni transmission. Cet aperçu local est distinct du partage volontaire décrit ci-dessous. Le test messages utilise une conversation personnelle et les messages locaux du compte admin. Les messages des autres comptes ne sont pas centralisés et ne sont donc pas consultables dans ce panneau.

La géolocalisation et la caméra web exigent HTTPS sur un téléphone. Une adresse réseau en HTTP ne suffit pas. Pour les builds natifs, reconstruire après ajout d’expo-camera.

Désactivation : bouton du panneau « Désactiver le suivi et effacer les positions ». Pour retirer aussi l’accès admin, supprimer son attribution côté serveur. Le fichier `supabase/dev_admin_schema.sql` documente le schéma déployé ; il n’est pas un script à rejouer sur une base déjà initialisée.

Vérification Supabase : refus des lectures non administrateur et anonymes, refus d’une position après arrêt du partage, protection contre la suppression de son propre compte (transactions de test annulées). Le suivi de développement a ensuite été activé à la demande du propriétaire ; aucun appareil ne partage sans consentement. La création initiale du schéma laisse le suivi désactivé par défaut.

Advisors : les trois informations « RLS enabled, no policy » sont intentionnelles pour les tables privées sans accès direct ; les opérations passent par la fonction privée contrôlée. Une alerte existante concerne la [protection contre les mots de passe compromis](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection), actuellement désactivée dans le projet.

## Démo vidéo et audio dans Safari

Le profil web propose un partage volontaire vers l’adresse de l’administrateur affichée. Caméra et microphone sont désactivés au départ et se choisissent séparément. Le participant appuie sur Démarrer, accepte les permissions du navigateur et garde cet écran ouvert. Un indicateur et un bouton Arrêter restent visibles. Quitter cet écran ou masquer la page coupe les pistes locales. Une session dure au maximum 15 minutes.

Dans le panneau, ouvrir Directs caméra et micro : les sessions volontaires se connectent automatiquement en galerie. Le son est demandé par défaut ; si le navigateur bloque sa lecture, cliquer sur Activer le son des directs. Cliquer sur une vignette agrandit le direct et coupe les autres sons sans interrompre les connexions. Échap ou la croix ramène à la galerie. Aucune capture automatique des comptes connectés. Aucun enregistrement média par l’application.

Cette version utilise WebRTC direct, sans STUN/TURN : les appareils doivent être sur le même Wi-Fi, sans isolation des clients. Expo Go affiche une indication pour utiliser Safari HTTPS. Supabase transporte seulement la signalisation et contrôle les droits du propriétaire et de l’administrateur destinataire. Les battements de session expirent après 30 secondes ; les erreurs réseau arrêtent le partage. L’interrupteur global invalide les sessions côté serveur, puis les clients arrêtent les pistes à leur prochaine vérification.

Le fichier supabase/live_demo_schema.sql correspond à la migration déployée. Les tests SQL avec utilisateurs temporaires et transaction annulée ont vérifié les refus d’accès entre participants, le rôle destinataire, la réponse et l’arrêt. La vérification physique iPhone vers navigateur administrateur reste nécessaire.

Le lien HTTPS temporaire utilise un tunnel Cloudflare vers les seuls fichiers compilés de dist. Il exige que le Mac reste éveillé et que le serveur et le tunnel restent ouverts. Son adresse change lors d’un redémarrage du tunnel.

Serveur de démo : `python3 scripts/serve-demo.py`, puis `cloudflared tunnel --url http://127.0.0.1:8090 --no-autoupdate`. La politique Referrer doit conserver l’origine du site pour les tuiles OpenStreetMap (`strict-origin-when-cross-origin`) ; `no-referrer` provoque le blocage du fond de carte.
