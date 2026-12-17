# BOUBOU MABEL — assistant IA multilingue

BOUBOU MABEL est une application web Next.js / React / TypeScript avec :
- conversation IA via l'API OpenAI Responses côté serveur, avec personnalité BOUBOU MABEL multilingue, validation des entrées, limites de taille et erreurs API explicites ;
- lecture vocale avec votre voix clonée via Fish Audio ;
- mode de secours par synthèse vocale du navigateur tant que le clone n'est pas configuré ;
- dictée vocale multilingue (langue automatique ou sélection manuelle) ;
- historique local dans le navigateur ;
- interface responsive.

## Voix officielle BOUBOU MABEL — Fish Audio

Le projet utilise le clone vocal personnel créé dans Fish Audio. Aucun agent Fish Audio n'est nécessaire : seule l'API de synthèse vocale est appelée.

1. Dans Fish Audio, ouvrez la fiche de votre voix clonée et choisissez **Copy ID**.
2. Dans le tableau de bord développeur Fish Audio, créez une clé API.
3. Dans les variables d'environnement secrètes de l'hébergement serveur, ajoutez :
   - `FISH_API_KEY` : votre clé API Fish Audio.
   - `FISH_VOICE_ID` : l'identifiant copié depuis la fiche de votre clone.
   - `FISH_MODEL` : `s3-pro` (valeur par défaut).
4. Redéployez le serveur.

L'endpoint `/api/speech` appelle `https://api.fish.audio/v1/tts` avec `reference_id` égal au Voice ID, puis renvoie l'audio MP3 au navigateur. La clé API reste côté serveur. Le navigateur conserve le mécanisme de secours intégré si Fish Audio n'est pas configuré.

**Important :** GitHub Pages héberge des fichiers statiques et ne peut pas exécuter cette route Next.js. Le site doit appeler `/api/speech` sur un hébergement serveur compatible Next.js (ou sur une API séparée configurée dans le front-end). Fish Audio est un service payant à l'usage selon son tarif en vigueur ; le clonage vocal ne signifie pas que les générations sont illimitées gratuitement.

## Prérequis

- Node.js 20.9 ou plus récent
- Une clé API OpenAI avec accès API et facturation configurée
- Une clé API Fish Audio et un clone vocal créé pour activer la voix personnalisée
- Un navigateur moderne (Chrome recommandé pour la dictée vocale)

L'abonnement ChatGPT et l'utilisation des API OpenAI / Fish Audio sont des services distincts. Des frais peuvent s'appliquer selon les fournisseurs, les modèles et l'utilisation.

## Installation

1. Décompresser le ZIP et ouvrir le dossier `boubou-mabel-ai`.
2. Installer les dépendances : `npm install`
3. Copier `.env.example` vers `.env.local`.
4. Renseigner `OPENAI_API_KEY`, `OPENAI_MODEL`, `FISH_API_KEY` et `FISH_VOICE_ID`.
5. Lancer `npm run dev` puis ouvrir `http://localhost:3000`.

Sans identifiants Fish Audio, BOUBOU MABEL reste utilisable avec la voix du navigateur. Sans clé OpenAI, le chat ne peut pas générer de réponse.

## Déploiement Vercel

Ajouter toutes les variables d'environnement ci-dessus dans les réglages du projet Vercel, puis redéployer. Ne jamais utiliser de préfixe `NEXT_PUBLIC_` pour les clés API.

## Architecture

- `app/page.tsx` : interface, conversation, dictée et lecture vocale.
- `app/api/chat/route.ts` : génération des réponses IA.
- `app/api/speech/route.ts` : génération audio avec la voix personnalisée côté serveur.
- `app/globals.css` : design responsive.
- `app/layout.tsx` : métadonnées et structure globale.

## Cerveau IA — première passe

Le endpoint `/api/chat` applique une personnalité BOUBOU MABEL multilingue, n'accepte que les rôles `user` et `assistant`, limite les conversations à 30 messages, chaque message à 8 000 caractères et le total à 24 000 caractères. Les réponses sont plafonnées à 1 200 tokens. Les réponses API ne sont pas stockées côté fournisseur (`store: false`). Le modèle est configurable via `OPENAI_MODEL` et utilise `gpt-6.2-sol` par défaut.

Ces limites côté endpoint ne remplacent pas une limitation de débit par utilisateur : celle-ci sera ajoutée avec l'authentification et le stockage serveur.

## Limites à traiter avant une ouverture publique

- Pas encore de comptes utilisateurs ni de synchronisation cloud de l'historique.
- Pas encore de quotas par utilisateur, de paiement ou de tableau d'administration.
- La dictée dépend de la prise en charge SpeechRecognition du navigateur.
- La lecture vocale est une synthèse à partir du texte, pas encore une conversation audio temps réel avec interruptions naturelles.
- Ajouter authentification, limitation anti-abus, politique de confidentialité et contrôle des coûts avant une ouverture publique.

## Confidentialité

Les messages sont envoyés à OpenAI pour générer les réponses. Lorsque la voix personnalisée est configurée, le texte des réponses est envoyé à Fish Audio pour produire l'audio. Les clés API restent côté serveur. L'historique actuel reste local dans le navigateur.

## Préparation Supabase et mémoire cloud

Le chantier 2 ajoute une base de données cible sans connecter Supabase ni modifier le comportement actuel de l'application.

- `supabase/setup.sql` décrit les tables `profiles`, `conversations`, `messages` et `memories`, leurs index, leurs déclencheurs `updated_at` et leurs règles RLS.
- `lib/data/contracts.ts` définit les types et le contrat `BoubouMabelDataRepository` qui sera implémenté lors de l'intégration.
- La mémoire cloud est désactivée par défaut (`profiles.memory_enabled = false`). L'application devra demander et vérifier le consentement avant toute sauvegarde ou réutilisation de souvenirs.
- Les messages de l'assistant ne sont pas insérables directement par un client authentifié ; leur sauvegarde devra passer par une route serveur contrôlée.

`supabase/setup.sql` est un plan à relire et tester dans le projet Supabase réel avant application. Il n'a pas été exécuté. Sur les projets récents, l'exposition des nouvelles tables via la Data API peut nécessiter une activation explicite dans les paramètres Data API, en plus des droits SQL et des politiques RLS.


## Multilingue — troisième chantier

- Le chat accepte une préférence de langue validée côté serveur (`preferredLanguage`).
- Le mode automatique demande à BOUBOU MABEL de répondre dans la langue principalement utilisée dans le dernier message.
- Une langue de réponse peut être choisie dans les paramètres et est mémorisée localement sur l'appareil (`boubou-mabel-language`).
- Langues proposées : français, anglais, arabe, espagnol, portugais, allemand, italien, chinois simplifié, swahili, bambara, haoussa, yoruba, hindi et japonais.
- La langue de dictée/lecture vocale reste un réglage distinct : le navigateur et le fournisseur vocal déterminent les langues réellement disponibles.
- Le choix de langue est envoyé avec chaque requête chat ; il ne nécessite pas encore de connexion Supabase.

La prise en charge linguistique du modèle ne garantit pas une qualité identique dans toutes les langues. Le bambara et d'autres langues moins représentées devront être évalués avec des locuteurs natifs avant une mise en production.


## Conversation vocale — quatrième chantier

- Ajout d'un bouton **Conversation vocale** pour activer/désactiver le mode mains libres.
- La reconnaissance vocale utilise `SpeechRecognition` / `webkitSpeechRecognition` lorsqu'ils sont disponibles, avec résultats intermédiaires et continus.
- Après une courte pause de parole, le texte reconnu est envoyé au chat ; BOUBOU MABEL lit ensuite sa réponse, puis réactive l'écoute lorsque le mode vocal reste actif.
- Le bouton du mode vocal permet d'arrêter le mode et la lecture en cours. Le bouton de lecture vocale général permet également de couper la sortie audio.
- Les langues de dictée et de lecture sont alignées sur la langue choisie lorsque le mode automatique est utilisé. La prise en charge effective dépend des langues et voix exposées par le navigateur ou le fournisseur vocal.
- Le mode vocal s'appuie encore sur les API vocales du navigateur et sur la synthèse audio séquentielle. Ce n'est pas encore un flux audio temps réel full-duplex : l'écoute est suspendue pendant la réponse parlée pour éviter que BOUBOU MABEL ne capte sa propre voix. Une vraie interruption par la voix, sans toucher l'écran, nécessitera un moteur audio temps réel lors de l'intégration finale.
- Aucun service externe n'a été connecté et aucune clé API n'a été ajoutée.

## Sécurité et quotas — sixième chantier

- `lib/server/rate-limit.ts` fournit une limitation temporaire par adresse réseau et par endpoint : 20 appels chat/minute et 10 générations vocales/minute.
- Les routes `/api/chat` et `/api/speech` exigent `Content-Type: application/json`, contrôlent la taille du corps avant et après lecture et renvoient des erreurs structurées.
- Les réponses de limitation incluent `Retry-After` et ne sont pas mises en cache.
- `next.config.ts` désactive l'en-tête `X-Powered-By` et ajoute HSTS, anti-framing, `nosniff`, politique de référent et permissions navigateur.

**Limites avant mise en production :** le limiteur actuel est en mémoire dans un processus Node. Il protège les essais locaux et un serveur unique, mais ses compteurs ne sont pas partagés entre plusieurs instances et peuvent être réinitialisés lors d'un redémarrage. Avant une ouverture publique, il faudra le remplacer par un limiteur partagé (par exemple Redis ou une fonction SQL Supabase), ajouter une authentification réelle et appliquer les quotas par compte. Les adresses IP transmises par les en-têtes proxy doivent être normalisées par l'hébergeur. Ces protections ne constituent pas encore un système complet anti-abus.
