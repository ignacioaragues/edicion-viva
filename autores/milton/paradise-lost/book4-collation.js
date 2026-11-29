// Corrección de la correspondencia con la numeración estándar de 1674.
// Cotejo de las 1012 filas anteriores con Standard Ebooks y Jack Lynch.
// Conserva los bloques originales; restaura cuatro omisiones, elimina un duplicado
// y recompone el verso 918, anteriormente contaminado por el siguiente.
(function () {
  const oldLines = Array.from({length:26},(_,i)=>window['MILTON_BOOK4_PART'+(i+1)]||[]).flat();
  const oldNotes = Array.from({length:26},(_,i)=>window['MILTON_BOOK4_NOTES'+(i===0?'':i+1)]||[]).flat();
  const renumber = n => n<=105?n:n<=320?n+1:n<=720?n:n<=916?n+2:n+3;
  const replacements = {
    105: {es:"Excluida así toda esperanza, he aquí, en vez"},
    720: {es:"Llegados así a su morada sombreada, ambos de pie"},
    916: {en:"Came not all Hell broke loose? is pain to them",es:"no se desató todo el Infierno? ¿Es para ellos el dolor"},
    917: {es:"menos capaz de soportarlo? ¡Valiente jefe,"}
  };
  const added = [
    {n:106,en:"Of us out-cast, exil'd, his new delight,",es:"de nosotros, proscritos, desterrados, su nuevo deleite,"},
    {n:721,en:"Both turn'd, and under open Skie ador'd",es:"se volvieron, y bajo el cielo abierto adoraron"},
    {n:722,en:"The God that made both Skie, Air, Earth and Heav'n,",es:"al Dios que hizo cielo, aire, tierra y firmamento,"},
    {n:919,en:"Less pain, less to be fled, or thou then they",es:"menos dolor, menos digno de evitarse, o eres tú que ellos"}
  ];
  const lines = oldLines.filter(v=>v.n!==321).map(v=>({...v,...(replacements[v.n]||{}),n:renumber(v.n)})).concat(added).sort((a,b)=>a.n-b.n);
  if(lines.length!==1015||lines.some((v,i)=>v.n!==i+1)) throw new Error('Libro IV: numeración no consecutiva');
  window.MILTON_BOOK4_CORRECTED_LINES=lines;
  window.MILTON_BOOK4_CORRECTED_NOTES=oldNotes.map(v=>({...v,n:renumber(v.n===321?320:v.n)}));
})();
