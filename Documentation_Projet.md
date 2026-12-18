# Documentation fonctionnelle et technique du projet

## Plateforme caritative — analyse du dépôt

**Édition :** 17 décembre 2026  
**Périmètre :** interfaces Angular, navigation, services, API Express et modèles MongoDB présents dans le dépôt.

## 1. Vue d’ensemble

Le projet est une plateforme web associative destinée à présenter l’organisation et ses actions, collecter des dons, recruter des bénévoles, gérer des bénéficiaires et communiquer avec les membres. Le dépôt sépare le frontend Angular (`frontend/`) et le backend Node.js/Express (`Backend/`). Le backend persiste les données via Mongoose/MongoDB. L’interface prend en charge les langues français, anglais et arabe via ngx-translate. L’application s’appuie également sur Socket.IO pour les échanges de messagerie et sur des composants de paiement externes appelés par les contrôleurs.

Les profils fonctionnels visibles dans le code sont : visiteur, donateur, bénévole, bénéficiaire et administrateur. Les comptes membre sont regroupés sous des espaces à routes enfants. L’administration propose un tableau de bord et des écrans de gestion dédiés.

## 2. Architecture et fonctionnement

### Frontend

Application Angular 19 organisée par composants. `app-routing.module.ts` définit les pages et les routes protégées. Les composants d’interface associent généralement un fichier TypeScript (état, validation, appels aux services), un gabarit HTML (contenu et interactions) et une feuille CSS. Les services Angular centralisent les appels HTTP par domaine : authentification, bénévoles, bénéficiaires, dons, paiements, projets, rapports, notifications, messages et demandes.

Les formulaires utilisent Angular Forms (réactifs ou `ngModel`). L’intercepteur d’authentification joint les informations de session aux requêtes; `APP_INITIALIZER` tente de restaurer la session au démarrage. Les bibliothèques incluent Angular Material, Chart.js, Quill, SweetAlert2, Google Maps, ExcelJS/XLSX, jsPDF et Socket.IO client. Les traductions se trouvent dans `src/assets/i18n/{fr,en,ar}.json`.

### Backend

`Backend/app.js` configure Express, CORS, le décodage JSON et les fichiers statiques `/uploads`, établit la connexion à MongoDB et monte les routes API. Les domaines de données comprennent les administrateurs, bénévoles, bénéficiaires, donateurs, dons, demandes, projets, rapports, notifications, messages et feedbacks. Des utilitaires prennent en charge les jetons, OTP, téléversements d’images et envois d’e-mails.

### Flux usuels

1. Un visiteur consulte les pages publiques et peut s’inscrire, envoyer un feedback ou commencer un don.
2. Un membre se connecte; les écrans propres à son compte sont regroupés sous `/donateur-compte`, `/benevole-compte` ou `/beneficiaire-compte`.
3. L’administrateur consulte le tableau de bord et traite les demandes, dossiers, dons, projets, rapports, notifications et conversations.
4. Les paiements ont des pages de résultat distinctes; la confirmation effective dépend de la vérification serveur prévue par les contrôleurs.

## 3. Cartographie des interfaces

Les routes ci-dessous sont celles déclarées dans le routeur Angular. Les descriptions synthétisent le gabarit, le composant et les services associés; elles ne présument pas que les services externes sont configurés dans l’environnement de déploiement.

### 3.1 Pages publiques et accès

| Route | Interface | Description fonctionnelle |
|---|---|---|
| `/` | Accueil (`AcceuilComponent`) | Page vitrine : présentation de l’association, contenus et appels à l’action vers les dons, le bénévolat, les rapports et le contact. Le gabarit comprend aussi un formulaire de feedback. Navbar et footer encadrent la page. |
| `/register` | Inscription (`RegisterComponent`) | Création de compte donateur avec nom, e-mail, mot de passe et confirmation, adresse, code postal, téléphone, type de compte (standard/parrain) et photo. Des règles de robustesse du mot de passe sont affichées. |
| `/login` | Connexion (`LoginComponent`) | Formulaire d’authentification avec e-mail, mot de passe, option de mémorisation et accès à la récupération du mot de passe. Le composant permet également de changer de rôle/contexte de connexion. |
| `/admin-login` | Connexion administrateur (`AdminLoginComponent`) | Formulaire administrateur séparé demandant e-mail et mot de passe. À distinguer de la protection effective, assurée côté route par les guards. |
| `/forgot-password` | Mot de passe oublié (`ForgotPasswordComponent`) | Demande de réinitialisation à partir des informations du compte; communique avec le flux de récupération du backend. |
| `/reset-password` | Réinitialisation (`ResetPasswordComponent`) | Saisie et confirmation d’un nouveau mot de passe à partir du contexte/token de réinitialisation. |
| `/benevolat` | Recrutement/inscription (`BenevolatComponent`) | Présente le bénévolat et les formulaires détaillés de demande bénévole et d’inscription donateur, avec vérification OTP et écran de confirmation. Les champs bénévole comprennent identité, âge, coordonnées, adresse, gouvernorat et motivation. |
| `/contact` | Contact (`ContactComponent`) | Coordonnées et horaires de l’association, avec contenus traduits. Le formulaire associé permet de joindre l’organisation selon le composant/service. |
| `/rapports` | Rapports publics (`RapportsComponent`) | Présentation publique des rapports, cartes ou entrées de rapports et accès aux téléchargements. |
| `/payment` | Don rapide (`DonRapideComponent`) | Formulaire de don ponctuel : identité, montant, mode de paiement et projet/cause; déclenche le parcours de paiement. |
| `/payment-success` | Paiement réussi (`PaymentSuccessComponent`) | Écran de remerciement après retour réussi du parcours de paiement. |
| `/payment-fail` | Paiement échoué (`PaymentFailComponent`) | Écran d’échec du paiement, avec possibilité de reprendre le parcours selon les actions exposées par le gabarit. |

### 3.2 Espace donateur

Toutes les routes enfants sont protégées par `AuthGuard`. La route `/donateur-compte` redirige par défaut vers le profil. Le composant parent fournit la navigation de l’espace.

| Route | Interface | Description fonctionnelle |
|---|---|---|
| `/donateur-compte/profil` | Profil donateur (`ProfileDonateurComponent`) | Consulte et modifie les informations personnelles, notamment identité, e-mail, téléphone, adresse, gouvernorat et âge; permet de modifier la photo et d’enregistrer les changements. |
| `/donateur-compte/effectuer-don` | Effectuer un don (`EffectuerDonComponent`) | Formulaire de don depuis un compte : montant et informations utiles au paiement, avec validation et transmission au service de paiement/don. |
| `/donateur-compte/historique-payment` | Historique des paiements (`HistoriquePaiementComponent`) | Liste tabulaire des paiements du donateur, recherche/filtrage et affichage des détails disponibles. |
| `/donateur-compte/parrainage-enfant` | Parrainage (`ParinnageEnfantsComponent`) | Affiche les bénéficiaires/enfants affectés au donateur et les informations associées au parrainage. |
| `/donateur-compte/rapport` | Rapports donateur (`RapportsDonnateurStandardComponent`) | Liste de rapports accessible au donateur standard avec action de téléchargement. |

Le gabarit du conteneur `DonateurCompteComponent` inclut également des vues intégrées pour informations, dons, historique, rapports et parrainage; le routeur utilise toutefois des routes enfants distinctes. Cette duplication d’interface mérite une vérification lors de l’évolution du parcours.

### 3.3 Espace bénévole

Routes enfants protégées par `AuthGuard`; redirection par défaut vers l’abonnement.

| Route | Interface | Description fonctionnelle |
|---|---|---|
| `/benevole-compte/abonnement` | Abonnement (`AbonnementBenevoleComponent`) | Formulaire de paiement d’abonnement, prix en TND et méthode de paiement; pour un parcours invité, le gabarit prévoit aussi nom et e-mail. |
| `/benevole-compte/historique-paiement` | Historique bénévole (`HistoriquePaiementsComponent`) | Tableau de paiements/abonnements avec champ de recherche par moyen de paiement. |
| `/benevole-compte/chat-admin` | Conversation avec l’administration (`ChatAdminComponent`) | Fil de conversation avec l’administrateur et zone d’envoi de messages. |

Le composant parent `BenevoleCompteComponent` comporte en outre des panneaux de profil, abonnement, historique et notifications. `ProfilBenevoleComponent` existe, mais n’est pas associé à une route enfant dédiée dans le routeur actuel.

### 3.4 Espace bénéficiaire

Routes enfants protégées par `AuthGuard`; redirection par défaut vers le profil.

| Route | Interface | Description fonctionnelle |
|---|---|---|
| `/beneficiaire-compte/profil` | Profil bénéficiaire (`ModifierInfosBeneficiaireComponent`) | Consultation et modification des informations personnelles, coordonnées, âge, adresse et gouvernorat; sélection d’une photo et formulaire de mise à jour. |
| `/beneficiaire-compte/notifications` | Entrée « Notifications » | Le routeur pointe actuellement vers `VoirDocumentsBeneficiaireComponent`, qui affiche un écran de consultation/recherche des documents de bénéficiaires. Le composant `VoirNotificationsBeneficiaireComponent` est déclaré dans le module, mais cette route ne l’utilise pas. |
| `/beneficiaire-compte/documents` | Documents (`VoirDocumentsBeneficiaireComponent`) | Consultation/recherche des documents. Le même composant est utilisé pour la route « notifications ». |

Le composant `AjouterDesDocumentsBeneficiaireComponent` permet de sélectionner une photo personnelle, une photo du logement et un bulletin, mais aucune route explicite vers ce composant n’apparaît dans le routeur examiné.

### 3.5 Administration

Le préfixe `/admin-compte` est protégé par `AuthGuard` et `AdminGuard`. Les éléments d’habillage communs sont la barre supérieure administrateur et la barre latérale.

| Route | Interface | Description fonctionnelle |
|---|---|---|
| `/admin-compte` | Tableau de bord (`AdminCompteComponent`) | Vue synthétique avec indicateurs, activités et graphiques/sections de suivi. Sert de point d’entrée vers les modules d’administration. |
| `/admin-compte/gestion-benevoles` | Gestion des bénévoles (`GestionBenevolesComponent`) | Consulte les bénévoles et traite les informations/statuts selon les actions disponibles, avec recherche et édition. Les demandes en attente sont aussi exposées par les routes de demandes. |
| `/admin-compte/gestion-beneficiaires` | Gestion des bénéficiaires (`GestionBeneficiairesComponent`) | Gestion des fiches : création et édition, coordonnées et données familiales, association donateur/bénéficiaire, recherche, consultation de documents et actions sur les dossiers. |
| `/admin-compte/gestion-des-dons` | Gestion des dons (`GestionDesDonsComponent`) | Consulte et suit les dons enregistrés; l’API de dons expose création et liste. |
| `/admin-compte/gestion-notification` | Notifications (`GestionNotificationComponent`) | Rédige et envoie une notification ciblée ou multiple, recherche/choisit les membres et consulte l’historique/statistiques; envoi possible par e-mail au bénéficiaire selon les actions disponibles. |
| `/admin-compte/gestion-des-rapports` | Gestion des rapports (`GestionDesRapportsComponent`) | Téléverse, consulte, télécharge et supprime les rapports, avec métadonnées et recherche selon le gabarit. |
| `/admin-compte/gestion-des-projets` | Gestion des projets (`GestionDesProjetsComponent`) | Crée, modifie, consulte et supprime des projets; les formulaires peuvent associer des images et des informations de projet. |
| `/admin-compte/gestion-feedback` | Feedback (`GestionFeedbackComponent`) | Recherche les retours par nom, e-mail, sujet ou message et permet de consulter/supprimer des entrées. |
| `/admin-compte/voir-documents-beneficiaire` | Documents bénéficiaires (`VoirDocumentsBeneficiaireComponent`) | Recherche et visualise les documents des bénéficiaires. |
| `/admin-compte/chat` | Messagerie (`ChatComponent`) | Recherche ou sélectionne une conversation, affiche l’interlocuteur et permet l’envoi de messages. Le gabarit consulté mentionne une conversation avec un bénévole sélectionné. |

## 4. Navigation et contrôles d’accès

| Contrôle | Comportement observé |
|---|---|
| `AuthGuard` | Protège les espaces de compte et les routes enfants donateur, bénévole et bénéficiaire. |
| `AdminGuard` | Ajoute une vérification administrateur à l’espace `/admin-compte`. |
| Routes de demandes backend | Les demandes en attente et leur acceptation/rejet utilisent `adminAuth` au niveau API. |
| Session frontend | L’initialiseur appelle `autoLogin`; un intercepteur traite les requêtes authentifiées. |

La présence d’un guard frontend améliore le parcours, mais ne remplace pas une autorisation vérifiée côté serveur pour chaque opération sensible. Les protections doivent être confirmées route par route dans les contrôleurs et middlewares API.

## 5. API et correspondance fonctionnelle

Les préfixes principaux montés dans `Backend/app.js` sont `/api/auth`, `/api/donors`, `/api/feedback`, `/api/demande`, `/api/volunteers`, `/api/beneficiaries`, `/api/donations`, `/api/rapport`, `/api/projects`, `/api/messages` et `/api/notifications`. Les routes de paiement et d’abonnement existent dans le dépôt, mais leur montage n’est pas visible dans `app.js` : à vérifier avant de considérer ces flux accessibles en production.

| Domaine | Opérations repérées dans les routes |
|---|---|
| Authentification | Connexion, utilisateur courant, déconnexion, mot de passe oublié/réinitialisé et création d’administrateur protégée. |
| Donateurs | Inscription, liste/détail, mise à jour avec image, création/traitement de don, historique et association à un bénéficiaire. |
| Bénévoles | Liste/détail, mise à jour, changement de statut administrateur et modification par admin. |
| Bénéficiaires | Création, liste/détail, mise à jour/suppression, documents et téléchargement de bulletin. |
| Demandes | Demande OTP, vérification OTP, liste en attente, acceptation et rejet administrateur. |
| Dons | Création et liste de dons. |
| Projets | Création, liste, modification et suppression (certaines actions protégées par `adminAuth`). |
| Rapports | Ajout avec fichier, liste, suppression protégée et téléchargement. |
| Notifications | Envoi individuel/groupe, récupération, statistiques, marquage comme lu et e-mail bénéficiaire. |
| Messages | Envoi et récupération d’une conversation entre deux utilisateurs. |
| Feedback | Soumission publique, liste et suppression. |

Les noms exacts d’URL et les règles d’accès doivent être consultés dans les fichiers `Backend/routes/*Routes.js`; les préfixes ci-dessus ne constituent pas une spécification contractuelle complète.

## 6. Modèle de données et services

Les modèles Mongoose confirment les objets métier principaux : `Admin`, `Donor`, `Volunteer`, `Beneficiary`, `Donation`, `Demande`, `project`, `Rapport`, `Notification`, `Message` et `Feedback`. Les services Angular correspondants organisent les requêtes vers ces ressources. Des services dédiés existent aussi pour les paiements, abonnements, contacts et sockets.

Les transferts de fichiers s’appuient sur Multer et des utilitaires de téléversement (notamment images). La configuration de l’hébergement distant d’images, des e-mails, du paiement, de Google Maps et des connexions externes dépend des variables et secrets d’environnement; ils ne sont pas reproduits dans ce document.

## 7. Observations et points à vérifier

1. **Notifications bénéficiaire :** route `/beneficiaire-compte/notifications` reliée au composant documents; `VoirNotificationsBeneficiaireComponent` existe mais n’est pas sélectionné par cette route.
2. **Routes sans accès direct :** les composants profil bénévole, ajout de documents bénéficiaire et certaines autres vues sont déclarés, mais n’ont pas de route explicite dans le routeur examiné. Ils peuvent être intégrés dans un composant parent.
3. **Routes de paiement/abonnement :** `paymentRoutes.js` et `abonnementRoutes.js` sont présents; leurs routeurs ne sont pas montés dans `Backend/app.js` tel qu’inspecté. Confirmer si un autre point d’entrée les utilise.
4. **Protection API :** plusieurs routes de lecture/création ne portent pas de middleware d’autorisation visible au niveau du fichier de routes. Vérifier la validation dans les contrôleurs, la sensibilité des données et les besoins d’accès public.
5. **Inscription et demandes :** le frontend expose plusieurs formulaires/types de compte; vérifier que le contrat API et les rôles créés correspondent à chaque parcours.
6. **Documentation de lancement :** le README racine est presque vide. Les versions, commandes, variables nécessaires et étapes de configuration doivent être documentées pour faciliter l’installation.
7. **Périmètre de l’analyse :** les descriptions reflètent le code source et les routes déclarées. Les services tiers, paiements réels, permissions de production et rendu dynamique n’ont pas été exécutés ni validés dans un environnement déployé.

## 8. Technologies repérées

| Couche | Technologies |
|---|---|
| Interface | Angular 19, TypeScript, Angular Router/Forms, Angular Material, Bootstrap, CSS. |
| Visualisation et contenu | Chart.js, ngx-quill/Quill, ngx-translate, Google Maps, SweetAlert2. |
| Export | ExcelJS, XLSX, jsPDF et jsPDF-AutoTable. |
| Serveur | Node.js, Express 4, Socket.IO. |
| Données et sécurité | MongoDB/Mongoose, JWT, bcryptjs, express-validator, Multer. |
| Services externes/utilitaires | Mailjet, Imgur/téléversement d’images, fournisseur de paiement appelé par les contrôleurs. |

## 9. Arborescence de référence

```text
frontend/src/app/       Composants, routes, guards et services Angular
frontend/src/assets/    Traductions et ressources
Backend/routes/         Définition des routes REST
Backend/controllers/    Logique métier des endpoints
Backend/models/         Schémas MongoDB/Mongoose
Backend/config/         Connexion base de données et e-mail
Backend/utils/          Authentification, OTP et téléversements
```

---

*Document généré à partir de l’inspection statique du dépôt. Les intitulés sont harmonisés en français; les noms de composants et URL suivent le code existant.*
