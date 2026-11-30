/* Lector del Epístola XXVIII de León. Conserva la estructura .verse de Edición Viva,
   compatible con resaltados, estadísticas de lectura y vista en bloques. */
(() => {
  "use strict";
  const data = {lexicon:JSON.parse(document.getElementById("leo-lexicon").textContent)};
  if (!data) return;
  const $=sel=>document.querySelector(sel), verses=$("#verses");
  const popup=$("#word-panel"),note=$("#note-panel"),drawer=$("#side-drawer");
  const key="edicion-viva:latin-dictionary:v1";
  let chosen=null;
  const norm=s=>s.toLocaleLowerCase("la");
  const read=()=>{
    try {const a=JSON.parse(localStorage.getItem(key)||"[]");return Array.isArray(a)?a.filter(w=>w&&typeof w.id==="string"):[];}
    catch{return [];}
  };
  const store=a=>{
    try{
      localStorage.setItem(key,JSON.stringify(a));
      window.dispatchEvent(new CustomEvent("edicion-viva:dictionary-updated",{detail:{language:"la"}}));
      if(window.EdicionVivaAccount?.user)window.EdicionVivaAccount.syncNow().catch(console.warn);
      return true;
    }catch{return false;}
  };
  const lex=form=>data.lexicon[form]||data.lexicon[form.charAt(0).toUpperCase()+form.slice(1)]||data.lexicon[form.toLowerCase()];
  function place(panel, anchor) {
    panel.hidden=false;
    const rect=anchor.getBoundingClientRect(),p=panel.getBoundingClientRect(),margin=12;
    panel.style.left=Math.max(margin,Math.min(rect.left,innerWidth-p.width-margin))+"px";
    const top=rect.bottom+10+p.height<innerHeight-margin?rect.bottom+10:Math.max(margin,rect.top-p.height-10);
    panel.style.top=top+"px";
  }
  function hidePopups() {
    popup.hidden=true;note.hidden=true;
    document.querySelectorAll(".token[aria-pressed]").forEach(el=>el.removeAttribute("aria-pressed"));
  }
  function renderWords(text,node,section,entries){
    let occurrence=0;
    const token=/[\p{L}\p{M}]+/gu;let last=0;
    for(const m of text.matchAll(token)) {
      if(m.index>last)node.append(document.createTextNode(text.slice(last,m.index)));
      const value=entries?.[occurrence++]||lex(m[0]),word=document.createElement("button");
      word.type="button";word.className="token";word.textContent=m[0];word.setAttribute("aria-label","Ver ficha de "+m[0]);
      word.addEventListener("click",()=>showWord(m[0],value,section,word));
      node.append(word);last=m.index+m[0].length;
    }
    if(last<text.length)node.append(document.createTextNode(text.slice(last)));
  }
  function showWord(form,item,section,anchor){
    hidePopups();
    const known=Array.isArray(item)&&item.length>=3; chosen=known?{form,lemma:item[0],morphology:item[1],gloss:item[2],reference:document.body.dataset.readingTitle+" · §"+section}:null; item=known?item:[form,"Ficha contextual pendiente","Consulta externa provisional; no se ha verificado el lema."]; $("#save-word").disabled=!known; $("#save-word").textContent=known?"+ Guardar en mi diccionario":"Ficha pendiente · no guardar";
    $("#word-form").textContent=form;
    $("#word-lemma").textContent=item[0];
    $("#word-morphology").textContent=item[1];
    $("#word-gloss").textContent=item[2];
    const lemma=item[0].split(/[,\s]/)[0];
    $("#word-paradigm").href="https://logeion.uchicago.edu/"+encodeURIComponent(lemma);
    anchor.setAttribute("aria-pressed","true");
    refreshSaved();
    place(popup,anchor);
  }

  const intro=$("#leo-intro"),voice=$("#leo-voice"),nav=$("#leo-nav"),pager=$("#leo-pager");
  const source=$("#leo-source");
  if(!source) return;
  const firstPair=source.querySelector(".pair");
  const oldTitle=source.querySelector("h1");
  if(oldTitle)oldTitle.remove();
  const subtitle=source.querySelector("p");
  if(subtitle&&firstPair&&(subtitle.compareDocumentPosition(firstPair)&Node.DOCUMENT_POSITION_FOLLOWING)){
    $("#leo-subtitle").append(...subtitle.childNodes);subtitle.remove();
  }
  for(const detail of [...source.querySelectorAll("details,section.voice-section")]){
    if(detail.closest(".pair"))continue;
    voice.append(detail);
  }
  const oldPager=source.querySelector(".endnote");
  if(oldPager){if(oldPager.querySelector("a")){pager.append(...oldPager.childNodes);oldPager.remove();}else{oldPager.classList.remove("endnote");voice.append(oldPager);}}
  const oldToggle=source.querySelector("#toggle");if(oldToggle)oldToggle.remove();
  const pairs=[...source.querySelectorAll(".pair")];
  let chapter=null, lastChapter=null, i=0;
  for(const el of [...source.querySelectorAll("h2,.pair")]){
    if(el.matches("h2")){chapter=el;continue;}
    const la=el.querySelector('p[lang="la"]'),es=el.querySelector('p[lang="es"]');
    if(!la||!es)continue;
    i++;
    const row=document.createElement("div");row.className="verse";row.id=el.id||"u"+i;
    const n=el.querySelector(".num")||document.createElement("span");
    n.className="number";if(!n.textContent.trim())n.textContent=String(i);
    const original=document.createElement("div");original.className="speech";
    la.classList.add("latin");es.classList.add("spanish");
    renderWords(la.textContent,(()=>{la.replaceChildren();return la})(),n.textContent.trim());
    original.append(la);
    row.append(n,original,es);
    for(const extra of [...el.childNodes])if(extra.nodeType===1||extra.textContent.trim())original.append(extra);
    el.replaceWith(row);
    if(chapter!==lastChapter||i===1){
      const a=document.createElement("a");a.href="#"+row.id;a.textContent=chapter?chapter.textContent:"Texto";nav.append(a);
      lastChapter=chapter;
    }
  }
  for(const child of [...source.children]){
    if(child.matches(".verse,h2")||child.querySelector(".verse"))continue;
    if(child.matches("small,p,.meta")&&pairs.length&&!(child.querySelector('a[href="../../index.html"]'))){intro.append(child);}
  }
  if(!voice.querySelector("details,section")){const p=document.createElement("p");p.textContent="Las notas contextuales que acompañan los pasajes se conservan en el texto.";voice.append(p);}
  const hide=document.createElement("button");hide.type="button";hide.textContent="Ocultar español";hide.setAttribute("aria-pressed","false");$(".reader-controls").append(hide);
  hide.addEventListener("click",()=>{const r=$(".reader"),state=r.classList.toggle("leo-latin-only");hide.textContent=state?"Mostrar español":"Ocultar español";hide.setAttribute("aria-pressed",String(state));});

  function idOf(w){return "la|"+norm(w.lemma)+"|"+norm(w.form);}
  function refreshSaved(){
    if(!chosen)return;
    const exists=read().some(w=>w.id===idOf(chosen)),btn=$("#save-word");
    btn.textContent=exists?"✓ Guardada · quitar":"+ Guardar en mi diccionario";
    btn.setAttribute("aria-pressed",String(exists));
  }
  function showDictionary(){
    const items=read(),list=$("#dictionary-list");list.replaceChildren();
    $("#saved-count").textContent=String(items.length);
    if(!items.length){const p=document.createElement("p");p.className="storage-note";p.textContent="Todavía no hay palabras guardadas.";list.append(p);return;}
    for(const item of items.slice().sort((a,b)=>a.form.localeCompare(b.form,"la"))){
      const el=document.createElement("div");el.className="dict-record";
      const main=document.createElement("strong");main.textContent=item.form;
      const sub=document.createElement("small");sub.textContent=item.lemma+" · "+(item.reference||item.work||"");
      const del=document.createElement("button");del.type="button";del.textContent="Quitar";del.setAttribute("aria-label","Quitar "+item.form);
      del.addEventListener("click",()=>{if(store(read().filter(w=>w.id!==item.id))){showDictionary();refreshSaved();}});
      el.append(main,sub,del);list.append(el);
    }
  }
  $("#save-word").addEventListener("click",()=>{
    if(!chosen)return;
    const old=read(),id=idOf(chosen),found=old.findIndex(w=>w.id===id);
    if(found>=0)old.splice(found,1);
    else old.push({id,language:"latín",form:chosen.form,lemma:chosen.lemma,
       morphology:chosen.morphology,gloss:chosen.gloss,work:document.body.dataset.readingTitle,reference:chosen.reference,addedAt:new Date().toISOString()});
    if(!store(old)){$("#dictionary-feedback").textContent="No se pudo guardar en este navegador.";return;}
    refreshSaved();showDictionary();
  });
  $("#close-word").addEventListener("click",hidePopups);
  $("#close-note").addEventListener("click",hidePopups);
  const close=()=>drawer.hidden=true;
  $("#close-drawer").addEventListener("click",close);
  $("#export-dictionary").addEventListener("click",()=>{
    const blob=new Blob([JSON.stringify(read(),null,2)],{type:"application/json"});
    const u=URL.createObjectURL(blob),a=document.createElement("a");a.href=u;a.download="edicion-viva-diccionario-latin.json";a.click();
    setTimeout(()=>URL.revokeObjectURL(u),500);
  });
  document.querySelectorAll("[data-drawer]").forEach(btn=>btn.addEventListener("click",()=>{
    const type=btn.dataset.drawer;
    if(type==="dictionary"){drawer.hidden=false;showDictionary();return;}
    const shell=$("#app-shell"),cls=type==="position"?"nav-collapsed":"characters-collapsed";
    if(type==="position"&&matchMedia("(max-width:860px)").matches){
      $("#sidebar").classList.toggle("open");btn.setAttribute("aria-expanded",String($("#sidebar").classList.contains("open")));return;
    }
    if(type==="characters"&&matchMedia("(max-width:1160px)").matches){
      $("#character-rail").classList.toggle("open");btn.setAttribute("aria-expanded",String($("#character-rail").classList.contains("open")));return;
    }
    shell.classList.toggle(cls);btn.setAttribute("aria-expanded",String(!shell.classList.contains(cls)));
  }));
  document.addEventListener("pointerdown",e=>{if(!e.target.closest(".popover-card,.token,.note-anchor"))hidePopups();});
  document.addEventListener("keydown",e=>{if(e.key==="Escape"){hidePopups();close();}});
  document.addEventListener("edicion-viva:dictionary-updated",showDictionary);
  showDictionary();
})();