# BOUBOU MABEL — Chantier 5 : interface intelligente

Cette version reprend le projet du chantier 4 et améliore l'interface sans connecter de service externe.

## Changements
- Refonte visuelle des couleurs et des surfaces pour une identité bleu/cyan cohérente.
- Indicateur d'activité animé selon l'état : écoute, réflexion ou réponse vocale.
- Amélioration des états de focus clavier et des attributs d'accessibilité des contrôles.
- Ajustements du compositeur de message sur petits écrans et téléphones.
- Respect de `prefers-reduced-motion` pour les personnes qui limitent les animations.
- Conservation du chat, du multilingue, des réglages et du mode vocal existants.

## Vérification
L'archive est contrôlée avec `unzip -t`. La compilation Next.js/TypeScript doit être exécutée après installation des dépendances (`npm install`, puis `npm run build`) dans un environnement de développement.
