/* Arcade Side B: four distinct published stories each Monday, UTC.
   Two company histories and two game histories, in a stable shuffled cycle.
   New dated articles enter at the next weekly boundary; no cookies or backend. */
(function () {
  'use strict';
  const WEEK = 7 * 86400000;
  const ANCHOR = Date.UTC(1970, 0, 5); // Monday
  function weekAt(date) { return Math.floor((date.getTime() - ANCHOR) / WEEK); }
  function weekStart(week) { return new Date(ANCHOR + week * WEEK).toISOString().slice(0,10); }
  function hash(value) {
    let n = 2166136261;
    for (let i=0;i<value.length;i++) { n ^= value.charCodeAt(i); n = Math.imul(n, 16777619); }
    return n >>> 0;
  }
  function selection(entries, week) {
    const eligible = [...new Map(entries.filter(x=>!x.published || x.published <= weekStart(week)).map(x=>[x.href,x])).values()]
      .sort((a,b)=>hash(a.href)-hash(b.href)||a.href.localeCompare(b.href));
    if(eligible.length < 2) return [];
    const index = ((week*2 % eligible.length)+eligible.length)%eligible.length;
    return [eligible[index],eligible[(index+1)%eligible.length]];
  }
  function clip(text, limit) {
    const clean = text.replace(/\s+/g,' ').trim();
    return clean.length<=limit ? clean : clean.slice(0,limit+1).replace(/\s+\S*$/,'').replace(/[,:;.]$/,'')+'…';
  }
  function parse(html,type) {
    const doc = new DOMParser().parseFromString(html,'text/html');
    return [...doc.querySelectorAll('a.'+type+'-card')].map(a=>{
      const href=a.getAttribute('href')||'';
      const title=a.querySelector('h3')?.textContent.trim()||'';
      const description=a.querySelector('p')?.textContent.trim()||'';
      const meta=(type==='company'?a.querySelector('.meta'):a.querySelector('.maker'))?.textContent.trim()||'';
      const date=type==='game'?(a.querySelector('.topline span')?.textContent.trim()||''):'';
      const published=/^\d{4}-\d{2}-\d{2}$/.test(a.dataset.published||'')?a.dataset.published:'';
      return {href,title,description,meta,date,published,type};
    }).filter(x=>/^[a-z0-9-]+\.html$/.test(x.href)&&x.title&&x.description);
  }
  function render(wall,entry,slot) {
    const el=wall.querySelector('[data-wall-slot="'+slot+'"]');
    if(!el) return;
    const label=entry.type==='company'?'Company history':'Game history';
    const meta=clip(label+(entry.date?' · '+entry.date:entry.meta?' · '+entry.meta:''),65);
    el.href=new URL(entry.href,wall.dataset.articleOrigin||location.href).href;
    el.setAttribute('aria-label','Read '+entry.title+' — '+label);
    const set=(selector,value)=>{const node=el.querySelector(selector);if(node)node.textContent=value;};
    if(slot==='clip') {set('.tiny',meta);set('strong',entry.title);set('p',clip(entry.description,130));}
    if(slot==='deep') {set('.flyer-head',meta);set('.flyer-title',entry.title);set('.flyer-sub',clip(entry.description,105));const star=el.querySelector('.starburst');if(star)star.dataset.mark=/^\d{4}$/.test(entry.date)?entry.date:'ASB';}
    if(slot==='ticket') {set('.tiny',meta);set('strong',entry.title);set('p',clip(entry.description,130));}
    if(slot==='manual') {set('.small',meta);set('strong',entry.title);set('.manual-note',clip(entry.description,105));}
  }
  async function refresh(wall, date=new Date()) {
    try {
      const pages=await Promise.all(['companies.html','games.html'].map(async path=>{
        const r=await fetch(path,{cache:'no-store'});if(!r.ok)throw Error('Index unavailable');
        return r.text();
      }));
      const week=weekAt(date);const companies=selection(parse(pages[0],'company'),week);
      const games=selection(parse(pages[1],'game'),week);
      const entries=[companies[0],games[0],games[1],companies[1]];
      if(entries.some(x=>!x)||new Set(entries.map(x=>x.href)).size!==4)return false;
      ['clip','deep','ticket','manual'].forEach((slot,i)=>render(wall,entries[i],slot));
      wall.dataset.rotationWeek=weekStart(week);
      return true;
    } catch { return false; } // Keep four valid static links if the indexes are unavailable.
  }
  // Export pure functions for deterministic automated checks, not for site visitors.
  if(typeof module === 'object' && module.exports) module.exports={weekAt,weekStart,selection,clip};
  if(typeof document==='undefined')return;
  const wall=document.querySelector('.wall-grid');if(!wall)return;
  refresh(wall);
  // A tab left open over Monday midnight also refreshes without a reload.
  setInterval(()=>{if(wall.dataset.rotationWeek!==weekStart(weekAt(new Date())))refresh(wall);},60000);
})();
