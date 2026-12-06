# ADR-0023 : Rester sous 5 $ par mois — plafond du jour tenu, part réservée à la traduction

**Statut :** acceptée ; code envoyé sur `main` le 2026-12-06 ; en service dès que l'utilisateur aura relevé le plafond total.
**Date :** 2026-12-06
**Décideurs :** l'utilisateur (budget : « pas plus de 5 par mois », « Oui, règle-la »), Claude (voie technique)

## Contexte

Le 2026-12-06 à 00:25 UTC, la chaîne a atteint son plafond total de dépense (3,9472 $ enregistrés pour 3,95 $). Depuis, les trois étapes payantes s'arrêtent d'elles-mêmes : brouillons, rédaction des découvertes, traduction. Plus aucun post n'est rédigé, et 23 traductions manquent parmi les 50 posts récents (9 en français, 14 en hébreu).

L'utilisateur veut recharger son compte, mais ne pas dépenser plus de 5 $ par mois.

Relevés du jour, dans la base en ligne (lecture seule) :

- dépense moyenne du 1er au 5 décembre : 0,18 $ par jour, soit environ 5,50 $ par mois ;
- plafond du jour en vigueur : 0,40 $, soit jusqu'à 12 $ par mois ;
- par étape, sur les 3,95 $ : rédaction 0,98 $, qualification 0,85 $, révision 0,57 $, traduction 0,56 $ (701 appels, 0,0008 $ l'un), rédaction des découvertes 0,44 $, relances 0,34 $, grille des découvertes 0,14 $, tri 0,07 $.

Deux défauts du contrôle existant :

1. Le plafond du jour n'était contrôlé qu'à l'entrée d'une étape. Une étape lancée juste sous le plafond pouvait encore dépenser tout son plafond d'exécution (0,10 $) : en théorie, le jour pouvait finir près de 0,50 $ pour un plafond de 0,40 $.
2. La traduction passe après la rédaction. Quand la rédaction épuise le budget du jour, les posts déjà prévus sont publiés sans traduction.

## Décision

1. **Plafond du jour : 0,16 $** (`CURATION_PLAFOND_JOUR_USD`, `.github/workflows/chaine.yml`). 31 jours × 0,16 $ = 4,96 $.
2. **Le plafond du jour est tenu.** Le cycle donne à chaque étape payante, comme plafond d'exécution, le plus petit de son plafond habituel et de ce qu'il lui reste pour la journée (`src/pilotage/pilotage.ts`).
3. **Un quart du plafond du jour est réservé à la traduction** (`PART_RESERVEE_TRADUCTION`). La rédaction et les découvertes s'arrêtent à 0,12 $ ; les 0,04 $ restants couvrent une cinquantaine de traductions, soit 25 posts en deux langues, au coût moyen relevé.
4. **Découvertes GitHub : 2 par cycle au lieu de 6** (`CURATION_MAX_DECOUVERTES`).

## Options envisagées

| Option | Coût | Effet | Retenue |
|---|---|---|---|
| A. Baisser seulement le plafond du jour | nul | sous 5 $, mais le défaut 1 laisse dépasser et le défaut 2 laisse publier sans traduction | non, seule |
| B. A + plafond tenu + part réservée à la traduction | une constante, dix lignes | sous 5 $ garanti par le code ; un post publié reste traduit tant que la traduction du jour tient dans 0,04 $ | **oui** |
| C. Traduire avant de rédiger, sans part réservée | réordonner les étapes | rattrape le retard, mais un post rédigé dans le cycle attend le cycle suivant | non |
| D. Ne plus traduire en hébreu | nul | économiserait environ 7 % de la dépense (estimation : la moitié de la traduction) | non : c'est une décision de produit, non demandée |
| E. Passer à Claude avec les crédits de l'abonnement | une ligne (ADR 0016) | rien à payer si les crédits existent ; environ trois fois plus cher par appel d'après nos relevés | non vérifiée ; l'utilisateur a gardé DeepSeek le 2026-11-14 |

## Compromis

- Les jours chargés, une partie des actualités attendra le lendemain : la rédaction dispose de 0,12 $ par jour, contre 0,18 $ dépensés en moyenne début décembre, toutes étapes confondues.
- La part réservée n'est pas reportée : un jour où la traduction n'utilise pas ses 0,04 $, la rédaction ne les récupère pas.
- Au-delà de 25 posts publiés le même jour (estimation), la traduction dépasse sa part et prend du retard.

## Conséquences

- La dépense d'un mois ne peut pas dépasser 4,96 $, tant qu'un appel ne coûte pas plus que sa réservation.
- La chaîne ne repart qu'après deux gestes de l'utilisateur : recharger son compte DeepSeek et relever la variable `CURATION_PLAFOND_TOTAL_USD` du dépôt.
- Le plafond total reste le garde-fou de dernier recours : à 4,96 $ par mois au plus, 5 $ de plus tiennent un mois.

## Actions

1. [x] Code, réglages et tests (995 tests au vert, dont 2 nouveaux).
2. [x] Envoi sur `main`, avec l'accord de l'utilisateur (« Oui, envoie », 2026-12-06).
3. [ ] Par l'utilisateur : recharge du compte, puis relèvement du plafond total.
4. [ ] Après une semaine de service : relever la dépense réelle par jour et le nombre de posts restés sans traduction.

## Révision du 2026-12-06 (soir) : plafond par mois à la place du plafond cumulé

**Demande de l'utilisateur** : « 5 dollars par mois max total », puis « fais-toi un auto plafond sans modifier, on doit avancer ».

**Décision** : la chaîne planifiée n'utilise plus la variable de dépôt `CURATION_PLAFOND_TOTAL_USD` (plafond cumulé, à relever à la main). Elle applique `CURATION_PLAFOND_MOIS_USD` = 5,00 $ par mois civil (Europe/Paris), tenu par le cycle (`src/pilotage/pilotage.ts`, `depenseDuMois`) : une étape payante est sautée quand le mois est dépensé, ne reçoit jamais plus que ce qu'il reste du mois, et se voit passer comme plafond total « la dépense de toujours + ce reste ». Le compteur repart de zéro le 1er, sans geste de personne. Le plafond du jour (0,16 $) et la part réservée à la traduction restent en place.

**Compromis** : le garde-fou de dernier recours n'est plus un montant cumulé choisi par l'utilisateur, mais une limite mensuelle écrite dans le dépôt ; la changer demande un commit. Les commandes lancées à la main hors de la chaîne gardent leur plafond total explicite.

**Ce que cela ne règle pas** : le solde du compte DeepSeek. S'il est vide, chaque appel est refusé (402, enregistré à 0 $) et rien n'est rédigé tant que l'utilisateur n'a pas rechargé.
