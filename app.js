// ===== PATIENTS VIEW =====
Views.patients = async function(filter) {
  UI.setTitle('Patients');
  UI.setTopbarActions(Auth.can('write') ? `<button class="btn btn-primary btn-sm" onclick="Patients.openAddModal()">＋ Nouveau patient</button>` : '');
  const patients = await DB.all('patients');

  document.getElementById('content').innerHTML = `
    <div class="search-bar">
      <div class="search-wrap"><span class="search-ico">🔍</span><input class="search-input" id="p-search" placeholder="Nom, prénom, motif…" oninput="Patients.filterList()"/></div>
      <select class="filter-select" id="p-filter-statut" onchange="Patients.filterList()">
        <option value="">Tous les statuts</option>
        <option value="hospitalisé">Hospitalisés</option>
        <option value="ambulatoire">Ambulatoires</option>
        <option value="sorti">Sortis</option>
        <option value="transféré">Transférés</option>
        <option value="décédé">Décédés</option>
      </select>
      <select class="filter-select" id="p-filter-sexe" onchange="Patients.filterList()">
        <option value="">Tous</option><option value="M">Hommes</option><option value="F">Femmes</option>
      </select>
    </div>
    <div id="patients-list"></div>`;

  if (filter) document.getElementById('p-filter-statut').value = filter;
  Patients._all = patients;
  Patients.filterList();
};

const Patients = {
  _all: [],

  filterList() {
    const q = (document.getElementById('p-search')?.value || '').toLowerCase();
    const st = document.getElementById('p-filter-statut')?.value || '';
    const sx = document.getElementById('p-filter-sexe')?.value || '';
    const filtered = this._all.filter(p => {
      const mq = !q || `${p.nom} ${p.prenom} ${p.motifAdmission||''}`.toLowerCase().includes(q);
      const ms = !st || p.statut === st;
      const mx = !sx || p.sexe === sx;
      return mq && ms && mx;
    });
    const el = document.getElementById('patients-list');
    if (!el) return;
    if (filtered.length === 0) {
      el.innerHTML = `<div class="empty-state"><div class="empty-ico">👤</div><div class="empty-title">Aucun patient trouvé</div><div class="empty-sub">Modifiez votre recherche ou ajoutez un nouveau patient</div></div>`;
      return;
    }
    el.innerHTML = `<div class="patient-grid">${filtered.map(p => this._cardHtml(p)).join('')}</div>`;
  },

  _cardHtml(p) {
    return `<div class="patient-card" onclick="Router.go('patient-detail',{id:'${p.id}'})">
      <div class="pc-header">
        <div class="pc-avatar ${p.sexe==='F'?'pc-avatar-f':'pc-avatar-m'}">${UI.initials(p.prenom,p.nom)}</div>
        <div style="flex:1">
          <div class="pc-name">${UI.esc(p.prenom)} ${UI.esc(p.nom)}</div>
          <div class="pc-meta">${UI.age(p.dateNaissance)} · ${p.sexe==='M'?'Homme':'Femme'}${p.lit?' · '+UI.esc(p.lit):''}</div>
        </div>
        ${UI.badgeHtml(p.statut)}
      </div>
      <div class="pc-diag">${UI.esc((p.motifAdmission||'').substring(0,80))}${(p.motifAdmission||'').length>80?'…':''}</div>
      <div style="font-size:11.5px;color:var(--muted)">📅 Admis le ${UI.formatDate(p.dateAdmission)}</div>
    </div>`;
  },

  openAddModal(existing) {
    const e = existing || {};
    UI.modal(`
      <div class="modal-title">👤 ${e.id ? 'Modifier le patient' : 'Nouveau patient'}</div>
      <div class="form-section">
        <div class="form-section-title">👤 Identité</div>
        <div class="form-grid">
          <div class="form-group"><label class="form-label">Prénom <span class="req">*</span></label><input class="form-input" id="fp-prenom" value="${UI.esc(e.prenom||'')}"/></div>
          <div class="form-group"><label class="form-label">Nom <span class="req">*</span></label><input class="form-input" id="fp-nom" value="${UI.esc(e.nom||'')}"/></div>
          <div class="form-group"><label class="form-label">Sexe</label>
            <select class="form-select" id="fp-sexe">
              <option value="M" ${e.sexe!=='F'?'selected':''}>Masculin</option>
              <option value="F" ${e.sexe==='F'?'selected':''}>Féminin</option>
            </select></div>
          <div class="form-group"><label class="form-label">Date de naissance</label><input class="form-input" type="date" id="fp-dob" value="${UI.esc(e.dateNaissance||'')}"/></div>
          <div class="form-group"><label class="form-label">Téléphone</label><input class="form-input" id="fp-tel" value="${UI.esc(e.telephone||'')}"/></div>
          <div class="form-group"><label class="form-label">Profession</label><input class="form-input" id="fp-prof" value="${UI.esc(e.profession||'')}"/></div>
          <div class="form-group full"><label class="form-label">Adresse</label><input class="form-input" id="fp-adr" value="${UI.esc(e.adresse||'')}"/></div>
        </div>
      </div>
      <div class="form-section">
        <div class="form-section-title">🏥 Admission</div>
        <div class="form-grid">
          <div class="form-group"><label class="form-label">Date d'admission <span class="req">*</span></label><input class="form-input" type="date" id="fp-adm" value="${UI.esc(e.dateAdmission||UI.today())}"/></div>
          <div class="form-group"><label class="form-label">Statut</label>
            <select class="form-select" id="fp-statut">
              ${['hospitalisé','ambulatoire','sorti','transféré','décédé'].map(s=>`<option value="${s}" ${e.statut===s?'selected':''}>${s.charAt(0).toUpperCase()+s.slice(1)}</option>`).join('')}
            </select></div>
          <div class="form-group"><label class="form-label">Lit / Chambre</label><input class="form-input" id="fp-lit" value="${UI.esc(e.lit||'')}"/></div>
          <div class="form-group"><label class="form-label">Date de sortie</label><input class="form-input" type="date" id="fp-sortie" value="${UI.esc(e.dateSortie||'')}"/></div>
          <div class="form-group full"><label class="form-label">Motif d'admission <span class="req">*</span></label><textarea class="form-textarea" id="fp-motif" rows="3">${UI.esc(e.motifAdmission||'')}</textarea></div>
        </div>
      </div>
      <div class="modal-actions">
        <button class="btn btn-ghost" onclick="UI.closeModal()">Annuler</button>
        <button class="btn btn-primary" onclick="Patients.saveModal('${e.id||'}'")">${e.id?'Enregistrer':'Créer le patient'}</button>
      </div>`, 'modal-lg');
  },

  async saveModal(existingId) {
    const prenom = document.getElementById('fp-prenom').value.trim();
    const nom = document.getElementById('fp-nom').value.trim();
    const motif = document.getElementById('fp-motif').value.trim();
    if (!prenom || !nom || !motif) { UI.toast('Prénom, nom et motif sont requis', 'error'); return; }
    const data = {
      prenom, nom, motif,
      sexe: document.getElementById('fp-sexe').value,
      dateNaissance: document.getElementById('fp-dob').value,
      telephone: document.getElementById('fp-tel').value.trim(),
      profession: document.getElementById('fp-prof').value.trim(),
      adresse: document.getElementById('fp-adr').value.trim(),
      dateAdmission: document.getElementById('fp-adm').value,
      statut: document.getElementById('fp-statut').value,
      lit: document.getElementById('fp-lit').value.trim(),
      dateSortie: document.getElementById('fp-sortie').value,
      motifAdmission: motif,
      createdBy: Auth.current()?.id,
      updatedAt: UI.today(),
    };
    if (existingId) data.id = existingId;
    const saved = await DB.put('patients', data);
    UI.closeModal();
    UI.toast(existingId ? 'Patient modifié ✓' : 'Patient créé ✓', 'success');
    await UI.updateStats();
    if (existingId) Router.go('patient-detail', { id: existingId });
    else Router.go('patient-detail', { id: saved.id });
  },

  async deletePatient(id) {
    UI.confirm('Cette action supprimera définitivement le patient et toutes ses données.', async () => {
      for (const store of ['dossiers','constantes','biologie','traitements','notes','imagerie']) {
        const items = await DB.getAllByIndex(store, 'patientId', id);
        for (const item of items) await DB.del(store, item.id);
      }
      await DB.del('patients', id);
      await UI.updateStats();
      UI.toast('Patient supprimé', 'info');
      Router.go('patients');
    }, 'Supprimer le patient ?');
  }
};

// ===== PATIENT DETAIL VIEW =====
Views.patientDetail = async function(id) {
  const patient = await DB.getById('patients', id);
  if (!patient) { UI.toast('Patient introuvable', 'error'); Router.go('patients'); return; }

  UI.setTitle(`${patient.prenom} ${patient.nom}`);
  UI.setTopbarActions(`
    <button class="btn btn-ghost btn-sm no-print" onclick="Router.go('patients')">← Liste</button>
    ${Auth.can('write') ? `<button class="btn btn-ghost btn-sm no-print" onclick="Patients.openAddModal(${JSON.stringify(patient).replace(/"/g,'&quot;')})">✏️ Modifier</button>` : ''}
    <button class="btn btn-secondary btn-sm no-print" onclick="PrintModule.print('${id}')">🖨️ Imprimer</button>
    ${Auth.can('delete') ? `<button class="btn btn-danger btn-sm no-print" onclick="Patients.deletePatient('${id}')">🗑</button>` : ''}`);

  const dossier = await DB.getByIndex('dossiers', 'patientId', id) || {};

  document.getElementById('content').innerHTML = `
    <div class="detail-header no-print">
      <div class="detail-avatar ${patient.sexe==='F'?'pc-avatar-f':'pc-avatar-m'}" style="width:54px;height:54px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:18px;font-weight:700;flex-shrink:0">${UI.initials(patient.prenom,patient.nom)}</div>
      <div>
        <div class="detail-name">${UI.esc(patient.prenom)} ${UI.esc(patient.nom)}</div>
        <div class="detail-meta">${UI.age(patient.dateNaissance)} · ${patient.sexe==='M'?'Homme':'Femme'} · Admis le ${UI.formatDate(patient.dateAdmission)}${patient.lit?' · '+UI.esc(patient.lit):''}</div>
        <div style="margin-top:6px">${UI.badgeHtml(patient.statut)}</div>
      </div>
    </div>
    <div class="tabs no-print" id="detail-tabs">
      <button class="tab-btn active" data-tab="admission" onclick="Dossier.switchTab(this,'admission','${id}')">🪪 Identité</button>
      <button class="tab-btn" data-tab="atcd" onclick="Dossier.switchTab(this,'atcd','${id}')">📂 Antécédents</button>
      <button class="tab-btn" data-tab="examen" onclick="Dossier.switchTab(this,'examen','${id}')">🩺 Examen clinique</button>
      <button class="tab-btn" data-tab="constantes" onclick="Dossier.switchTab(this,'constantes','${id}')">📊 Constantes</button>
      <button class="tab-btn" data-tab="biologie" onclick="Dossier.switchTab(this,'biologie','${id}')">🔬 Biologie</button>
      <button class="tab-btn" data-tab="imagerie" onclick="Dossier.switchTab(this,'imagerie','${id}')">🩻 Imagerie</button>
      <button class="tab-btn" data-tab="traitement" onclick="Dossier.switchTab(this,'traitement','${id}')">💊 Traitement</button>
      <button class="tab-btn" data-tab="notes" onclick="Dossier.switchTab(this,'notes','${id}')">📝 Notes</button>
    </div>
    <div id="tab-content"></div>`;

  await Dossier.renderTab('admission', id, patient, dossier);
};
