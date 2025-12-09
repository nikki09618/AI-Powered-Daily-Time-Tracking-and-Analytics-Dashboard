// js/charts.js
export function drawPie(canvas, perCategory){
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0,0,canvas.width,canvas.height);
  const entries = Object.entries(perCategory);
  if(entries.length===0) return;
  const total = entries.reduce((s,[,v])=>s+v,0);
  const colors = pickColors(entries.length);
  let start = -Math.PI/2;
  entries.forEach(([k,v],i)=>{
    const angle = (v/total) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(canvas.width/2, canvas.height/2);
    ctx.arc(canvas.width/2, canvas.height/2, Math.min(canvas.width,canvas.height)/2 - 20, start, start+angle);
    ctx.closePath();
    ctx.fillStyle = colors[i];
    ctx.fill();
    start += angle;
  });
}

export function drawBar(canvas, activities){
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0,0,canvas.width,canvas.height);
  if(activities.length===0) return;
  const w = canvas.width, h = canvas.height;
  const padding = 40;
  const maxVal = Math.max(...activities.map(a=>a.duration));
  const barW = (w - padding*2) / activities.length * 0.7;
  const gap = ((w - padding*2) / activities.length) - barW;
  ctx.font = '12px Arial';
  activities.forEach((a,i)=>{
    const x = padding + i*(barW+gap) + gap/2;
    const barH = (a.duration / maxVal) * (h - padding*1.5);
    const y = h - padding - barH;
    ctx.fillStyle = '#7C5CFF';
    ctx.fillRect(x, y, barW, barH);
    ctx.fillStyle = '#9aa6b2';
    const name = a.title.length > 10 ? a.title.slice(0,10)+'…' : a.title;
    ctx.fillText(name, x, h - padding + 14);
    ctx.fillText(a.duration+'m', x, y - 6);
  });
}

function pickColors(n){
  const base = ['#6EE7B7','#7C5CFF','#FFD86B','#FF9A9A','#6EC1FF','#FFB3E6','#A7F3D0','#FDE68A','#C4B5FD','#93C5FD'];
  return Array.from({length:n}, (_,i)=>base[i%base.length]);
}
