/* Poké Arena 2D 1.9.0 native module (deobfuscated copy; same behavior as upstream). */
import { limitarCampo } from "../../config.js";
import * as vfx from "../../vfx.js";
import * as pixeles from "../../pixeles.js";
import * as marcas from "../../marcas.js";
import { sonar } from "../../sonido.js";
import { rivalesDe, tocaCuerpo } from "../../habilidades.js";
const COLOR_MONEDA = 16436245,
  COLOR_BRILLO = 16710083,
  COLOR_MONEDA_SOMBRA = 11817737,
  COLOR_MONEDA_BORDE = 4528643,
  COLOR_CHISPA = 13358561,
  COLOR_LLAMA = 15680580,
  COLOR_LLAMA_OSCURA = 4524554,
  anguloAlObjetivo = (t) => Math.atan2(t.ay - t.y, t.ax - t.x);
let ayuda = {};
const conAyudaPerrserker = (ayudas) => {
    ayuda = ayudas;
  },
  fraccionFuria = (luchador) => Math.max(0, Math.min(1, (1 - luchador.hp / luchador.hpMax) / 0.8)),
  frenesi = (luchador) => 1 + (luchador.forma.berserk?.cadencia ?? 0) * fraccionFuria(luchador),
  sangreVikinga = (luchador) => {
    const berserk2 = luchador.forma.berserk;
    return !berserk2?.fuerte || luchador.ko
      ? 1
      : berserk2.limite && luchador.hp <= luchador.hpMax * berserk2.limite
        ? berserk2.alLimite
        : berserk2.flojo + (berserk2.fuerte - berserk2.flojo) * fraccionFuria(luchador);
  },
  chupaVida = (luchador, golpe) =>
    golpe.slot === "lmb" && luchador.forma.berserk
      ? luchador.forma.berserk.roba * fraccionFuria(luchador)
      : 0;
function bufar(luchador) {
  const furia = fraccionFuria(luchador);
  if (
    furia < 0.5 ||
    luchador.ko ||
    !luchador.seVe ||
    luchador.escena.sim ||
    luchador.t < (luchador.bufaT ?? 0)
  )
    return;
  luchador.bufaT = luchador.t + 0.5 - furia * 0.3;
  const cabeza2 = luchador.cabeza();
  (vfx.rafaga(luchador.escena, "humo", cabeza2.x, cabeza2.y + 3, 16557477, 1),
    furia > 0.8 && vfx.rafaga(luchador.escena, "chispa", cabeza2.x, cabeza2.y + 3, COLOR_LLAMA, 1));
}
function romperDefensas(luchador) {
  const estados = luchador.est,
    escena2 = luchador.escena;
  if (luchador.jefe || escena2.scene?.key === "jefe") return !1;
  let rompio = !1;
  return (
    luchador.burbuja?.vivo && (luchador.burbuja.romper(!0), (rompio = !0)),
    luchador.escudo > 0 && ((luchador.escudo = 0), (rompio = !0)),
    estados.escudo && (delete estados.escudo, (rompio = !0)),
    estados.bloqueo &&
      !estados.bloqueo.escudo &&
      estados.bloqueo.hasta !== 1 / 0 &&
      (delete estados.bloqueo, (rompio = !0)),
    estados.caparazon && (delete estados.caparazon, (rompio = !0)),
    estados.contra && (delete estados.contra, (rompio = !0)),
    estados.blindaje &&
      estados.blindaje.hasta !== 1 / 0 &&
      (delete estados.blindaje, (rompio = !0)),
    rompio
      ? (vfx.textoFlotante(escena2, luchador.x, luchador.y - luchador.alto - 20, "SHATTERED!", {
          color: "#e2e8f0",
          dur: 900,
          sube: 10,
          retraso: 60,
        }),
        vfx.rafaga(
          escena2,
          "chispa",
          luchador.x,
          luchador.y - luchador.alto * 0.5,
          COLOR_CHISPA,
          12,
        ),
        vfx.rafaga(escena2, "chispa", luchador.x, luchador.y - luchador.alto * 0.5, 8246268, 8),
        sonar("clash", luchador.x, {
          tono: 1.6,
          vol: 0.8,
        }),
        !0)
      : !1
  );
}
const ESTADOS_QUE_ANULA_FUROR = new Set([
  "aturdido",
  "lento",
  "dormido",
  "confuso",
  "congelado",
  "paralizado",
  "enredado",
  "miedo",
  "encanto",
  "agarrado",
  "anillas",
  "bostezo",
  "sinDash",
  "atrapado",
  "provocado",
  "gravedad",
  "enTela",
]);
function resiste(luchador, estado) {
  return !luchador.est.furor || !ESTADOS_QUE_ANULA_FUROR.has(estado)
    ? !1
    : (luchador.avisar(
        "resiste",
        () => {
          (vfx.textoFlotante(
            luchador.escena,
            luchador.x,
            luchador.y - luchador.alto - 20,
            "UNSTOPPABLE!",
            {
              color: "#fca5a5",
              dur: 700,
              sube: 10,
            },
          ),
            sonar("clash", luchador.x, {
              tono: 0.8,
              vol: 0.6,
            }));
        },
        0.6,
      ),
      !0);
}
function alargarFuror(luchador) {
  const furor2 = luchador.est.furor,
    ult = luchador.kit.e;
  if (!furor2 || !ult?.alarga) return;
  const nuevaFin = Math.min(
    furor2.hasta + ult.alarga,
    (luchador.furorDesde ?? luchador.t) + ult.tope,
  );
  ((furor2.hasta = Math.max(furor2.hasta, nuevaFin)),
    luchador.est.furia && (luchador.est.furia.hasta = furor2.hasta));
}
class TajosFuria {
  constructor(a) {
    (Object.assign(this, {
      l: a,
      e: a.escena,
      t: 0,
      cada: 0,
      n: 0,
      tajos: [],
      vivo: !0,
      def: a.def,
    }),
      (this.g = this.e.sim ? null : this.e.add.graphics()));
  }
  update(dt) {
    const { l: luchador, e: escena, g: graficos } = this;
    if (
      ((this.t += dt),
      (this.cada -= dt),
      !this.vivo ||
        luchador.ko ||
        luchador.def !== this.def ||
        (!luchador.est.furor && this.t > 0.3))
    )
      return this.destroy();
    if (!graficos) return !0;
    this.cada <= 0 &&
      ((this.cada = 0.09),
      this.n++,
      this.tajos.push({
        a: this.n * 2.4,
        t: 0,
        r: 20 + (this.n % 3) * 4,
      }),
      this.n % 3 === 0 &&
        vfx.rafaga(escena, "llama", luchador.x, luchador.y - luchador.alto * 0.4, COLOR_LLAMA, 1));
    const yCentro = luchador.y - luchador.alto * 0.5 - luchador.salto;
    (graficos.clear(), graficos.setDepth(luchador.spr.depth + 1));
    for (const tajo of this.tajos) {
      tajo.t += dt;
      const progreso = tajo.t / 0.2,
        angulo = tajo.a + progreso * 0.9;
      if (!(progreso >= 1))
        for (let capa = 0; capa < 2; capa++) {
          const radio = tajo.r + capa * 7 + progreso * 5,
            escala = (capa ? 0.75 : 1) * (1 - progreso * 0.4);
          (pixeles.luna(
            graficos,
            luchador.x,
            yCentro,
            radio + 1,
            angulo,
            escala + 0.08,
            7 * (1 - progreso) + 1,
            COLOR_LLAMA_OSCURA,
            0.9 * (1 - progreso),
            0.8,
          ),
            pixeles.luna(
              graficos,
              luchador.x,
              yCentro,
              radio,
              angulo,
              escala,
              5 * (1 - progreso) + 0.8,
              COLOR_LLAMA,
              1 - progreso * 0.6,
              0.8,
            ),
            pixeles.luna(
              graficos,
              luchador.x,
              yCentro,
              radio,
              angulo,
              escala * 0.7,
              2.2 * (1 - progreso) + 0.6,
              16770278,
              1 - progreso * 0.4,
              0.8,
            ));
        }
    }
    return ((this.tajos = this.tajos.filter((h) => h.t < 0.2)), !0);
  }
  destroy() {
    return ((this.vivo = !1), this.g?.destroy(), (this.g = null), !1);
  }
}
function desenfreno(luchador, def, extra) {
  const escena2 = luchador.escena;
  for (const rival of ESTADOS_QUE_ANULA_FUROR) delete luchador.est[rival];
  ((luchador.cargaTipo = null),
    (luchador.empX = 0),
    (luchador.empY = 0),
    (luchador.furorDesde = luchador.t),
    luchador.ponerEstado("furor", def.dur),
    luchador.ponerEstado("furia", def.dur, {
      mult: def.mult,
      vel: def.vel,
      cadencia: def.cadencia,
    }),
    luchador.animar(def.anim, 0.4, null),
    (luchador.accion = {
      hasta: luchador.t + 0.22,
      bloquea: !0,
      imparable: !0,
      lento: 0.4,
    }),
    escena2.programar(0, () => escena2.efectos.push(new TajosFuria(luchador))),
    vfx.rafaga(escena2, "llama", luchador.x, luchador.y - luchador.alto * 0.5, COLOR_LLAMA, 22),
    vfx.rafaga(escena2, "chispa", luchador.x, luchador.y - luchador.alto * 0.5, COLOR_CHISPA, 14),
    pixeles.onda(escena2, luchador.x, luchador.y, 8, def.radio, COLOR_LLAMA, {
      dur: 300,
      grosor: 5,
      prof: 11,
    }),
    pixeles.onda(escena2, luchador.x, luchador.y, 4, def.radio * 0.7, COLOR_BRILLO, {
      dur: 240,
      grosor: 3,
      prof: 11,
    }),
    marcas.grietas(escena2, luchador.x, luchador.y, def.radio * 0.6),
    escena2.sim || escena2.cameras.main.shake(220, 0.008),
    sonar("golpeFuerte", luchador.x, {
      tono: 0.6,
    }));
  for (const rival of rivalesDe(luchador)) {
    if (
      !rival ||
      rival.ko ||
      rival.est.vuelo ||
      !tocaCuerpo(rival, luchador.x, luchador.y, def.radio)
    )
      continue;
    const dx = rival.x - luchador.x,
      dy = rival.y - luchador.y,
      dist = Math.hypot(dx, dy) || 1;
    rival.recibir(luchador, {
      desde: {
        x: luchador.x,
        y: luchador.y,
      },
      dano: def.dano,
      tipo: def.tipo,
      empuje: 40,
      dirX: dx / dist,
      dirY: dy / dist,
      slot: extra.slot,
      surge: extra.surge,
      pesado: !0,
    });
  }
}
function dibujarMoneda(graficos, x, y, radio, fase, alfa = 1) {
  const coseno = Math.cos(fase),
    ancho = Math.max(2, Math.abs(coseno) * radio),
    grosor = Math.round(3 * (1 - Math.abs(coseno))) + 1;
  (pixeles.elipse(graficos, x, y, ancho + grosor + 1, radio + 1, COLOR_MONEDA_BORDE, alfa),
    pixeles.elipse(graficos, x + grosor, y, ancho, radio, COLOR_MONEDA_SOMBRA, alfa),
    pixeles.elipse(graficos, x, y, ancho, radio, COLOR_MONEDA, alfa),
    !(ancho < 4) &&
      (pixeles.corona(graficos, x, y, ancho - 1, radio - 1, 1, COLOR_BRILLO, alfa),
      pixeles.elipse(graficos, x, y, ancho * 0.4, radio * 0.62, COLOR_MONEDA_SOMBRA, alfa),
      pixeles.elipse(
        graficos,
        x,
        y,
        ancho * 0.26,
        radio * 0.46,
        coseno > 0 ? COLOR_BRILLO : COLOR_MONEDA,
        alfa,
      )));
}
class MonedaLanzada {
  constructor(a, e, o, s, r) {
    (Object.assign(this, {
      l: a,
      e: a.escena,
      h: e,
      extra: o,
      ang: s,
      dist: r,
      x: a.x + Math.cos(s) * 12,
      y: a.y + Math.sin(s) * 8,
      rec: 0,
      t: 0,
      dados: new Set(),
      suelo: 0,
      vivo: !0,
      def: a.def,
    }),
      (this.g = this.e.sim ? null : this.e.add.graphics()));
  }
  diana() {
    return this.suelo
      ? null
      : {
          x: this.x + Math.cos(this.ang) * 40,
          y: this.y + Math.sin(this.ang) * 40,
          radio: this.h.radio + 8,
          queda: 0.12,
        };
  }
  update(dt) {
    const { l: luchador, h: def2, e: escena } = this;
    if (!this.vivo || luchador.def !== this.def) return this.destroy();
    if (((this.t += dt), this.suelo)) {
      if (((this.suelo += dt), luchador.ko || this.suelo > def2.queda))
        return (vfx.rafaga(escena, "chispa", this.x, this.y - 4, COLOR_MONEDA, 6), this.destroy());
      const obj = Math.hypot(luchador.x - this.x, luchador.y - this.y);
      return (
        def2.recoge &&
          luchador.remoto &&
          obj < def2.recoge + 40 &&
          escena.red?.juez?.recogida(luchador),
        def2.recoge && this.suelo > 0.15 && !luchador.est.vuelo && obj < def2.recoge
          ? (luchador.remoto ||
              ((luchador.cd[this.extra.slot] = Math.min(
                luchador.cd[this.extra.slot],
                def2.recarga,
              )),
              luchador.ganarEnergia(def2.devuelve)),
            vfx.rafaga(escena, "estrella", this.x, this.y - 8, COLOR_MONEDA, 8),
            vfx.rafaga(escena, "chispa", this.x, this.y - 8, COLOR_BRILLO, 8),
            vfx.textoFlotante(escena, luchador.x, luchador.y - luchador.alto - 14, "PAY DAY!", {
              color: "#fde047",
              dur: 700,
              sube: 12,
            }),
            sonar("confirmar", this.x, {
              tono: 1.7,
            }),
            this.destroy())
          : (this.pintar(), !0)
      );
    }
    const dirX2 = Math.cos(this.ang),
      dirY2 = Math.sin(this.ang),
      paso = def2.vel * dt * (1 - 0.45 * Math.min(1, this.rec / this.dist)),
      xAntes = this.x,
      yAntes = this.y;
    ((this.x += dirX2 * paso), (this.y += dirY2 * paso), (this.rec += paso));
    const dentro = limitarCampo(this.x, this.y);
    let termino = this.rec >= this.dist || Math.hypot(dentro.x - this.x, dentro.y - this.y) > 2;
    ((this.x = dentro.x), (this.y = dentro.y));
    for (const c of ayuda.paredes(escena))
      if (c.vivo && c.l !== luchador && c.cruza(xAntes, yAntes, this.x, this.y, def2.radio)) {
        (c.parar(this.x, this.y, def2.dano), (this.x = xAntes), (this.y = yAntes), (termino = !0));
        break;
      }
    for (const rival of rivalesDe(luchador)) {
      if (
        !rival ||
        rival.ko ||
        rival.est.vuelo ||
        this.dados.has(rival) ||
        !tocaCuerpo(rival, this.x, this.y, def2.radio)
      )
        continue;
      (this.dados.add(rival),
        rival.recibir(luchador, {
          desde: {
            x: this.x,
            y: this.y,
          },
          dano: def2.dano,
          tipo: def2.tipo,
          empuje: 20,
          dirX: dirX2,
          dirY: dirY2,
          ralentiza: def2.ralentiza,
          slot: this.extra.slot,
          surge: this.extra.surge,
          pesado: !0,
        }) === "golpe" &&
          (vfx.impacto(escena, rival.x, rival.y - rival.alto * 0.5, COLOR_MONEDA, 2),
          vfx.rafaga(escena, "chispa", rival.x, rival.y - rival.alto * 0.5, COLOR_BRILLO, 8),
          sonar("golpe", rival.x, {
            tono: 1.4,
          })));
    }
    return (
      termino &&
        ((this.suelo = 1e-4),
        vfx.rafaga(escena, "polvo", this.x, this.y, 13350554, 8),
        marcas.impactoSuelo(escena, this.x, this.y, 12),
        sonar("golpe", this.x, {
          tono: 1.8,
          vol: 0.7,
        })),
      this.pintar(),
      !0
    );
  }
  pintar() {
    const graficos = this.g;
    if (!graficos) return;
    const { x: x2, y: y2, h: def } = this,
      radio2 = def.radio;
    if ((graficos.clear(), graficos.setDepth(10 + Math.round(y2)), !this.suelo)) {
      pixeles.elipse(graficos, x2, y2, radio2 * 0.9, radio2 * 0.35, 0, 0.35);
      for (let capa = 3; capa > 0; capa--)
        dibujarMoneda(
          graficos,
          x2 - Math.cos(this.ang) * capa * 6,
          y2 - radio2 - 3 - Math.sin(this.ang) * capa * 6,
          radio2 * (1 - capa * 0.12),
          this.t * 16 - capa * 0.6,
          0.22,
        );
      return dibujarMoneda(graficos, x2, y2 - radio2 - 3, radio2, this.t * 16);
    }
    if (def.queda - this.suelo < 2 && Math.floor(this.suelo * 8) % 2) return;
    const giro = Math.sin(this.suelo * 2.6) * 0.5,
      salto = Math.round(Math.abs(Math.sin(this.suelo * 2.2)) * 3);
    (pixeles.elipse(graficos, x2, y2, radio2 * 0.8, radio2 * 0.3, 0, 0.35),
      dibujarMoneda(graficos, x2, y2 - radio2 + 1 - salto, radio2 - 1, giro),
      Math.sin(this.suelo * 5) > 0.7 &&
        (pixeles.punto(graficos, x2 + radio2 * 0.4, y2 - radio2 * 1.5 - salto, 16777215, 1, 2),
        pixeles.punto(graficos, x2 + radio2 * 0.4 - 2, y2 - radio2 * 1.5 - salto, COLOR_BRILLO, 1),
        pixeles.punto(
          graficos,
          x2 + radio2 * 0.4 + 3,
          y2 - radio2 * 1.5 - salto,
          COLOR_BRILLO,
          1,
        )));
  }
  destroy() {
    return ((this.vivo = !1), this.g?.destroy(), (this.g = null), !1);
  }
}
function monedaPaga(luchador, def, extra) {
  const escena2 = luchador.escena,
    angulo2 = anguloAlObjetivo(luchador),
    distancia = Math.max(
      def.minimo,
      Math.min(def.alcance, Math.hypot(luchador.ax - luchador.x, luchador.ay - luchador.y)),
    );
  (luchador.animar(def.anim, def.lanzar + 0.2, def.lanzar),
    (luchador.accion = {
      hasta: luchador.t + def.lanzar + 0.05,
      bloquea: !0,
      lento: 0.4,
      angulo: angulo2,
    }),
    escena2.programar(def.lanzar, () => {
      !luchador.ko &&
        !luchador.est.aturdido &&
        (escena2.efectos.push(new MonedaLanzada(luchador, def, extra, angulo2, distancia)),
        sonar("tajoFuerte", luchador.x, {
          tono: 1.2,
        }));
    }));
}
const sorpresaLista = (luchador) =>
  luchador.t - (luchador.pegoT ?? -99) >= (luchador.kit.esp?.espera ?? 99);
function golpeSorpresa(luchador, def, extra) {
  const escena2 = luchador.escena,
    lista = sorpresaLista(luchador),
    defSorpresa = lista
      ? {
          ...def,
          aturde: def.sorpresa,
          dano: def.dano * (def.multSorpresa ?? 1),
          textoGolpe: "FIRST STRIKE!",
        }
      : def;
  if ((ayuda.dash(luchador, defSorpresa, extra), !lista || escena2.sim)) return;
  const cabeza2 = luchador.cabeza();
  for (const lado of [-1, 1])
    vfx.rafaga(escena2, "chispa", cabeza2.x + lado * 6, cabeza2.y + 2, COLOR_BRILLO, 3);
  (vfx.rafaga(escena2, "estrella", cabeza2.x, cabeza2.y - 2, COLOR_CHISPA, 3),
    sonar("clash", luchador.x, {
      tono: 1.7,
      vol: 0.6,
    }));
}
class AuraValhalla {
  constructor(a, e, o) {
    (Object.assign(this, {
      l: a,
      e: a.escena,
      h: e,
      extra: o,
      def: a.def,
      t: 0,
      n: 0,
      cada: 0,
      vivo: !0,
    }),
      (this.g = this.e.sim ? null : this.e.add.graphics()));
  }
  get cargado() {
    return Math.min(1, (this.n * this.h.devuelve) / this.h.tope);
  }
  diana() {
    const a = this.h.dur - this.t;
    return a < 0.8
      ? {
          x: this.l.x,
          y: this.l.y,
          radio: this.h.radio,
          queda: Math.max(0, a),
        }
      : null;
  }
  update(dt) {
    const { l: luchador, e: escena } = this;
    if (!this.vivo || luchador.ko || luchador.def !== this.def) return this.destroy();
    if (
      ((this.t += dt),
      (this.cada -= dt),
      (this.n = Math.max(this.n, luchador.est.aguante?.n ?? 0)),
      this.t >= this.h.dur)
    )
      return (this.carga(), this.destroy());
    const graficos = this.g;
    if (!graficos) return !0;
    const carga2 = this.cargado,
      aviso = Math.max(0, 1 - (this.h.dur - this.t) / 0.8);
    (this.cada <= 0 &&
      ((this.cada = 0.12 - carga2 * 0.05),
      vfx.rafaga(
        escena,
        "humo",
        luchador.x,
        luchador.y - luchador.alto * 0.4,
        carga2 > 0.5 ? COLOR_LLAMA : 16557477,
        1,
      ),
      carga2 > 0.3 &&
        vfx.rafaga(
          escena,
          "chispa",
          luchador.x,
          luchador.y - luchador.alto * 0.6,
          COLOR_MONEDA,
          1,
        )),
      graficos.clear(),
      graficos.setDepth(luchador.spr.depth - 1));
    const radioAnillo = 20 + carga2 * 10,
      giro = this.t * 1.6;
    pixeles.corona(
      graficos,
      luchador.x,
      luchador.y,
      radioAnillo,
      radioAnillo * 0.5,
      2,
      COLOR_LLAMA_OSCURA,
      0.7,
    );
    for (let k = 0; k < 8; k++) {
      const ang = giro + (k / 8) * Math.PI * 2,
        lleno = k / 8 < carga2 + 0.01;
      pixeles.punto(
        graficos,
        luchador.x + Math.cos(ang) * radioAnillo,
        luchador.y + Math.sin(ang) * radioAnillo * 0.5,
        lleno ? COLOR_LLAMA : COLOR_CHISPA,
        lleno ? 1 : 0.5,
        2,
      );
    }
    if (aviso > 0) {
      const radio2 = this.h.radio,
        p = 28;
      for (let l = 0; l < p; l++) {
        const ang2 = -giro + (l / p) * Math.PI * 2;
        pixeles.punto(
          graficos,
          luchador.x + Math.cos(ang2) * radio2,
          luchador.y + Math.sin(ang2) * radio2 * 0.5,
          COLOR_LLAMA,
          0.35 + 0.5 * aviso,
          2,
        );
      }
    }
    return !0;
  }
  carga() {
    const { l: luchador, e: escena, h: def } = this,
      bonus = Math.min(this.h.tope, this.n * this.h.devuelve);
    (vfx.textoFlotante(escena, luchador.x, luchador.y - luchador.alto - 22, "TO VALHALLA!", {
      color: "#fde047",
      dur: 900,
      sube: 12,
    }),
      vfx.rafaga(escena, "llama", luchador.x, luchador.y - luchador.alto * 0.5, COLOR_LLAMA, 16),
      vfx.rafaga(escena, "chispa", luchador.x, luchador.y - luchador.alto * 0.5, COLOR_MONEDA, 12),
      escena.sim || escena.cameras.main.shake(200, 0.009 + this.cargado * 0.006),
      sonar("golpeFuerte", luchador.x, {
        tono: 0.55,
      }));
    const radio2 = def.radio,
      completa = bonus >= def.tope * 0.5;
    (luchador.animar("Attack", 0.4, null),
      pixeles.onda(escena, luchador.x, luchador.y, 8, radio2, COLOR_LLAMA, {
        dur: 320,
        grosor: 5,
        prof: 11,
      }),
      pixeles.onda(escena, luchador.x, luchador.y, 4, radio2 * 0.7, COLOR_MONEDA, {
        dur: 260,
        grosor: 3,
        prof: 11,
      }),
      marcas.grietas(escena, luchador.x, luchador.y, radio2 * 0.6),
      completa &&
        vfx.anuncio(escena, "RAGNAROK!", {
          tam: 16,
          color: "#fca5a5",
          y: 140,
          dur: 800,
          borde: 4,
        }));
    for (const rival of rivalesDe(luchador)) {
      if (
        !rival ||
        rival.ko ||
        rival.est.vuelo ||
        !tocaCuerpo(rival, luchador.x, luchador.y, radio2)
      )
        continue;
      const dx = rival.x - luchador.x,
        dy = rival.y - luchador.y,
        dist = Math.hypot(dx, dy) || 1;
      rival.recibir(luchador, {
        desde: {
          x: luchador.x,
          y: luchador.y,
        },
        dano: def.dano + bonus,
        tipo: def.tipo,
        empuje: def.empuje,
        dirX: dx / dist,
        dirY: dy / dist,
        aturde: def.aturde,
        slot: this.extra.slot,
        surge: this.extra.surge,
        pesado: !0,
      });
    }
  }
  destroy() {
    return ((this.vivo = !1), this.g?.destroy(), (this.g = null), !1);
  }
}
function valhalla(luchador, def, extra) {
  const escena2 = luchador.escena;
  for (const s of ESTADOS_QUE_ANULA_FUROR) delete luchador.est[s];
  ((luchador.cargaTipo = null),
    (luchador.empX = 0),
    (luchador.empY = 0),
    luchador.animar("Charge", 0.5, null),
    (luchador.accion = {
      hasta: luchador.t + 0.25,
      bloquea: !0,
      imparable: !0,
      lento: 0.2,
    }),
    delete luchador.est.aguante,
    luchador.ponerEstado("aguante", def.dur, {
      n: 0,
    }),
    luchador.ponerEstado("furor", def.dur + 0.4),
    escena2.programar(0, () =>
      escena2.efectos.push(new TajosFuria(luchador), new AuraValhalla(luchador, def, extra)),
    ),
    vfx.textoFlotante(escena2, luchador.x, luchador.y - luchador.alto - 20, "VALHALLA!", {
      color: "#fca5a5",
      dur: 1e3,
      sube: 12,
    }),
    vfx.rafaga(escena2, "llama", luchador.x, luchador.y - luchador.alto * 0.5, COLOR_LLAMA, 20),
    vfx.rafaga(escena2, "chispa", luchador.x, luchador.y - luchador.alto * 0.5, COLOR_MONEDA, 12),
    pixeles.onda(escena2, luchador.x, luchador.y, 6, 44, COLOR_LLAMA, {
      dur: 300,
      grosor: 5,
      prof: 11,
    }),
    escena2.sim || escena2.cameras.main.shake(200, 0.007),
    sonar("golpeFuerte", luchador.x, {
      tono: 0.6,
    }));
}
function saqueo(luchador, def, extra) {
  const escena2 = luchador.escena,
    duracion = def.golpes * ((def.dur ?? 0.16) + Math.max(0.12, def.pausa ?? 0.08)) + 0.35;
  for (const estado of ESTADOS_QUE_ANULA_FUROR) delete luchador.est[estado];
  ((luchador.cargaTipo = null),
    (luchador.empX = 0),
    (luchador.empY = 0),
    luchador.ponerEstado("furor", duracion),
    vfx.rafaga(escena2, "llama", luchador.x, luchador.y - luchador.alto * 0.5, COLOR_LLAMA, 16),
    vfx.rafaga(escena2, "chispa", luchador.x, luchador.y - luchador.alto * 0.5, COLOR_CHISPA, 10),
    pixeles.onda(escena2, luchador.x, luchador.y, 6, 40, COLOR_LLAMA, {
      dur: 260,
      grosor: 4,
      prof: 11,
    }),
    escena2.sim || escena2.cameras.main.shake(180, 0.007),
    ayuda.embestidas(luchador, def, extra));
}
function perfilPerrserker(perfil, def, distancia) {
  if (def.forma === "desenfreno" || def.forma === "valhalla") {
    ((perfil.tipo = "buff"), (perfil.alcance = 70));
    return;
  }
  ((perfil.alcance = def.alcance * 0.9),
    (perfil.ancho = def.radio + 8),
    (perfil.retardo = def.lanzar + distancia / def.vel),
    (perfil.danoTotal = def.dano));
}
const decideValhalla = (luchador, ctx) =>
    ctx.d < 90 && (luchador.hp < luchador.hpMax * 0.6 || ctx.vendido),
  FORMAS_PERRSERKER = {
    monedaPaga: monedaPaga,
    desenfreno: desenfreno,
    sorpresa: golpeSorpresa,
    saqueo: saqueo,
    valhalla: valhalla,
  };
export {
  FORMAS_PERRSERKER,
  alargarFuror,
  bufar,
  chupaVida,
  conAyudaPerrserker,
  decideValhalla,
  frenesi,
  perfilPerrserker,
  resiste,
  romperDefensas,
  sangreVikinga,
  sorpresaLista,
};
