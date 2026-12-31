import { db } from "./db";

/** public.app_settings: configuração que o servidor cria sozinho (GitHub App, ids do agente). Só a service_role lê. */

const cache = new Map<string, { value: unknown; at: number }>();
const TTL_MS = 60_000;

export async function getSetting<T>(key: string): Promise<T | null> {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.value as T | null;
  const { data, error } = await db().from("app_settings").select("value").eq("key", key).maybeSingle();
  if (error) throw error;
  const value = (data?.value as T | undefined) ?? null;
  cache.set(key, { value, at: Date.now() });
  return value;
}

/** Grava só se a chave ainda não existe (devolve false se outra chamada gravou antes). */
export async function createSetting(key: string, value: unknown): Promise<boolean> {
  const { error } = await db().from("app_settings").insert({ key, value });
  cache.delete(key);
  if (error) {
    if (error.code === "23505") return false;
    throw error;
  }
  return true;
}
