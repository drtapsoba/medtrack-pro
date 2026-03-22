# MedTrack Pro — Application de suivi des patients
## CHU de Tengandogo — Service de Médecine Interne

---

## Architecture de l'application

```
medtrack-pro/
├── index.html          ← Interface principale (HTML + CSS)
├── manifest.json       ← Configuration PWA
├── sw.js               ← Service Worker (fonctionnement hors-ligne)
├── icons/              ← Icônes (72px → 512px)
└── js/
    ├── db.js           ← Base de données IndexedDB (7 tables)
    ├── auth.js         ← Authentification + Dashboard + Router
    ├── patients.js     ← Liste et fiche patient
    ├── dossier.js      ← Dossier médical complet (8 onglets)
    ├── scores.js       ← Scores cliniques + Impression
    ├── admin.js        ← Gestion utilisateurs
    └── app.js          ← Initialisation de l'application
```

---

## Stack technique

| Couche | Technologie | Justification |
|--------|-------------|---------------|
| **Frontend** | HTML5 + CSS3 + Vanilla JS | Pas de dépendance, fonctionne partout |
| **Base de données** | IndexedDB (navigateur) | Persistante, offline, 100+ Mo |
| **Authentification** | SHA-256 (Web Crypto API) | Standard, sans serveur |
| **PWA** | Service Worker + Manifest | Installation native Android/iOS |
| **Impression/PDF** | Window.print() | Universel, formatage médical |

---

## Fonctionnalités

### 👥 Multi-utilisateurs avec rôles
- **Interne** : lecture + saisie (constantes, notes, bilans, traitements)
- **Senior** : tout faire + modification + validation + suppression
- **Admin** : gestion des comptes utilisateurs + tout

### 📋 Dossier médical complet (8 onglets)
1. **Identité & Admission** — Données socio-démographiques, lit, diagnostic
2. **Antécédents** — Médicaux, chirurgicaux, familiaux, gynéco, toxiques, allergies
3. **Examen clinique** — État général, CV, respiratoire, abdominal, neuro, cutané
4. **Constantes vitales** — TA, FC, FR, T°, SpO₂, poids, diurèse, Glasgow, glycémie
5. **Biologie** — NFS, ionogramme, BHC, ferritine, triglycerides, hémoculture, ECBU, sérologies...
6. **Imagerie** — Rx thorax, échographies, TDM, IRM, Doppler...
7. **Traitement** — Prescriptions avec posologie, voie, fréquence. Arrêt de traitement.
8. **Notes d'évolution** — Horodatées, typées (visite senior, garde, consultation spécialisée...)

### 📐 Scores cliniques calculateurs interactifs
- **Wells TVP** — 9 critères, 3 niveaux de probabilité
- **Wells EP** — 7 critères, version 2 et 3 niveaux
- **HScore (HLH)** — 9 critères pondérés, probabilité en %

### 🖨️ Impression / Export PDF
- Dossier médical complet au format impression
- Formatage médical structuré (en-tête CHU, sections, tableaux)
- Compatible impression papier et export PDF via "Enregistrer en PDF"

### 📱 Responsive & Hors-ligne
- Fonctionne sur smartphone, tablette, ordinateur
- 100% hors-ligne après premier chargement (Service Worker)
- Installation sur écran d'accueil Android/iOS

---

## Comptes de démonstration

| Identifiant | Mot de passe | Rôle |
|-------------|-------------|------|
| `admin` | `admin123` | Administrateur |
| `senior` | `senior123` | Dr Kaboré (Médecin Senior) |
| `interne` | `interne123` | Dr Traoré (Interne) |

---

## Déploiement rapide (GitHub Pages — GRATUIT)

1. Créer un dépôt GitHub public
2. Uploader tous les fichiers (garder la structure des dossiers)
3. Settings → Pages → Branch: main → Save
4. URL : `https://votre-compte.github.io/medtrack-pro/`
5. Sur Android Chrome → "Ajouter à l'écran d'accueil"

## Pour aller plus loin (backend réel)

Pour un vrai multi-poste partagé (plusieurs ordinateurs sur le réseau du CHU) :

```
Serveur Node.js + Express
    ↕
PostgreSQL ou SQLite
    ↕
API REST (JSON)
    ↕
Frontend (ce code modifié pour fetch() au lieu d'IndexedDB)
```

Ce déploiement nécessite un serveur dans le CHU ou un VPS. 
Contactez la DSI du CHU pour l'hébergement interne.

---

*Développé pour le Service de Médecine Interne, CHU de Tengandogo, Ouagadougou, Burkina Faso*
