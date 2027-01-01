### Consignes JS:

- Si probleme de version pnpm, utiliser `corepack enable pnpm` qui devrait automatiquement utiliser la bonne version
- Ne pas modifier les classes qui ont un commentaire: `// WARN: Should not be changed during the exercise
`
- Pour lancer les tests: `pnpm test`
  - integration only in watch mode `pnpm test:integration`
  - unit only in watch mode `pnpm test:unit`

### Architecture

| Dossier              | Responsabilité                                                                   |
| -------------------- | -------------------------------------------------------------------------------- |
| `src/controllers`    | HTTP : validation de la requête et réponse                                       |
| `src/services`       | Orchestration : charger la commande, enregistrer le stock, notifier le client    |
| `src/domain/product` | Règles métier : une fonction pure par type de produit, sans dépendance technique |
| `src/domain/order`   | Commande et erreurs métier associées                                             |
| `src/repositories`   | Accès aux données                                                                |
| `src/shared`         | Fonctions génériques, sans règle métier                                          |
| `src/di`             | Injection des dépendances                                                        |

Pour ajouter un type de produit :

1. écrire sa règle et ses tests dans `src/domain/product/policies` ;
2. l'enregistrer dans `src/domain/product/decide-ordered-product.ts`.
