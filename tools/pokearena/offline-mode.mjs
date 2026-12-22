// Owner 2026-12-22: "tira tudo de online, preciso jogar tudo offline". The
// Poké Arena server refuses this site, and League, Hell League and Challenges
// waited for it ("NO CONNECTION · ... ONLINE ONLY"). Cut the server at its
// single entry point and use the client's own local progress everywhere.
const R=(label,from,to,times=1)=>({label,from,to,times});
export const OFFLINE_PATCHES=Object.freeze({
 'red.js':[
  R('account token','get ficha(){try{return localStorage.getItem(CLAVE_FICHA)}catch{return null}}','get ficha(){return null}'),
  // The room-by-code socket (red.ws set by torre2/multiplayer) still counts as connected.
  R('server socket','if(this.conectado)return Promise.resolve();if(this._conectando)return this._conectando;','if(this.conectado)return Promise.resolve();return Promise.reject(new Error("OFFLINE GAME"));'),
  R('reconnect loop','reconectar(){if(!this.mantener||this._reintento)return;','reconectar(){return;')
 ],
 'escenas/liga.js':[
  R('league connection gate','if(!red.conectado&&!TODO_LOCAL){sfx("energiaVacia");this.info2.setText("CONNECTING...");','if(false){'),
  R('co-op button','this.botonCoop?.mostrar(k===KR)','this.botonCoop?.mostrar(false)'),
  R('leaderboard button','this.botonTop?.mostrar(k===KR&&TIEMPOS_RETO)','this.botonTop?.mostrar(false)'),
  R('leaderboard key','verTiempos(){if(','verTiempos(){return;if('),
  R('co-op mode','modoPosible(modo){return ','modoPosible(modo){return modo!=="coop"&&'),
  R('online label','${c.liga.conConexion?" · ONLINE ONLY":""}','')
 ],
 'escenas/combate.js':[
  R('Hell League win','&&esHell(rival)&&!TODO_LOCAL;','&&false;'),
  R('challenge note','"LOG IN TO ENTER THE LEADERBOARD"','"SAVED ON THIS DEVICE"')
 ],
 'escenas/jefe.js':[
  R('boss star','this.alVerificada(TODO_LOCAL?{ok:true,estrellas:n,local:true}:null)','this.alVerificada({ok:true,estrellas:n,local:true})'),
  R('boss result','const dato=r===null&&TODO_LOCAL?','const dato=r===null?'),
  R('boss result without server','if(reto&&verif){','if(reto){'),
  R('boss result promise','verif.then(alSaber)','(verif??Promise.resolve(null)).then(alSaber)'),
  R('boss saving text','"SAVING TO YOUR ACCOUNT..."','"SAVING..."'),
  R('boss saved text','"SAVED TO YOUR ACCOUNT"','"SAVED ON THIS DEVICE"')
 ],
 'horda.js':[
  R('wave record','"LOG IN TO SAVE YOUR RECORD ONLINE"','"RECORD SAVED ON THIS DEVICE"',2),
  R('wave record without server','"NO CONNECTION WHEN THE RUN STARTED · NOT SAVED ONLINE"','"RECORD SAVED ON THIS DEVICE"',2)
 ],
 'escenas/titulo.js':[
  R('multiplayer entry','{id:"multi",txt:"MULTIPLAYER",escena:"torre2Multi",ico:"personas"},',''),
  // On Android this downloaded the original Poké Arena app, not this game.
  R('foreign app button','this.botonApp=botonApp(this);','this.botonApp=null;')
 ]
});
export function patchOffline(file,source){
 for(const {label,from,to,times} of OFFLINE_PATCHES[file]){
  if(source.split(from).length-1!==times)throw Error('Offline anchor drifted: '+file+' '+label);
  source=source.replaceAll(from,()=>to);
 }
 return source;
}
