import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

/**
 * **La alarma de lo que se congela callado** (2026-12-25).
 *
 *   npm run freshness
 *
 * Los pasos que leen del lake salen con 0 si el lake no está y mantienen lo
 * publicado (`runSnapshotBuild`), que es lo correcto para una caída de unas
 * horas. Pero el 20/12 deadlock-api cambió de formato, el manifiesto empezó a
 * contestar 404 y todo eso quedó cinco días sin moverse con las corridas en
 * verde. Este paso va **último, después de publicar**: mira la edad de cada
 * archivo y pone la corrida en rojo si alguno pasó su plazo.
 *
 * El plazo es lo que tarda en renovarse en marcha normal (la puerta de cada
 * paso en el workflow) más un día de margen: maestría, remontadas e informe
 * pueden esperar 40 h a su turno y los demás se renuevan a diario.
 */
export const MAX_AGE_H: Record<string, number> = {
  "builds.json": 48,
  "items.json": 48,
  "ranks.json": 48,
  "records.json": 48,
  "weekly-best.json": 48,
  "community-builds/index.json": 48,
  "mastery.json": 72,
  "comebacks.json": 72,
  "rank-points.json": 72,
  "report.json": 72,
};

/** Los archivos pasados de plazo, con su edad en horas; `null` si no se pudo leer su fecha. */
export function stale(
  generatedAt: (file: string) => string | undefined,
  now: number,
  limits: Record<string, number> = MAX_AGE_H
): { file: string; hours: number | null }[] {
  const out: { file: string; hours: number | null }[] = [];
  for (const [file, max] of Object.entries(limits)) {
    const t = Date.parse(generatedAt(file) ?? "");
    const hours = Number.isNaN(t) ? null : Math.floor((now - t) / 3_600_000);
    if (hours === null || hours >= max) out.push({ file, hours });
  }
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const viejos = stale((file) => {
    try {
      return (JSON.parse(readFileSync(`../data/${file}`, "utf8")) as { generatedAt?: string }).generatedAt;
    } catch {
      return undefined;
    }
  }, Date.now());
  for (const { file, hours } of viejos) {
    console.log(`::error::${file} ${hours === null ? "no tiene fecha legible" : `no se actualiza hace ${hours} h (plazo: ${MAX_AGE_H[file]} h)`}`);
  }
  if (viejos.length > 0) process.exit(1);
  console.log(`los ${Object.keys(MAX_AGE_H).length} archivos vigilados están al día`);
}
