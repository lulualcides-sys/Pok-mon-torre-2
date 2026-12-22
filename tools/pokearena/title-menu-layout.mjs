/* Title menus (owner 2026-12-22: "enquadramento tudo torto").
 * PLAY grew from 6 to 8 entries, so BACK fell below the 360 px stage: the row pitch now fits the entry count.
 * Icons form a column but labels were centred, which looked ragged: labels now start on one line too, and the
 * icon + label block is centred in the button. */
export const MENU_BOTTOM=350;
export const fitPitch=(top,count,pitch)=>Math.min(pitch,Math.floor((MENU_BOTTOM-top)/count));
export function patchTitleMenuLayout(source,exactly){
 const rep=(label,from,to)=>{exactly(source,from,'title menu '+label);source=source.replace(from,()=>to)};
 const fit=menu=>'(()=>{const y=114+BAJA,paso=Math.min(PASO,Math.floor(('+MENU_BOTTOM+'-y)/MENUS.'+menu+'.length));return{y,paso,alto:Math.min(BH,paso-1)}})()';
 rep('PLAY pitch','jugar:{y:114+BAJA,paso:PASO}','jugar:'+fit('jugar'));
 // SETTINGS squeezed 18 px labels into 20 px buttons although there was room below.
 rep('SETTINGS pitch','ajustes:MOVIL.activo?{y:114+BAJA,paso:EN_APP?21:23,alto:EN_APP?19:21}:{y:110+BAJA,paso:EN_APP?20:22,alto:EN_APP?18:20}','ajustes:'+fit('ajustes'));
 rep('alignment','const izq=Math.max(BX-BW/2+6,Math.round(BX-(ancho??t.displayWidth)/2)-HUECO_ICO-ICONO_HD);ico.setX(izq+ICONO_HD/2);t.setX(BX);return t}',
  'const bloque=ICONO_HD+HUECO_ICO+(ancho??t.displayWidth),izq=Math.max(BX-BW/2+10,Math.round(BX-bloque/2));ico.setX(izq+ICONO_HD/2);t.setX(izq+ICONO_HD+HUECO_ICO+t.displayWidth/2);return t}');
 return source;
}
