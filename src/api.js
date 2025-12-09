// js/api.js
export const BASE_URL = "https://daily-time-tracking-4f991-default-rtdb.asia-southeast1.firebasedatabase.app/";

// Build a base path for a user/day
function dayUrl(uid, dateKey){
  // ensure trailing slash not duplicated
  const base = BASE_URL.replace(/\/+$/,'');
  return `${base}/users/${encodeURIComponent(uid)}/days/${encodeURIComponent(dateKey)}.json`;
}

// Save day's data (PUT replaces or creates)
export async function saveDay(uid, dateKey, payload){
  const url = dayUrl(uid, dateKey);
  const res = await fetch(url, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if(!res.ok) throw new Error('Save failed: ' + res.statusText);
  return res.json();
}

// Load day's data (GET)
export async function loadDay(uid, dateKey){
  const url = dayUrl(uid, dateKey);
  const res = await fetch(url);
  if(!res.ok) throw new Error('Load failed: ' + res.statusText);
  const data = await res.json();
  return data || null;
}

// Delete a day's data
export async function deleteDay(uid, dateKey){
  const url = dayUrl(uid, dateKey);
  const res = await fetch(url, { method: 'DELETE' });
  if(!res.ok) throw new Error('Delete failed');
  return true;
}

