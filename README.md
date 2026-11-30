# Liturgieconnecté

Tableau de service des servants de messe de la paroisse Saint Marc des Toits-Rouges : postes de chaque messe, calendrier liturgique, fêtes, équité entre servants, PDF et partage WhatsApp.

## Lancer en local

```
npm install
npm run dev
```

Le site s'ouvre sur http://localhost:5190.

- **Mode démo** : bouton « Essayer avec des données de test » sur l'écran d'accueil. Données inventées, gardées dans le navigateur, jamais envoyées au planning de la paroisse.
- **Mode responsable** : connexion avec un compte Supabase de responsable. Le planning est partagé et synchronisé en direct.

## Données

Le site utilise la table `kv` du projet Supabase de Liturgieconnecté, **dans le même format que la première version** (clés `servant:…`, `assign:AAAA-MM-JJ|messe`, `masses`, `fixed`, `specials:…`, `labels:…`, `caps:…`). Les deux versions peuvent donc fonctionner en même temps sur les mêmes données.

Le registre de présence utilise deux tables à part, `presence` (pointage par messe et par servant, avec le remplaçant) et `absences` (absences prévues). Elles sont séparées de `kv` pour qu'une ancienne version ouverte ne puisse pas les effacer en se synchronisant. Mêmes droits que `kv` : réservées aux responsables connectés.

La clé Supabase présente dans `src/lib/supabase.js` est la clé publique (« publishable ») : seuls les responsables connectés peuvent lire ou écrire (règles RLS).

## Déployer

```
npm run build
vercel deploy        # préversion
vercel deploy --prod # production
```

`vercel.json` renvoie toutes les adresses vers `index.html`.

## Calendrier liturgique

`src/lib/liturgy.js` calcule le temps liturgique et la couleur du jour (Avent, Noël, Carême, Semaine sainte, temps pascal, temps ordinaire, principales fêtes). C'est indicatif et ne remplace pas l'ordo du diocèse.
