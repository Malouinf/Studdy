# Préparation à la publication

Le thème Butter Yellow / Royal Iris est conservé. L’application ouvre l’espace utilisateur après authentification, sans panneau administrateur, suivi de développement, diffusion caméra/micro ou réglages de périmètre. Les anciens modules sont archivés dans archive/development et exclus de la compilation. Les anciennes API sont révoquées dans Appli_lycée ; le mode de développement est désactivé et les positions temporaires effacées. Aucun compte utilisateur n’a été supprimé.

Les données fictives sont réservées aux tests. Les données déjà enregistrées sur un appareil sont conservées ; le profil permet de les exporter ou de les effacer explicitement. La carte, la géolocalisation, la capture caméra et l’enregistrement micro sont retirés. La lecture des pièces jointes audio/vidéo existantes reste disponible, sans permission de capture.

## Bloquants avant publication

- Fiches, messages et signalements restent locaux : brancher les modèles, les droits d’accès et la synchronisation serveur. Un signalement local ne constitue pas une modération opérationnelle.
- Prévoir la suppression autonome du compte et des données serveur, la politique de confidentialité et les coordonnées de support.
- Configurer les e-mails de confirmation/récupération et leurs URL pour le domaine public définitif ; le tunnel temporaire n’est pas un hébergement de production.
- Finaliser les visuels de distribution, la signature et les configurations iOS/Android ; tester sur appareils réels, permissions refusées, perte réseau et récupération de compte.
- Les permissions caméra, microphone et localisation sont retirées de la configuration native ; reconstruire les applications déjà installées pour appliquer cette modification.

Cette préparation ne vaut pas validation de publication sur les stores. Aucun déploiement public permanent ni soumission aux stores n’a été effectué.

Les profils à pseudo unique, demandes d’amitié et blocages sont désormais synchronisés avec Supabase. Chaque utilisateur choisit son pseudo depuis Profil ou Mes amis. Actualisation au premier plan toutes les 10 secondes et bouton Actualiser. Aucun e-mail dans la recherche. Les anciens contacts locaux sont remplacés par les relations serveur ; les messages existants restent conservés.
