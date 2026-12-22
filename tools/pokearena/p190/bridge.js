/* Registers the native Poké Arena 2D 1.9.0 move forms into the 1.4.1 FORMAS table
 * (same wiring the upstream habilidades.js performs at the end of the file). */
import {FORMAS_PERRSERKER,conAyudaPerrserker} from './perrserker.js';
import {FORMAS_NINETALES} from './ninetales.js';
import {FORMAS_CHANDELURE,conAyudaChandelure} from './chandelure.js';
import {FORMAS_ANNIHILAPE} from './annihilape.js';
import {FORMAS_KROOKODILE} from './krookodile.js';
import {FORMAS_MAMOSWINE,conAyudaMamoswine} from './mamoswine.js';
import {FORMAS_TINKATON,conAyudaTinkaton} from './tinkaton.js';
import {FORMAS_MIMIKYU} from './mimikyu.js';
import {FORMAS_KECLEON} from './kecleon.js';
import {FORMAS_JIRACHI} from './jirachi.js';
import {FORMAS_GOODRA,conAyudaGoodra} from './goodra.js';
import {FORMAS_RAILGUN,conAyudaRailgun} from './railgun.js';
import {FORMAS_MEGADARKRAI,PINTORES_MEGADARKRAI,BALAS_MEGADARKRAI} from './megadarkrai.js';
import {REGLAS} from '../../datos.js';
export function registerP190(FORMAS,h){
 Object.assign(FORMAS,FORMAS_JIRACHI,FORMAS_TINKATON,FORMAS_PERRSERKER,FORMAS_ANNIHILAPE,
  FORMAS_KROOKODILE,FORMAS_MIMIKYU,FORMAS_NINETALES,FORMAS_GOODRA,FORMAS_KECLEON,
  FORMAS_CHANDELURE,FORMAS_MAMOSWINE,FORMAS_RAILGUN,FORMAS_MEGADARKRAI);
 Object.assign(h.PINTORES_CHORRO,PINTORES_MEGADARKRAI);
 Object.assign(h.PINTORES_PROYECTIL,BALAS_MEGADARKRAI);
 conAyudaRailgun({soltarRayo:h.soltarRayo});
 conAyudaTinkaton({cortarProyectiles:h.cortarProyectiles,paredEntre:h.paredEntre,
  golpearParedes:h.golpearParedes,sueloAgrietado:h.sueloAgrietado});
 conAyudaPerrserker({paredes:h.paredesActivas,dash:h.dash,embestidas:FORMAS.embestidas});
 conAyudaGoodra({paredes:h.paredesActivas});
 conAyudaChandelure({paredes:h.paredesActivas});
 conAyudaMamoswine({golpe:h.golpe,dash:h.dash,asistir:h.asistir,paredes:h.paredesActivas,
  vida:()=>REGLAS.vidaGlobal});
}
