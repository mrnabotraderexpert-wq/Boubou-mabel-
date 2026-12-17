# BOUBOU MABEL — déploiement (Supabase + GitHub)

Serveur : fonctions Edge Supabase `chat` et `speech` (déjà déployées).
Secrets à ajouter dans Supabase > Edge Functions > Secrets :
OPENAI_API_KEY, FISH_API_KEY, FISH_VOICE_ID (+ OPENAI_MODEL, FISH_MODEL optionnels).

## Site (GitHub Pages)
1. Créez un dépôt GitHub et envoyez tout le contenu de ce dossier (branche main).
2. Settings > Pages > Source : « GitHub Actions ».
3. Le site est publié à https://VOTRE-NOM.github.io/NOM-DU-DEPOT/ (ouvrable dans Chrome > « Ajouter à l'écran d'accueil »).

## APK
1. Dépôt GitHub > onglet Actions > « Compiler l'APK Android » > Run workflow.
2. Une fois terminé, téléchargez l'artefact « BOUBOU-MABEL-apk » (app-debug.apk) et installez-le sur le téléphone.

## Avant le public
Ajouter une authentification utilisateur et un quota, sinon vos crédits IA peuvent être consommés par n'importe qui.

## Fonctions serveur (déjà déployées sur Supabase)
- `chat` et `speech` : code visible dans Supabase > Edge Functions > (nom) > Code,
  ou `supabase functions download chat` / `supabase functions download speech`.
- Elles exigent un utilisateur connecté (e-mail + mot de passe, Supabase Auth).
- Limites par compte : 20 messages/min et 150 messages/jour ; 10 requêtes vocales/min et 80/jour.
  Plafonds globaux : 1000 messages/jour et 500 requêtes vocales/jour.
  Modifiables via les secrets CHAT_USER_DAILY_CAP, CHAT_DAILY_CAP, SPEECH_USER_DAILY_CAP, SPEECH_DAILY_CAP.

## Connexion utilisateur : réglage à vérifier dans Supabase
Authentication > Providers > Email : activé. Si « Confirm email » est activé (par défaut), chaque nouvel utilisateur
doit cliquer le lien reçu par e-mail avant de pouvoir se connecter. Pour un accès immédiat, désactivez-le
(moins sûr : n'importe quelle adresse peut créer un compte).
Authentication > URL Configuration : ajoutez l'adresse de votre site GitHub Pages comme « Site URL ».

## Dictée vocale
- Site / Chrome : reconnaissance vocale du navigateur.
- APK : plugin Capacitor « speech-recognition » (ajouté, non testé sur appareil) ; l'application demande l'autorisation du micro.

## Points d'attention connus
- Le modèle par défaut (OPENAI_MODEL = gpt-6.2-sol) et l'en-tête Fish Audio (model: s3-pro) viennent du code d'origine
  et n'ont pas pu être testés : vérifiez-les avec vos vraies clés.

## Bulle flottante (APK)
Relancez « Compiler l'APK Android », installez, ouvrez l'application et autorisez
« Afficher par-dessus les autres applications ». Toucher la notification retire la bulle.
La bulle demande sa propre connexion ; elle n'a pas de dictée vocale.

## Extension Chrome (ordinateur)
chrome://extensions > Mode développeur > « Charger l'extension non empaquetée » > dossier `extension`.
