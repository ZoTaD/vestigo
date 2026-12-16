/**
 * El último perfil de Deadlock que se miró, para ofrecerlo a un clic desde la
 * portada ("último visto: ZoTaD").
 *
 * Sólo el id y el nombre, en `localStorage`, para que una visita nueva
 * encuentre su perfil sin escribir. Es lo único que se escribe en el
 * dispositivo del visitante desde acá, y la política de privacidad lo nombra.
 */

const KEY = "vestigo.lastProfile";

export interface LastProfile {
  accountId: number;
  name: string;
  /** El rango, en texto, si se sabía al guardarlo. Sólo para mostrarlo. */
  rank?: string;
  /**
   * Cuándo se miró este perfil por última vez (segundos Unix), para decir
   * "N partidas nuevas desde tu última visita" (2026-12-16). Va en la misma
   * clave: no es otra cosa guardada, es un dato más del mismo perfil.
   */
  seenAt?: number;
  /** La visita de antes de `seenAt`: lo que se muestra mientras dura la visita de ahora. */
  prevAt?: number;
}

/** Una visita dura una hora: recargar o volver dentro de ella no la cierra. */
const VISIT_S = 3600;

export function lastProfile(): LastProfile | null {
  if (typeof localStorage === "undefined") return null;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const p = JSON.parse(raw) as Partial<LastProfile>;
    if (typeof p.accountId !== "number" || typeof p.name !== "string") return null;
    return {
      accountId: p.accountId,
      name: p.name,
      rank: typeof p.rank === "string" ? p.rank : undefined,
      seenAt: typeof p.seenAt === "number" ? p.seenAt : undefined,
      prevAt: typeof p.prevAt === "number" ? p.prevAt : undefined,
    };
  } catch {
    return null;
  }
}

export function rememberProfile(p: LastProfile): void {
  if (typeof localStorage === "undefined") return;
  try {
    // Guardar el mismo perfil otra vez no borra cuándo se lo vio: eso lo mueve sólo `markSeen`.
    const antes = lastProfile();
    const mismo = antes?.accountId === p.accountId;
    const seenAt = p.seenAt ?? (mismo ? antes.seenAt : undefined);
    const prevAt = p.prevAt ?? (mismo ? antes.prevAt : undefined);
    localStorage.setItem(KEY, JSON.stringify({ ...p, seenAt, prevAt }));
  } catch {
    /* Un navegador sin espacio o en modo privado no rompe la página. */
  }
}

export function forgetProfile(): void {
  if (typeof localStorage !== "undefined") localStorage.removeItem(KEY);
}

/**
 * Desde cuándo contar "lo nuevo" para un perfil guardado, sin escribir nada.
 *
 * Dentro de la visita de ahora (menos de una hora desde `seenAt`) cuenta desde
 * la anterior; pasada la hora, desde `seenAt`. `null`: primera vez, no hay "desde".
 */
export function visitSince(p: LastProfile | null, now: number = Math.floor(Date.now() / 1000)): number | null {
  if (!p?.seenAt) return null;
  return now - p.seenAt < VISIT_S ? (p.prevAt ?? null) : p.seenAt;
}

/** Abre una visita nueva si la anterior ya cerró (más de una hora). Devuelve los campos a guardar. */
export function nextVisit(p: LastProfile | null, now: number = Math.floor(Date.now() / 1000)): Pick<LastProfile, "seenAt" | "prevAt"> {
  if (p?.seenAt && now - p.seenAt < VISIT_S) return { seenAt: p.seenAt, prevAt: p.prevAt };
  return { seenAt: now, prevAt: p?.seenAt };
}

/**
 * "Tu" perfil, lo mejor que se puede saber sin preguntar (2026-12-16).
 *
 * Primero la cuenta de Steam con la que se entró (la guarda `NavAccount` en
 * `vg_account`, sólo con la cookie `vg_in` puesta); si no hay, el último perfil
 * que se abrió. Lo segundo puede ser el de un amigo: por eso las cajas que lo
 * usan muestran el nombre y dejan cambiarlo.
 */
export function myProfile(): LastProfile | null {
  if (typeof document !== "undefined" && typeof localStorage !== "undefined" && /(?:^|;\s*)vg_in=1/.test(document.cookie)) {
    try {
      const raw = localStorage.getItem("vg_account");
      const a = raw ? (JSON.parse(raw) as { accountId?: number; name?: string }) : null;
      if (a && typeof a.accountId === "number" && typeof a.name === "string") {
        const p = lastProfile();
        const mio = p?.accountId === a.accountId;
        return { accountId: a.accountId, name: a.name, seenAt: mio ? p.seenAt : undefined, prevAt: mio ? p.prevAt : undefined };
      }
    } catch {
      /* sin almacenamiento, sigue con el último perfil */
    }
  }
  return lastProfile();
}
