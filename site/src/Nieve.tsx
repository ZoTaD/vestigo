import { useEffect, useRef, useSyncExternalStore } from "react";
import { useLang } from "./i18n";
import "./styles/nieve.css";

/**
 * Nieve para las fiestas (ZoTaD, 2026-12-11): copos cayendo encima de todo el
 * sitio, sin tapar clics, y un poco de nieve que se junta arriba de las cajas
 * grandes y cada tanto se cae por los costados.
 *
 * **Para sacarla**: poner `NIEVE = false`. Para borrarla del todo: este archivo,
 * `styles/nieve.css`, la línea `<Nieve />` de `App.tsx` y `<NieveToggle />` de
 * `Nav.tsx`. No toca nada más.
 *
 * Además de la llave, sólo nieva entre `DESDE` y `HASTA` (se apaga sola después
 * de Reyes), nunca con "reducir movimiento" del sistema, y cada visitante la
 * apaga con el copo de la barra de arriba (queda guardado en `localStorage`).
 *
 * Es un solo `<canvas>` fijo con `requestAnimationFrame`: no suma nodos ni
 * pedidos ni modifica las cajas (la nieve acumulada se dibuja en el mismo
 * canvas, sobre el borde de arriba de cada una), y se frena cuando la pestaña
 * no se ve. En el prerender no dibuja nada.
 */
export const NIEVE = true;
const DESDE = { mes: 11, dia: 1 }; // 1 de diciembre
const HASTA = { mes: 0, dia: 7 }; // 7 de enero, incluido
const GUARDADO = "vg_nieve";

function enTemporada(d = new Date()): boolean {
  const m = d.getMonth();
  const dia = d.getDate();
  return (m === DESDE.mes && dia >= DESDE.dia) || m > DESDE.mes || (m === HASTA.mes && dia <= HASTA.dia) || m < HASTA.mes;
}

// ---------------------------------------------------------------------------
// El estado, compartido entre el copo de la barra y el canvas.
// `null`: no corresponde (fuera de fecha, movimiento reducido, o el servidor).

let estado: boolean | null | undefined;
const avisar = new Set<() => void>();

function leer(): boolean | null {
  if (estado !== undefined) return estado;
  if (!NIEVE || !enTemporada() || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return (estado = null);
  try {
    return (estado = localStorage.getItem(GUARDADO) !== "off");
  } catch {
    return (estado = true);
  }
}

function poner(v: boolean) {
  estado = v;
  try {
    if (v) localStorage.removeItem(GUARDADO);
    else localStorage.setItem(GUARDADO, "off");
  } catch {
    /* sólo por esta visita */
  }
  avisar.forEach((f) => f());
}

function useNieve(): boolean | null {
  return useSyncExternalStore(
    (f) => {
      avisar.add(f);
      return () => avisar.delete(f);
    },
    leer,
    () => null
  );
}

const COPY = {
  en: { off: "Turn the snow off", on: "Let it snow" },
  es: { off: "Sacar la nieve", on: "Poner nieve" },
};

/** El copo de la barra de arriba: prende y apaga la nieve. Fuera de temporada no aparece. */
export function NieveToggle() {
  const { lang } = useLang();
  const on = useNieve();
  if (on === null) return null;
  const label = on ? COPY[lang].off : COPY[lang].on;
  return (
    <button type="button" className={`top-langbtn nieve-btn${on ? " is-on" : ""}`} onClick={() => poner(!on)} aria-pressed={on} aria-label={label} title={label}>
      <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7M9 4l3 2.5L15 4M9 20l3-2.5 3 2.5M3.5 10.5l3.7-.9-1.2-3.6M20.5 13.5l-3.7.9 1.2 3.6M3.5 13.5l3.7.9-1.2 3.6M20.5 10.5l-3.7-.9 1.2-3.6"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {!on && <path d="M4 20L20 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />}
      </svg>
    </button>
  );
}

/** La nieve en sí. Va una sola vez, en `App.tsx`. */
export default function Nieve() {
  const on = useNieve();
  return on ? <Copos /> : null;
}

// ---------------------------------------------------------------------------
// El dibujo

interface Copo {
  x: number;
  y: number;
  r: number;
  v: number;
  a: number;
  fase: number;
}

/** Una miga de nieve que se cae del borde de una caja. */
interface Miga {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
}

/** La nieve juntada arriba de una caja: una columna cada `COL` px. */
interface Capa {
  alto: Float32Array;
  ancho: number;
  /** Cuánto se mete la nieve desde cada punta, por las esquinas redondeadas. */
  izq: number;
  der: number;
}

const COL = 5;
const MAX = 12; // px de nieve como mucho
const RESCAN_MS = 3000;
const MAX_CAJAS = 160;

/** Lo que nunca junta nieve: la barra de arriba, sus menús, el recap y los fondos decorativos. */
const FUERA = ".top, .subnav-wrap, .top-menu, .dl-yr, [aria-hidden='true'], .grain, .dl-fondo, .dl-horizonte";

const alfa = (c: string) => {
  const m = c.match(/rgba?\(([^)]+)\)/);
  if (!m) return c === "transparent" ? 0 : 1;
  const p = m[1].split(/[ ,/]+/).filter(Boolean);
  return p.length >= 4 ? parseFloat(p[3]) : 1;
};

/** Una caja con nieve, y lo que le tapa una punta del borde de arriba (la letra S/A/B de la tier list, por ejemplo). */
interface Caja {
  el: HTMLElement;
  tapan: HTMLElement[];
}

/**
 * Las cajas donde se junta nieve: las grandes, con fondo o borde visible, y
 * sólo las de afuera (la caja padre, no cada tarjeta adentro). De toda la
 * página, así al bajar ya están (no más de `MAX_CAJAS`).
 */
function buscarCajas(): Caja[] {
  const vw = window.innerWidth;
  const out: HTMLElement[] = [];
  // El contenido de la página: todo lo de `.app` menos la barra, el menú de juegos y el recap.
  const raiz = document.querySelector(".app") ?? document.body;
  const todos = raiz.querySelectorAll<HTMLElement>("div, section, article, aside, header, li, form, table");
  for (const el of todos) {
    if (out.length >= MAX_CAJAS) break;
    if (out.some((p) => p.contains(el))) continue;
    if (el.closest(FUERA)) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 180 || r.height < 56 || r.width > vw * 0.98) continue;
    const cs = getComputedStyle(el);
    if (cs.position === "fixed" || cs.position === "sticky" || cs.visibility === "hidden") continue;
    const fondo =
      cs.backgroundImage !== "none" ||
      alfa(cs.backgroundColor) > 0.3 ||
      (parseFloat(cs.borderTopWidth) > 0 && alfa(cs.borderTopColor) > 0.25) ||
      cs.boxShadow !== "none";
    if (fondo) out.push(el);
  }
  return out.map((el) => ({ el, tapan: tapadores(el) }));
}

/**
 * Lo que sobresale por encima del borde de arriba de la caja: un hijo suyo (la
 * letra S/A/B de la tier list es hija de la fila) o un hermano, con fondo, que
 * empieza más arriba y cruza el borde. Ahí la nieve se corta, sin caerse.
 */
function tapadores(el: HTMLElement): HTMLElement[] {
  const r = el.getBoundingClientRect();
  const out: HTMLElement[] = [];
  for (const padre of [el, el.parentElement, el.parentElement?.parentElement]) {
    if (!padre) continue;
    for (const h of padre.querySelectorAll<HTMLElement>(":scope > *, :scope > * > *")) {
      if (h === el || h.contains(el) || out.includes(h)) continue;
      const q = h.getBoundingClientRect();
      if (q.top >= r.top - 2 || q.bottom <= r.top || q.right <= r.left || q.left >= r.right) continue;
      const cs = getComputedStyle(h);
      if (cs.backgroundImage === "none" && alfa(cs.backgroundColor) <= 0.3) continue;
      out.push(h);
    }
  }
  return out;
}

function Copos() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    let w = 0;
    let h = 0;
    let copos: Copo[] = [];
    const migas: Miga[] = [];
    const capas = new WeakMap<HTMLElement, Capa>();
    let cajas: Caja[] = [];
    let ultimoScan = -Infinity;

    const nuevo = (arriba: boolean): Copo => ({
      x: Math.random() * w,
      y: arriba ? -10 : Math.random() * h,
      r: 0.8 + Math.random() * 2.4,
      v: 18 + Math.random() * 42, // px por segundo
      a: 0.35 + Math.random() * 0.55,
      fase: Math.random() * Math.PI * 2,
    });
    const medir = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // Pocos copos: es decoración, no tiene que distraer de los datos.
      const cuantos = Math.round(Math.min(110, (w * h) / 16000));
      copos = copos.slice(0, cuantos);
      while (copos.length < cuantos) copos.push(nuevo(false));
      ultimoScan = -Infinity;
    };
    medir();
    window.addEventListener("resize", medir);
    // Al bajar puede aparecer contenido nuevo (listas que se dibujan de a tandas): se busca de nuevo al frenar.
    let espera = 0;
    const alScroll = () => {
      clearTimeout(espera);
      espera = window.setTimeout(() => (ultimoScan = -Infinity), 200);
    };
    window.addEventListener("scroll", alScroll, { passive: true });

    // **PC lenta** (2026-12-11): la página la mueve el compositor al toque, pero este canvas se redibuja recién en el
    // próximo cuadro. Si los cuadros tardan, la nieve juntada queda dibujada donde estaban las cajas y se ven rayas
    // blancas cruzando las tarjetas. Entonces, si la máquina no llega a ~45 cuadros por segundo, la nieve juntada se
    // esconde mientras se mueve la página (y vuelve al frenar); si no llega ni a ~20, no se junta nieve. Los copos
    // siguen igual: caen sueltos y no tienen que coincidir con nada.
    let msCuadro = 16;
    let moviendo = 0; // momento (performance.now) hasta el que se considera que la página se está moviendo
    let visible = 1; // opacidad de la nieve juntada, para que vuelva suave
    const seMueve = () => (moviendo = performance.now() + 250);
    const OPC_MOV = { passive: true } as const;
    for (const ev of ["scroll", "wheel", "touchmove", "keydown"] as const) window.addEventListener(ev, seMueve, OPC_MOV);
    // Y cuando la página cambia (llegan los datos, se cambia de pestaña), al ratito.
    const cambios = new MutationObserver(alScroll);
    cambios.observe(document.querySelector(".app") ?? document.body, { childList: true, subtree: true });

    const capaDe = (el: HTMLElement, ancho: number): Capa => {
      let c = capas.get(el);
      if (!c || Math.abs(c.ancho - ancho) > COL) {
        const cs = getComputedStyle(el);
        const n = Math.max(2, Math.round(ancho / COL));
        const alto = new Float32Array(n);
        // Arranca con una capa finita, despareja: ya nevó un rato.
        for (let i = 0; i < n; i++) alto[i] = 3 + Math.random() * 2.5;
        c = { alto, ancho, izq: parseFloat(cs.borderTopLeftRadius) * 0.6 || 0, der: parseFloat(cs.borderTopRightRadius) * 0.6 || 0 };
        capas.set(el, c);
      }
      return c;
    };

    let raf = 0;
    let antes = performance.now();
    const cuadro = (ahora: number) => {
      // Tope al paso: al volver a la pestaña no tienen que pegar un salto.
      const dt = Math.min(0.05, (ahora - antes) / 1000);
      // Promedio móvil del tiempo de cada cuadro (sin contar pausas largas, como volver a la pestaña).
      if (ahora - antes < 500) msCuadro += (ahora - antes - msCuadro) * 0.05;
      antes = ahora;
      const lenta = msCuadro > 22;
      const sinPilas = msCuadro > 50;
      visible = lenta && ahora < moviendo ? 0 : Math.min(1, visible + dt * 3);

      if (ahora - ultimoScan > RESCAN_MS) {
        cajas = buscarCajas();
        ultimoScan = ahora;
      }
      // Las cajas a la vista en este cuadro, con su capa y su borde de arriba.
      const vistas: { x0: number; x1: number; top: number; c: Capa; cortaIzq: boolean; cortaDer: boolean }[] = [];
      // Con una ventana abierta encima (el recap, por ejemplo) las cajas de abajo no se ven: no se les junta nieve.
      const tapado = !!document.querySelector("[aria-modal='true']");
      for (const { el, tapan } of tapado || sinPilas || visible === 0 ? [] : cajas) {
        if (!el.isConnected) continue;
        const r = el.getBoundingClientRect();
        if (r.top < 4 || r.top > h + MAX || r.right < 0 || r.left > w) continue;
        let x0 = r.left;
        let x1 = r.right;
        let cortaIzq = false;
        let cortaDer = false;
        for (const t of tapan) {
          const q = t.getBoundingClientRect();
          if (q.top >= r.top || q.bottom <= r.top) continue;
          if (q.left <= x0 + 2 && q.right > x0) {
            x0 = q.right;
            cortaIzq = true;
          } else if (q.right >= x1 - 2 && q.left < x1) {
            x1 = q.left;
            cortaDer = true;
          }
        }
        if (x1 - x0 < 40) continue;
        // La capa es de la parte libre del borde: si el corte cambia, se rehace sola (`capaDe` mira el ancho).
        const c = capaDe(el, x1 - x0);
        vistas.push({ x0: x0 + (cortaIzq ? 0 : c.izq), x1: x1 - (cortaDer ? 0 : c.der), top: r.top, c, cortaIzq, cortaDer });
      }
      const altoEn = (v: (typeof vistas)[number], x: number) => {
        const i = Math.floor(((x - v.x0) / (v.x1 - v.x0)) * v.c.alto.length);
        return i >= 0 && i < v.c.alto.length ? i : -1;
      };

      const viento = Math.sin(ahora / 4000) * 12;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "#fff";

      // Copos
      for (const c of copos) {
        const y0 = c.y;
        c.y += c.v * dt;
        c.x += (viento + Math.sin(ahora / 1200 + c.fase) * 10) * dt * (c.r / 2);
        // ¿Cae sobre una caja? Tres de cada cuatro se quedan; el resto sigue de largo, para que no deje de nevar abajo.
        for (const v of vistas) {
          if (c.x < v.x0 || c.x > v.x1) continue;
          const i = altoEn(v, c.x);
          if (i < 0) continue;
          const sup = v.top - v.c.alto[i];
          if (y0 <= sup && c.y > sup) {
            if (c.fase > Math.PI * 0.5) {
              v.c.alto[i] = Math.min(MAX, v.c.alto[i] + c.r * 0.8);
              Object.assign(c, nuevo(true));
            }
            break;
          }
        }
        if (c.y > h + 5) Object.assign(c, nuevo(true));
        if (c.x > w + 5) c.x = -5;
        else if (c.x < -5) c.x = w + 5;
        ctx.globalAlpha = c.a;
        ctx.beginPath();
        ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Nieve juntada: se acomoda (no hay torres), se corre hacia las puntas y de ahí se cae.
      ctx.globalAlpha = 0.95 * visible;
      ctx.fillStyle = "#f3f7ff";
      for (const v of vistas) {
        const a = v.c.alto;
        const n = a.length;
        for (let i = 0; i < n - 1; i++) {
          const d = a[i] - a[i + 1];
          if (Math.abs(d) > 2.2) {
            const m = d * 0.25;
            a[i] -= m;
            a[i + 1] += m;
          }
        }
        // Una columna al azar que está llena se corre un poco hacia la punta más cercana.
        const k = Math.floor(Math.random() * n);
        if (a[k] > MAX * 0.8) {
          const j = k < n / 2 ? k - 1 : k + 1;
          if (j >= 0 && j < n) {
            a[k] -= 0.6;
            a[j] += 0.6;
          }
        }
        // Las puntas, cuando juntan, cada tanto se desmoronan.
        for (const [p, dir, cortada] of [
          [0, -1, v.cortaIzq],
          [n - 1, 1, v.cortaDer],
        ] as const) {
          // Contra lo que la tapa, la nieve se corta en seco: no se cae.
          if (cortada) {
            a[p] = Math.min(a[p], MAX * 0.7);
            continue;
          }
          if (a[p] > 3.5 && Math.random() < dt * 0.35) {
            const sale = Math.min(a[p] - 1, 1.5 + Math.random() * 2);
            a[p] -= sale;
            const x = dir < 0 ? v.x0 : v.x1;
            for (let q = 0; q < 3 + Math.round(sale * 2); q++) {
              migas.push({
                x: x + dir * Math.random() * 3,
                y: v.top - Math.random() * sale,
                vx: dir * (10 + Math.random() * 30),
                vy: -Math.random() * 15,
                r: 0.8 + Math.random() * 1.4,
              });
            }
          }
        }
        // El dibujo: una loma suave sobre el borde, que se afina en las puntas.
        ctx.beginPath();
        ctx.moveTo(v.x0, v.top + 1);
        const paso = (v.x1 - v.x0) / n;
        for (let i = 0; i < n; i++) {
          const afinar = Math.min(1, v.cortaIzq ? 1 : (i + 0.5) / 2.5, v.cortaDer ? 1 : (n - i - 0.5) / 2.5);
          ctx.lineTo(v.x0 + (i + 0.5) * paso, v.top - a[i] * afinar);
        }
        ctx.lineTo(v.x1, v.top + 1);
        ctx.closePath();
        ctx.fill();
      }

      // Migas que se caen por los costados.
      ctx.fillStyle = "#fff";
      for (let i = migas.length - 1; i >= 0; i--) {
        const m = migas[i];
        m.vy += 420 * dt;
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        if (m.y > h + 10 || migas.length > 400) {
          migas.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = 0.9 * visible;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
      }

      raf = requestAnimationFrame(cuadro);
    };
    raf = requestAnimationFrame(cuadro);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", medir);
      window.removeEventListener("scroll", alScroll);
      for (const ev of ["scroll", "wheel", "touchmove", "keydown"] as const) window.removeEventListener(ev, seMueve);
      cambios.disconnect();
      clearTimeout(espera);
    };
  }, []);

  return <canvas ref={ref} className="nieve" aria-hidden="true" />;
}
