import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import type {
  Activity,
  Expense,
  Participant,
  User,
  UserStatistics,
} from "@/@types";
import {
  API_BASE_URL,
  ApiError,
  apiRequest,
  errorMessage,
  setAuthToken,
  setUnauthorizedHandler,
} from "@/api/client";
import {
  mapActivityDetail,
  mapActivityListItem,
  mapExpenseDetail,
  mapStatistics,
  mapUser,
  toApiDateTime,
  type ApiActivityDetail,
  type ApiActivityListItem,
  type ApiAuthResponse,
  type ApiExpenseDetail,
  type ApiStatistics,
  type ApiUser,
} from "@/api/mappers";
import { clearSession, loadSession, saveSession } from "@/storage";

type ExpenseInput = {
  activityId: string;
  title: string;
  amountCents: number;
  participantIds: string[];
  /** Pagador a manter na edicao; na criacao e o usuario logado. */
  payerId?: string | null;
};

type AppContextValue = {
  /** Sessao restaurada (validada ou nao) e tela inicial decidida. */
  ready: boolean;
  user: User | null;
  /** URL da API em uso, para diagnostico nas mensagens de erro. */
  apiBaseUrl: string;
  activities: Activity[];
  expenses: Expense[];
  statistics: UserStatistics | null;
  /** Carregando atividades/despesas do servidor. */
  loading: boolean;
  /** Erro da ultima carga; as telas mostram com botao de tentar de novo. */
  loadError: string | null;
  refresh: () => Promise<void>;
  refreshActivity: (activityId: string) => Promise<void>;
  loadUsers: () => Promise<Participant[]>;
  /** Retorna a mensagem de erro, ou null se entrou. */
  register: (
    name: string,
    email: string,
    password: string,
  ) => Promise<string | null>;
  login: (email: string, password: string) => Promise<string | null>;
  logout: () => void;
  createActivity: (title: string, date: string) => Promise<Activity>;
  updateActivity: (id: string, title: string, date: string) => Promise<void>;
  deleteActivity: (id: string) => Promise<void>;
  createExpense: (input: ExpenseInput) => Promise<void>;
  updateExpense: (id: string, input: ExpenseInput) => Promise<void>;
  deleteExpense: (id: string) => Promise<void>;
  toggleSharePaid: (expenseId: string, participantId: string) => Promise<void>;
  loadExpenseDetail: (expenseId: string) => Promise<Expense>;
  participantName: (participantId: string) => string;
};

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: Readonly<{ children: ReactNode }>) {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [statistics, setStatistics] = useState<UserStatistics | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const userRef = useRef<User | null>(null);
  userRef.current = user;
  const activitiesRef = useRef<Activity[]>([]);
  activitiesRef.current = activities;

  const endSession = useCallback(() => {
    setAuthToken(null);
    setUser(null);
    setActivities([]);
    setExpenses([]);
    setStatistics(null);
    setLoadError(null);
    clearSession().catch((error: unknown) => {
      console.error("Falha ao limpar a sessao:", error);
    });
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(endSession);
    return () => setUnauthorizedHandler(null);
  }, [endSession]);

  /**
   * Recarrega tudo do servidor: lista de atividades do usuario, detalhe
   * de cada uma (fonte das despesas/participantes/status) e estatisticas.
   * Estatisticas sao acessorias: se falharem, o Resumo deriva dos dados.
   */
  const refresh = useCallback(async () => {
    const currentUser = userRef.current;
    if (!currentUser) return;
    setLoading(true);
    try {
      const list = await apiRequest<{ activities: ApiActivityListItem[] }>(
        `/users/${currentUser.id}/activities`,
      );
      const items = (list.activities ?? []).map(mapActivityListItem);
      const details = await Promise.all(
        items.map((item) =>
          apiRequest<ApiActivityDetail>(`/activities/${item.id}`).then(
            mapActivityDetail,
          ),
        ),
      );
      const nextActivities = details.map((detail) => detail.activity);
      activitiesRef.current = nextActivities;
      setActivities(nextActivities);
      setExpenses(details.flatMap((detail) => detail.expenses));
      setLoadError(null);
      try {
        const stats = await apiRequest<ApiStatistics>("/users/me/statistics");
        setStatistics(mapStatistics(stats));
      } catch {
        setStatistics(null);
      }
    } catch (error) {
      setLoadError(errorMessage(error));
      throw error;
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshActivity = useCallback(async (activityId: string) => {
    let detail;
    try {
      detail = mapActivityDetail(
        await apiRequest<ApiActivityDetail>(`/activities/${activityId}`),
      );
    } catch (error) {
      setLoadError(errorMessage(error));
      throw error;
    }
    setLoadError(null);
    setActivities((current) => {
      const exists = current.some((item) => item.id === activityId);
      return exists
        ? current.map((item) =>
            item.id === activityId ? detail.activity : item,
          )
        : [detail.activity, ...current];
    });
    setExpenses((current) => [
      ...current.filter((expense) => expense.activityId !== activityId),
      ...detail.expenses,
    ]);
  }, []);

  // Restaura a sessao: valida o token em /users/me. 401 = sessao morta,
  // desloga. Falha de rede = mantem a sessao guardada (a API pode estar
  // fora do ar so agora) e as telas mostram o erro com "tentar de novo".
  useEffect(() => {
    let cancelled = false;
    async function restore() {
      const session = await loadSession();
      if (cancelled) return;
      if (!session) {
        setReady(true);
        return;
      }
      setAuthToken(session.token);
      setUser(session.user);
      userRef.current = session.user;
      try {
        const profile = await apiRequest<ApiUser>("/users/me");
        if (cancelled) return;
        const freshUser = mapUser(profile);
        setUser(freshUser);
        userRef.current = freshUser;
        await saveSession({ token: session.token, user: freshUser }).catch(
          () => undefined,
        );
      } catch (error) {
        if (cancelled) return;
        if (error instanceof ApiError && error.status === 401) {
          endSession();
          setReady(true);
          return;
        }
        setLoadError(errorMessage(error));
      }
      setReady(true);
      refresh().catch(() => undefined);
    }
    restore().catch(() => setReady(true));
    return () => {
      cancelled = true;
    };
  }, [endSession, refresh]);

  const startSession = useCallback(
    async (auth: ApiAuthResponse) => {
      const sessionUser = mapUser(auth);
      setAuthToken(auth.token);
      setUser(sessionUser);
      userRef.current = sessionUser;
      setActivities([]);
      setExpenses([]);
      setStatistics(null);
      await saveSession({ token: auth.token, user: sessionUser }).catch(
        (error: unknown) => {
          console.error("Falha ao gravar a sessao:", error);
        },
      );
      // Se a carga falhar, o erro aparece nas telas com retry; o login
      // em si ja deu certo e nao deve ser desfeito por isso.
      await refresh().catch(() => undefined);
    },
    [refresh],
  );

  const register = useCallback(
    async (
      name: string,
      email: string,
      password: string,
    ): Promise<string | null> => {
      try {
        const auth = await apiRequest<ApiAuthResponse>("/users/sign-up", {
          method: "POST",
          authenticated: false,
          body: {
            name: name.trim(),
            email: email.trim().toLocaleLowerCase("pt-BR"),
            password,
          },
        });
        await startSession(auth);
        return null;
      } catch (error) {
        return errorMessage(error);
      }
    },
    [startSession],
  );

  const login = useCallback(
    async (email: string, password: string): Promise<string | null> => {
      try {
        const auth = await apiRequest<ApiAuthResponse>("/users/sign-in", {
          method: "POST",
          authenticated: false,
          body: { email: email.trim().toLocaleLowerCase("pt-BR"), password },
        });
        await startSession(auth);
        return null;
      } catch (error) {
        return errorMessage(error);
      }
    },
    [startSession],
  );

  const logout = useCallback(() => {
    endSession();
  }, [endSession]);

  const loadUsers = useCallback(async (): Promise<Participant[]> => {
    const response = await apiRequest<{ users: ApiUser[] }>("/users");
    return (response.users ?? [])
      .map(mapUser)
      .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
  }, []);

  const createActivity = useCallback(
    async (title: string, date: string): Promise<Activity> => {
      const created = await apiRequest<{ id: string; name: string }>(
        "/activities",
        {
          method: "POST",
          body: { title: title.trim(), activityDate: toApiDateTime(date) },
        },
      );
      await refresh().catch(() => undefined);
      const fromList = activitiesRef.current.find(
        (item) => item.id === created.id,
      );
      return (
        fromList ?? {
          id: created.id,
          title: created.name,
          date,
          totalCents: 0,
          expensesCount: 0,
          participants: [],
        }
      );
    },
    [refresh],
  );

  const updateActivity = useCallback(
    async (id: string, title: string, date: string) => {
      await apiRequest(`/activities/${id}`, {
        method: "PUT",
        body: { title: title.trim(), activityDate: toApiDateTime(date) },
      });
      await refreshActivity(id).catch(() => undefined);
    },
    [refreshActivity],
  );

  const deleteActivity = useCallback(
    async (id: string) => {
      await apiRequest(`/activities/${id}`, { method: "DELETE" });
      setActivities((current) => current.filter((item) => item.id !== id));
      setExpenses((current) =>
        current.filter((expense) => expense.activityId !== id),
      );
      await refresh().catch(() => undefined);
    },
    [refresh],
  );

  /**
   * Garante os participantes da despesa tambem na atividade. Se o
   * servidor recusar (ex.: ja sao participantes), segue para a despesa:
   * quem decide no fim e a criacao/atualizacao dela, e o erro dela e o
   * que aparece para o usuario.
   */
  const ensureActivityParticipants = useCallback(
    async (activityId: string, participantIds: string[]) => {
      const activity = activitiesRef.current.find(
        (item) => item.id === activityId,
      );
      const known = new Set(activity?.participants.map((item) => item.id));
      const missing = participantIds.filter((id) => !known.has(id));
      if (missing.length === 0) return;
      try {
        await apiRequest(`/activities/${activityId}/participants`, {
          method: "POST",
          body: { participantsIds: missing },
        });
      } catch (error) {
        console.warn(
          "Nao foi possivel adicionar participantes a atividade:",
          errorMessage(error),
        );
      }
    },
    [],
  );

  const createExpense = useCallback(
    async (input: ExpenseInput) => {
      await ensureActivityParticipants(input.activityId, input.participantIds);
      await apiRequest(`/activities/${input.activityId}/expenses`, {
        method: "POST",
        body: {
          title: input.title.trim(),
          amountInCents: input.amountCents,
          participantsIds: input.participantIds,
          // O layout nao tem campo de pagador: quem cria, pagou.
          payerId: input.payerId ?? userRef.current?.id,
        },
      });
      await refreshActivity(input.activityId).catch(() => undefined);
      await refresh().catch(() => undefined);
    },
    [ensureActivityParticipants, refresh, refreshActivity],
  );

  const updateExpense = useCallback(
    async (id: string, input: ExpenseInput) => {
      await ensureActivityParticipants(input.activityId, input.participantIds);
      await apiRequest(`/expenses/${id}`, {
        method: "PUT",
        body: {
          title: input.title.trim(),
          amountInCents: input.amountCents,
          participantsIds: input.participantIds,
          // Editar nao troca o pagador original sem o usuario pedir.
          payerId: input.payerId ?? userRef.current?.id,
        },
      });
      await refreshActivity(input.activityId).catch(() => undefined);
      await refresh().catch(() => undefined);
    },
    [ensureActivityParticipants, refresh, refreshActivity],
  );

  const deleteExpense = useCallback(
    async (id: string) => {
      const expense = expenses.find((item) => item.id === id);
      await apiRequest(`/expenses/${id}`, { method: "DELETE" });
      setExpenses((current) => current.filter((item) => item.id !== id));
      if (expense) {
        await refreshActivity(expense.activityId).catch(() => undefined);
      }
      await refresh().catch(() => undefined);
    },
    [expenses, refresh, refreshActivity],
  );

  const toggleSharePaid = useCallback(
    async (expenseId: string, participantId: string) => {
      await apiRequest(
        `/expenses/${expenseId}/participants/${participantId}/payment/toggle`,
        { method: "PUT" },
      );
      const expense = expenses.find((item) => item.id === expenseId);
      if (expense) {
        await refreshActivity(expense.activityId).catch(() => undefined);
      }
      await refresh().catch(() => undefined);
    },
    [expenses, refresh, refreshActivity],
  );

  const loadExpenseDetail = useCallback(
    async (expenseId: string): Promise<Expense> => {
      const detail = mapExpenseDetail(
        await apiRequest<ApiExpenseDetail>(`/expenses/${expenseId}`),
      );
      setExpenses((current) =>
        current.map((item) => (item.id === expenseId ? detail : item)),
      );
      return detail;
    },
    [],
  );

  const participantName = useCallback(
    (participantId: string): string => {
      if (userRef.current?.id === participantId) return userRef.current.name;
      for (const activity of activitiesRef.current) {
        const found = activity.participants.find(
          (item) => item.id === participantId,
        );
        if (found) return found.name;
      }
      return "Participante";
    },
    [],
  );

  const value = useMemo<AppContextValue>(
    () => ({
      ready,
      user,
      apiBaseUrl: API_BASE_URL,
      activities,
      expenses,
      statistics,
      loading,
      loadError,
      refresh,
      refreshActivity,
      loadUsers,
      register,
      login,
      logout,
      createActivity,
      updateActivity,
      deleteActivity,
      createExpense,
      updateExpense,
      deleteExpense,
      toggleSharePaid,
      loadExpenseDetail,
      participantName,
    }),
    [
      ready,
      user,
      activities,
      expenses,
      statistics,
      loading,
      loadError,
      refresh,
      refreshActivity,
      loadUsers,
      register,
      login,
      logout,
      createActivity,
      updateActivity,
      deleteActivity,
      createExpense,
      updateExpense,
      deleteExpense,
      toggleSharePaid,
      loadExpenseDetail,
      participantName,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const context = useContext(AppContext);
  if (!context) throw new Error("useApp precisa estar dentro de AppProvider");
  return context;
}
