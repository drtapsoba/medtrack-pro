// ===== DATABASE MODULE =====
const DB = (() => {
  const NAME = 'medtrack_pro', VERSION = 2;
  let _db = null;

  function open() {
    return new Promise((resolve, reject) => {
      if (_db) { resolve(_db); return; }
      const req = indexedDB.open(NAME, VERSION);
      req.onupgradeneeded = e => {
        const db = e.target.result;
        const stores = [
          { name: 'users',      keyPath: 'id', indexes: [{n:'username',u:true}] },
          { name: 'patients',   keyPath: 'id', indexes: [{n:'statut',u:false},{n:'nom',u:false}] },
          { name: 'dossiers',   keyPath: 'id', indexes: [{n:'patientId',u:true}] },
          { name: 'constantes', keyPath: 'id', indexes: [{n:'patientId',u:false}] },
          { name: 'biologie',   keyPath: 'id', indexes: [{n:'patientId',u:false}] },
          { name: 'traitements',keyPath: 'id', indexes: [{n:'patientId',u:false}] },
          { name: 'notes',      keyPath: 'id', indexes: [{n:'patientId',u:false}] },
          { name: 'imagerie',   keyPath: 'id', indexes: [{n:'patientId',u:false}] },
        ];
        stores.forEach(s => {
          if (!db.objectStoreNames.contains(s.name)) {
            const store = db.createObjectStore(s.name, { keyPath: s.keyPath });
            (s.indexes||[]).forEach(idx => store.createIndex(idx.n, idx.n, { unique: idx.u }));
          }
        });
      };
      req.onsuccess = e => { _db = e.target.result; resolve(_db); };
      req.onerror = e => reject(e.target.error);
    });
  }

  function tx(storeName, mode = 'readonly') {
    return _db.transaction(storeName, mode).objectStore(storeName);
  }

  function all(store) {
    return open().then(() => new Promise((res, rej) => {
      const req = tx(store).getAll();
      req.onsuccess = e => res(e.target.result);
      req.onerror = e => rej(e.target.error);
    }));
  }

  function getById(store, id) {
    return open().then(() => new Promise((res, rej) => {
      const req = tx(store).get(id);
      req.onsuccess = e => res(e.target.result);
      req.onerror = e => rej(e.target.error);
    }));
  }

  function getByIndex(store, indexName, value) {
    return open().then(() => new Promise((res, rej) => {
      const req = tx(store).index(indexName).get(value);
      req.onsuccess = e => res(e.target.result);
      req.onerror = e => rej(e.target.error);
    }));
  }

  function getAllByIndex(store, indexName, value) {
    return open().then(() => new Promise((res, rej) => {
      const req = tx(store).index(indexName).getAll(IDBKeyRange.only(value));
      req.onsuccess = e => res(e.target.result);
      req.onerror = e => rej(e.target.error);
    }));
  }

  function put(store, data) {
    return open().then(() => new Promise((res, rej) => {
      if (!data.id) data.id = 'id_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
      const req = tx(store, 'readwrite').put(data);
      req.onsuccess = e => res(data);
      req.onerror = e => rej(e.target.error);
    }));
  }

  function del(store, id) {
    return open().then(() => new Promise((res, rej) => {
      const req = tx(store, 'readwrite').delete(id);
      req.onsuccess = () => res(true);
      req.onerror = e => rej(e.target.error);
    }));
  }

  // Seed default users if none exist
  async function seedUsers() {
    const existing = await all('users');
    if (existing.length > 0) return;
    const defaults = [
      { id:'u1', username:'admin',   password: await hashPwd('admin123'),   nom:'Administrateur', prenom:'Système', role:'admin',   service:'Direction' },
      { id:'u2', username:'senior',  password: await hashPwd('senior123'),  nom:'Kaboré',         prenom:'Rasmané', role:'senior',  service:'Médecine Interne' },
      { id:'u3', username:'interne', password: await hashPwd('interne123'), nom:'Traoré',         prenom:'Mariam',  role:'interne', service:'Médecine Interne' },
    ];
    for (const u of defaults) await put('users', u);

    // Seed demo patients
    const now = new Date().toISOString().slice(0,10);
    const p1 = { id:'pat1', nom:'Ouédraogo', prenom:'Hamidou', sexe:'M', dateNaissance:'1962-03-15', telephone:'+226 70 11 22 33', adresse:'Secteur 12, Ouagadougou', profession:'Cultivateur', statut:'hospitalisé', lit:'Ch.4 Lit 2', dateAdmission:'2026-03-18', motifAdmission:'Dyspnée d\'effort stade III, œdèmes des membres inférieurs', createdBy:'u2', createdAt:now };
    const p2 = { id:'pat2', nom:'Traoré',    prenom:'Aminata', sexe:'F', dateNaissance:'1988-07-22', telephone:'+226 76 55 44 33', adresse:'Gounghin, Ouagadougou', profession:'Commerçante', statut:'hospitalisé', lit:'Ch.2 Lit 1', dateAdmission:'2026-03-19', motifAdmission:'Fièvre prolongée 3 semaines, AEG, hépatomégalie', createdBy:'u3', createdAt:now };
    const p3 = { id:'pat3', nom:'Sawadogo',  prenom:'Isidore', sexe:'M', dateNaissance:'1975-11-08', telephone:'+226 65 77 88 99', adresse:'Pissy, Ouagadougou', profession:'Mécanicien', statut:'ambulatoire', lit:'', dateAdmission:'2026-02-10', dateSortie:'2026-03-01', motifAdmission:'Tuberculose pulmonaire — suivi DOTS', createdBy:'u2', createdAt:now };
    for (const p of [p1,p2,p3]) await put('patients', p);

    // Demo dossiers
    await put('dossiers', {
      id:'dos1', patientId:'pat1',
      antecedents:{ medicaux:'HTA depuis 10 ans, diabète type 2', chirurgicaux:'Appendicectomie 2001', familiaux:'Père décédé d\'AVC', gyneco:'', toxiques:'Tabagisme sevré 2018, alcool occasionnel', allergies:'Pénicilline (éruption cutanée)' },
      examenClinique:{ sg:'AEG modérée, pâleur modérée, ictère absent, œdèmes membres inférieurs prenant le godet bilatéraux jusqu\'aux genoux', cv:'TA 155/95 mmHg, FC 96 bpm, bruits du cœur assourdis, pas de souffle', respi:'FR 22/min, SpO2 94% AA, diminution MV aux deux bases, crépitants bilatéraux', abdominal:'Abdomen souple, hépatomégalie à 3cm, pas de splénomégalie', neuro:'Conscience normale, GCS 15/15, pas de déficit moteur', cutane:'Cyanose légère des extrémités', autres:'' },
      diagnostic:'Insuffisance cardiaque congestive — NYHA III. HTA grade 2. Diabète type 2.',
      hypotheses:'1. ICC sur cardiopathie hypertensive\n2. Cardiopathie dilatée\n3. Décompensation sur infection pulmonaire',
      updatedAt:now
    });
    await put('dossiers', {
      id:'dos2', patientId:'pat2',
      antecedents:{ medicaux:'Drépanocytose SS, splénectomie 2012', chirurgicaux:'Splénectomie 2012', familiaux:'Mère drépanocytaire', gyneco:'G2P2, cycles réguliers', toxiques:'Aucun', allergies:'Aucune allergie connue' },
      examenClinique:{ sg:'AEG marquée, fièvre 39,2°C, pâleur conjonctivale', cv:'TA 108/68 mmHg, FC 112 bpm, bruits du cœur normaux', respi:'FR 20/min, SpO2 97% AA, MV normal', abdominal:'Hépatomégalie à 4cm sensible, splénomégalie absente (splénectomisée)', neuro:'Consciente, GCS 15/15', cutane:'Ictère léger', autres:'' },
      diagnostic:'Fièvre prolongée à investiguer. Syndrome d\'activation macrophagique ? Leishmaniose viscérale ?',
      hypotheses:'1. Syndrome d\'activation macrophagique (HLH)\n2. Leishmaniose viscérale\n3. Lymphome\n4. Fièvre typhoïde compliquée',
      updatedAt:now
    });
    await put('dossiers', {
      id:'dos3', patientId:'pat3',
      antecedents:{ medicaux:'VIH+ sous ARV depuis 2019 (TDF/3TC/EFV)', chirurgicaux:'Aucun', familiaux:'Non précisé', gyneco:'', toxiques:'Tabagisme actif 15PA', allergies:'Cotrimoxazole (rash)' },
      examenClinique:{ sg:'Etat général conservé, apyrétique, poids 64kg', cv:'TA 118/75, FC 78 bpm', respi:'FR 17/min, SpO2 97%, crépitants apicaux droits résiduels', abdominal:'Souple, indolore', neuro:'Normal', cutane:'Cicatrice de curage ganglionnaire cervical', autres:'' },
      diagnostic:'Tuberculose pulmonaire — 2ème mois de traitement (DOTS). VIH+ bien contrôlé (CD4 380/mm³).',
      hypotheses:'',
      updatedAt:now
    });

    // Demo constantes
    await put('constantes', { id:'c1', patientId:'pat1', date:'2026-03-21', heure:'08:00', ta:'145/90', fc:'88', fr:'20', temp:'37.1', spo2:'96', poids:'78', diurese:'800', glasgow:'15', glycemie:'1.8', createdBy:'u3' });
    await put('constantes', { id:'c2', patientId:'pat1', date:'2026-03-20', heure:'08:00', ta:'158/95', fc:'92', fr:'22', temp:'37.0', spo2:'94', poids:'79', diurese:'600', glasgow:'15', glycemie:'2.1', createdBy:'u3' });
    await put('constantes', { id:'c3', patientId:'pat2', date:'2026-03-21', heure:'08:00', ta:'110/70', fc:'105', fr:'22', temp:'38.8', spo2:'96', poids:'58', diurese:'1200', glasgow:'15', glycemie:'1.1', createdBy:'u3' });

    // Demo biologie
    await put('biologie', { id:'b1', patientId:'pat1', date:'2026-03-19', type:'NFS', resultats:{ hb:'9.8 g/dL', gb:'11.2 G/L', plaquettes:'245 G/L', hte:'30%' }, interpretation:'Anémie modérée normocytaire', createdBy:'u2' });
    await put('biologie', { id:'b2', patientId:'pat1', date:'2026-03-19', type:'Ionogramme', resultats:{ na:'138 mmol/L', k:'3.4 mmol/L', cl:'102 mmol/L' }, interpretation:'Hypokaliémie limite', createdBy:'u2' });
    await put('biologie', { id:'b3', patientId:'pat1', date:'2026-03-19', type:'BHC', resultats:{ creatinine:'132 µmol/L', uree:'8.2 mmol/L', glycemie:'10.4 mmol/L', proteines:'62 g/L' }, interpretation:'IRC légère. Déséquilibre glycémique.', createdBy:'u2' });
    await put('biologie', { id:'b4', patientId:'pat2', date:'2026-03-20', type:'NFS', resultats:{ hb:'7.2 g/dL', gb:'2.8 G/L', plaquettes:'62 G/L', hte:'22%' }, interpretation:'PANCYTOPÉNIE — bicytopénie sévère', createdBy:'u2' });
    await put('biologie', { id:'b5', patientId:'pat2', date:'2026-03-20', type:'Ferritine', resultats:{ ferritine:'12 450 ng/mL' }, interpretation:'HYPERFERRITINÉMIE MAJEURE — évocateur HLH', createdBy:'u2' });
    await put('biologie', { id:'b6', patientId:'pat2', date:'2026-03-20', type:'BHC', resultats:{ sgot:'145 UI/L', sgpt:'112 UI/L', ldh:'2340 UI/L', fibrinogene:'1.2 g/L' }, interpretation:'Cytolyse hépatique. Hypofibrinogénémie. LDH élevée.', createdBy:'u2' });

    // Demo traitements
    await put('traitements', { id:'tr1', patientId:'pat1', medicament:'Furosémide', posologie:'40 mg/j', voie:'PO', frequence:'1x/j matin', dateDebut:'2026-03-18', dateFin:'', statut:'actif', prescripteurId:'u2' });
    await put('traitements', { id:'tr2', patientId:'pat1', medicament:'Ramipril', posologie:'5 mg/j', voie:'PO', frequence:'1x/j', dateDebut:'2026-03-18', dateFin:'', statut:'actif', prescripteurId:'u2' });
    await put('traitements', { id:'tr3', patientId:'pat1', medicament:'Bisoprolol', posologie:'2,5 mg/j', voie:'PO', frequence:'1x/j', dateDebut:'2026-03-18', dateFin:'', statut:'actif', prescripteurId:'u2' });
    await put('traitements', { id:'tr4', patientId:'pat1', medicament:'Metformine', posologie:'500 mg', voie:'PO', frequence:'2x/j au repas', dateDebut:'2026-03-18', dateFin:'', statut:'actif', prescripteurId:'u2' });
    await put('traitements', { id:'tr5', patientId:'pat2', medicament:'Dexaméthasone', posologie:'20 mg/j', voie:'IV', frequence:'1x/j', dateDebut:'2026-03-21', dateFin:'', statut:'actif', prescripteurId:'u2' });
    await put('traitements', { id:'tr6', patientId:'pat3', medicament:'Rifampicine', posologie:'600 mg/j', voie:'PO', frequence:'1x/j à jeun', dateDebut:'2026-02-01', dateFin:'', statut:'actif', prescripteurId:'u2' });
    await put('traitements', { id:'tr7', patientId:'pat3', medicament:'Isoniazide + Pyrazinamide + Éthambutol', posologie:'4 cp/j', voie:'PO', frequence:'1x/j', dateDebut:'2026-02-01', dateFin:'', statut:'actif', prescripteurId:'u2' });

    // Demo notes
    await put('notes', { id:'n1', patientId:'pat1', date:'2026-03-21', heure:'09:30', type:'évolution', texte:'Patient stable ce matin. Nette réduction des œdèmes des MI après traitement diurétique. Dyspnée améliorée, SpO2 à 96% en AA. Diurèse 800mL/24h.\nTA encore élevée à 145/90 malgré Ramipril — envisager adaptation posologique.\nIonogramme à renouveler (risque hypokaliémie sous furosémide).', auteurId:'u3', auteurNom:'Dr Traoré (Interne)' });
    await put('notes', { id:'n2', patientId:'pat1', date:'2026-03-20', heure:'10:00', type:'visite', texte:'Visite senior Dr Kaboré. Confirmation du diagnostic d\'ICC sur cardiopathie hypertensive. Décision : \n- Maintien furosémide PO\n- Ajouter spironolactone 25mg/j\n- Écho cardiaque en urgence\n- Bilan étiologique complet', auteurId:'u2', auteurNom:'Dr Kaboré (Senior)' });
    await put('notes', { id:'n3', patientId:'pat2', date:'2026-03-21', heure:'11:00', type:'visite', texte:'Situation préoccupante. Pancytopénie + hyperferritinémie à 12 450 ng/mL + cytolyse hépatique + hypofibrinogénémie.\nHScore calculé à 227 points → probabilité HLH > 99%.\nDécision : démarrage Dexaméthasone 20mg/IV en urgence.\nMyélogramme demandé pour confirmation histologique.\nTransfusion culot GR 1 poche prévue ce soir (Hb 7.2 g/dL).', auteurId:'u2', auteurNom:'Dr Kaboré (Senior)' });
  }

  return { open, all, getById, getByIndex, getAllByIndex, put, del, seedUsers };
})();

// ===== PASSWORD HASHING =====
async function hashPwd(pwd) {
  const enc = new TextEncoder().encode(pwd);
  const hash = await crypto.subtle.digest('SHA-256', enc);
  return Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2,'0')).join('');
}
