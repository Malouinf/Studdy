# Authentification Supabase

Flux réels via supabase-js : inscription e-mail/mot de passe, connexion, confirmation d’adresse, récupération de mot de passe avec PKCE, session persistée et renouvelée, déconnexion de cet appareil. Les mots de passe ne sont jamais enregistrés par l’application. Les sessions utilisent AsyncStorage comme dans le guide Expo Supabase. Une récupération doit être ouverte sur le même navigateur/appareil que la demande PKCE.

Configurer `.env.local` à partir de `.env.example` avec l’URL du projet et sa clé publique `sb_publishable_…`, puis redémarrer Expo. Ne jamais utiliser une clé `service_role` ou `sb_secret_…`.

Dans Supabase Authentication > URL Configuration, définir l’URL du site et autoriser explicitement `http://localhost:8081/` pour le développement et `oemp://auth/callback` pour les builds natifs. Ajouter l’URL HTTPS réelle au déploiement. Conserver la confirmation d’adresse activée et configurer SMTP pour les envois aux utilisateurs hors de l’équipe Supabase. Les limitations du service e-mail intégré peuvent empêcher ces envois. Les liens natifs exigent un build de l’app avec le scheme `oemp` (Expo Go ne suffit pas pour ce lien personnalisé).

Projet connecté : Appli_lycée (`abciecxfvodlpgabmlzq`), actif. Configuration locale dans `.env.local` (ignorée par Git). Auth e-mail et inscription activées, confirmation d’adresse requise. Site URL configurée pour `http://localhost:8081/`, redirection native `oemp://auth/callback`. SMTP personnalisé désactivé dans le tableau de bord : le service par défaut est limité aux destinataires autorisés de l’équipe. Configurer un fournisseur SMTP avant les inscriptions des élèves. Aucun e-mail réel ni création de compte n’a été effectué pendant les vérifications.

L’écran principal est inaccessible sans session. Les données applicatives sont toujours locales, sous une clé distincte par utilisateur. L’ancienne clé `oemp-demo-v1` est conservée mais n’est pas attribuée automatiquement à un nouveau compte. Un nouveau compte commence sans messages ni amis fictifs. Le mode développeur de la carte reste un outil local, pas un rôle Supabase. Toute future API de données devra contrôler les droits côté serveur avec RLS ; les métadonnées utilisateur servent uniquement à l’affichage du prénom.

Référence : https://supabase.com/docs/guides/auth/quickstarts/react-native
