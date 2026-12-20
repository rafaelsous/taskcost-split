import AsyncStorage from "@react-native-async-storage/async-storage";

import type { Session } from "@/@types";

/**
 * O AsyncStorage guarda SO a sessao (token JWT + usuario). Atividades,
 * despesas e participantes vivem na API; a senha nunca fica no aparelho.
 */
const SESSION_KEY = "@taskcost-split:session";
/** Chave da versao local antiga: contas/dados locais nao existem na API. */
const LEGACY_DATA_KEY = "@taskcost-split:data";

export async function loadSession(): Promise<Session | null> {
  try {
    // Limpa os dados locais antigos (inclui senhas guardadas) uma vez.
    await AsyncStorage.removeItem(LEGACY_DATA_KEY).catch(() => undefined);
    const raw = await AsyncStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<Session>;
    if (!parsed.token || !parsed.user?.id) return null;
    return { token: parsed.token, user: parsed.user };
  } catch {
    return null;
  }
}

export async function saveSession(session: Session): Promise<void> {
  await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export async function clearSession(): Promise<void> {
  await AsyncStorage.removeItem(SESSION_KEY);
}
