import type {
  Activity,
  Expense,
  ExpenseStatus,
  Participant,
  User,
  UserStatistics,
} from "@/@types";

/**
 * Formatos crus da API (conferidos no swagger.json) e a conversao para
 * os tipos que as telas usam. Fica separado do cliente HTTP para dar
 * para testar a conversao sem rede.
 */

export type ApiUser = { id: string; name: string; email: string };
export type ApiAuthResponse = ApiUser & { token: string };

type ApiParticipant = { id: string; name: string; email: string };

export type ApiActivityListItem = {
  id: string;
  name: string;
  activityDate: string;
  totalAmountInCents: number;
  expensesAmount: number;
  participantsAmount: number;
  participants: ApiParticipant[];
};

export type ApiActivityDetail = {
  id: string;
  name: string;
  activityDate: string;
  totalAmountInCents: number;
  participants: ApiParticipant[];
  expenses: {
    id: string;
    name: string;
    amountInCents: number;
    payerId?: string | null;
    payerName?: string | null;
    paymentStatus: string;
    participants: {
      id: string;
      name: string;
      email: string;
      paymentStatus: string;
    }[];
  }[];
};

export type ApiExpenseDetail = {
  id: string;
  activityId: string;
  name: string;
  amountInCents: number;
  payer?: { userId: string; name: string; email: string } | null;
  participants: {
    userId: string;
    name: string;
    email: string;
    amountOwedInCents: number;
    amountPaidInCents: number;
    remainingDebtInCents: number;
    paymentStatus: string;
  }[];
};

export type ApiStatistics = {
  activitiesCount: number;
  expensesCount: number;
  uniqueParticipantsCount: number;
  totalExpensesAmountInCents: number;
  amountPaidInCents: number;
  paidExpensesCount: number;
  amountToPayInCents: number;
  expensesToPayCount: number;
};

/**
 * O Swagger nao enumera os valores de paymentStatus. Aceita as formas
 * provaveis em ingles/portugues; "unpaid" precisa ser checado antes de
 * "paid", senao todo pendente viraria pago.
 */
export function mapPaymentStatus(status: string): ExpenseStatus {
  const normalized = status.trim().toLocaleLowerCase("pt-BR");
  if (
    normalized.includes("partial") ||
    normalized.includes("parcial") ||
    normalized.includes("partially")
  ) {
    return "partial";
  }
  if (
    normalized.includes("unpaid") ||
    normalized.includes("pending") ||
    normalized.includes("pendente") ||
    normalized.includes("open") ||
    normalized.includes("aberto")
  ) {
    return "pending";
  }
  if (normalized.includes("paid") || normalized.includes("pago")) return "paid";
  return "pending";
}

export function isPaidStatus(status: string): boolean {
  return mapPaymentStatus(status) === "paid";
}

/** "2026-12-20T12:00:00.000Z" -> "2026-12-20" (sem converter fuso). */
export function dateOnly(dateTime: string): string {
  return dateTime.slice(0, 10);
}

/**
 * "2026-12-20" -> meio-dia UTC. Mandar meia-noite faria a data voltar um
 * dia para quem le no fuso do Brasil; ao meio-dia o dia se mantem em
 * qualquer fuso entre UTC-12 e UTC+12.
 */
export function toApiDateTime(isoDate: string): string {
  return `${isoDate}T12:00:00.000Z`;
}

export function mapUser(api: ApiUser): User {
  return { id: api.id, name: api.name, email: api.email };
}

function mapParticipant(api: ApiParticipant): Participant {
  return { id: api.id, name: api.name, email: api.email };
}

export function mapActivityListItem(api: ApiActivityListItem): Activity {
  return {
    id: api.id,
    title: api.name,
    date: dateOnly(api.activityDate),
    totalCents: api.totalAmountInCents,
    expensesCount: api.expensesAmount,
    participants: (api.participants ?? []).map(mapParticipant),
  };
}

export function mapActivityDetail(api: ApiActivityDetail): {
  activity: Activity;
  expenses: Expense[];
} {
  const expenses: Expense[] = (api.expenses ?? []).map((expense) => ({
    id: expense.id,
    activityId: api.id,
    title: expense.name,
    amountCents: expense.amountInCents,
    payerId: expense.payerId ?? null,
    payerName: expense.payerName ?? null,
    serverStatus: mapPaymentStatus(expense.paymentStatus),
    shares: (expense.participants ?? []).map((participant) => ({
      participantId: participant.id,
      name: participant.name,
      email: participant.email,
      paid: isPaidStatus(participant.paymentStatus),
    })),
  }));
  return {
    activity: {
      id: api.id,
      title: api.name,
      date: dateOnly(api.activityDate),
      totalCents: api.totalAmountInCents,
      expensesCount: expenses.length,
      participants: (api.participants ?? []).map(mapParticipant),
    },
    expenses,
  };
}

/** Detalhe da despesa: traz a cota de cada um calculada pelo servidor. */
export function mapExpenseDetail(api: ApiExpenseDetail): Expense {
  return {
    id: api.id,
    activityId: api.activityId,
    title: api.name,
    amountCents: api.amountInCents,
    payerId: api.payer?.userId ?? null,
    payerName: api.payer?.name ?? null,
    shares: (api.participants ?? []).map((participant) => ({
      participantId: participant.userId,
      name: participant.name,
      email: participant.email,
      paid: isPaidStatus(participant.paymentStatus),
      amountOwedCents: participant.amountOwedInCents,
    })),
  };
}

export function mapStatistics(api: ApiStatistics): UserStatistics {
  return {
    activitiesCount: api.activitiesCount,
    expensesCount: api.expensesCount,
    uniqueParticipantsCount: api.uniqueParticipantsCount,
    totalExpensesAmountCents: api.totalExpensesAmountInCents,
    amountPaidCents: api.amountPaidInCents,
    paidExpensesCount: api.paidExpensesCount,
    amountToPayCents: api.amountToPayInCents,
    expensesToPayCount: api.expensesToPayCount,
  };
}
