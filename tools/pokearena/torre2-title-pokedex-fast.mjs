/* Native title and Pokedex startup adapters.
 * UI only: preserve ROSTER indices, saves, slots, animations, combat and HUD.
 */
const replaceOnce=(src,from,to,label)=>{
 const count=src.split(from).length-1;
 if(count!==1)throw Error('Torre2 UI: upstream changed '+label+' ('+count+')');
 return src.replace(from,to);
};

function removeTitleMenuOption(original,label){
 if(!['CUSTOMIZE','NEWS'].includes(label))throw Error('Unknown title menu label');
 const labelPattern=label==='NEWS'
  ?/\btxt\s*:\s*(["'])NEWS\1/i
  :/\btxt\s*:\s*(["'])CUSTOMIZE\1/i;
 let source=String(original);
 const found=[...source.matchAll(new RegExp(labelPattern.source,'gi'))];
 if(!found.length)return source;
 if(found.length!==1)throw Error('Ambiguous '+label+' menu options');
 const at=found[0].index,start=source.lastIndexOf('{id:',at);
 if(start<0||at-start>220)throw Error(label+' not found in native menu');
 let depth=0,quote='',escaped=false,end=-1;
 for(let i=start;i<source.length;i++){
  const c=source[i];
  if(quote){
   if(escaped){escaped=false;continue;}
   if(c==='\\'){escaped=true;continue;}
   if(c===quote)quote='';
   continue;
  }
  if(c==='"'||c==="'"||c.charCodeAt(0)===96){quote=c;continue;}
  if(c==='{')depth++;
  else if(c==='}'&&!--depth){end=i;break;}
 }
 if(end<0||at>end)throw Error('Unknown '+label+' menu syntax');
 const entry=source.slice(start,end+1);
 if(!/^\{id\s*:/.test(entry)||!labelPattern.test(entry))
  throw Error(label+' is not a standalone button');
 let from=start,to=end+1;
 if(source[to]===',')to++;
 else if(source[from-1]===',')from--;
 else if(source[from-1]!=='['||source[to]!==']')
  throw Error('Unknown '+label+' menu delimiter');
 source=source.slice(0,from)+source.slice(to);
 if(labelPattern.test(source))
  throw Error(label+' menu entry survived patch');
 return source;
}

export const removeCustomizeTitleOption=source=>removeTitleMenuOption(source,'CUSTOMIZE');
export const removeNewsTitleOption=source=>removeTitleMenuOption(source,'NEWS');
// Owner request 2026-11-19: no News at all. Besides the NEWS menu tile, the
// 0.76.2 title shows an "UPDATES" button (+ "NEW!" chip) beside the version
// and opens it with the U key. Hide both; the subtitle stays centred.
// Also removes the STREAMER MODE corner toggle.
export function removeUpdatesTitleButton(original){
 let source=String(original);
 source=replaceOnce(source,
  'this.subtitulo.setX(BX-(wb+8)/2);this.botonNovedades.mover(BX+w/2-(wb+8)/2+8+wb/2,98+BAJA);this.botonNovedades.mostrar(true);if(!novedadesVistas())this.chapaNovedades=this.chapa(BX+w/2+(wb+8)/2+4,102+BAJA,"NEW!");return}',
  'this.subtitulo.setX(BX);this.botonNovedades.mostrar(false);return}','title UPDATES button');
 source=replaceOnce(source,
  'const verNovedades=this.verNovedades=()=>{if(this.menu==="principal"){sfx("confirmar");this.scene.start("novedades")}}',
  'const verNovedades=this.verNovedades=()=>{}','title UPDATES shortcut');
  // Owner request 2026-11-19: no "STREAMER MODE" toggle on the title. A
 // device that had it ON is switched back OFF so nothing stays hidden.
 // 1.4.1 no longer has the streamer corner toggle at all.
 if(source.includes('esquinaStreamer()'))source=replaceOnce(source,'this.esquinaMisiones();this.esquinaStreamer();',
  'this.esquinaMisiones();if(streamerActivo()){activarStreamer(false);refrescarMusica()}','title STREAMER MODE button');
 return source;
}

// Alpha 0.77.3 adds a MESSAGES envelope (online news from the P2 team) to
// the title corner. Owner request: no news on the title, as with NEWS/UPDATES.
// The gift icon moves into its slot; 0.76.2 titles are returned unchanged.
const MESSAGES_0773='[["regalo",600],["mensaje",576],["tiktok",552],["youtube",528],["instagram",504],["discord",D]]';
export function removeMessagesTitleButton(original){
 const source=String(original);
 if(!source.includes('botonMensajes('))return source;
 return replaceOnce(source,MESSAGES_0773,
  '[["regalo",576],["tiktok",552],["youtube",528],["instagram",504],["discord",D]]','title MESSAGES button');
}

export function preloadPokedexOnePage(original){
 let source=String(original);
 const oldPreload='preload(){const m=this.registry.get("manifiesto");this._torre2DexForms=soloFormas(m,new Set(ROSTER.map(p=>p.dex)));cargarPMD(this,this._torre2DexForms,["Idle"]);}create(){crearAnimsPMD(this,this._torre2DexForms,["Idle"]);';
 const fastPreload=[
  "preload(){torre2DexEnsureOrder();",
  "this.__torre2DexPageRequests=new Set();this.__torre2DexIdleRequests=new Set();",
  "const rank=TORRE2_DEX_RANK[this.foco]??0,start=Math.floor(rank/36)*36;",
  "const first=TORRE2_DEX_ORDER.slice(start,start+36).map(i=>ROSTER[i].dex);",
  "const m=this.registry.get(\"manifiesto\");",
  "this._torre2DexForms=soloFormas(m,new Set(first));",
  "cargarPMD(this,this._torre2DexForms,[\"Idle\"]);}",
  "torre2DexEnsureIdle(dex){",
  "const key=\"pmd-\"+dex+\"-Idle\",m=this.registry.get(\"manifiesto\");",
  "const forms=soloFormas(m,new Set([dex]));",
  "if(!forms[dex])return;",
  "if(this.textures.exists(key)){crearAnimsPMD(this,forms,[\"Idle\"]);return;}",
  "if(this.__torre2DexIdleRequests.has(dex))return;",
  "this.__torre2DexIdleRequests.add(dex);",
  "const loaded=fileKey=>{if(fileKey!==key)return;",
  "this.load.off(\"filecomplete\",loaded);",
  "this.__torre2DexIdleRequests.delete(dex);",
  "crearAnimsPMD(this,forms,[\"Idle\"]);",
  "if(this.scene.isActive()&&this.etapas?.[this.etapa]?.dex===dex)this.refrescar(false);};",
  "this.load.on(\"filecomplete\",loaded);",
  "const count=cargarPMD(this,forms,[\"Idle\"]);",
  "if(count&&!this.load.isLoading())this.load.start();",
  "if(!count&&!this.load.isLoading()){",
  "this.load.off(\"filecomplete\",loaded);this.__torre2DexIdleRequests.delete(dex);",
  "if(this.textures.exists(key))loaded(key);}}",
  "torre2DexLoadPage(page){",
  "if(!Number.isInteger(page)||page<0||page>=Math.ceil(ROSTER.length/36))return;",
  "if(this.__torre2DexPageRequests.has(page))return;",
  "this.__torre2DexPageRequests.add(page);",
  "const ids=TORRE2_DEX_ORDER.slice(page*36,(page+1)*36).map(i=>ROSTER[i].dex);",
  "const forms=soloFormas(this.registry.get(\"manifiesto\"),new Set(ids));",
  "const visible=()=>this.dexPage===page;",
  "const progress=()=>{if(!this.scene.isActive()||!visible())return;",
  "const loaded=ids.filter(id=>this.textures.exists(\"retrato-\"+id)).length;",
  "const label=this.__torre2DexLoadingLabel??(",
  "this.__torre2DexLoadingLabel=this.add.text(12,291,\"\",",
  "{fontFamily:\"Pixelify Sans,monospace\",fontSize:\"10px\",color:\"#ffe5ad\"}).setDepth(30));",
  "label.setText(loaded===ids.length?\"\":\"SPRITES \"+loaded+\" / \"+ids.length);};",
  "const apply=()=>{if(!this.scene.isActive())return;",
  "for(const c of this.casillas||[]){",
  "if(Math.floor(TORRE2_DEX_RANK[this.casillas.indexOf(c)]/36)!==page)continue;",
  "const key=\"retrato-\"+c.p.dex;",
  "if(this.textures.exists(key)&&c.img.texture?.key!==key)c.img.setTexture(key);",
  "c.img.setVisible(visible()&&this.textures.exists(key));}",
  "progress();};",
  "const onFile=(key)=>{if(key.startsWith(\"retrato-\")&&ids.some(id=>key===\"retrato-\"+id))apply();};",
  "this.load.on(\"filecomplete\",onFile);",
  "const finish=()=>{this.load.off(\"filecomplete\",onFile);",
  "this.__torre2DexPageRequests.delete(page);apply();",
  "if(this.scene.isActive()&&visible()&&this.etapas?.[this.etapa])this.torre2DexEnsureIdle(this.etapas[this.etapa].dex);};",
  "const count=cargarPMD(this,forms,[]);",
  "progress();",
  "if(count||this.load.isLoading()){this.load.once(\"complete\",finish);",
  "if(count&&!this.load.isLoading())this.load.start();}",
  "else finish();}",
  "create(){crearAnimsPMD(this,this._torre2DexForms,[\"Idle\"]);"
 ].join('');
 source=replaceOnce(source,oldPreload,fastPreload,'Pokédex first-page preload');
 const oldChoose='const next=Math.floor(TORRE2_DEX_RANK[i]/36);if(next!==this.dexPage){';
 const fastChoose='const next=Math.floor(TORRE2_DEX_RANK[i]/36);if(next!==this.dexPage){this.torre2DexLoadPage(next);';
 source=replaceOnce(source,oldChoose,fastChoose,'Pokédex navigation');
 const oldPedestal='peana(et,celebrar){this.sprite?.destroy();const m=this.manifiesto[et.dex];';
 const safePedestal='peana(et,celebrar){this.sprite?.destroy();if(!this.textures.exists("pmd-"+et.dex+"-Idle")){this.torre2DexEnsureIdle(et.dex);return;}const m=this.manifiesto[et.dex];';
 source=replaceOnce(source,oldPedestal,safePedestal,'Pokédex selected sprite guard');
 return source;
}
