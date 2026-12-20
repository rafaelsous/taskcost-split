/** Usuario cadastrado na API (sem senha: ela nunca fica no aparelho). */
export type User = { id: string; name: string; email: string };

/** Participante = usuario cadastrado na API. */
export type Participant = { id: string; name: string; email: string };

export type Activity = {
  id: string;
  title: string;
  /** Data no formato ISO (yyyy-mm-dd). */
  date: string;
  /** Total das despesas em centavos, como veio do servidor. */
  totalCents: number;
  expensesCount: number;
  participants: Participant[];
};

export type ExpenseShare = {
  participantId: string;
  name: string;
  email: string;
  paid: boolean;
  /** Cota calculada pelo servidor, quando o detalhe traz. */
  amountOwedCents?: number;
};

export type Expense = {
  id: string;
  activityId: string;
  title: string;
  /** Valor total em centavos. */
  amountCents: number;
  shares: ExpenseShare[];
  /** Quem pagou a despesa (o app define o usuario logado ao criar). */
  payerId: string | null;
  payerName: string | null;
  /** Status agregado vindo do servidor, quando disponivel. */
  serverStatus?: ExpenseStatus;
};

export type ExpenseStatus = "paid" | "pending" | "partial";

/** Estatisticas do usuario logado (GET /users/me/statistics). */
export type UserStatistics = {
  activitiesCount: number;
  expensesCount: number;
  uniqueParticipantsCount: number;
  totalExpensesAmountCents: number;
  amountPaidCents: number;
  paidExpensesCount: number;
  amountToPayCents: number;
  expensesToPayCount: number;
};

/** Sessao persistida no aparelho: so token + usuario, nunca a senha. */
export type Session = { token: string; user: User };
