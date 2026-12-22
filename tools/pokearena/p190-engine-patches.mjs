/* Build-time patches that teach the 1.4.1 engine the 1.9.0 options used by the new species' native kits.
 * Every patched branch is gated by a field (or by def.torre2New190) that no original kit uses in that form,
 * so the original fighters behave exactly as before. */
function apply(source,patches,exactly){
 for(const [label,from,to] of patches){exactly(source,from,'1.9.0 '+label);source=source.replace(from,()=>to)}
 return source;
}
export const patchP190Skills=(s,exactly)=>'import{golpeEn,animarEntero,martilloDe,hojaDash190,aurasDash,es190,antesDeLanzar,trasLanzar}from"./torre2/p190/golpes.js";'+
 'import{martilloGolpe}from"./torre2/p190/tinkaton.js";import{sneak as sneak190}from"./torre2/p190/kecleon.js";'+
 'import{otroViaje,cerrarViaje}from"./torre2/p190/krookodile.js";import{animarForecast}from"./torre2/p190/castform.js";import{abrirParry,resolverParry,conAyudaParry}from"./torre2/p190/parry.js";'+apply(s,[
 // tajo
 ['combo window','(l.t-(l.ultimoTajo??-9)<1?(l.pasoCombo+1)%h.combo:0)','(l.t-(l.ultimoTajo??-9)<(h.ventanaCombo??1)?(l.pasoCombo+1)%h.combo:0)'],
 ['slash animation','if(tr)l.animar(animDe(0),tr.dur,null);else l.animar(animDe(0),lanzar+.2,lanzar);l.accion={hasta:l.t+lanzar+tras(n-1)+.08,angulo:ang,lento:.6};',
  'let durA=0;if(tr)l.animar(animDe(0),tr.dur,null);else if(h.animEntera&&n===1)durA=animarEntero(l,h,animDe(0),lanzar);else l.animar(animDe(0),lanzar+.2,golpeEn(l,h,animDe(0),lanzar));'+
  'l.accion={hasta:l.t+Math.max(lanzar+tras(n-1)+.08,durA),angulo:ang,lento:.6};const mart=martilloDe(h,n,cierra);if(mart)martilloGolpe(l,h,ang,lanzar,mart);'],
 ['slash chain animation','if(i<n-1&&!tr)l.animar(animDe(i+1),entre+.1,entre);','if(i<n-1&&!tr)l.animar(animDe(i+1),entre+.1,entre*golpeEn(l,h,animDe(i+1),lanzar)/lanzar);'],
 ['slash sheet','const base=h.zarpazo??"arco",arco=','const base=h.zarpazo??(es190(l)?"corte":"arco"),arco='],
 ['hammer replaces slash','}else if(h.cabezazo){}else if(arco){','}else if(h.cabezazo||mart){}else if(arco){'],
 ['slash hit effects','empuje:rem?.empuje??(final?70:22),aturde:rem?.aturde,dirX','empuje:rem?.empuje??(final?h.empujeFinal??70:22),aturde:rem?.aturde??h.aturdeGolpe,ralentiza:(final?h.frenaFinal:h.frena)||void 0,dirX'],
 ['hammer hit sheet','const pegaH=res==="golpe"&&h.pega&&','const pegaH=res==="golpe"&&h.pega&&!mart&&'],
 // dash
 ['sneak second phase','function dash(l,h,extra){','function dash(l,h,extra){if(extra?.fase===1&&h.sneak)return sneak190(l,h,extra);'],
 ['dash sheet','dibujo??hojaDash(e,h);','dibujo??(es190(l)?hojaDash190(e,h):hojaDash(e,h));'],
 ['dash fire ring','if(h.estilo==="fuego"){vfx.anillo(e,l.x,l.y-l.alto*.5,4,20,vfx.tono(h,16747034),220,2);vfx.rafaga(e,"llama",l.x,l.y-l.alto*.5,vfx.tono(h,16747034),8)}if(h.estela&&',
  'if(h.estilo==="fuego"){if(!h.manto)vfx.anillo(e,l.x,l.y-l.alto*.5,4,20,vfx.tono(h,16747034),220,2);vfx.rafaga(e,"llama",l.x,l.y-l.alto*.5,vfx.tono(h,16747034),8)}if(h.estela&&'],
 ['dash steel ring','if(h.estilo==="acero"&&!dibujo)vfx.anillo(','if(h.estilo==="acero"&&!dibujo&&!h.proa)vfx.anillo('],
 ['dash auras','if(h.estilo==="teleporte")teleporte(l,h,ang);if(h.estilo==="hilo"){','if(h.estilo==="teleporte")teleporte(l,h,ang);aurasDash(l,h,ang);if(h.estilo==="hilo"){'],
 // projectiles, balls, beams
 ['projectile payload','"premonicion","contraVeneno"])if(h[k])g[k]=h[k];','"premonicion","contraVeneno","encanta","aturdeSi"])if(h[k])g[k]=h[k];'],
 ['oriented projectile','else if(!this.hoja)this.spr.rotation+=dt*8;','else if(!this.hoja&&this.h.orienta)this.spr.setRotation(this.ang);else if(!this.hoja)this.spr.rotation+=dt*8;'],
 ['returned ultimate ball','get ulti(){return this.extra?.slot==="e"}perderClash','get ulti(){return this.extra?.slot==="e"||!!this.extra?.comoUlti}perderClash'],
 ['beam pulse index','tick:this.ticks>1&&!ultimo,pesado:ultimo,ralentiza:h.ralentiza?{f:h.ralentiza,dur:h.ralentizaDur??1.5}:null,sinDash:h.sinDash,...h.imparable',
  'tick:this.ticks>1&&!ultimo,pesado:ultimo,pulso:((this.pulsosA??=new Map).set(r,(this.pulsosA.get(r)??-1)+1),this.pulsosA.get(r)),ralentiza:h.ralentiza?{f:h.ralentiza,dur:h.ralentizaDur??1.5}:null,sinDash:h.sinDash,...h.imparable'],
 // counter / parry
 ['parry start','function contra(l,h){','function contra(l,h){if(h.parry)return abrirParry(l,h);'],
 ['counter payload','function contraatacar(l,atacante){','function contraatacar(l,atacante,golpe190){'],
 ['parry resolve','if(h.detecta)return detectar(l,h,atacante);','if(h.detecta)return detectar(l,h,atacante);if(h.parry)return resolverParry(l,h,atacante,golpe190);'],
 ['counter strike call','e.programar(.1,()=>golpeContra(l,h,true,atacante))}','e.programar(.1,()=>golpeContra(l,h,true,atacante,golpe190))}'],
 ['counter strike','function golpeContra(l,h,fuerte,atacante){','function golpeContra(l,h,fuerte,atacante,golpe190){'],
 ['counter slash style','ang,fuerte?26:18,fuerte,"golpe",l);vfx.impacto(e,ix,iy,16486972,fuerte?3:1)','ang,fuerte?26:18,fuerte,h.estiloTajo??"golpe",l);vfx.impacto(e,ix,iy,h.estiloTajo?vfx.tono(h,14870768):16486972,fuerte?3:1)'],
 ['returned damage','if(rd<h.alcance+RADIO+avance*.4){r.recibir(l,{desde:{x:l.x,y:l.y},dano:fuerte?h.dano:h.golpe,tipo:h.tipo,aturde:fuerte?h.aturde:0',
  'if(rd<h.alcance+RADIO+avance*.4){r.recibir(l,{desde:{x:l.x,y:l.y},dano:fuerte?(h.devuelve&&Number.isFinite(golpe190?.devuelto)?Math.min(h.tope??h.dano*2,Math.max(h.dano,golpe190.devuelto*h.devuelve)):h.dano):h.golpe,tipo:h.tipo,aturde:fuerte?h.aturde:0'],
 // power up, weather forms, crowd control
 ['power up extras','fuegoTope:h.fuegoTope,color:c})}if(h.enfria)',
  'fuegoTope:h.fuegoTope,iraX:h.iraX,color:c})}if(h.escudoFalta){l.escudo=Math.max(l.escudo??0,(h.escudoFalta.base+h.escudoFalta.falta*(1-l.hp/l.hpMax))*REGLAS.vidaGlobal);l.ponerEstado("escudo",h.dur)}if(h.enfria)'],
 ['weather form','l.formaAlt=i;l.formaAltDesde=l.t;l.formaDura=0;l.cambiarForma(l.dexActual);','const prev190=l.formaAlt??0;l.formaAlt=i;l.formaAltDesde=l.t;l.formaDura=0;const fc190=!!l.def.forecast&&animarForecast(l,prev190,i);if(!fc190)l.cambiarForma(l.dexActual);'],
 ['weather form flash','l.spr.setTintFill(16777215);e.time.delayedCall(110,()=>l.spr.clearTint());vfx.anillo(e,l.x,l.y-l.alto*.5,4,26,color,260,2);vfx.rafaga(e,"chispa",l.x,l.y-l.alto*.5,color,12);vfx.textoFlotante(e,l.x,l.y-l.alto-8,l.alt?.texto',
  'if(!fc190){l.spr.setTintFill(16777215);e.time.delayedCall(110,()=>l.spr.clearTint());vfx.anillo(e,l.x,l.y-l.alto*.5,4,26,color,260,2);vfx.rafaga(e,"chispa",l.x,l.y-l.alto*.5,color,12)}vfx.textoFlotante(e,l.x,l.y-l.alto-8,l.alt?.texto'],
 ['fear and charm block moves','if(l.cd[slot]>0||l.est.aturdido)return false;if(l.accion?.bloquea&&!h.libre','if(l.cd[slot]>0||l.est.aturdido||l.est.miedo||l.est.encanto)return false;if(l.accion?.bloquea&&!h.libre'],
 // cast hooks: Vikavolt battery, Kecleon ambush / Protean, Krookodile giant form, last-move memory (Annihilape)
 ['cast modifiers','if(FORMAS[h.forma](l,h,{slot,surge})===false)return false;trasHabilidad(l,slot,h);',
  'const h190=antesDeLanzar(l,h,slot);if(FORMAS[h.forma](l,h190,{slot,surge})===false)return false;trasLanzar(l,h190,slot);trasHabilidad(l,slot,h);'],
 ['remote cast modifiers','if(FORMAS[h.forma](l,h,{slot,surge,pasoCombo,fase:h.fases>1?fase??0:void 0})===false)return false;',
  'const h190=antesDeLanzar(l,h,slot);if(FORMAS[h.forma](l,h190,{slot,surge,pasoCombo,fase:h.fases>1?fase??0:void 0})===false)return false;if(!(fase>0))trasLanzar(l,h190,slot);'],
 ['second dash','l.empezarDash(h,ang);l.dash.slot=extra?.slot;','if(h.repite)h=otroViaje(l,h);l.empezarDash(h,ang);l.dash.slot=extra?.slot;if(h.repite)cerrarViaje(l,h);'],
 ['parry helpers','registerP190(FORMAS,','conAyudaParry(()=>({Proyectil,BolaSombra,TramoRayo,ranuraDe,soltarRayo,chorro,bolaSombra,bolaFuego,bolaShuriken:FORMAS.bolaShuriken}));registerP190(FORMAS,']
],exactly);
export const patchP190Fighter=(s,exactly)=>'import{parryAtrapa}from"./torre2/p190/parry.js";'+apply(s,[
 ['weather dex','this.def?.torre2ArenaAdded===true)&&this.etapa>0)return this.forma.dex;','this.def?.torre2ArenaAdded===true&&!this.def.torre2New190)&&this.etapa>0)return this.forma.dex;'],
 ['weather sprite sync','this.def?.torre2ArenaAdded===true)&&this.etapa>0){','this.def?.torre2ArenaAdded===true&&!this.def.torre2New190)&&this.etapa>0){'],
 ['forced walk','this.ax=intento.ax;this.ay=intento.ay;this.apunteAuto=!!intento.auto}if(this.dash)','{const guia=this.guiaForzada();if(guia){mx=guia.mx;my=guia.my}}this.ax=intento.ax;this.ay=intento.ay;this.apunteAuto=!!intento.auto}if(this.dash)'],
 ['parry gate','if(this.est.contra&&!g.puro&&!g.atraviesa&&fuente&&fuente!==this){delete this.est.contra;contraatacar(this,fuente);',
  'if(this.est.contra&&!g.puro&&!g.atraviesa&&fuente&&fuente!==this&&!(this.contraH?.parry&&(g.pulso>0||!parryAtrapa(this,fuente,g)))){delete this.est.contra;if(this.contraH?.parry)g={...g,mira:this.parryMira};if(this.contraH?.devuelve)g={...g,devuelto:g.dano};contraatacar(this,fuente,g);'],
 ['dash payload','arrastra:h.arrastra,gastaAgua:h.gastaAgua','arrastra:h.arrastra,atraviesa:h.atraviesa,rompeDefensas:h.rompeDefensas,defRota:h.defRota,sinIra:h.sinIra,gastaAgua:h.gastaAgua'],
 ['dash trail','if(aleatorio()<.9&&this.seVe)vfx.estela(this.escena,this.spr,colEstela,.45,180);','if(!d.sinEstela&&aleatorio()<.9&&this.seVe)vfx.estela(this.escena,this.spr,d.def.colorArco?vfx.tono(d.def,colEstela):colEstela,.45,180);'],
 ['dash impact','else if(chispa)vfx.impacto(this.escena,(r.x+this.x)/2','else if(chispa&&!h.proa&&!h.manto)vfx.impacto(this.escena,(r.x+this.x)/2'],
 ['punished flag','d*=g.castiga;','d*=g.castiga;g={...g,castigado:true};'],
 ['own absorb art','if(absorber)vfx.efectoHoja(','if(absorber&&!this.kit[g.slot]?.robaPropio)vfx.efectoHoja('],
 ['state list','"provocado","atrapado"].some(','"provocado","atrapado","miedo","encanto"].some('],
 ['fear and charm icons','["atrapado","mano"]];','["atrapado","mano"],["miedo","susto"],["encanto","corazon"]];'],
 ['fear and charm art','grito:{a:15680580,','susto:{a:8490232,b:16777215,mapa:[".aaa.","a.a.a","aaaaa","aaaaa","a.a.a"]},corazon:{a:16020150,b:16777215,mapa:["aa.aa","aaaaa","aaaaa",".aaa.","..a.."]},grito:{a:15680580,']
],exactly);
export const patchP190Ai=(s,exactly)=>apply(s,[
 ['AI helpless rival','||r.est.dormido);const clav=','||r.est.dormido||r.est.miedo||r.est.encanto);const clav='],
 ['AI parry timing','if(f==="contra"&&c.contraReserva&&!(gordo||peligroQueInmoviliza(p)))continue;',
  'if(f==="contra"&&c.contraReserva&&!(gordo||peligroQueInmoviliza(p)))continue;if(f==="contra"&&h.parry){if(desviable190(p)&&p.t>.03&&p.t<(p.clase==="rayo"?.1:h.dur-.06))return{slot:sl,P};continue}'],
 ['AI parry is not a panic counter','if(f==="contra")return!c.contraReserva&&','if(f==="contra")return!h.parry&&!c.contraReserva&&'],
 ['AI ultimate counter','yo.kit[k]?.forma==="contra"&&!yo.kit[k].refleja)','yo.kit[k]?.forma==="contra"&&!yo.kit[k].refleja&&!yo.kit[k].parry)'],
 ['AI sees parryable shots','if((a.visto??1)<cfg.reflejo)return false;const clave=','if((a.visto??1)<cfg.reflejo)return false;if(parryFino190(this)&&desviable190(a))return true;const clave='],
 ['AI holds ground to parry','if(a.t>(basico?c.horizonteBasico:c.horizonteEsquiva))continue;','if(a.t>(basico?c.horizonteBasico:c.horizonteEsquiva))continue;{const pf=parryFino190(this);if(pf&&yo.cd.q<=0&&yo.energia>=(pf.coste??0)&&!yo.accion&&desviable190(a))continue}'],
 ['AI keeps parry energy','&&!(h.forma==="palabraUnown"&&yo.enjambre&&!yo.enjambre.leer())};','&&!(h.forma==="palabraUnown"&&yo.enjambre&&!yo.enjambre.leer())&&!(sl!=="q"&&sl!=="e"&&h.coste&&parryFino190(this)&&yo.energia-h.coste<(parryFino190(this).coste??0))};']
],exactly)+'\nfunction parryFino190(ia){const h=ia.yo.kit.q;return h?.parry&&ia.cfg.esquiva>=.95?h:null}'+
 '\nfunction desviable190(o){const h=o.obj?.h??o.h;return(o.clase==="rayo"||o.clase==="disparo"&&!!h)&&!(h?.tick&&h.forma!=="chorro")}\n';
