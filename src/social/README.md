# Profils et amitiés

RPC oemp_social dans Appli_lycée. Les tables profiles, friendships et blocks sont privées, RLS activée, sans accès direct aux rôles clients. L’API publique SECURITY INVOKER appelle une fonction privilégiée privée qui valide le compte authentifié confirmé, les identités et les transitions. Les e-mails ne sont jamais retournés. Une contrainte unique assure l’unicité des pseudos normalisés en minuscules. Un verrou transactionnel par paire sérialise demandes croisées, acceptations et blocages.

Tests SQL : tests/social.sql utilise des comptes temporaires dans une transaction annulée. Tests de duplication de pseudo, demande à soi-même, idempotence, acceptation par le destinataire et blocage. Ne pas exécuter en remplaçant les identités par des comptes réels.

Client : synchronisation après mutation, au retour au premier plan et toutes les 10 secondes. Recherche par préfixe de pseudo, minimum 3 caractères, maximum 20 résultats ; aucun annuaire d’e-mails. Les listes courantes sont renvoyées intégralement, à paginer avant une utilisation à grande échelle. Les modifications exigent une connexion ; aucun faux succès hors ligne. Le cache local est une présentation, jamais une autorité serveur. Les futures API de messages et fiches devront vérifier ces relations côté serveur.

Contrôle Supabase : les informations « RLS enabled, no policy » sont intentionnelles, car les tables privées refusent tout accès direct. Une alerte préexistante reste à traiter avant publication : [protection contre les mots de passe compromis](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection).
