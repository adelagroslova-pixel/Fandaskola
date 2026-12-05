// Synchronizace pokroku mezi zařízeními (Firebase). Bez CONFIG nebo bez internetu
// aplikace funguje dál jen s daty v zařízení.
const CONFIG = {
  apiKey: "AIzaSyC74Gp0b2qgmVPt8wVVc7NfKLywn551xzE",
  authDomain: "danskola-e8355.firebaseapp.com",
  projectId: "danskola-e8355",
  storageBucket: "danskola-e8355.firebasestorage.app",
  messagingSenderId: "684227083655",
  appId: "1:684227083655:web:f71d3baf5a23fd3fd26722"
};

const FB = window.__FB_BASE || 'https://www.gstatic.com/firebasejs/12.19.0/';
const SKIP = /^(sync:|firebase|_)/;
const $ = id => document.getElementById(id);

function jget(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d } catch (e) { return d } }
function jset(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) {} }
function current() {
  const o = {};
  for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (!SKIP.test(k)) o[k] = localStorage.getItem(k) }
  return o;
}
// Zjistí, co se v zařízení změnilo od minula, a označí to časem změny.
function markLocal() {
  const cur = current(), last = jget('sync:last', {}), meta = jget('sync:meta', {}), now = Date.now(), changed = [];
  for (const k in cur) if (cur[k] !== last[k]) { meta[k] = now; last[k] = cur[k]; changed.push(k) }
  jset('sync:meta', meta); jset('sync:last', last);
  return changed;
}

let state = 'off', detail = '', api = null, user = null, busy = false;
const listeners = [];
function setState(s, d) { state = s; detail = d || ''; listeners.forEach(f => f()); renderBox() }

async function loadApi() {
  if (api) return api;
  const [app, auth, fs] = await Promise.all([import(FB + 'firebase-app.js'), import(FB + 'firebase-auth.js'), import(FB + 'firebase-firestore.js')]);
  const a = app.initializeApp(CONFIG);
  api = { auth: auth.getAuth(a), A: auth, db: fs.getFirestore(a), F: fs };
  return api;
}

async function syncNow() {
  if (!user || busy) return;
  busy = true;
  try {
    const { db, F } = api, ref = F.doc(db, 'users', user.uid);
    markLocal();
    const snap = await F.getDoc(ref);
    const items = (snap.exists() && snap.data().items) || {};
    const meta = jget('sync:meta', {}), last = jget('sync:last', {});
    const first = localStorage.getItem('sync:uid') !== user.uid; // první přihlášení na tomto zařízení: přednost má účet
    let changedHere = false;
    for (const k in items) {
      const r = items[k];
      if (!r || typeof r.v !== 'string') continue;
      if (first || (r.t || 0) > (meta[k] || 0)) {
        if (localStorage.getItem(k) !== r.v) { localStorage.setItem(k, r.v); changedHere = true }
        meta[k] = r.t || Date.now(); last[k] = r.v;
      }
    }
    const up = {}, cur = current();
    for (const k in cur) if (!items[k] || (meta[k] || 0) > (items[k].t || 0)) up[k] = { v: cur[k], t: meta[k] || Date.now() };
    jset('sync:meta', meta); jset('sync:last', last);
    if (Object.keys(up).length) await F.setDoc(ref, { items: up }, { merge: true });
    localStorage.setItem('sync:uid', user.uid);
    jset('sync:time', Date.now());
    setState('ok');
    if (changedHere) {
      if (!sessionStorage.getItem('sync:reloaded')) { sessionStorage.setItem('sync:reloaded', '1'); location.reload(); return }
    } else sessionStorage.removeItem('sync:reloaded');
  } catch (e) {
    setState('error', navigator.onLine === false ? 'Bez internetu – uloží se, až budeš online.' : 'Synchronizace se nepovedla, zkusí to znovu.');
  } finally { busy = false }
}

async function push() {
  if (!user || busy) return;
  const changed = markLocal();
  if (!changed.length) return;
  busy = true;
  try {
    const { db, F } = api, meta = jget('sync:meta', {}), up = {};
    changed.forEach(k => { const v = localStorage.getItem(k); if (v != null) up[k] = { v, t: meta[k] } });
    await F.setDoc(F.doc(db, 'users', user.uid), { items: up }, { merge: true });
    jset('sync:time', Date.now()); setState('ok');
  } catch (e) {
    const last = jget('sync:last', {}); changed.forEach(k => delete last[k]); jset('sync:last', last); // zkusí znovu příště
    setState('error', 'Bez internetu – uloží se, až budeš online.');
  } finally { busy = false }
}

const MSG = {
  'auth/invalid-credential': 'Špatný e-mail nebo heslo.', 'auth/wrong-password': 'Špatné heslo.',
  'auth/user-not-found': 'Takový účet neexistuje.', 'auth/invalid-email': 'E-mail nemá správný tvar.',
  'auth/too-many-requests': 'Moc pokusů. Zkus to za pár minut.', 'auth/network-request-failed': 'Chybí internet.'
};

async function start() {
  if (!CONFIG) { setState('off'); return }
  setState('loading');
  try { await loadApi() } catch (e) { setState('error', 'Bez internetu – synchronizace se zapne, až budeš online.'); window.addEventListener('online', start, { once: true }); return }
  api.A.onAuthStateChanged(api.auth, u => { user = u; if (u) { setState('loading'); syncNow() } else setState('signedout') });
  setInterval(() => { if (user) push() }, 5000);
  document.addEventListener('visibilitychange', () => { if (!user) return; document.visibilityState === 'visible' ? syncNow() : push() });
  window.addEventListener('pagehide', () => { if (user) push() });
  window.addEventListener('online', () => { if (user) syncNow() });
}

// ---------- panel na úvodní stránce (#syncBox) ----------
function ago(t) { if (!t) return ''; const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'právě teď' : m < 60 ? `před ${m} min` : `před ${Math.round(m / 60)} h` }
function renderBox() {
  const box = $('syncBox'); if (!box) return;
  if (state === 'off') { box.innerHTML = '<p class="lead">Synchronizace zatím není zapnutá. Pokrok zůstává v tomhle zařízení.</p>'; return }
  if (state === 'loading') { box.innerHTML = '<p class="lead">Připojuji…</p>'; return }
  if (state === 'signedout' || (!user && state === 'error')) {
    box.innerHTML = `<p class="lead">Přihlas se a pokrok se bude sám přenášet mezi telefonem, tabletem a počítačem.${detail ? ' ' + detail : ''}</p>
    <form id="sgForm" class="sg"><label>E-mail<input id="sgMail" type="email" autocomplete="username" required></label>
    <label>Heslo<input id="sgPw" type="password" autocomplete="current-password" required></label>
    <div class="row"><button class="btn" type="submit">Přihlásit</button><button class="btn ghost" type="button" id="sgReset">Zapomenuté heslo</button></div></form><p class="msg" id="sgMsg" aria-live="polite"></p>`;
    $('sgForm').onsubmit = async e => {
      e.preventDefault(); const m = $('sgMsg'); m.textContent = 'Přihlašuji…';
      try { await api.A.signInWithEmailAndPassword(api.auth, $('sgMail').value.trim(), $('sgPw').value) }
      catch (err) { m.textContent = MSG[err.code] || 'Přihlášení se nepovedlo.' }
    };
    $('sgReset').onclick = async () => {
      const m = $('sgMsg'), mail = $('sgMail').value.trim();
      if (!mail) { m.textContent = 'Nejdřív napiš svůj e-mail.'; return }
      try { await api.A.sendPasswordResetEmail(api.auth, mail); m.textContent = 'Na e-mail ti přišel odkaz na nové heslo.' }
      catch (err) { m.textContent = MSG[err.code] || 'Nepodařilo se poslat e-mail.' }
    };
    return;
  }
  const mail = user && user.email ? user.email.replace(/[&<>"']/g, '') : '';
  box.innerHTML = `<p class="lead">${state === 'error' ? detail : 'Synchronizováno ' + ago(jget('sync:time', 0)) + '.'} Účet: <b>${mail}</b>.</p>
  <div class="row"><button class="btn" type="button" id="sgNow">Synchronizovat teď</button><button class="btn ghost" type="button" id="sgOut">Odhlásit</button></div>`;
  $('sgNow').onclick = () => { setState('loading'); syncNow() };
  $('sgOut').onclick = () => api.A.signOut(api.auth);
}
setInterval(() => { if (state === 'ok') renderBox() }, 60000);

window.uceniSync = { onChange: f => listeners.push(f), state: () => state };
start();
