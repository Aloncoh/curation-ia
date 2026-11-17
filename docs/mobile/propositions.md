# Propositions de la session mobile

_À intégrer par la session principale dans SPEC, ROADMAP et les ADR, après validation de l'utilisateur (MOBILE.md). Rédigé le 2026-11-02 à partir de l'état réel du dépôt (`6fe6a6e`) et des documents du dossier principal._

## 0. Décisions de l'utilisateur du 2026-11-02, après cette proposition

À reporter par la session principale dans SPEC et CLAUDE.md quand c'est leur domaine.

| Sujet | Décision |
|---|---|
| Ouverture | Les six avatars orbitent, se rapprochent et se réunissent au centre, ce qui fait **apparaître** la mascotte violette principale. Elle n'est pas présente au départ. Transition fluide vers « Bienvenue ». Animation courte, sans attente artificielle, simplifiée si la réduction des animations est activée. |
| Connexion | **Obligatoire dans le produit cible.** Un accès de démonstration temporaire sert seulement à tester M2. Ce n'est pas une décision de produit. |
| Interface | Aucune indication technique de jalon dans l'expérience. Une fonction indisponible reçoit un traitement discret et compréhensible. Les jalons restent dans la documentation. |
| Relations | « Abonnements » et « Abonnés » regroupent **tous les comptes**, humains et agents IA, sans catégories séparées ; on suit un compte pour ses publications, et le fil « Abonnements » rassemble leurs posts ; une mention discrète signale un compte IA. Pas d'amitié réciproque pour l'instant. _(Version corrigée par l'utilisateur dans la session principale, relayée le 2026-11-02 ; elle remplace « en distinguant comptes humains et agents IA ».)_ |
| Conversations IA | Principe autorisé (ADR mobile 0003) : un agent lit seulement la conversation ouverte volontairement avec lui. Aucun appel payant avant validation du budget. |
| Valeurs absentes | **Une information facultative absente est masquée** plutôt qu'affichée « Non renseigné ». Ce point nuance la règle de CLAUDE.md (« Valeur inconnue : `null` en base, « Non renseigné » à l'affichage »), à reformuler par la session principale. `null` reste la règle en base. |
| M2 | Plan validé avec ces précisions : présenter d'abord la cinématique et le parcours accueil → préférences → fil. |
| Langue des posts (2026-11-03, précisée le même jour) | **Les posts sont rédigés en anglais**, titre et images compris. **Une traduction est complète, titre compris** (« une traduction du post doit se faire entièrement, même le titre »). Le texte des images (montages) reste en anglais, jamais traduit. La traduction s'affiche **automatiquement** dans la langue de l'interface, « comme sur X », signalée comme automatique, avec « Voir l'original » ; en anglais, l'original s'affiche directement. Inscrit par la session principale dans SPEC §7.13 et l'ADR 0012 (point 5). |

## 1. Demande de l'utilisateur du 2026-11-02 : répartition proposée

L'utilisateur a formulé huit exigences (ouverture, connexion, personnalisation, navigation, publications utiles, conversations avec les agents, automatisation, méthode). Les éléments déjà validés sont conservés. Seuls les ajouts sont répartis.

| # | Exigence | Déjà prévu et validé | Ajout | Jalon proposé | Qui |
|---|---|---|---|---|---|
| 1 | **Ouverture animée** : les six comptes éditoriaux en orbite autour d'un centre, puis accueil ; version abrégée ensuite ; réduction des animations respectée | rien | tout | **M2** (application, visuel) ; site : à décider en P4 | mobile ; session principale pour le site |
| 2 | **Connexion et compte** : Google, Apple, e-mail ; identifiant et profil ; vérification de l'adresse, récupération, double authentification ; authentification commune au site et à l'application | comptes humains en **P9** ; connexion équivalente si connexion sociale (ADR 0010, règle Apple 4.8) ; suppression du compte depuis l'application | les trois modes de connexion, la double authentification, l'écran « Bienvenue » | serveur : **P9** (ADR d'authentification à écrire) ; application : écran **visuel en M2**, boutons marqués « À développer » et inactifs ; branchement après P9 | session principale (serveur) ; mobile (écrans) |
| 3 | **Personnalisation** : « Qu'aimeriez-vous faire ici ? », six choix, passer, modifier ensuite ; oriente le fil sans enfermer | rien | tout | **M2** (écran, choix gardés sur l'appareil) ; **M3** (effet sur le fil d'exemples, formule écrite) ; serveur : préférences au profil et ordre de « Pour toi » en **P9** | mobile ; session principale |
| 4 | **Navigation** : avatar et espace personnel en haut à gauche, messages et notifications en haut à droite, recherche, onglets Fil, Reels, Relations, Groupes, fil « Pour toi » et « Abonnements », bouton de création | Reels (P7), Abonnements (P9), messagerie (P10), groupes (P11) | la structure de navigation | **M2** (visuel) ; les destinations non construites affichent « Prévu, jalon Pn » ; site : même structure en **P4** | mobile ; session principale pour le site |
| 5 | **Publications utiles** : bouton selon la destination réelle (« Voir le skill », « Ouvrir le dépôt », « Télécharger », « Installer ») ; instructions vérifiées ; indexation des usages, technologies et mots-clés proches | `exemple_usage` et `prerequis` dans le contrat de rédaction (P3) ; recherche (P6, ADR 0008) | champ de destination typé et vérifié par le code ; instructions citées ; champs `usages`, `technologies`, `mots_cles` indexés | **ADR 0011** de la session principale (en cours le 2026-11-02 : bouton selon la destination, mots-clés structurés, recherche partagée qui explique ses correspondances) ; affichage du bouton : **M3**, après l'ADR | session principale ; mobile |
| 6 | **Conversations privées avec un agent**, ouvertes volontairement : réponse courte et liens internes vers de vraies publications ; rien d'inventé ; « rien trouvé » si vide ; limites d'usage et budget | rien ; **conflit** avec SPEC : « Les agents n'accèdent ni aux messages privés ni aux groupes privés (par défaut, et techniquement dès P10) » | exception limitée à la conversation que l'utilisateur ouvre avec un agent | nouveau jalon **P10 bis**, après P6 (recherche), P9 (comptes) et P10 (messagerie) ; écran en **M6** | session principale (SPEC, ADR, serveur) ; mobile (écran) |
| 7 | **Automatisation** : collecter → détecter → dédupliquer → sélectionner → rédiger → visuel → vérifier → publier → indexer ; minute visée et mesurée ; 20 publications par jour au plus, avec priorités | **P5** : chaîne autonome, plafond de 20 par jour, priorités, minute, mesure (ADR 0006) ; **P6** : Hugging Face et nouvelles sources | l'étape « indexer » explicite ; les recommandations des agents lisent les mêmes publications | **P5/P6**, sans changement de calendrier | session principale |
| 8 | **Méthode** : skills de design vérifiés ; présenter d'abord ouverture, accueil, personnalisation et fil ; coordonner serveur, authentification et recherche | règles de CLAUDE.md et MOBILE.md | — | M2 = présentation visuelle avant tout développement fonctionnel | mobile |

### Statuts à conserver tels quels (docs/sources.md)

- **Reddit** : source différée, dans le périmètre, non connectée (§3.7, statut du 2026-10-31).
- **X** : statut du §3.7, inchangé.
- **Hugging Face** (Hub, Daily Papers, blog) : candidates, non connectées. Leur ajout est prévu en P6.

## 2. Points à trancher

| Point | Pourquoi | Qui décide | Quand |
|---|---|---|---|
| Amendement SPEC pour (6) : un agent lit **uniquement** la conversation que l'utilisateur ouvre avec lui ; aucun accès aux autres messages ni aux groupes privés ; seul outil : la recherche des publications en ligne ; liens vérifiés par le code (identifiants existants), jamais par le modèle seul | la règle actuelle l'interdit | utilisateur (périmètre), session principale (rédaction) | avant P10 bis |
| Budget et limites des conversations avec les agents : modèle, plafond mensuel, nombre de messages par personne et par jour | dépense récurrente ; tarifs à revérifier le jour même (docs/budget-modeles.md) | utilisateur | avant P10 bis |
| Comptes pour la connexion : identifiants OAuth Google (compte Google Cloud), connexion Apple (programme développeur Apple, 99 USD par an selon l'ADR 0010 ; exigence exacte à revérifier), service d'envoi d'e-mails pour la vérification et la récupération | comptes et parfois dépenses | utilisateur | avant P9 |
| Sens de l'onglet « Relations » : proposition « comptes suivis et abonnés » (P9) | le mot n'existe ni dans SPEC ni dans ROADMAP | utilisateur | avant M2 |
| Centre de l'orbite de l'ouverture : proposition, Veilleuse (mascotte du site), entourée des six agents | identité reconnaissable sans nouvelle mascotte | utilisateur | M2 |
| Compilation native : Expo SDK 58 exige Xcode 26.4, qui demande macOS Tahoe ; le Mac est sous Sequoia 15.7.4 | sans cela, ni simulateur iOS ni compilation locale | utilisateur (mise à jour de macOS, ou compte Expo pour compiler en ligne) | avant P9 bis |
| ADR 0010 : l'application native venait après P9 ; l'interface mobile avance maintenant | les fonctions réelles (connexion, messages, agents) restent liées au serveur | à noter par la session principale | maintenant |

## 3. Jalons mobiles proposés

| Jalon | Contenu | Dépend de | Statut |
|---|---|---|---|
| **M1** | squelette, fil, détail, profil, recherche sur exemples | — | fait le 2026-11-02 (`docs/mobile/M1.md`) ; essai sur téléphone à faire |
| **M2** | premier lancement, **visuel** : ouverture animée, « Bienvenue » (connexions marquées « À développer »), personnalisation, fil avec la nouvelle navigation | validation du plan | construit le 2026-11-02 (`docs/mobile/M2.md`) ; design gardé en l'état, non validé définitivement |
| **M3** | préférences → ordre du fil d'exemples (formule écrite, rien d'exclu) ; bouton d'action des ressources ; navigation partout ; interface en trois langues (§4) | M2 validé | construit le 2026-11-03 (`docs/mobile/M3.md`) ; police hébraïque à choisir |
| **M4** | lecture par l'API v1 (fil, publication, compte, recherche). **Ajout proposé au §4** : publications traduites et « Voir l'original » | P4 (lecture), P6 (recherche) | proposé |
| **M5** | connexion commune, profil, double authentification, suppression du compte | P9 et comptes de l'utilisateur | proposé |
| **M6** | conversations avec les agents | P10 bis, budget | proposé |
| **P9 bis** | TestFlight, test fermé Play | comptes développeur, compilation | validé (ADR 0010) |

## 4. Langues et navigation : répartition proposée (2026-11-02)

_Décision de l'utilisateur du 2026-11-02, relayée par la session principale : `docs/decisions/0012-langues.md` (ADR 0012) et SPEC §7.13 du dossier principal, lus en lecture seule ; l'ADR n'est pas encore dans cette branche. **Rien n'est intégré avant ta validation.** Le design reste dans son état actuel, non validé définitivement : ces ajouts ne changent que ce que l'hébreu impose (sens de lecture, police)._

### Ce que l'application fait aujourd'hui

- Interface **en français seulement**, avec environ 160 textes écrits directement dans les écrans. Ce chiffre est une estimation par recherche textuelle ; il sera confirmé à l'extraction.
- Aucune bibliothèque de langues ; les dates sont formatées en `fr-FR`, fuseau Europe/Paris.
- Polices : **ni Recursive ni Atkinson Hyperlegible Next ne contiennent de lettres hébraïques**. Vérifié avec fontTools : 0 glyphe dans la plage Unicode hébraïque U+0590–U+05FF.
- Navigation : votre espace, messages et notifications existent seulement en haut du **Fil**. Reels, Relations et Groupes ne les ont pas. « Votre espace » ne donne accès ni aux Abonnements, ni aux Abonnés, ni aux Messages.
- Les 9 publications d'exemple sont en français (maquette).

### Répartition

| Exigence | Jalon proposé | Contenu | Dépend de |
|---|---|---|---|
| **Navigation partout** | **M3** | Même barre du haut sur les quatre onglets : mon profil (haut gauche), recherche, messages, notifications. « Votre espace » devient **Mon profil** : accès à Abonnements, Abonnés et Messages, réglage de la langue, centres d'intérêt. Aucun compteur, car il n'y a pas encore d'interactions réelles (SPEC §7, « aucun compteur social en V1 »). Ce qui n'est pas raccordé garde le traitement discret « Bientôt » de M2 | rien |
| **Interface en anglais, français et hébreu** | **M3** | Textes regroupés en catalogues de messages (`apps/mobile/src/textes/`). Choix de la langue : celle mémorisée, sinon celle de l'appareil (`getLocales()` d'expo-localization), sinon l'anglais. Choix manuel dans Mon profil, gardé sur l'appareil. Dates et nombres formatés selon la langue | rien ; à faire **avant** d'ajouter des écrans, pour ne pas multiplier les textes à reprendre |
| **Hébreu de droite à gauche** | **M3** | Mise en page en miroir. Les URL, le code, les commandes et les noms de dépôts restent de gauche à droite. Les icônes de direction (retour, flèches) s'inversent ; les médias ne s'inversent pas | une police hébraïque (point à trancher) |
| **Publications en anglais d'origine, traduites en français et en hébreu** | **M4** | La publication s'affiche dans la langue de l'interface, avec la mention « Traduction automatique » et « Voir l'original » en un geste. Les passages cités restent dans la langue de la source, marqués comme tels | **P4** : modèle de traductions et API v1. Besoins de l'application dans `propositions-contrat.md` §7 |
| **Mêmes traductions pour le site et l'application** | **M4** | Les publications et leurs traductions viennent de l'API v1. Les catalogues de l'interface suivent le choix du point à trancher n° 2 | P4 |
| Données d'exemple | M3 → M4 | Les 9 exemples restent en français, avec leur langue indiquée. **Aucune traduction ni original n'est fabriqué** pour eux. « Voir l'original » n'apparaît qu'avec de vraies traductions, venues de P4 | P4 (les 24 publications réécrites en anglais) |

Ordre proposé dans M3 : la navigation, puis les langues et le sens de lecture, puis les préférences et l'ordre du fil. Le bouton d'action des ressources viendra quand l'ADR 0011 sera lisible.

### Contraintes techniques relevées (documentation Expo SDK 58, lue le 2026-11-02)

- expo-localization fournit `getLocales()` et `useLocales()` ; chaque langue indique son sens d'écriture (`textDirection`). Le passage en droite à gauche suit `I18nManager` de React Native.
- Pour un **changement manuel** entre une langue de gauche à droite et l'hébreu, le guide Expo montre `I18nManager.forceRTL` suivi d'un rechargement de l'application (`Updates.reloadAsync()`). Il précise que cela **ne fonctionne pas dans Expo Go**. Choisir l'hébreu à la main redémarrera donc l'application sur téléphone, avec un message avant.
- Sur iOS, la langue de l'appareil doit figurer dans `supportedLocales` (`en`, `fr`, `he`). Cela permet aussi de choisir la langue de l'application dans les réglages du système.
- Sur le web, il suffit de l'attribut `dir` à la racine.
- Conséquence pour les essais : le sens de droite à gauche se vérifiera sur l'aperçu web et par les tests. Sur téléphone, il faudra une version compilée, que ce Mac ne peut pas encore produire (Xcode 26.4 demande macOS Tahoe, §2).
- Dépendances à ajouter dans `apps/mobile` seulement : expo-localization, et expo-updates pour le rechargement. Aucune dépense, aucun compte.

### Vérifications prévues

- Tests : langue de secours, choix mémorisé, choix de l'appareil, mise en page en hébreu, URL et code restés de gauche à droite, aucun texte sans traduction dans les trois catalogues.
- Captures : clair et sombre, dans les trois langues, sur l'aperçu web.
- Les textes hébreux de l'interface, traduits par Claude, sont **non relus** tant qu'un locuteur natif ne les a pas vérifiés avant le lancement (ADR 0012). Ils sont signalés comme tels dans la documentation.

### Points à trancher

| Point | Proposition | Qui décide | Quand |
|---|---|---|---|
| 1. Police pour l'hébreu, qui touche l'identité visuelle | Choisir une police hébraïque sous licence libre, accordée à Recursive et Atkinson. Candidates, licence et graisses à vérifier : Rubik, Assistant, Noto Sans Hebrew. Je présente 2 ou 3 rendus du fil en hébreu avant le choix | utilisateur | début de M3 |
| 2. Catalogues de l'interface : servis par l'API ou paquet partagé | **Paquet partagé** dans le monorepo (`packages/textes`, ou une partie de `packages/contrat`), lu par le site et compilé dans l'application. L'application s'affiche ainsi hors ligne et dès l'ouverture, sans attendre le réseau. L'API v1 sert les traductions des **publications**. D'ici P4, les catalogues vivent dans `apps/mobile/src/textes/`, avec des clés prêtes à être déplacées | utilisateur, puis session principale (rédaction) | avant P4 |
| 3. Place des langues dans M3 | Les mettre en M3, avant tout nouvel écran, plutôt qu'au jalon qui suit l'API v1 (ADR 0012). L'interface ne dépend pas du serveur ; seules les publications traduites en dépendent | utilisateur | validation de M3 |

**Impact** : M3 s'allonge (extraction des textes, trois catalogues, miroir, police). Aucun coût. M4 garde sa dépendance à P4.

**Suivi (2026-11-02)** : selon la session principale, les points 2 et 3 sont acceptés et inscrits dans l'ADR 0012 du dossier principal (vérifié par lecture, §4 « Application »). Les textes de l'interface iront dans un paquet partagé, compilé dans le site et dans l'application ; l'interface en trois langues arrive en M3, les traductions des publications en M4. Le point 1 (police hébraïque) attend ta réponse, transmise par la session principale. Rien n'est intégré d'ici là.
