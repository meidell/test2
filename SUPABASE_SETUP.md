# Ajouter Supabase au site

## 1. Créer le projet

1. Créez un compte sur https://supabase.com.
2. Cliquez sur **New project**.
3. Choisissez un nom, une région et un mot de passe pour la base.
4. Attendez que le projet soit prêt.

## 2. Créer les tables

1. Dans Supabase, ouvrez **SQL Editor**.
2. Cliquez sur **New query**.
3. Copiez le contenu de [supabase-schema.sql](./supabase-schema.sql).
4. Exécutez la requête avec **Run**.

Cette requête crée les tables `profiles` et `appointments`, puis active les règles RLS :

- chaque patient ne peut lire que ses propres données ;
- chaque patient ne peut modifier que ses propres données ;
- la `service_role` doit rester secrète côté serveur.

## 3. Configurer l'inscription par email

1. Ouvrez **Authentication > Providers > Email**.
2. Activez le fournisseur Email.
3. Pour tester rapidement, désactivez temporairement **Confirm email**.
4. Pour la production, laissez la confirmation activée.

Si la confirmation est activée, Supabase envoie un lien après l'inscription. Configurez ensuite :

- **Authentication > URL Configuration > Site URL** : l'adresse finale du site ;
- **Redirect URLs** : ajoutez `http://localhost:4173/**` pour les tests locaux.

## 4. Ajouter les clés publiques

1. Ouvrez **Project Settings > API**.
2. Copiez **Project URL**.
3. Copiez la clé **anon public**.
4. Dans le dossier du projet, recopiez :

   ```bash
   cp supabase-config.example.js supabase-config.js
   ```

5. Remplacez les valeurs dans `supabase-config.js` :

   ```javascript
   window.SUPABASE_CONFIG = {
     url: "https://VOTRE-PROJET.supabase.co",
     anonKey: "VOTRE_CLE_ANON_PUBLIQUE"
   };
   ```

Ne copiez jamais la clé `service_role` dans ce fichier. Elle permettrait d'accéder à toutes les données.

## 5. Tester le site

Depuis le dossier du projet :

```bash
python3 -m http.server 4173
```

Ouvrez `http://localhost:4173`.

Testez dans cet ordre :

1. Cliquez sur **Mon espace**.
2. Créez un compte avec l'onglet **Inscription**.
3. Confirmez l'adresse email si nécessaire.
4. Connectez-vous.
5. Modifiez vos informations dans **Mes informations**.
6. Créez un rendez-vous.
7. Vérifiez qu'il apparaît dans **Mes rendez-vous**.

## 6. Vérifier les données dans Supabase

Ouvrez **Table Editor** :

- `profiles` contient les informations des patients ;
- `appointments` contient les demandes de rendez-vous.

Les informations privées ne sont accessibles qu'à l'utilisateur connecté grâce aux règles RLS.
