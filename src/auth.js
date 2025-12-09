
// js/auth.js
// Local authentication (for demo). Passwords hashed+salted with PBKDF2 in browser and stored in localStorage.
// Also includes a mock Google sign-in popup (UI testing only).

const USERS_KEY = 'tt_users_v2';
const SESSION_KEY = 'tt_session_v2';

function loadUsers(){ try { return JSON.parse(localStorage.getItem(USERS_KEY) || '{}'); } catch(e){ return {}; } }
function saveUsers(u){ localStorage.setItem(USERS_KEY, JSON.stringify(u)); }
function saveSession(s){ localStorage.setItem(SESSION_KEY, JSON.stringify(s)); emitAuth(s); }
function clearSession(){ localStorage.removeItem(SESSION_KEY); emitAuth(null); }
function getSession(){ return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); }
function uidForEmail(email){ return btoa(email).replace(/=+$/,''); }

const listeners = [];
export function onAuthStateChanged(cb){ if(typeof cb==='function') { listeners.push(cb); cb(getSession()); } }
function emitAuth(s){ listeners.forEach(cb => { try{ cb(s); }catch(e){console.error(e)} }); }

// crypto helpers
async function hashPassword(password, saltB64=null){
  const enc = new TextEncoder();
  let salt;
  if(saltB64){
    salt = Uint8Array.from(atob(saltB64), c=>c.charCodeAt(0));
  } else {
    salt = crypto.getRandomValues(new Uint8Array(16));
  }
  const key = await crypto.subtle.importKey('raw', enc.encode(password), {name:'PBKDF2'}, false, ['deriveBits']);
  const derived = await crypto.subtle.deriveBits({ name:'PBKDF2', salt, iterations: 200000, hash: 'SHA-256' }, key, 256);
  const hash = new Uint8Array(derived);
  const hashB64 = btoa(String.fromCharCode(...hash));
  const saltB64Out = btoa(String.fromCharCode(...salt));
  return { salt: saltB64Out, hash: hashB64 };
}
async function verifyPassword(password, saltB64, expectedHash){
  const r = await hashPassword(password, saltB64);
  return r.hash === expectedHash;
}

// Public API
export async function signUpWithEmail(email, password, displayName=null){
  if(!email || !password) throw new Error('Email and password required');
  const users = loadUsers();
  const key = email.toLowerCase();
  if(users[key]) throw new Error('User already exists');
  const { salt, hash } = await hashPassword(password);
  const uid = uidForEmail(email);
  users[key] = { email, displayName: displayName || email.split('@')[0], salt, hash, uid, createdAt: new Date().toISOString() };
  saveUsers(users);
  const session = { email, displayName: users[key].displayName, uid };
  saveSession(session);
  return session;
}

export async function signInWithEmail(email, password){
  if(!email || !password) throw new Error('Email and password required');
  const users = loadUsers();
  const key = email.toLowerCase();
  const rec = users[key];
  if(!rec) throw new Error('User not found');
  const ok = await verifyPassword(password, rec.salt, rec.hash);
  if(!ok) throw new Error('Invalid credentials');
  const session = { email: rec.email, displayName: rec.displayName, uid: rec.uid };
  saveSession(session);
  return session;
}

export function signOut(){
  clearSession();
}

export function currentUser(){ return getSession(); }

// Mock Google sign-in (popup)
export function signInWithGoogleMock(){
  return new Promise((resolve, reject) => {
    const popup = window.open('', 'google-mock', 'width=420,height=520');
    if(!popup) return reject(new Error('Popup blocked'));
    const html = `
      <style>body{font-family:system-ui;padding:18px;background:#071226;color:#e6eef6}label{display:block;margin:10px 0 6px;color:#9aa6b2}input{width:100%;padding:10px;border-radius:8px;margin-bottom:8px;border:1px solid rgba(255,255,255,0.06);background:transparent;color:#e6eef6}button{padding:8px 12px;border-radius:8px;}</style>
      <h2>Mock Google Sign-In</h2>
      <p style="color:#9aa6b2">This is a simulated Google sign-in for UI testing.</p>
      <label>Name</label><input id="nm" />
      <label>Email</label><input id="em" />
      <div style="margin-top:12px"><button id="ok">Sign in</button> <button id="cancel">Cancel</button></div>
      <script>
        document.getElementById('ok').addEventListener('click', ()=> {
          const nm = document.getElementById('nm').value;
          const em = document.getElementById('em').value;
          if(!em.includes('@')) return alert('Enter email');
          window.opener.postMessage({ type:'google-mock-success', name: nm||em.split('@')[0], email: em }, '*');
          window.close();
        });
        document.getElementById('cancel').addEventListener('click', ()=> { window.opener.postMessage({ type:'google-mock-cancel' }, '*'); window.close(); });
      </script>
    `;
    popup.document.write(html);

    function onMessage(e){
      const d = e.data || {};
      if(d.type === 'google-mock-success'){
        window.removeEventListener('message', onMessage);
        // register user if not exists
        const users = loadUsers();
        const key = d.email.toLowerCase();
        const uid = uidForEmail(key);
        if(!users[key]){ users[key] = { email: d.email, displayName: d.name, uid, googleMock:true, createdAt: new Date().toISOString(), salt:null, hash:null }; saveUsers(users); }
        else { users[key].displayName = users[key].displayName || d.name; saveUsers(users); }
        const session = { email: d.email, displayName: d.name, uid };
        saveSession(session);
        resolve(session);
      } else if(d.type === 'google-mock-cancel'){
        window.removeEventListener('message', onMessage);
        reject(new Error('Cancelled'));
      }
    }
    window.addEventListener('message', onMessage);
  });
}
