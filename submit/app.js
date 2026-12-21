import { firebaseConfig } from './firebase-config.js';

const $ = (sel, root = document) => root.querySelector(sel);
const el = (tag, cls, text) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
};

const state = {
  defs: new Map(),        // id -> { id, name, icon }
  levels: [],             // [{ id, difficulty, submittedBy, createdAt }]
  selected: null,
  isMod: false,
  user: null,
  tab: 'submit',
};

// ---------------------------------------------------------------- ventanas ----

function openModal({ title, body, kind = '', buttons, form }) {
  return new Promise((resolve) => {
    const root = $('#modal-root');
    const overlay = el('div', 'overlay');
    const dlg = el('div', 'panel dialog ' + kind);
    dlg.setAttribute('role', 'dialog');
    dlg.setAttribute('aria-modal', 'true');
    const h = el('h2', 'gold', title);
    h.id = 'dlg-title';
    dlg.setAttribute('aria-labelledby', 'dlg-title');
    dlg.appendChild(h);
    (Array.isArray(body) ? body : [body]).filter(Boolean).forEach((t) => dlg.appendChild(el('p', '', t)));
    if (form) dlg.appendChild(form);

    const btns = el('div', 'btns');
    const close = (value) => {
      document.removeEventListener('keydown', onKey);
      overlay.remove();
      resolve(value);
    };
    buttons.forEach((b) => {
      const btn = el('button', 'gd-btn ' + (b.cls || ''), b.label);
      btn.type = 'button';
      btn.addEventListener('click', () => close(b.value));
      btns.appendChild(btn);
    });
    dlg.appendChild(btns);
    overlay.appendChild(dlg);
    root.appendChild(overlay);

    const cancelValue = buttons.find((b) => b.cancel)?.value ?? buttons[0].value;
    const onKey = (e) => { if (e.key === 'Escape') close(cancelValue); };
    document.addEventListener('keydown', onKey);
    const first = dlg.querySelector('input') || dlg.querySelector('button');
    first?.focus();
  });
}

const showAlert = (title, body, kind = '') =>
  openModal({ title, body, kind, buttons: [{ label: 'OK', value: true }] });

const showConfirm = (title, body) =>
  openModal({
    title, body, kind: 'error',
    buttons: [
      { label: 'Cancelar', value: false, cls: 'grey', cancel: true },
      { label: 'Borrar', value: true, cls: 'red' },
    ],
  });

// ------------------------------------------------------------- dificultades ----

async function loadDefs() {
  const url = new URL('../difficulties.json', location.href);
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) throw new Error('No se pudo leer difficulties.json (HTTP ' + res.status + ')');
  const data = await res.json();
  const defs = data.difficulties || {};
  Object.keys(defs).forEach((id) => {
    const d = defs[id] || {};
    state.defs.set(id, {
      id,
      name: d.name || id,
      icon: d.icon ? new URL(d.icon, url).href : '',
    });
  });
}

function faceNode(def) {
  if (def && def.icon) {
    const img = el('img', 'face');
    img.src = def.icon;
    img.alt = '';
    img.loading = 'lazy';
    return img;
  }
  return el('div', 'face', ((def && def.name) || '?').charAt(0).toUpperCase());
}

function renderPicker() {
  const picker = $('#picker');
  picker.replaceChildren();
  if (!state.defs.size) {
    picker.appendChild(el('p', 'meta', 'Todavia no hay dificultades disponibles.'));
    return;
  }
  state.defs.forEach((def) => {
    const b = el('button', 'diff');
    b.type = 'button';
    b.setAttribute('role', 'radio');
    b.setAttribute('aria-checked', String(state.selected === def.id));
    b.dataset.id = def.id;
    b.appendChild(faceNode(def));
    b.appendChild(el('span', '', def.name));
    b.addEventListener('click', () => {
      state.selected = def.id;
      renderPicker();
    });
    picker.appendChild(b);
  });
}

// ------------------------------------------------------------------- lista ----

function renderList() {
  const list = $('#list');
  const term = $('#search').value.trim().toLowerCase();
  list.replaceChildren();
  $('#count').textContent = String(state.levels.length);

  const rows = state.levels.filter((l) => {
    const name = (state.defs.get(l.difficulty)?.name || l.difficulty).toLowerCase();
    return !term || l.id.includes(term) || name.includes(term);
  });

  if (!rows.length) {
    list.appendChild(el('div', 'empty', term ? 'No hay resultados.' : 'Todavia no hay dificultades enviadas.'));
    return;
  }

  rows.forEach((l) => {
    const def = state.defs.get(l.difficulty);
    const cell = el('div', 'cell');
    cell.appendChild(faceNode(def || { name: l.difficulty }));

    const info = el('div');
    info.appendChild(el('div', 'title', def ? def.name : l.difficulty));
    const meta = el('div', 'meta');
    const parts = ['ID: ' + l.id];
    if (l.submittedBy) parts.push('por ' + l.submittedBy);
    if (l.createdAt) parts.push(l.createdAt.toLocaleDateString('es'));
    meta.textContent = parts.join('  |  ');
    info.appendChild(meta);
    cell.appendChild(info);

    const actions = el('div', 'actions');
    const view = el('a', 'gd-btn small grey', 'Ver nivel');
    view.href = 'https://gdbrowser.com/' + encodeURIComponent(l.id);
    view.target = '_blank';
    view.rel = 'noopener noreferrer';
    actions.appendChild(view);
    if (state.isMod) {
      const del = el('button', 'gd-btn small red', 'Borrar');
      del.type = 'button';
      del.addEventListener('click', () => deleteLevel(l));
      actions.appendChild(del);
    }
    cell.appendChild(actions);
    list.appendChild(cell);
  });
}

// ----------------------------------------------------------------- main -----

const cfgMissing = Object.values(firebaseConfig).some((v) => !v || String(v).startsWith('PEGA'));
let fb = null;   // { db, auth, fs, au }

function setTab(tab) {
  state.tab = tab;
  ['submit', 'list'].forEach((t) => {
    $('#view-' + t).hidden = t !== tab;
    const b = $('#tab-' + t);
    b.classList.toggle('active', t === tab);
    b.setAttribute('aria-selected', String(t === tab));
  });
}

function renderAuth() {
  const box = $('#authbox');
  box.replaceChildren();
  if (!fb) return;
  if (state.user && state.isMod) {
    box.appendChild(el('span', 'outline', 'Moderador'));
    const out = el('button', 'gd-btn small grey', 'Salir');
    out.type = 'button';
    out.addEventListener('click', () => fb.au.signOut(fb.auth));
    box.appendChild(out);
  } else {
    const inn = el('button', 'gd-btn small', 'Moderador');
    inn.type = 'button';
    inn.addEventListener('click', openLogin);
    box.appendChild(inn);
  }
  $('#mod-strip').hidden = !state.isMod;
}

async function openLogin() {
  const form = el('div');
  const email = el('input', 'gd-input');
  email.type = 'email'; email.placeholder = 'Correo'; email.autocomplete = 'username'; email.setAttribute('aria-label', 'Correo');
  const pass = el('input', 'gd-input');
  pass.type = 'password'; pass.placeholder = 'Contrasena'; pass.autocomplete = 'current-password'; pass.setAttribute('aria-label', 'Contrasena');
  pass.style.marginTop = '10px';
  form.append(email, pass);

  const ok = await openModal({
    title: 'Moderador', body: 'Inicia sesion para poder borrar dificultades.', form,
    buttons: [
      { label: 'Cancelar', value: false, cls: 'grey', cancel: true },
      { label: 'Entrar', value: true },
    ],
  });
  if (!ok) return;
  try {
    await fb.au.signInWithEmailAndPassword(fb.auth, email.value.trim(), pass.value);
  } catch (e) {
    const bad = ['auth/invalid-credential', 'auth/wrong-password', 'auth/user-not-found', 'auth/invalid-email'];
    await showAlert('Error', bad.includes(e.code) ? 'Correo o contrasena incorrectos.' : 'No se pudo iniciar sesion (' + (e.code || e.message) + ').', 'error');
  }
}

async function deleteLevel(l) {
  const name = state.defs.get(l.difficulty)?.name || l.difficulty;
  const yes = await showConfirm('Borrar', ['Vas a borrar la dificultad «' + name + '» del nivel ' + l.id + '.', 'Despues se podra enviar una nueva para ese nivel.']);
  if (!yes) return;
  try {
    // Se borra el nivel y se deja una marca en "deleted": asi el mod del juego se entera del borrado
    // sin tener que volver a leer toda la lista.
    const batch = fb.fs.writeBatch(fb.db);
    batch.delete(fb.fs.doc(fb.db, 'levels', l.id));
    batch.set(fb.fs.doc(fb.db, 'deleted', l.id), { at: fb.fs.serverTimestamp() });
    await batch.commit();
  } catch (e) {
    await showAlert('Error', 'No se pudo borrar (' + (e.code || e.message) + ').', 'error');
  }
}

async function syncDefs() {
  try {
    const batch = fb.fs.writeBatch(fb.db);
    state.defs.forEach((d) => batch.set(fb.fs.doc(fb.db, 'difficulties', d.id), { name: d.name }));
    await batch.commit();
    await showAlert('Listo', 'Se sincronizaron ' + state.defs.size + ' dificultades. Ya se pueden enviar.');
  } catch (e) {
    await showAlert('Error', 'No se pudo sincronizar (' + (e.code || e.message) + '). Revisa que los ids usen solo minusculas, numeros y guiones.', 'error');
  }
}

async function submit(ev) {
  ev.preventDefault();
  const raw = $('#level-id').value.trim();
  if (!/^[0-9]{1,10}$/.test(raw) || Number(raw) < 1 || Number(raw) > 2147483647) {
    return showAlert('Error', 'Escribe un ID de nivel valido (solo numeros).', 'error');
  }
  const id = String(Number(raw));
  if (!state.selected) return showAlert('Error', 'Elige una dificultad.', 'error');

  const btn = $('#send');
  btn.disabled = true;
  try {
    const ref = fb.fs.doc(fb.db, 'levels', id);
    const existing = await fb.fs.getDoc(ref);
    if (existing.exists()) return duplicateError(id, existing.data().difficulty);

    const data = { difficulty: state.selected, createdAt: fb.fs.serverTimestamp() };
    const who = $('#who').value.trim();
    if (who) data.submittedBy = who.slice(0, 32);

    try {
      await fb.fs.setDoc(ref, data);
    } catch (e) {
      // Puede que alguien lo haya enviado justo antes, o que las dificultades no esten sincronizadas
      const again = await fb.fs.getDoc(ref);
      if (again.exists()) return duplicateError(id, again.data().difficulty);
      if (e.code === 'permission-denied') {
        return showAlert('Error', 'El servidor rechazo el envio. Puede que las dificultades aun no esten sincronizadas: avisa a un moderador.', 'error');
      }
      throw e;
    }
    const name = state.defs.get(state.selected)?.name || state.selected;
    $('#level-id').value = '';
    await showAlert('Enviado', 'El nivel ' + id + ' ahora tiene la dificultad «' + name + '».');
  } catch (e) {
    await showAlert('Error', 'No se pudo enviar (' + (e.code || e.message) + ').', 'error');
  } finally {
    btn.disabled = false;
  }
}

function duplicateError(id, diffId) {
  const name = state.defs.get(diffId)?.name || diffId;
  return showAlert('Error', ['El nivel ' + id + ' ya tiene la dificultad «' + name + '».', 'No se puede enviar otra hasta que un moderador la borre.'], 'error');
}

async function start() {
  $('#tab-submit').addEventListener('click', () => setTab('submit'));
  $('#tab-list').addEventListener('click', () => setTab('list'));
  $('#search').addEventListener('input', renderList);
  $('#form').addEventListener('submit', submit);
  $('#sync').addEventListener('click', syncDefs);

  if (cfgMissing) {
    $('#setup').hidden = false;
    return;
  }
  $('#app').hidden = false;

  try {
    await loadDefs();
  } catch (e) {
    await showAlert('Error', e.message, 'error');
  }
  renderPicker();

  const base = 'https://www.gstatic.com/firebasejs/10.14.1/';
  const [{ initializeApp }, fs, au] = await Promise.all([
    import(base + 'firebase-app.js'),
    import(base + 'firebase-firestore.js'),
    import(base + 'firebase-auth.js'),
  ]);
  const app = initializeApp(firebaseConfig);
  fb = { fs, au, db: fs.getFirestore(app), auth: au.getAuth(app) };

  fs.onSnapshot(
    fs.query(fs.collection(fb.db, 'levels'), fs.orderBy('createdAt', 'desc')),
    (snap) => {
      state.levels = snap.docs.map((d) => {
        const v = d.data();
        return {
          id: d.id,
          difficulty: v.difficulty,
          submittedBy: v.submittedBy || '',
          createdAt: v.createdAt && v.createdAt.toDate ? v.createdAt.toDate() : null,
        };
      });
      renderList();
    },
    (e) => {
      $('#list').replaceChildren(el('div', 'empty', 'No se pudo cargar la lista (' + (e.code || e.message) + ').'));
    }
  );

  au.onAuthStateChanged(fb.auth, async (user) => {
    state.user = user;
    state.isMod = false;
    if (user) {
      try {
        const snap = await fs.getDoc(fs.doc(fb.db, 'moderators', user.uid));
        state.isMod = snap.exists();
      } catch (e) { /* sin permiso = no es moderador */ }
      if (!state.isMod) {
        await au.signOut(fb.auth);
        await showAlert('Error', 'Esa cuenta no es de moderador.', 'error');
      }
    }
    renderAuth();
    renderList();
  });
  renderAuth();
  renderList();
}

start();
