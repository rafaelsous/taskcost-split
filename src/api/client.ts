import Constants from "expo-constants";

/**
 * Cliente HTTP da Expense Split API (Swagger: base /api/v1, Bearer JWT).
 *
 * URL base, nesta ordem:
 * 1. EXPO_PUBLIC_API_URL, se definida no .env (com ou sem /api/v1 no fim);
 * 2. o host de onde o Metro/Expo esta servindo o app (hostUri): no
 *    aparelho fisico e o IP do PC na rede local, no emulador e o mesmo
 *    host que o Expo usa -- nos dois casos e a maquina onde o
 *    docker compose da API roda, na porta 8080;
 * 3. localhost:8080 (web rodando na mesma maquina da API).
 *
 * "localhost" dentro do aparelho e o proprio aparelho, nao o PC: por
 * isso o host vem do Expo em vez de ficar fixo no codigo.
 */

const API_PORT = 8080;
const API_PREFIX = "/api/v1";
const REQUEST_TIMEOUT_MS = 15000;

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

export function resolveApiBaseUrl(
  envUrl: string | undefined,
  hostUri: string | null | undefined,
): string {
  if (envUrl?.trim()) return withApiPrefix(envUrl);
  const host = hostFromUri(hostUri);
  if (host) return `http://${host}:${API_PORT}${API_PREFIX}`;
  return `http://localhost:${API_PORT}${API_PREFIX}`;
}

export const API_BASE_URL = resolveApiBaseUrl(
  process.env.EXPO_PUBLIC_API_URL,
  Constants.expoConfig?.hostUri ?? Constants.linkingUri,
);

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

function networkError(error: unknown): ApiError {
  // Detalhe técnico (URL, causa) vai para o console, não para a tela.
  console.warn(`[api] falha de rede em ${API_BASE_URL}:`, error);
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

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const { method = "GET", body, authenticated = true } = options;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: requestHeaders(body, authenticated),
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });
  } catch (error) {
    throw networkError(error);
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
