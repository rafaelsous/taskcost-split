import Constants from "expo-constants";
import { Platform } from "react-native";

/**
 * Cliente HTTP da Expense Split API (Swagger: base /api/v1, Bearer JWT).
 *
 * URL base por candidatos, nesta ordem:
 * 1. EXPO_PUBLIC_API_URL, se definida no .env (com ou sem /api/v1 no fim):
 *    é a única candidata e manda, sem sondagem;
 * 2. o host de onde o Metro/Expo está servindo o app (hostUri), na porta
 *    8080 -- Expo Go/aparelho físico: e o IP do PC na rede local, a mesma
 *    máquina onde o docker compose da API roda;
 * 3. 10.0.2.2:8080 no Android -- é o PC visto de dentro do emulador, o
 *    caminho do APK instalado no emulador (sem Metro não há hostUri);
 * 4. localhost:8080 (web rodando na mesma maquina da API).
 *
 * Sem a variavel de ambiente, o cliente sonda os candidatos na primeira
 * requisição (GET /users/me sem token, timeout curto; qualquer resposta
 * HTTP, mesmo 401, conta como alcançável) e guarda o primeiro que
 * responder. Se uma requisicao falhar por rede depois, a escolha é
 * esquecida e a próxima tentativa sonda de novo.
 *
 * "localhost" dentro do aparelho/emulador e ele próprio, não o PC: por
 * isso nenhum candidato fixo em localhost alcança a API no Android.
 */

const API_PORT = 8080;
const API_PREFIX = "/api/v1";
const REQUEST_TIMEOUT_MS = 15000;
const PROBE_TIMEOUT_MS = 2500;

function withApiPrefix(url: string): string {
  let trimmed = url.trim();
  while (trimmed.endsWith("/")) trimmed = trimmed.slice(0, -1);
  return trimmed.endsWith(API_PREFIX) ? trimmed : `${trimmed}${API_PREFIX}`;
}

/** Extrai o host de "192.168.0.10:8081", "exp://192.168.0.10:8081" etc. */
export function hostFromUri(uri: string | null | undefined): string | null {
  if (!uri) return null;
  const withoutScheme = uri.replace(/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//, "");
  const host = withoutScheme.split(/[/:?#]/)[0];
  return host ? host : null;
}

/** Host plausível de Metro: IP, domínio (túnel) ou localhost. */
function isPlausibleHost(host: string): boolean {
  return host === "localhost" || /^[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)+$/.test(host);
}

/**
 * Candidatas à URL base, em ordem de tentativa, sem repetidas.
 * Com EXPO_PUBLIC_API_URL definida, ela é a única candidata.
 */
export function apiBaseUrlCandidates(
  envUrl: string | undefined,
  hostUri: string | null | undefined,
  platformOs: string,
): string[] {
  if (envUrl?.trim()) return [withApiPrefix(envUrl)];
  const candidates: string[] = [];
  const host = hostFromUri(hostUri);
  if (host && isPlausibleHost(host)) {
    candidates.push(`http://${host}:${API_PORT}${API_PREFIX}`);
  }
  if (platformOs === "android") {
    candidates.push(`http://10.0.2.2:${API_PORT}${API_PREFIX}`);
  }
  candidates.push(`http://localhost:${API_PORT}${API_PREFIX}`);
  return [...new Set(candidates)];
}

export function resolveApiBaseUrl(
  envUrl: string | undefined,
  hostUri: string | null | undefined,
): string {
  return apiBaseUrlCandidates(envUrl, hostUri, Platform.OS)[0];
}

const API_BASE_URL_CANDIDATES = apiBaseUrlCandidates(
  process.env.EXPO_PUBLIC_API_URL,
  Constants.expoConfig?.hostUri ?? Constants.linkingUri,
  Platform.OS,
);

/** Primeira candidata; a URL efetiva pode ser outra após a sondagem. */
export const API_BASE_URL = API_BASE_URL_CANDIDATES[0];

export class ApiError extends Error {
  readonly status: number | null;

  constructor(message: string, status: number | null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

let authToken: string | null = null;
let unauthorizedHandler: (() => void) | null = null;

export function setAuthToken(token: string | null): void {
  authToken = token;
}

/** Chamado quando qualquer requisicao autenticada volta 401. */
export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

function collectNested(
  record: Record<string, unknown>,
  found: string[],
  depth: number,
): void {
  for (const key of ["errors", "validationErrors", "details", "data"]) {
    const nested = record[key];
    // { errors: { password: ["..."] } }: as chaves são os campos.
    if (nested && typeof nested === "object" && !Array.isArray(nested)) {
      for (const value of Object.values(nested)) {
        collectMessages(value, found, depth + 1);
      }
    } else {
      collectMessages(nested, found, depth + 1);
    }
  }
}

function collectFromObject(
  record: Record<string, unknown>,
  found: string[],
  depth: number,
): void {
  for (const key of ["message", "detail", "description", "error"]) {
    collectMessages(record[key], found, depth + 1);
  }
  collectNested(record, found, depth);
  // Título genérico ("Bad Request") só entra se nada melhor apareceu.
  if (found.length === 0) collectMessages(record.title, found, depth + 1);
}

function collectMessages(value: unknown, found: string[], depth: number): void {
  if (depth > 4 || value === null || value === undefined) return;
  if (typeof value === "string") {
    const text = value.trim();
    // Códigos curtos ("VALIDATION_ERROR") não são mensagem para a pessoa.
    if (text && !/^[A-Z][A-Z0-9_]+$/.test(text)) found.push(text);
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) collectMessages(item, found, depth + 1);
    return;
  }
  if (typeof value === "object") {
    collectFromObject(value as Record<string, unknown>, found, depth);
  }
}

/**
 * Extrai a mensagem de erro do corpo da resposta, nos formatos comuns:
 * texto puro, { message }, { error: "..." }, { error: { message } },
 * { errors: ["..."] }, { errors: [{ message }] },
 * { errors: { campo: ["..."] } } e aninhamentos parecidos.
 */
export function extractErrorMessage(body: unknown): string | null {
  const found: string[] = [];
  collectMessages(body, found, 0);
  const unique = [...new Set(found)];
  return unique.length > 0 ? unique.join(" ") : null;
}

/** Mensagem amigavel quando o servidor nao manda nenhuma. */
function friendlyStatusMessage(status: number): string {
  if (status === 400 || status === 422) {
    return "Alguns dados não foram aceitos. Confira o que foi preenchido e tente de novo.";
  }
  if (status === 401)
    return "E-mail ou senha incorretos, ou sua sessão expirou. Entre novamente.";
  if (status === 403) return "Você não tem permissao para fazer isso.";
  if (status === 404)
    return "Não encontramos o que você procurava. Ele pode ter sido excluído.";
  if (status === 409)
    return "Isso já existe ou entrou em conflito com um dado atual. Confira e tente de novo.";
  if (status === 429)
    return "Muitas tentativas em pouco tempo. Aguarde um instante e tente de novo.";
  if (status >= 500)
    return "O servidor teve um problema agora. Tente de novo em alguns instantes.";
  return "Algo não saiu como esperado. Tente de novo.";
}

type RequestOptions = {
  method?: "GET" | "POST" | "PUT" | "DELETE";
  body?: unknown;
  /** Login/cadastro nao mandam token nem disparam o logout automatico. */
  authenticated?: boolean;
};

function requestHeaders(
  body: unknown,
  authenticated: boolean,
): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: "application/json",
    // A API traduz as mensagens de erro conforme este cabeçalho.
    "Accept-Language": "pt-BR",
  };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (authenticated && authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }
  return headers;
}

function networkError(error: unknown, baseUrl: string): ApiError {
  // Detalhe técnico (URL, causa) vai para o console, não para a tela.
  console.warn(`[api] falha de rede em ${baseUrl}:`, error);
  const timedOut = error instanceof Error && error.name === "AbortError";
  return new ApiError(
    timedOut
      ? "O servidor demorou demais para responder. Confira sua conexão e tente de novo."
      : "Não foi possível conectar ao servidor. Confira se ele está rodando, se o aparelho está na mesma rede do computador e tente de novo.",
    null,
  );
}

async function parseBody(response: Response): Promise<unknown> {
  const text = await response.text().catch(() => "");
  if (!text) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
}

/**
 * Sonda uma candidata: GET /users/me sem token, timeout curto.
 * Qualquer resposta HTTP (401 inclusive) prova que a API está ali;
 * não manda token nem dispara o handler de 401/logout.
 */
async function probeBaseUrl(baseUrl: string): Promise<boolean> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), PROBE_TIMEOUT_MS);
  try {
    await fetch(`${baseUrl}/users/me`, {
      method: "GET",
      headers: {
        Accept: "application/json",
        "Accept-Language": "pt-BR",
      },
      signal: controller.signal,
    });
    return true;
  } catch {
    return false;
  } finally {
    clearTimeout(timeout);
  }
}

/** Primeira candidata que responder à sondagem, ou null se nenhuma. */
export async function pickReachableBaseUrl(
  candidates: string[],
  probe: (baseUrl: string) => Promise<boolean> = probeBaseUrl,
): Promise<string | null> {
  for (const candidate of candidates) {
    if (await probe(candidate)) return candidate;
  }
  return null;
}

let resolvedBaseUrl: string | null =
  API_BASE_URL_CANDIDATES.length === 1 ? API_BASE_URL_CANDIDATES[0] : null;
let resolvingBaseUrl: Promise<string> | null = null;

/**
 * URL base efetiva: sonda uma vez e guarda a escolha. Se nenhuma
 * candidata responder, lança o erro amigável de rede (detalhe só no
 * console) e a próxima tentativa sonda de novo.
 */
async function resolveBaseUrl(): Promise<string> {
  if (resolvedBaseUrl) return resolvedBaseUrl;
  resolvingBaseUrl ??= (async () => {
    const picked = await pickReachableBaseUrl(API_BASE_URL_CANDIDATES);
    if (!picked) {
      throw networkError(
        new Error("nenhuma candidata respondeu"),
        API_BASE_URL_CANDIDATES.join(", "),
      );
    }
    resolvedBaseUrl = picked;
    console.info(`[api] usando ${picked}`);
    return picked;
  })().finally(() => {
    resolvingBaseUrl = null;
  });
  return resolvingBaseUrl;
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const { method = "GET", body, authenticated = true } = options;
  const baseUrl = await resolveBaseUrl();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(`${baseUrl}${path}`, {
      method,
      headers: requestHeaders(body, authenticated),
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });
  } catch (error) {
    // A API pode ter mudado de endereço (rede nova, emulador x aparelho):
    // esquece a escolha para a próxima tentativa sondar de novo.
    if (API_BASE_URL_CANDIDATES.length > 1) resolvedBaseUrl = null;
    throw networkError(error, baseUrl);
  } finally {
    clearTimeout(timeout);
  }

  const parsed = await parseBody(response);

  if (!response.ok) {
    if (response.status === 401 && authenticated) unauthorizedHandler?.();
    const serverMessage = extractErrorMessage(parsed);
    // Status e caminho são detalhe interno: console, não tela.
    console.warn(`[api] HTTP ${response.status} em ${method} ${path}`, parsed);
    throw new ApiError(
      serverMessage ?? friendlyStatusMessage(response.status),
      response.status,
    );
  }

  return parsed as T;
}

/** Mensagem legivel de qualquer erro, sem mascarar o motivo técnico. */
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return String(error);
}
