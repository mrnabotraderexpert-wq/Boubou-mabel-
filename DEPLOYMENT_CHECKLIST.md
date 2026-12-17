# BOUBOU MABEL — tests et préparation au déploiement (chantier 7)

## Vérifications locales

Prérequis : Node.js 20.9 ou plus récent.

```bash
npm install
npm run lint
npx tsc --noEmit
npm run build
npm run dev
npm run test:smoke
```

Le test de fumée vérifie l'endpoint de santé, quelques en-têtes HTTP et le rejet des requêtes non JSON. Il ne remplace pas les tests fonctionnels avec de vraies clés API.

Pour tester une instance déjà démarrée sur une autre adresse :

```bash
BOUBOU_MABEL_BASE_URL=https://votre-domaine.example npm run test:smoke
```

## Contrôles fonctionnels à effectuer manuellement

- [ ] Envoyer un message en français et vérifier la réponse.
- [ ] Choisir l'anglais, puis une langue supplémentaire prise en charge.
- [ ] Vérifier le mode automatique et le changement de langue dans une même conversation.
- [ ] Vérifier la dictée vocale sur un navigateur compatible et le comportement sur un navigateur non compatible.
- [ ] Activer/désactiver le mode mains libres et arrêter la lecture vocale.
- [ ] Vérifier l'historique local après rechargement, puis son effacement.
- [ ] Vérifier les messages d'erreur lorsque les clés API sont absentes ou invalides.
- [ ] Vérifier les réponses HTTP 413, 415 et 429 avec des requêtes de test contrôlées.
- [ ] Tester sur Android, ordinateur, réseau lent et écran étroit.
- [ ] Faire relire les réponses en bambara et dans les autres langues moins représentées par des locuteurs compétents.

## Avant toute mise en production publique

- [ ] Installer et exécuter toutes les vérifications ci-dessus dans un environnement propre.
- [ ] Remplacer le limiteur en mémoire par un stockage partagé et appliquer les quotas par compte.
- [ ] Ajouter une authentification réelle et vérifier les autorisations côté serveur.
- [ ] Connecter et tester Supabase, ses politiques RLS et le consentement mémoire.
- [ ] Configurer `OPENAI_API_KEY`, `FISH_API_KEY` et `FISH_VOICE_ID` uniquement dans les variables d'environnement serveur de l'hébergeur.
- [ ] Vérifier `GET /api/speech` : `configured` doit être `true` et `provider` doit être `fish-audio`.
- [ ] Envoyer un texte français à `POST /api/speech` et vérifier que la réponse est un fichier audio MP3.
- [ ] Ne jamais publier `FISH_API_KEY` ni une clé Supabase `service_role` dans le code du navigateur.
- [ ] Définir les limites de dépenses et alertes chez les fournisseurs IA et vocaux.
- [ ] Publier une politique de confidentialité et des conditions d'utilisation adaptées.
- [ ] Configurer domaine, HTTPS, journaux sans données sensibles, sauvegardes et procédure de retour arrière.
- [ ] Tester les parcours de suppression/export des données personnelles.

## Hébergement requis

Ce dépôt utilise Next.js avec des routes serveur (`/api/chat`, `/api/speech`, `/api/health`). GitHub Pages ne peut publier que des fichiers statiques et n'exécute pas ces routes. Pour que le chat et la voix fonctionnent pour les visiteurs, déployer l'application Next.js sur un hébergeur compatible (par exemple Vercel), puis connecter le domaine Namecheap à cet hébergement. GitHub peut rester le dépôt du code.

## Endpoint de diagnostic

`GET /api/health` indique uniquement si les variables nécessaires sont présentes. Il ne révèle aucune valeur de clé et ne teste pas la validité des identifiants auprès des fournisseurs.
