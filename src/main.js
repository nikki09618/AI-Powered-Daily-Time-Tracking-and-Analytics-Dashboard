// js/main.js
import * as API from './api.js';
import * as AUTH from './auth.js';
import * as UI from './ui.js';
import * as CHARTS from './charts.js';

const q = UI.q;

// DOM nodes
const authSection = q('#auth');
const appSection = q('#app-screen');

const loginEmail = q('#login-email');
const loginPassword = q('#login-password');
const btnLogin = q('#btn-login');
const btnGoogle = q('#btn-google-login');
const signupName = q('#signup-name');
const signupEmail = q('#signup-email');
const signupPassword = q('#signup-password');
const btnSignup = q('#btn-signup');
const tabLogin = q('#tab-login');
const tabSignup = q('#tab-signup');
const formLogin = q('#form-login');
const formSignup = q('#form-signup');

const userBadge = q('#userBadge');
const btnLogout = q('#btn-logout');

const datePicker = q('#datePicker');
const remainingEl = q('#remaining');

const actTitle = q('#act-title');
const actCategory = q('#act-category');
const actDuration = q('#act-duration');
const btnAdd = q('#btn-add');
const btnClear = q('#btn-clear');
const activityListEl = q('#activity-list');

const btnSave = q('#btn-save');
const btnFetch = q('#btn-fetch');
const btnAnalyse = q('#btn-analyse');

const noDataEl = q('#no-data');
const dashboardEl = q('#dashboard');
const summaryDate = q('#summary-date');
const summaryTotal = q('#summary-total');
const statCount = q('#stat-count');
const statCats = q('#stat-cats');
const tableBody = q('#table-breakdown tbody');
const pieCanvas = q('#pieCanvas');
const barCanvas = q('#barCanvas');
const legendEl = q('#legend');

const ctaLog = q('#cta-log');

// state
let activities = [];
let editingIndex = null;
let currentUser = null;

// --- Auth UI toggle ---
tabLogin.addEventListener('click', ()=> { tabLogin.classList.add('active'); tabSignup.classList.remove('active'); formLogin.classList.remove('hidden'); formSignup.classList.add('hidden'); });
tabSignup.addEventListener('click', ()=> { tabSignup.classList.add('active'); tabLogin.classList.remove('active'); formSignup.classList.remove('hidden'); formLogin.classList.add('hidden'); });

// --- Auth handlers ---
btnSignup.addEventListener('click', async ()=>{
  try{
    const name = signupName.value.trim() || null;
    const email = signupEmail.value.trim();
    const pw = signupPassword.value;
    await AUTH.signUpWithEmail(email, pw, name);
    // UI will update via onAuthStateChanged
  }catch(err){
    alert('Signup error: ' + err.message);
  }
});

btnLogin.addEventListener('click', async ()=>{
  try{
    const email = loginEmail.value.trim();
    const pw = loginPassword.value;
    await AUTH.signInWithEmail(email, pw);
  }catch(err){
    alert('Login error: ' + err.message);
  }
});

btnGoogle.addEventListener('click', async ()=>{
  try{
    await AUTH.signInWithGoogleMock();
  }catch(err){
    console.warn('Google mock cancelled or failed', err);
  }
});

btnLogout.addEventListener('click', ()=>{
  AUTH.signOut();
});

// observe auth state
AUTH.onAuthStateChanged(async (user) => {
  currentUser = user;
  if(user){
    // show app
    authSection.classList.add('hidden');
    appSection.classList.remove('hidden');
    userBadge.textContent = `${user.displayName || user.email}`;
    // set date default to today
    if(!datePicker.value) datePicker.value = (new Date()).toISOString().slice(0,10);
    await loadForDate();
  } else {
    // show auth
    authSection.classList.remove('hidden');
    appSection.classList.add('hidden');
    userBadge.textContent = '';
  }
});

// --- Activity add / edit / clear ---
btnAdd.addEventListener('click', async ()=>{
  const title = actTitle.value.trim();
  const category = actCategory.value.trim();
  const duration = Number(actDuration.value || 0);
  if(!title || !duration || duration <= 0){ return alert('Please provide title and duration'); }
  const totalBefore = activities.reduce((s,a)=>s+a.duration,0) - (editingIndex !== null ? activities[editingIndex].duration : 0);
  if(totalBefore + duration > 1440) return alert('Total minutes cannot exceed 1440');

  const rec = { title, category, duration };

  if(editingIndex !== null){
    activities[editingIndex] = rec;
    editingIndex = null;
    q('#form-heading').textContent = 'Add activity';
    btnAdd.textContent = 'Add';
  } else {
    activities.push(rec);
  }
  clearForm();
  renderAll();
});

btnClear.addEventListener('click', ()=>{ clearForm(); editingIndex = null; btnAdd.textContent = 'Add'; q('#form-heading').textContent = 'Add activity'; });

function clearForm(){
  actTitle.value = actCategory.value = actDuration.value = '';
  actTitle.focus();
}

// --- Render list & attach edit/delete (edit fixed) ---
function renderActivitiesList(){
  activityListEl.innerHTML = '';
  activities.forEach((a, idx) => {
    const li = UI.createActivityListItem ? UI.createActivityListItem(a, idx, onEditActivity, onDeleteActivity) : createFallbackListItem(a, idx);
    activityListEl.appendChild(li);
  });
}

function onEditActivity(idx){
  const a = activities[idx];
  actTitle.value = a.title;
  actCategory.value = a.category;
  actDuration.value = a.duration;
  editingIndex = idx;
  btnAdd.textContent = 'Save';
  q('#form-heading').textContent = 'Edit activity';
  actTitle.focus();
}
async function onDeleteActivity(idx){
  if(!confirm('Delete this activity?')) return;
  activities.splice(idx,1);
  await persistDayLocal(); // if user saved previously, keep local state consistent; we still allow saving after
  renderAll();
}

function createFallbackListItem(a, idx){
  const li = document.createElement('li');
  li.textContent = `${a.title} — ${a.duration}m`;
  return li;
}

// --- Date & persistence ---
datePicker.addEventListener('change', ()=> loadForDate());

async function loadForDate(){
  if(!currentUser) return;
  const dateKey = datePicker.value;
  if(!dateKey) return;
  // reset state
  activities = [];
  editingIndex = null;
  btnAdd.textContent = 'Add';
  q('#form-heading').textContent = 'Add activity';
  try{
    const data = await API.loadDay(currentUser.uid, dateKey);
    if(data && Array.isArray(data.activities)) activities = data.activities;
  }catch(err){
    console.warn('Load error (may be no data)', err);
  }
  renderAll();
}

async function persistDayLocal(){
  // persist to the Realtime DB: payload shape { activities: [...] }
  if(!currentUser) return;
  const dateKey = datePicker.value;
  try{
    await API.saveDay(currentUser.uid, dateKey, { activities });
  }catch(err){
    console.error('Save error', err);
    alert('Save failed: ' + err.message);
  }
}

// Save / Fetch buttons
btnSave.addEventListener('click', async ()=> {
  await persistDayLocal();
  alert('Saved');
  await loadForDate();
});

btnFetch.addEventListener('click', async ()=> loadForDate());

// Analyse button — enabled when total ≤ 1440 and >0
btnAnalyse.addEventListener('click', ()=> {
  const total = activities.reduce((s,a)=>s+a.duration,0);
  if(total === 0){ return alert('No activities to analyze'); }
  // show dashboard (already updated in renderAll)
  window.scrollTo({ top: 0, behavior: 'smooth' });
  alert('Analysis updated below');
});

// CTA log
q('#cta-log').addEventListener('click', ()=> actTitle.focus());

// --- Render dashboard, charts, table ---
function computeTotals(){
  const total = activities.reduce((s,a)=>s+a.duration,0);
  const perCategory = {};
  activities.forEach(a => {
    const c = a.category || 'Uncategorized';
    perCategory[c] = (perCategory[c] || 0) + a.duration;
  });
  const remaining = Math.max(0, 1440 - total);
  return { total, perCategory, remaining };
}

function renderAll(){
  renderActivitiesList();
  const { total, perCategory, remaining } = computeTotals();
  remainingEl.textContent = remaining;
  // enable analyse when total > 0 and total <= 1440
  btnAnalyse.disabled = !(total > 0 && total <= 1440);

  // update dashboard/no-data
  if(activities.length === 0){
    noDataEl.classList.remove('hidden');
    dashboardEl.classList.add('hidden');
  } else {
    noDataEl.classList.add('hidden');
    dashboardEl.classList.remove('hidden');
    summaryDate.textContent = (new Date(datePicker.value)).toDateString();
    summaryTotal.textContent = `Total: ${total} minutes (${(total/60).toFixed(2)} hrs)`;
    statCount.textContent = activities.length;
    statCats.textContent = Object.keys(perCategory).length;
    renderTable();
    CHARTS.drawPie(pieCanvas, perCategory);
    CHARTS.drawBar(barCanvas, activities);
    renderLegend(perCategory);
  }
}

function renderLegend(perCategory){
  legendEl.innerHTML = '';
  const entries = Object.entries(perCategory);
  const colors = ['#6EE7B7','#7C5CFF','#FFD86B','#FF9A9A','#6EC1FF','#FFB3E6','#A7F3D0','#FDE68A','#C4B5FD','#93C5FD'];
  entries.forEach(([k,v],i)=>{
    const li = document.createElement('li');
    li.innerHTML = `<span class="sw" style="background:${colors[i%colors.length]}"></span>${k} — ${v}m`;
    legendEl.appendChild(li);
  });
}

function renderTable(){
  tableBody.innerHTML = '';
  activities.forEach((a, idx) => {
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${UI.escapeHtml(a.title)}</td><td>${UI.escapeHtml(a.category||'—')}</td><td>${a.duration}</td>
      <td><button data-edit="${idx}" class="btn ghost small">Edit</button> <button data-del="${idx}" class="btn ghost small">Delete</button></td>`;
    tableBody.appendChild(tr);
    tr.querySelector('[data-edit]')?.addEventListener('click', ()=> onEditActivity(idx));
    tr.querySelector('[data-del]')?.addEventListener('click', async ()=> { if(confirm('Delete?')){ activities.splice(idx,1); await persistDayLocal(); renderAll(); }});
  });
}

// --- initial setup ---
(function init(){
  // default the date to today
  datePicker.value = (new Date()).toISOString().slice(0,10);

  // message listener for google-mock handled inside auth module

  // attempt to show auth state via onAuthStateChanged (handled in auth module)
})();
