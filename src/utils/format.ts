import type { Expense, ExpenseStatus } from "@/@types";

export function formatCurrency(cents: number): string {
  return (cents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

/** "2025-12-20" -> "20/12/25" (formato do layout). */
export function formatDateShort(isoDate: string): string {
  const [year, month, day] = isoDate.split("-");
  if (!year || !month || !day) return isoDate;
  return `${day}/${month}/${year.slice(2)}`;
}

/** Mascara de valor enquanto digita, a partir dos centavos digitados. */
export function maskCurrencyInput(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 12);
  if (!digits) return "";
  return formatCurrency(Number(digits));
}

export function parseCurrencyInput(value: string): number {
  const digits = value.replace(/\D/g, "");
  return digits ? Number(digits) : 0;
}

export function normalizeName(name: string): string {
  return name
    .trim()
    .toLocaleLowerCase("pt-BR")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  const first = parts[0].charAt(0);
  const last = parts.length > 1 ? parts[parts.length - 1].charAt(0) : "";
  return `${first}${last}`.toLocaleUpperCase("pt-BR");
}

/**
 * Divide o total igualmente entre os participantes. O resto da divisao
 * em centavos vai para os primeiros da lista, para a soma fechar exata.
 */
export function splitAmount(amountCents: number, count: number): number[] {
  if (count <= 0) return [];
  const base = Math.floor(amountCents / count);
  const remainder = amountCents - base * count;
  return Array.from({ length: count }, (_, index) =>
    index < remainder ? base + 1 : base,
  );
}

export function expenseStatus(expense: Expense): ExpenseStatus {
  // O status agregado do servidor manda; sem ele, deriva das marcacoes.
  if (expense.serverStatus) return expense.serverStatus;
  const paidCount = expense.shares.filter((share) => share.paid).length;
  if (paidCount === 0) return "pending";
  if (paidCount === expense.shares.length) return "paid";
  return "partial";
}

export function plural(
  count: number,
  singular: string,
  pluralForm: string,
): string {
  return `${count} ${count === 1 ? singular : pluralForm}`;
}
