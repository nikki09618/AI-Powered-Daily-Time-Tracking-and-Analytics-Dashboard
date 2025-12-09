// js/ui.js
export function q(sel){ return document.querySelector(sel); }
export function clear(el){ if(el) el.innerHTML = ''; }
export function escapeHtml(s=''){ return String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;'); }

// create activity list item with Edit/Delete callbacks
export function createActivityListItem(activity, idx, onEdit, onDelete){
  const li = document.createElement('li');
  li.innerHTML = `<div><div style="font-weight:600">${escapeHtml(activity.title)}</div><div class="muted">${escapeHtml(activity.category||'—')}</div></div>
    <div style="display:flex;align-items:center;gap:8px">
      <div style="font-weight:700">${activity.duration}m</div>
      <div><button data-edit="${idx}" class="btn ghost small">Edit</button> <button data-del="${idx}" class="btn ghost small">Delete</button></div>
    </div>`;
  li.querySelector('[data-edit]')?.addEventListener('click', ()=> onEdit(idx));
  li.querySelector('[data-del]')?.addEventListener('click', ()=> onDelete(idx));
  return li;
}
