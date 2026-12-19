// Pixel-Sprite-Helfer: Zeilen aus Zeichen, '.' = transparent
function px(rows, pal, s){
  const w = Math.max(...rows.map(r=>r.length)), h = rows.length; let r='';
  rows.forEach((row,y)=>[...row].forEach((c,x)=>{ if(c!=='.' && c!==' ' && pal[c]) r+=`<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${pal[c]}"/>`; }));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w*s}" height="${h*s}" shape-rendering="crispEdges">${r}</svg>`;
}
function renderSprites(SPR, PAL){
  document.querySelectorAll('[data-px]').forEach(el=>{
    el.innerHTML = px(SPR[el.dataset.px], PAL[el.dataset.pal||'d'], +(el.dataset.s||8));
  });
}
// deterministischer Zufall
function rng(seed){ return ()=>{ seed=(seed*16807)%2147483647; return (seed-1)/2147483646; }; }
