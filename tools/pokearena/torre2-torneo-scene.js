/* Torre 2 — Torneio de 8 contra CPU (eliminatória simples).
 * Offline: nenhum save, campanha ou ranking é tocado. Usa as equipes dos
 * treinadores dos ginásios/Liga como adversários e a cena nativa "combate".
 * Os outros confrontos da chave são decididos por sorteio ponderado.
 */
import {COMBATES,datosCombate} from "../gimnasios.js";
import {ANCHO,ALTO} from "../config.js";

const FASES=["QUARTAS DE FINAL","SEMIFINAL","FINAL"];
const COR={fundo:0x0b1426,painel:0x15243f,borda:0x3b5b8c,ouro:0xf5c542,texto:"#e8eefc",tenue:"#8aa0c8",vitoria:"#86efac",derrota:"#fca5a5"};
const FONTE={fontFamily:"'Pixelify Sans',monospace"};
const STORAGE="torre2-torneio";

function guardar(ok){
 try{
  const o=JSON.parse(localStorage.getItem(STORAGE)||"{}");
  localStorage.setItem(STORAGE,JSON.stringify({jogados:(o.jogados||0)+1,titulos:(o.titulos||0)+(ok?1:0)}));
 }catch{}
}
function lerStats(){
 try{const o=JSON.parse(localStorage.getItem(STORAGE)||"{}");return{jogados:o.jogados||0,titulos:o.titulos||0}}catch{return{jogados:0,titulos:0}}
}
const forca=p=>p.c?(p.c.equipo?.length||3)+(p.c.lider?1.5:0):3;
/** CPU x CPU: sorteio ponderado pelo tamanho/valor da equipe. */
export function decidirCpu(a,b,rnd=Math.random){
 const fa=forca(a),fb=forca(b);
 return rnd()<fa/(fa+fb)?a:b;
}
/** Monta o campo: jogador + 7 adversários distintos. */
export function montarCampo(pool=COMBATES,rnd=Math.random){
 const elegiveis=pool.filter(c=>Array.isArray(c.equipo)&&c.equipo.length>=3);
 const sorteio=[...elegiveis].sort(()=>rnd()-.5).slice(0,7);
 return [{yo:true,nome:"VOCÊ"},...sorteio.map(c=>({c,nome:c.nombre}))];
}
/** Avança uma rodada: o jogador (índice 0) já tem seu resultado. */
export function avancar(campo,jogadorVenceu,rnd=Math.random){
 const prox=[];
 for(let i=0;i<campo.length;i+=2){
  const a=campo[i],b=campo[i+1];
  if(i===0)prox.push(jogadorVenceu?a:b);
  else prox.push(decidirCpu(a,b,rnd));
 }
 return prox;
}

export class Torneo extends Phaser.Scene{
 constructor(){super("torneo")}
 init(d){this.d=d||{}}
 create(){
  const d=this.d;
  this.cameras.main.setBackgroundColor(COR.fundo);
  if(!d.campo){
   d.campo=montarCampo();
   d.ronda=0;
   d.fim=null;
  }else if(d.resultado!=null){
   const venceu=d.resultado===1;
   const proximo=avancar(d.campo,venceu);
   d.resultado=null;
   if(!venceu){d.fim="eliminado";guardar(false)}
   else if(d.ronda>=2){d.fim="campeao";d.campo=proximo;guardar(true)}
   else{d.campo=proximo;d.ronda++}
  }
  this.desenhar();
  this.input.keyboard?.on("keydown-ESC",()=>this.sair());
  this.input.keyboard?.on("keydown-ENTER",()=>this.acao());
  this.input.keyboard?.on("keydown-SPACE",()=>this.acao());
 }
 texto(x,y,t,tam=14,cor=COR.texto,origem=.5){
  return this.add.text(x,y,t,{...FONTE,fontSize:tam+"px",color:cor,align:"center"}).setOrigin(origem,.5);
 }
 botao(x,y,rotulo,fn){
  const w=220,h=34;
  const r=this.add.rectangle(x,y,w,h,COR.painel).setStrokeStyle(2,COR.ouro).setInteractive({useHandCursor:true});
  const t=this.texto(x,y,rotulo,16,COR.texto);
  r.on("pointerover",()=>r.setFillStyle(COR.borda));
  r.on("pointerout",()=>r.setFillStyle(COR.painel));
  r.on("pointerup",fn);
  return [r,t];
 }
 desenhar(){
  const d=this.d,W=ANCHO,H=ALTO,cx=W/2;
  this.children.removeAll(true);
  const stats=lerStats();
  this.texto(cx,26,"TORNEIO",24,"#f5c542");
  this.texto(cx,50,`títulos: ${stats.titulos} · torneios: ${stats.jogados}`,10,COR.tenue);
  if(d.fim==="campeao"){
   this.texto(cx,H*.38,"CAMPEÃO!",34,"#f5c542");
   this.texto(cx,H*.5,"Você venceu as três fases do torneio.",14,COR.vitoria);
   this.acao=()=>this.sair();
   this.botao(cx,H*.72,"VOLTAR",()=>this.acao());
   return;
  }
  if(d.fim==="eliminado"){
   this.texto(cx,H*.38,"ELIMINADO",30,COR.derrota);
   this.texto(cx,H*.5,`Você caiu na fase: ${FASES[d.ronda]}.`,14,COR.texto);
   this.acao=()=>this.sair();
   this.botao(cx,H*.72,"VOLTAR",()=>this.acao());
   return;
  }
  this.texto(cx,78,FASES[d.ronda],18,COR.texto);
  const n=d.campo.length,linha=Math.min(34,(H-210)/Math.max(1,n/2));
  const y0=112;
  for(let i=0;i<n;i+=2){
   const y=y0+(i/2)*linha,a=d.campo[i],b=d.campo[i+1];
   const dest=i===0;
   const g=this.add.rectangle(cx,y,Math.min(W-40,520),linha-6,COR.painel).setStrokeStyle(dest?2:1,dest?COR.ouro:COR.borda);
   this.texto(cx-120,y,a.nome,13,a.yo?"#f5c542":COR.texto);
   this.texto(cx,y,"×",13,COR.tenue);
   this.texto(cx+120,y,b.nome,13,COR.texto);
   g.setDepth(-1);
  }
  const rival=d.campo[1];
  this.texto(cx,H-96,`Próximo: ${rival.c?.clase||"TREINADOR"} ${rival.nome}`,13,COR.tenue);
  this.acao=()=>this.lutar();
  this.botao(cx,H-58,"LUTAR",()=>this.acao());
  this.texto(cx,H-22,"ESC: sair do torneio",10,COR.tenue);
 }
 lutar(){
  const d=this.d,rival=d.campo[1];
  if(!rival?.c||!d.equipo?.length)return;
  const c={...rival.c,equipo:rival.c.equipo.slice(0,3)};
  const base=datosCombate(c,d.equipo,d.mandos||["kbm","pad1"]);
  delete base.gimnasio;
  base.torneo={campo:d.campo,ronda:d.ronda,equipo:d.equipo,mandos:d.mandos};
  this.scene.start("combate",base);
 }
 sair(){this.scene.start("titulo")}
}
