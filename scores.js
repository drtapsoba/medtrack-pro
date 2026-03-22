// ===== DOSSIER MÉDICAL MODULE =====
const Dossier = {
  _currentTab: 'admission',

  async switchTab(btn, tab, patId) {
    document.querySelectorAll('#detail-tabs .tab-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    this._currentTab = tab;
    const patient = await DB.getById('patients', patId);
    const dossier = await DB.getByIndex('dossiers', 'patientId', patId) || {};
    await this.renderTab(tab, patId, patient, dossier);
  },

  async renderTab(tab, patId, patient, dossier) {
    const el = document.getElementById('tab-content');
    if (!el) return;
    switch(tab) {
      case 'admission': el.innerHTML = this.tabAdmission(patient, dossier); break;
      case 'atcd':      el.innerHTML = this.tabAtcd(dossier, patId); break;
      case 'examen':    el.innerHTML = this.tabExamen(dossier, patId); break;
      case 'constantes': await this.renderConstantes(patId); break;
      case 'biologie':   await this.renderBiologie(patId); break;
      case 'imagerie':   await this.renderImagerie(patId); break;
      case 'traitement': await this.renderTraitement(patId); break;
      case 'notes':      await this.renderNotes(patId); break;
    }
  },

  // ── Tab: Identité / Admission ──
  tabAdmission(p, d) {
    return `
      <div class="card">
        <div class="card-title"><span class="ico">🪪</span> Identité & Admission</div>
        <div class="info-grid">
          <div class="info-item"><div class="il">Nom complet</div><div class="iv">${UI.esc(p.prenom)} ${UI.esc(p.nom)}</div></div>
          <div class="info-item"><div class="il">Sexe</div><div class="iv">${p.sexe==='M'?'Masculin':'Féminin'}</div></div>
          <div class="info-item"><div class="il">Date de naissance</div><div class="iv">${UI.formatDate(p.dateNaissance)} (${UI.age(p.dateNaissance)})</div></div>
          <div class="info-item"><div class="il">Téléphone</div><div class="iv">${UI.esc(p.telephone||'—')}</div></div>
          <div class="info-item"><div class="il">Profession</div><div class="iv">${UI.esc(p.profession||'—')}</div></div>
          <div class="info-item"><div class="il">Adresse</div><div class="iv">${UI.esc(p.adresse||'—')}</div></div>
          <div class="info-item"><div class="il">Date d'admission</div><div class="iv">${UI.formatDate(p.dateAdmission)}</div></div>
          <div class="info-item"><div class="il">Statut</div><div class="iv">${UI.badgeHtml(p.statut)}</div></div>
          <div class="info-item"><div class="il">Lit / Chambre</div><div class="iv">${UI.esc(p.lit||'—')}</div></div>
          ${p.dateSortie?`<div class="info-item"><div class="il">Date de sortie</div><div class="iv">${UI.formatDate(p.dateSortie)}</div></div>`:''}
          <div class="info-item full" style="grid-column:1/-1"><div class="il">Motif d'admission</div><div class="iv" style="line-height:1.6">${UI.esc(p.motifAdmission||'—')}</div></div>
        </div>
        ${d.diagnostic?`<div style="margin-top:18px;padding:14px;background:var(--navy);border-radius:8px;color:#fff"><div style="font-size:11px;text-transform:uppercase;letter-spacing:.06em;color:rgba(255,255,255,.5);margin-bottom:5px">Diagnostic retenu</div><div style="font-size:14px;font-weight:600;line-height:1.5">${UI.esc(d.diagnostic)}</div></div>`:''}
        ${d.hypotheses?`<div style="margin-top:12px;padding:14px;background:var(--amber-light);border-radius:8px"><div style="font-size:11px;text-transform:uppercase;letter-spacing:.06em;color:var(--amber);margin-bottom:5px">Hypothèses diagnostiques</div><div style="font-size:13px;line-height:1.7;white-space:pre-wrap">${UI.esc(d.hypotheses)}</div></div>`:''}
      </div>`;
  },

  // ── Tab: Antécédents ──
  tabAtcd(d, patId) {
    const a = d.antecedents || {};
    const canEdit = Auth.can('write');
    return `
      <div class="card">
        <div class="card-title"><span class="ico">📂</span> Antécédents
          ${canEdit?`<button class="btn btn-ghost btn-sm" style="margin-left:auto" onclick="Dossier.editAtcd('${patId}')">✏️ Modifier</button>`:''}
        </div>
        <div class="info-grid" style="grid-template-columns:1fr 1fr">
          <div class="info-item"><div class="il">Médicaux</div><div class="iv" style="line-height:1.6;font-size:13px;white-space:pre-wrap">${UI.esc(a.medicaux||'—')}</div></div>
          <div class="info-item"><div class="il">Chirurgicaux</div><div class="iv" style="line-height:1.6;font-size:13px;white-space:pre-wrap">${UI.esc(a.chirurgicaux||'—')}</div></div>
          <div class="info-item"><div class="il">Familiaux</div><div class="iv" style="line-height:1.6;font-size:13px;white-space:pre-wrap">${UI.esc(a.familiaux||'—')}</div></div>
          <div class="info-item"><div class="il">Gynéco-obstétricaux</div><div class="iv" style="line-height:1.6;font-size:13px;white-space:pre-wrap">${UI.esc(a.gyneco||'—')}</div></div>
          <div class="info-item"><div class="il">Habitudes toxiques</div><div class="iv" style="line-height:1.6;font-size:13px;white-space:pre-wrap">${UI.esc(a.toxiques||'—')}</div></div>
          <div class="info-item"><div class="il">Allergies <span style="color:var(--rose)">⚠️</span></div><div class="iv ${a.allergies&&a.allergies!=='Aucune connue'?'alert':''}" style="font-size:13px;font-weight:600">${UI.esc(a.allergies||'Aucune connue')}</div></div>
        </div>
      </div>`;
  },

  editAtcd(patId) {
    DB.getByIndex('dossiers','patientId',patId).then(d => {
      const a = (d||{}).antecedents || {};
      UI.modal(`
        <div class="modal-title">📂 Modifier les antécédents</div>
        <div class="form-grid">
          <div class="form-group full"><label class="form-label">Antécédents médicaux</label><textarea class="form-textarea" id="a-med" rows="3">${UI.esc(a.medicaux||'')}</textarea></div>
          <div class="form-group"><label class="form-label">Antécédents chirurgicaux</label><textarea class="form-textarea" id="a-chir" rows="3">${UI.esc(a.chirurgicaux||'')}</textarea></div>
          <div class="form-group"><label class="form-label">Antécédents familiaux</label><textarea class="form-textarea" id="a-fam" rows="3">${UI.esc(a.familiaux||'')}</textarea></div>
          <div class="form-group"><label class="form-label">Antécédents gynéco-obstétricaux</label><textarea class="form-textarea" id="a-gyn" rows="2">${UI.esc(a.gyneco||'')}</textarea></div>
          <div class="form-group"><label class="form-label">Habitudes toxiques</label><textarea class="form-textarea" id="a-tox" rows="2">${UI.esc(a.toxiques||'')}</textarea></div>
          <div class="form-group full"><label class="form-label">Allergies ⚠️</label><input class="form-input" id="a-all" value="${UI.esc(a.allergies||'')}" placeholder="Ex: Pénicilline, Cotrimoxazole — ou Aucune connue"/></div>
        </div>
        <div class="modal-actions">
          <button class="btn btn-ghost" onclick="UI.closeModal()">Annuler</button>
          <button class="btn btn-primary" onclick="Dossier.saveAtcd('${patId}')">Enregistrer</button>
        </div>`, 'modal-lg');
    });
  },

  async saveAtcd(patId) {
    let d = await DB.getByIndex('dossiers','patientId',patId) || { patientId: patId };
    d.antecedents = {
      medicaux: document.getElementById('a-med').value.trim(),
      chirurgicaux: document.getElementById('a-chir').value.trim(),
      familiaux: document.getElementById('a-fam').value.trim(),
      gyneco: document.getElementById('a-gyn').value.trim(),
      toxiques: document.getElementById('a-tox').value.trim(),
      allergies: document.getElementById('a-all').value.trim(),
    };
    d.updatedAt = UI.today();
    await DB.put('dossiers', d);
    UI.closeModal();
    UI.toast('Antécédents enregistrés ✓', 'success');
    const patient = await DB.getById('patients', patId);
    await this.renderTab('atcd', patId, patient, d);
  },

  // ── Tab: Examen Clinique ──
  tabExamen(d, patId) {
    const e = d.examenClinique || {};
    const canEdit = Auth.can('write');
    const items = [
      ['sg', '🔍 État général'],['cv', '💓 Cardiovasculaire'],['respi', '🫁 Respiratoire'],
      ['abdominal', '🫃 Abdominal'],['neuro', '🧠 Neurologique'],['cutane', '🩹 Cutané-muqueux'],['autres', '📋 Autres']
    ];
    return `
      <div class="card" style="margin-bottom:14px">
        <div class="card-title"><span class="ico">🩺</span> Examen clinique initial
          ${canEdit?`<button class="btn btn-ghost btn-sm" style="margin-left:auto" onclick="Dossier.editExamen('${patId}')">✏️ Modifier</button>`:''}
        </div>
        ${items.map(([k,label]) => e[k] ? `
          <div style="margin-bottom:12px">
            <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:var(--muted);margin-bottom:4px">${label}</div>
            <div style="font-size:13.5px;line-height:1.6;white-space:pre-wrap;padding:10px 14px;background:var(--bg);border-radius:7px">${UI.esc(e[k])}</div>
          </div>` : '').join('')}
        ${!Object.values(e).some(v=>v) ? `<div class="empty-state" style="padding:30px"><div class="empty-ico">📋</div><div class="empty-title">Examen non renseigné</div></div>` : ''}
      </div>
      <div class="card">
        <div class="card-title"><span class="ico">🩺</span> Diagnostic & Hypothèses
          ${canEdit?`<button class="btn btn-ghost btn-sm" style="margin-left:auto" onclick="Dossier.editDiagnostic('${patId}')">✏️ Modifier</button>`:''}
        </div>
        <div style="margin-bottom:14px">
          <div class="il" style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:var(--muted);margin-bottom:6px">Diagnostic retenu</div>
          <div style="padding:12px 16px;background:var(--navy);border-radius:8px;color:#fff;font-size:14px;font-weight:600;line-height:1.5">${UI.esc(d.diagnostic||'Non renseigné')}</div>
        </div>
        <div>
          <div class="il" style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:var(--muted);margin-bottom:6px">Hypothèses diagnostiques</div>
          <div style="padding:12px 16px;background:var(--amber-light);border-radius:8px;font-size:13px;line-height:1.7;white-space:pre-wrap">${UI.esc(d.hypotheses||'Non renseignées')}</div>
        </div>
      </div>`;
  },

  editExamen(patId) {
    DB.getByIndex('dossiers','patientId',patId).then(d => {
      const e = (d||{}).examenClinique || {};
      UI.modal(`
        <div class="modal-title">🩺 Examen clinique</div>
        ${[['sg','État général (AEG, fièvre, pâleur, ictère, œdèmes, adénopathies)'],['cv','Cardiovasculaire (TA, FC, bruits du cœur, souffles, TRC)'],['respi','Respiratoire (FR, SpO2, MV, crépitants, sibilants)'],['abdominal','Abdominal (douleur, hépatomégalie, splénomégalie, TR)'],['neuro','Neurologique (conscience, GCS, déficit, méningé, ROT)'],['cutane','Cutané-muqueux (éruption, ictère, cyanose, cicatrices)'],['autres','Autres (ostéo-articulaire, ORL, ophtalmo…)']].map(([k,l])=>`
          <div class="form-group" style="margin-bottom:10px">
            <label class="form-label">${l}</label>
            <textarea class="form-textarea" id="ex-${k}" rows="2">${UI.esc(e[k]||'')}</textarea>
          </div>`).join('')}
        <div class="modal-actions">
          <button class="btn btn-ghost" onclick="UI.closeModal()">Annuler</button>
          <button class="btn btn-primary" onclick="Dossier.saveExamen('${patId}')">Enregistrer</button>
        </div>`, 'modal-lg');
    });
  },

  async saveExamen(patId) {
    let d = await DB.getByIndex('dossiers','patientId',patId) || { patientId: patId };
    d.examenClinique = { sg: document.getElementById('ex-sg').value.trim(), cv: document.getElementById('ex-cv').value.trim(), respi: document.getElementById('ex-respi').value.trim(), abdominal: document.getElementById('ex-abdominal').value.trim(), neuro: document.getElementById('ex-neuro').value.trim(), cutane: document.getElementById('ex-cutane').value.trim(), autres: document.getElementById('ex-autres').value.trim() };
    d.updatedAt = UI.today();
    await DB.put('dossiers', d);
    UI.closeModal(); UI.toast('Examen clinique enregistré ✓', 'success');
    const patient = await DB.getById('patients', patId);
    await this.renderTab('examen', patId, patient, d);
  },

  editDiagnostic(patId) {
    DB.getByIndex('dossiers','patientId',patId).then(d => {
      UI.modal(`
        <div class="modal-title">🩺 Diagnostic & Hypothèses</div>
        <div class="form-group" style="margin-bottom:12px">
          <label class="form-label">Diagnostic retenu</label>
          <textarea class="form-textarea" id="d-diag" rows="3">${UI.esc((d||{}).diagnostic||'')}</textarea>
        </div>
        <div class="form-group">
          <label class="form-label">Hypothèses diagnostiques</label>
          <textarea class="form-textarea" id="d-hyp" rows="4">${UI.esc((d||{}).hypotheses||'')}</textarea>
        </div>
        <div class="modal-actions">
          <button class="btn btn-ghost" onclick="UI.closeModal()">Annuler</button>
          <button class="btn btn-primary" onclick="Dossier.saveDiagnostic('${patId}')">Enregistrer</button>
        </div>`);
    });
  },

  async saveDiagnostic(patId) {
    let d = await DB.getByIndex('dossiers','patientId',patId) || { patientId: patId };
    d.diagnostic = document.getElementById('d-diag').value.trim();
    d.hypotheses = document.getElementById('d-hyp').value.trim();
    d.updatedAt = UI.today();
    await DB.put('dossiers', d);
    UI.closeModal(); UI.toast('Diagnostic enregistré ✓', 'success');
    const patient = await DB.getById('patients', patId);
    await this.renderTab('examen', patId, patient, d);
  },

  // ── Tab: Constantes ──
  async renderConstantes(patId) {
    const items = (await DB.getAllByIndex('constantes','patientId',patId)).sort((a,b)=>(b.date+b.heure)>(a.date+a.heure)?1:-1);
    const canEdit = Auth.can('write');
    document.getElementById('tab-content').innerHTML = `
      <div class="card" style="margin-bottom:14px">
        <div class="card-title"><span class="ico">➕</span> Saisir les constantes du jour</div>
        <div class="constantes-form">
          ${[['c-ta','TA (mmHg)','ex: 120/80'],['c-fc','FC (bpm)','ex: 80'],['c-fr','FR (/min)','ex: 18'],['c-temp','T° (°C)','ex: 37.2'],['c-spo2','SpO₂ (%)','ex: 97'],['c-poids','Poids (kg)','ex: 68'],['c-diurese','Diurèse (mL/24h)','ex: 1200'],['c-glasgow','Glasgow (3-15)','ex: 15'],['c-glycemie','Glycémie (g/L)','ex: 1.2']].map(([id,lbl,ph])=>
            `<div class="const-group"><label class="const-label">${lbl}</label><input class="const-input" id="${id}" placeholder="${ph}"/></div>`).join('')}
        </div>
        <div style="display:flex;gap:8px">
          <div class="form-group" style="flex:1"><label class="form-label">Date</label><input class="form-input" type="date" id="c-date" value="${UI.today()}"/></div>
          <div class="form-group"><label class="form-label">Heure</label><input class="form-input" type="time" id="c-heure" value="08:00"/></div>
          ${canEdit?`<div style="display:flex;align-items:flex-end"><button class="btn btn-primary" onclick="Dossier.addConstante('${patId}')">Enregistrer</button></div>`:''}
        </div>
      </div>
      <div class="card">
        <div class="card-title"><span class="ico">📊</span> Historique des constantes (${items.length})</div>
        ${items.length === 0 ? `<div class="empty-state" style="padding:24px"><div class="empty-ico">📊</div><div class="empty-title">Aucune constante enregistrée</div></div>` :
          `<div class="table-wrap"><table class="data-table">
            <thead><tr><th>Date</th><th>Heure</th><th>TA (mmHg)</th><th>FC (bpm)</th><th>FR</th><th>T° (°C)</th><th>SpO₂ (%)</th><th>Poids (kg)</th><th>Diurèse</th><th>Glasgow</th><th>Glycémie</th>${canEdit?'<th></th>':''}</tr></thead>
            <tbody>${items.map(c=>`<tr>
              <td>${c.date}</td><td>${c.heure||'—'}</td>
              <td class="${UI.taClass(c.ta)}">${c.ta||'—'}</td>
              <td class="${UI.fcClass(c.fc)}">${c.fc||'—'}</td>
              <td class="${UI.fcClass(c.fr)}">${c.fr||'—'}</td>
              <td class="${UI.tempClass(c.temp)}">${c.temp||'—'}</td>
              <td class="${UI.spo2Class(c.spo2)}">${c.spo2||'—'}</td>
              <td>${c.poids||'—'}</td><td>${c.diurese||'—'}</td>
              <td class="${parseInt(c.glasgow)<13?'val-alert':''}">${c.glasgow||'—'}</td>
              <td>${c.glycemie||'—'}</td>
              ${canEdit?`<td><button class="btn btn-danger btn-xs" onclick="Dossier.deleteItem('constantes','${c.id}','constantes','${patId}')">✕</button></td>`:''}
            </tr>`).join('')}</tbody>
          </table></div>`}
      </div>`;
  },

  async addConstante(patId) {
    const data = { patientId: patId, date: document.getElementById('c-date').value, heure: document.getElementById('c-heure').value, ta: document.getElementById('c-ta').value.trim(), fc: document.getElementById('c-fc').value.trim(), fr: document.getElementById('c-fr').value.trim(), temp: document.getElementById('c-temp').value.trim(), spo2: document.getElementById('c-spo2').value.trim(), poids: document.getElementById('c-poids').value.trim(), diurese: document.getElementById('c-diurese').value.trim(), glasgow: document.getElementById('c-glasgow').value.trim(), glycemie: document.getElementById('c-glycemie').value.trim(), createdBy: Auth.current()?.id };
    if (!data.ta && !data.fc) { UI.toast('Entrez au moins la TA ou la FC', 'error'); return; }
    await DB.put('constantes', data);
    UI.toast('Constantes enregistrées ✓', 'success');
    await this.renderConstantes(patId);
  },

  // ── Tab: Biologie ──
  async renderBiologie(patId) {
    const items = (await DB.getAllByIndex('biologie','patientId',patId)).sort((a,b)=>b.date>a.date?1:-1);
    const canEdit = Auth.can('write');
    const labTypes = ['NFS','Ionogramme','BHC','Ferritine','Triglycerides','Fibrinogene','CRP/VS','Hémostase','ECBU','Hémoculture','Sérologies','PCR BK','Autre'];
    document.getElementById('tab-content').innerHTML = `
      ${canEdit?`<div class="card" style="margin-bottom:14px">
        <div class="card-title"><span class="ico">➕</span> Ajouter un bilan biologique</div>
        <div class="form-grid">
          <div class="form-group"><label class="form-label">Date</label><input class="form-input" type="date" id="bio-date" value="${UI.today()}"/></div>
          <div class="form-group"><label class="form-label">Type de bilan</label>
            <select class="form-select" id="bio-type">${labTypes.map(t=>`<option>${t}</option>`).join('')}</select></div>
          <div class="form-group full"><label class="form-label">Résultats (format: Paramètre: valeur, séparés par virgule ou ligne)</label><textarea class="form-textarea" id="bio-res" rows="3" placeholder="Hb: 9.8 g/dL&#10;GB: 11.2 G/L&#10;Plaquettes: 245 G/L"></textarea></div>
          <div class="form-group full"><label class="form-label">Interprétation</label><textarea class="form-textarea" id="bio-interp" rows="2"></textarea></div>
        </div>
        <div class="modal-actions" style="border-top:none;margin-top:10px;padding-top:0">
          <button class="btn btn-primary" onclick="Dossier.addBiologie('${patId}')">Enregistrer</button>
        </div>
      </div>`:''}
      <div class="card">
        <div class="card-title"><span class="ico">🔬</span> Résultats biologiques (${items.length})</div>
        ${items.length===0?`<div class="empty-state" style="padding:24px"><div class="empty-ico">🔬</div><div class="empty-title">Aucun bilan enregistré</div></div>`:
          items.map(b=>`
            <div style="margin-bottom:16px;padding:14px;background:var(--bg);border-radius:8px;border:1.5px solid var(--border)">
              <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px">
                <div><strong style="font-size:13.5px">${UI.esc(b.type)}</strong> <span style="font-size:12px;color:var(--muted)">— ${b.date}</span></div>
                ${canEdit?`<button class="btn btn-danger btn-xs" onclick="Dossier.deleteItem('biologie','${b.id}','biologie','${patId}')">✕</button>`:''}
              </div>
              <div class="lab-grid">${Object.entries(b.resultats||{}).map(([k,v])=>`<div class="lab-item"><div class="lab-name">${UI.esc(k)}</div><div class="lab-val">${UI.esc(v)}</div></div>`).join('')}</div>
              ${b.interpretation?`<div style="margin-top:10px;padding:8px 12px;background:${b.interpretation.includes('ANORM')||b.interpretation.includes('SÉVÈRE')||b.interpretation.includes('MAJEURE')?'var(--rose-light)':'var(--amber-light)'};border-radius:6px;font-size:12.5px;color:var(--text)">💬 ${UI.esc(b.interpretation)}</div>`:''}
            </div>`).join('')}
      </div>`;
  },

  async addBiologie(patId) {
    const resText = document.getElementById('bio-res').value.trim();
    const resultats = {};
    resText.split(/\n|,/).forEach(line => {
      const [k,...vs] = line.split(':');
      if (k && vs.length) resultats[k.trim()] = vs.join(':').trim();
    });
    const data = { patientId: patId, date: document.getElementById('bio-date').value, type: document.getElementById('bio-type').value, resultats, interpretation: document.getElementById('bio-interp').value.trim(), createdBy: Auth.current()?.id };
    await DB.put('biologie', data);
    UI.toast('Bilan enregistré ✓', 'success');
    await this.renderBiologie(patId);
  },

  // ── Tab: Imagerie ──
  async renderImagerie(patId) {
    const items = (await DB.getAllByIndex('imagerie','patientId',patId)).sort((a,b)=>b.date>a.date?1:-1);
    const canEdit = Auth.can('write');
    document.getElementById('tab-content').innerHTML = `
      ${canEdit?`<div class="card" style="margin-bottom:14px">
        <div class="card-title"><span class="ico">➕</span> Ajouter un examen d'imagerie</div>
        <div class="form-grid">
          <div class="form-group"><label class="form-label">Date</label><input class="form-input" type="date" id="img-date" value="${UI.today()}"/></div>
          <div class="form-group"><label class="form-label">Type d'examen</label>
            <select class="form-select" id="img-type"><option>Radiographie thorax</option><option>Échographie abdominale</option><option>TDM thoraco-abdominal</option><option>TDM cérébral</option><option>IRM</option><option>Écho cardiaque</option><option>Écho pelvienne</option><option>Doppler veineux MI</option><option>Autre</option></select></div>
          <div class="form-group full"><label class="form-label">Résultats / Description</label><textarea class="form-textarea" id="img-res" rows="3"></textarea></div>
          <div class="form-group full"><label class="form-label">Conclusion</label><input class="form-input" id="img-concl"/></div>
        </div>
        <div class="modal-actions" style="border-top:none;margin-top:10px;padding-top:0">
          <button class="btn btn-primary" onclick="Dossier.addImagerie('${patId}')">Enregistrer</button>
        </div>
      </div>`:''}
      <div class="card">
        <div class="card-title"><span class="ico">🩻</span> Examens d'imagerie (${items.length})</div>
        ${items.length===0?`<div class="empty-state" style="padding:24px"><div class="empty-ico">🩻</div><div class="empty-title">Aucun examen d'imagerie</div></div>`:
          items.map(i=>`
            <div style="margin-bottom:14px;padding:14px;background:var(--bg);border-radius:8px;border:1.5px solid var(--border)">
              <div style="display:flex;justify-content:space-between;margin-bottom:8px">
                <div><strong>${UI.esc(i.type)}</strong> <span style="color:var(--muted);font-size:12px">— ${i.date}</span></div>
                ${canEdit?`<button class="btn btn-danger btn-xs" onclick="Dossier.deleteItem('imagerie','${i.id}','imagerie','${patId}')">✕</button>`:''}
              </div>
              <div style="font-size:13px;line-height:1.6;white-space:pre-wrap">${UI.esc(i.resultat||'')}</div>
              ${i.conclusion?`<div style="margin-top:8px;font-weight:600;font-size:13px;color:var(--navy)">→ ${UI.esc(i.conclusion)}</div>`:''}
            </div>`).join('')}
      </div>`;
  },

  async addImagerie(patId) {
    await DB.put('imagerie', { patientId: patId, date: document.getElementById('img-date').value, type: document.getElementById('img-type').value, resultat: document.getElementById('img-res').value.trim(), conclusion: document.getElementById('img-concl').value.trim(), createdBy: Auth.current()?.id });
    UI.toast('Examen enregistré ✓', 'success');
    await this.renderImagerie(patId);
  },

  // ── Tab: Traitement ──
  async renderTraitement(patId) {
    const items = (await DB.getAllByIndex('traitements','patientId',patId)).sort((a,b)=>b.dateDebut>a.dateDebut?1:-1);
    const actifs = items.filter(t=>t.statut==='actif');
    const arretes = items.filter(t=>t.statut!=='actif');
    const canEdit = Auth.can('write');
    document.getElementById('tab-content').innerHTML = `
      ${canEdit?`<div class="card" style="margin-bottom:14px">
        <div class="card-title"><span class="ico">➕</span> Prescrire un traitement</div>
        <div class="form-grid">
          <div class="form-group full"><label class="form-label">Médicament <span class="req">*</span></label><input class="form-input" id="tr-med" placeholder="DCI du médicament"/></div>
          <div class="form-group"><label class="form-label">Posologie</label><input class="form-input" id="tr-pos" placeholder="ex: 500 mg"/></div>
          <div class="form-group"><label class="form-label">Voie</label>
            <select class="form-select" id="tr-voie"><option>PO</option><option>IV</option><option>IM</option><option>SC</option><option>Inhalée</option><option>Locale</option></select></div>
          <div class="form-group"><label class="form-label">Fréquence</label><input class="form-input" id="tr-freq" placeholder="ex: 2×/j au repas"/></div>
          <div class="form-group"><label class="form-label">Date de début</label><input class="form-input" type="date" id="tr-debut" value="${UI.today()}"/></div>
        </div>
        <div class="modal-actions" style="border-top:none;margin-top:10px;padding-top:0">
          <button class="btn btn-primary" onclick="Dossier.addTraitement('${patId}')">Prescrire</button>
        </div>
      </div>`:''}
      <div class="card">
        <div class="card-title"><span class="ico">💊</span> Traitements actifs (${actifs.length})</div>
        ${actifs.length===0?`<div style="color:var(--muted);font-size:13px">Aucun traitement actif</div>`:
          actifs.map(t=>`
            <div class="med-item med-active">
              <div style="flex:1">
                <div class="med-name">${UI.esc(t.medicament)}</div>
                <div class="med-detail">${UI.esc(t.posologie||'')} — ${UI.esc(t.voie||'')} — ${UI.esc(t.frequence||'')} — Depuis le ${t.dateDebut}</div>
              </div>
              ${canEdit?`<button class="btn btn-danger btn-xs" onclick="Dossier.stopTraitement('${t.id}','${patId}')">⏹ Arrêter</button>
              <button class="btn btn-danger btn-xs" onclick="Dossier.deleteItem('traitements','${t.id}','traitement','${patId}')">✕</button>`:''}
            </div>`).join('')}
        ${arretes.length>0?`<div style="margin-top:14px;border-top:1px solid var(--border);padding-top:12px"><div class="card-title" style="margin-bottom:10px;border:none;padding:0;font-size:13px">Traitements arrêtés</div>${arretes.map(t=>`<div class="med-item med-stopped"><div style="flex:1"><div class="med-name">${UI.esc(t.medicament)}</div><div class="med-detail">${UI.esc(t.posologie||'')} ${UI.esc(t.voie||'')} — ${t.dateDebut} → ${t.dateFin||'?'}</div></div></div>`).join('')}</div>`:''}
      </div>`;
  },

  async addTraitement(patId) {
    const med = document.getElementById('tr-med').value.trim();
    if (!med) { UI.toast('Entrez le nom du médicament', 'error'); return; }
    await DB.put('traitements', { patientId: patId, medicament: med, posologie: document.getElementById('tr-pos').value.trim(), voie: document.getElementById('tr-voie').value, frequence: document.getElementById('tr-freq').value.trim(), dateDebut: document.getElementById('tr-debut').value, statut: 'actif', prescripteurId: Auth.current()?.id });
    UI.toast('Traitement prescrit ✓', 'success');
    await this.renderTraitement(patId);
  },

  async stopTraitement(tId, patId) {
    const t = await DB.getById('traitements', tId);
    if (t) { t.statut = 'arrêté'; t.dateFin = UI.today(); await DB.put('traitements', t); }
    UI.toast('Traitement arrêté', 'info');
    await this.renderTraitement(patId);
  },

  // ── Tab: Notes d'évolution ──
  async renderNotes(patId) {
    const items = (await DB.getAllByIndex('notes','patientId',patId)).sort((a,b)=>(b.date+b.heure)>(a.date+a.heure)?1:-1);
    const canEdit = Auth.can('write');
    const u = Auth.current();
    const noteTypes = ['évolution','visite senior','garde','consultation spécialisée','observation entrée','résumé sortie'];
    document.getElementById('tab-content').innerHTML = `
      ${canEdit?`<div class="card" style="margin-bottom:14px">
        <div class="card-title"><span class="ico">✍️</span> Nouvelle note</div>
        <div class="form-grid">
          <div class="form-group"><label class="form-label">Date</label><input class="form-input" type="date" id="n-date" value="${UI.today()}"/></div>
          <div class="form-group"><label class="form-label">Heure</label><input class="form-input" type="time" id="n-heure" value="${new Date().toTimeString().slice(0,5)}"/></div>
          <div class="form-group"><label class="form-label">Type</label>
            <select class="form-select" id="n-type">${noteTypes.map(t=>`<option>${t}</option>`).join('')}</select></div>
          <div class="form-group full"><label class="form-label">Contenu de la note <span class="req">*</span></label><textarea class="form-textarea" id="n-texte" rows="5" placeholder="Observation clinique, résultats, décisions thérapeutiques, évolution..."></textarea></div>
        </div>
        <div class="modal-actions" style="border-top:none;margin-top:10px;padding-top:0">
          <button class="btn btn-primary" onclick="Dossier.addNote('${patId}')">Enregistrer la note</button>
        </div>
      </div>`:''}
      <div class="card">
        <div class="card-title"><span class="ico">📝</span> Notes d'évolution (${items.length})</div>
        ${items.length===0?`<div class="empty-state" style="padding:30px"><div class="empty-ico">📝</div><div class="empty-title">Aucune note</div></div>`:
          items.map(n=>`
            <div class="note-item">
              <div class="note-header">
                <span class="note-date">🗓 ${n.date} ${n.heure||''}</span>
                <span class="note-author">— ${UI.esc(n.auteurNom||'?')}</span>
                <span class="note-type">${UI.esc(n.type||'évolution')}</span>
                ${canEdit?`<button class="btn btn-danger btn-xs" style="margin-left:auto" onclick="Dossier.deleteItem('notes','${n.id}','notes','${patId}')">✕</button>`:''}
              </div>
              <div class="note-text">${UI.esc(n.texte)}</div>
            </div>`).join('')}
      </div>`;
  },

  async addNote(patId) {
    const texte = document.getElementById('n-texte').value.trim();
    if (!texte) { UI.toast('La note ne peut pas être vide', 'error'); return; }
    const u = Auth.current();
    await DB.put('notes', { patientId: patId, date: document.getElementById('n-date').value, heure: document.getElementById('n-heure').value, type: document.getElementById('n-type').value, texte, auteurId: u?.id, auteurNom: `Dr ${u?.prenom} ${u?.nom} (${u?.role})` });
    UI.toast('Note enregistrée ✓', 'success');
    await this.renderNotes(patId);
  },

  async deleteItem(store, itemId, tab, patId) {
    await DB.del(store, itemId);
    UI.toast('Supprimé', 'info');
    const patient = await DB.getById('patients', patId);
    const dossier = await DB.getByIndex('dossiers','patientId',patId) || {};
    await this.renderTab(tab, patId, patient, dossier);
  }
};
