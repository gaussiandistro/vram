import { createClient } from "@supabase/supabase-js";

import { loadJSON, saveJSON } from "./storage.js";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const VAPID_PUBLIC_KEY = import.meta.env.VITE_VAPID_PUBLIC_KEY;

export const supabase =
  SUPABASE_URL && SUPABASE_ANON_KEY ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

const SECRETS_STORAGE_KEY = "vram-secrets";

let secrets = loadJSON(SECRETS_STORAGE_KEY);

export function isSecretUnlocked(key) {
  return secrets[key] === true;
}

export function unlockSecret(key) {
  if (secrets[key] === true) return false;

  secrets = { ...secrets, [key]: true };
  saveJSON(SECRETS_STORAGE_KEY, secrets);

  return true;
}

let motd = null;

export async function loadMotd() {
  if (!supabase) return;

  const { data, error } = await supabase.from("motd").select("message").eq("id", 1).maybeSingle();

  if (error) throw error;

  motd = data?.message || null;
}

export function getMotd() {
  return motd;
}
