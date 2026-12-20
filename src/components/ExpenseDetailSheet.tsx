import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import type { Expense } from "@/@types";
import { BottomSheet } from "@/components/BottomSheet";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { errorMessage } from "@/api/client";
import {
  Avatar,
  Button,
  ErrorText,
  IconCircleButton,
  StatusBadge,
  StatusSwitch,
} from "@/components/ui";
import { useApp } from "@/context/app.context";
import { theme } from "@/theme";
import {
  expenseStatus,
  formatCurrency,
  plural,
  splitAmount,
} from "@/utils/format";

type Props = {
  expense: Expense | null;
  onClose: () => void;
  onEdit: (expense: Expense) => void;
};

export function ExpenseDetailSheet({
  expense,
  onClose,
  onEdit,
}: Readonly<Props>) {
  const { toggleSharePaid, deleteExpense, loadExpenseDetail } = useApp();
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Ao abrir, busca o detalhe no servidor: e ele que traz a cota de
  // cada participante (amountOwedInCents) calculada pela API.
  const expenseId = expense?.id;
  useEffect(() => {
    if (!expenseId) return;
    setError(null);
    setDeleteError(null);
    loadExpenseDetail(expenseId).catch((loadError: unknown) => {
      setError(errorMessage(loadError));
    });
  }, [expenseId, loadExpenseDetail]);

  if (!expense) return null;

  const amounts = splitAmount(expense.amountCents, expense.shares.length);

  async function handleToggle(participantId: string) {
    if (!expense || togglingId) return;
    setTogglingId(participantId);
    setError(null);
    try {
      await toggleSharePaid(expense.id, participantId);
    } catch (toggleError) {
      setError(errorMessage(toggleError));
    } finally {
      setTogglingId(null);
    }
  }

  async function handleDelete() {
    if (!expense || deleting) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await deleteExpense(expense.id);
      setConfirmingDelete(false);
      onClose();
    } catch (error) {
      setDeleteError(errorMessage(error));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <BottomSheet
        visible
        title={expense.title}
        subtitle={formatCurrency(expense.amountCents)}
        onClose={onClose}
      >
        <View style={styles.list}>
          <View style={styles.listHeader}>
            <Text style={styles.meta}>
              {plural(expense.shares.length, "participante", "participantes")}
            </Text>
            <StatusBadge status={expenseStatus(expense)} />
          </View>
          <View style={styles.items}>
            {expense.shares.map((share, index) => {
              const name = share.name;
              return (
                <View key={share.participantId} style={styles.participantRow}>
                  <Avatar name={name} size={42} />
                  <View style={styles.participantInfo}>
                    <Text style={styles.participantName} numberOfLines={1}>
                      {name}
                    </Text>
                    <Text style={styles.participantAmount}>
                      {formatCurrency(
                        share.amountOwedCents ?? amounts[index] ?? 0,
                      )}
                    </Text>
                  </View>
                  <StatusSwitch
                    paid={share.paid}
                    participantName={name}
                    disabled={togglingId !== null}
                    onToggle={() => void handleToggle(share.participantId)}
                  />
                </View>
              );
            })}
          </View>
          <Text style={styles.hint}>
            Use o interruptor para marcar cada participante como pago ou pendente.
            {expense.payerName
              ? ` Pagador: ${expense.payerName}.`
              : ""}
          </Text>
          <ErrorText message={error} />
        </View>

        <View style={styles.actionsRow}>
          <IconCircleButton
            icon="trash"
            iconColor={theme.colors.dangerLight}
            label="Excluir despesa"
            onPress={() => setConfirmingDelete(true)}
          />
          <Button
            title="Editar"
            variant="secondary"
            icon="pencil"
            onPress={() => onEdit(expense)}
          />
        </View>
      </BottomSheet>

      <ConfirmDialog
        visible={confirmingDelete}
        title="Excluir despesa?"
        message={`"${expense.title}" será apagada da atividade. Essa ação não pode ser desfeita.`}
        confirmLabel="Excluir"
        loading={deleting}
        error={deleteError}
        onCancel={() => setConfirmingDelete(false)}
        onConfirm={() => void handleDelete()}
      />
    </>
  );
}

const styles = StyleSheet.create({
  list: { gap: 16 },
  listHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  meta: {
    fontFamily: theme.fonts.text,
    fontSize: 14,
    lineHeight: 21,
    color: theme.colors.gray300,
  },
  items: {
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: theme.colors.gray600,
    paddingVertical: 16,
    gap: 20,
  },
  participantRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    minHeight: 48,
  },
  participantInfo: { flex: 1 },
  participantName: {
    fontFamily: theme.fonts.textSemiBold,
    fontSize: 16,
    lineHeight: 24,
    color: theme.colors.gray200,
  },
  participantAmount: {
    fontFamily: theme.fonts.text,
    fontSize: 14,
    lineHeight: 21,
    color: theme.colors.gray300,
  },
  hint: {
    fontFamily: theme.fonts.text,
    fontSize: 12,
    lineHeight: 18,
    color: theme.colors.textMuted,
  },
  actionsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
});
