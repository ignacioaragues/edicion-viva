// Pure migration: new Function('return ('+source+'\n)')()
(html,path,template)=>{
  if(html.includes('id="app-shell"'))return null;
  const m=path.match(/(sermones|epistolae)\/(sermo|epistola)-([ivxlcdm]+)\/index\.html$/);
  if(!m)throw Error("path");
  const [,g,prefix,r]=m, vals={i:1,v:5,x:10,l:50,c:100,d:500,m:1000};
  let n=0;for(let i=0;i<r.length;i++)n+=vals[r[i]]<(vals[r[i+1]]||0)?-vals[r[i]]:vals[r[i]];
  const main=html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i);
  if(!main)throw Error("no main "+path);
  let source=main[1];
  const scripts=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].map(x=>x[1]).join("\n");
  function assigned(name){
    const match=new RegExp("\\b"+name+"\\s*=\\s*([\\[{])").exec(scripts);
    if(!match)return null;
    const start=match.index+match[0].length-1;
    let depth=0,quoted=false,escaped=false;
    for(let i=start;i<scripts.length;i++){
      const ch=scripts[i];
      if(quoted){if(escaped){escaped=false;continue}if(ch==="\\"){escaped=true;continue}if(ch==='"')quoted=false;continue;}
      if(ch==='"'){quoted=true;continue;}
      if(ch==="["||ch==="{")depth++;
      if(ch==="]"||ch==="}")depth--;
      if(depth===0)return JSON.parse(scripts.slice(start,i+1));
    }
    throw Error("invalid JSON "+name+" "+path);
  }
  const units=assigned("units");
  const lex=assigned("lex")||assigned("L")||{};
  const esc=v=>v.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
  if(units){
    if(!Array.isArray(units)||!units.every(x=>Array.isArray(x)&&x.length===3&&x.every(y=>typeof y==="string")))throw Error("units shape "+path);
    let chapter="";
    const rendered=units.map(([c,la,es],i)=>{const h=c===chapter?"":"<h2>Caput "+esc(c)+"</h2>";chapter=c;return h+'<div class="pair" id="u-'+(i+1)+'"><p lang="la">'+esc(la)+'</p><p lang="es">'+esc(es)+'</p></div>'}).join("");
    const next=source.replace(/<div id="reader"><\/div>/,'<div id="reader">'+rendered+'</div>');
    if(next===source)throw Error("missing reader "+path);source=next;
  }
  let pairCount=0,latinCount=0,esCount=0;
  source=source.replace(/(<(article|div|section)\b[^>]*\bclass=["']pair["'][^>]*>)([\s\S]*?)(<\/\2>)/g,(all,start,tag,inside,end)=>{
    pairCount++;
    let pc=0;
    const normalized=inside.replace(/<p\b([^>]*)>/g,(p,attrs)=>{
      pc++;if(pc>2)return p;
      const expected=pc===1?"la":"es";
      const lang=attrs.match(/\blang\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s>]+))/);
      if(lang&&(lang[1]||lang[2]||lang[3])!==expected)throw Error("language order "+path);
      if(pc===1)latinCount++;else esCount++;
      return lang?p:'<p lang="'+expected+'"'+attrs+'>';
    });
    if(pc!==2)throw Error("pair paragraphs "+path+" "+pc);
    return start+normalized+end;
  });
  const total=(source.match(/class=["']pair["']/g)||[]).length;
  if(!pairCount||total!==pairCount||latinCount!==esCount||latinCount!==pairCount)throw Error("pair mismatch "+path+" "+[total,pairCount,latinCount,esCount]);
  if(units&&units.length!==pairCount)throw Error("units mismatch "+path);
  const title=(prefix==="sermo"?"Sermo ":"Epístola ")+r.toUpperCase();
  const id=html.match(/data-reading-id="([^"]+)"/)?.[1]||"leo-i-"+prefix+"-"+n;
  const oldReadingTitle=html.match(/data-reading-title="([^"]+)"/)?.[1];
  const out=template.replace(/%%(TITLE|ID|GROUP|COUNT|LEX|SOURCE)%%/g,(_,key)=>({TITLE:title,ID:id,GROUP:g==="sermones"?"SERMONES":"CORRESPONDENCIA",COUNT:n+" / "+(g==="sermones"?96:173),LEX:JSON.stringify(lex).replace(/</g,"\\u003c"),SOURCE:'<div id="leo-source">'+source+'</div>'}[key]));
  if(!out.includes('<div id="leo-source">'+source+'</div>')||out.includes("%%SOURCE%%"))throw Error("source changed "+path);
  return {content:out.replace('data-reading-title="León I · '+title+'"',oldReadingTitle?'data-reading-title="'+oldReadingTitle+'"':'data-reading-title="León I · '+title+'"'),count:pairCount,lex:Object.keys(lex).length,units:units?.length||0};
}