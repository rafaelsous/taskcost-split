import { useCallback, useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { Expense } from "@/@types";
import { ActivityFormSheet } from "@/components/ActivityFormSheet";
import { ExpenseDetailSheet } from "@/components/ExpenseDetailSheet";
import { ExpenseFormSheet } from "@/components/ExpenseFormSheet";
import { Icon } from "@/components/Icon";
import {
  Avatar,
  Button,
  CardPressable,
  EmptyState,
  Fab,
  IconCircleButton,
  LoadingState,
  RefreshableList,
  StatusBadge,
  sharedStyles,
} from "@/components/ui";
import { useApp } from "@/context/app.context";
import { useFocusRefresh } from "@/hooks/useRefresh";
import { theme } from "@/theme";
import {
  expenseStatus,
  formatCurrency,
  formatDateShort,
  plural,
  splitAmount,
} from "@/utils/format";

type Props = { activityId: string; onBack: () => void };

export function ActivityDetails({ activityId, onBack }: Readonly<Props>) {
  const { activities, expenses, loading, loadError, refresh, refreshActivity } =
    useApp();
  const insets = useSafeAreaInsets();
  const [editingActivity, setEditingActivity] = useState(false);
  const [expenseForm, setExpenseForm] = useState<{
    visible: boolean;
    expense: Expense | null;
  }>({ visible: false, expense: null });
  const [selectedExpenseId, setSelectedExpenseId] = useState<string | null>(null);

  const activity = activities.find((item) => item.id === activityId) ?? null;
  const activityExpenses = useMemo(
    () => expenses.filter((expense) => expense.activityId === activityId),
    [expenses, activityId],
  );
  const selectedExpense =
    activityExpenses.find((expense) => expense.id === selectedExpenseId) ??
    null;

  // Participantes da atividade + quem esta em alguma despesa dela.
  const participants = useMemo(() => {
    const byId = new Map<string, string>();
    for (const participant of activity?.participants ?? []) {
      byId.set(participant.id, participant.name);
    }
    for (const expense of activityExpenses) {
      for (const share of expense.shares) {
        if (!byId.has(share.participantId)) {
          byId.set(share.participantId, share.name);
        }
      }
    }
    return [...byId.entries()].map(([id, name]) => ({ id, name }));
  }, [activity, activityExpenses]);
  const totalCents = activity?.totalCents ?? 0;

  // Detalhe sempre do servidor ao abrir/voltar para a tela.
  const refreshDetail = useCallback(
    () => refreshActivity(activityId),
    [activityId, refreshActivity],
  );
  useFocusRefresh(refreshDetail);

  if (!activity) {
    return (
      <View style={[sharedStyles.screen, { paddingTop: insets.top + 16 }]}>
        {loading ? (
          <LoadingState message="Carregando atividade..." />
        ) : (
          <EmptyState icon="list" message="Essa atividade não existe mais.">
            <Button title="Voltar" onPress={onBack} />
          </EmptyState>
        )}
      </View>
    );
  }

  return (
    <View style={[sharedStyles.screen, { paddingTop: insets.top + 16 }]}>
      <View style={styles.headerBlock}>
        <View style={styles.headerRow}>
          <View style={styles.titleBlock}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Voltar"
              hitSlop={14}
              onPress={onBack}
              style={({ pressed }) => pressed && sharedStyles.pressed}
            >
              <Text style={styles.backLabel}>{"<- Voltar"}</Text>
            </Pressable>
            <View style={styles.titleDate}>
              <Text style={styles.title} numberOfLines={2}>
                {activity.title}
              </Text>
              <View style={sharedStyles.metaItem}>
                <Icon
                  name="calendar"
                  size={16}
                  color={theme.colors.gray300}
                />
                <Text style={styles.dateText}>
                  {formatDateShort(activity.date)}
                </Text>
              </View>
            </View>
          </View>
          <IconCircleButton
            icon="pencil"
            iconColor={theme.colors.gray300}
            label="Editar atividade"
            onPress={() => setEditingActivity(true)}
          />
        </View>

        {participants.length > 0 ? (
          <View style={styles.summaryRow}>
            <View style={styles.summaryPeople}>
              <View style={styles.avatarStack}>
                {participants.slice(0, 6).map((participant) => (
                  <Avatar
                    key={participant.id}
                    name={participant.name}
                    size={28}
                    borderColor={theme.colors.gray800}
                  />
                ))}
              </View>
              <Text style={sharedStyles.metaText}>
                {plural(participants.length, "participante", "participantes")}
              </Text>
            </View>
            <View style={styles.totalBlock}>
              <Text style={styles.total}>{formatCurrency(totalCents)}</Text>
              <Text style={sharedStyles.metaText}>Gastos totais</Text>
            </View>
          </View>
        ) : null}
      </View>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Despesas</Text>
        <Text style={styles.sectionCount}>{activityExpenses.length}</Text>
      </View>

      <RefreshableList
        data={activityExpenses}
        keyExtractor={(item) => item.id}
        contentContainerStyle={sharedStyles.listWithFab}
        loadError={loadError}
        onRetry={() => void refresh().catch(() => undefined)}
        refresh={refreshDetail}
        loading={loading}
        loadingMessage="Carregando despesas..."
        empty={
          <EmptyState
            icon="chart"
            message={"Para começar a dividir,\nregistre uma despesa"}
          >
            <Button
              title="Nova despesa"
              icon="plus"
              onPress={() => setExpenseForm({ visible: true, expense: null })}
            />
          </EmptyState>
        }
        renderItem={({ item }) => {
          const perPerson = splitAmount(item.amountCents, item.shares.length)[0];
          return (
            <CardPressable
              accessibilityLabel={`Abrir despesa ${item.title}`}
              onPress={() => setSelectedExpenseId(item.id)}
            >
              <View style={[sharedStyles.cardTop, styles.cardTop]}>
                <Text style={sharedStyles.cardTitle} numberOfLines={1}>
                  {item.title}
                </Text>
                <View style={styles.cardAmounts}>
                  <Text style={sharedStyles.cardTotal}>
                    {formatCurrency(item.amountCents)}
                  </Text>
                  <Text style={styles.perPersonText}>
                    {formatCurrency(perPerson ?? 0)} / pessoa
                  </Text>
                </View>
              </View>
              <View style={styles.cardBottom}>
                <View style={styles.avatarStack}>
                  {item.shares.slice(0, 6).map((share) => (
                    <Avatar
                      key={share.participantId}
                      name={share.name}
                      size={28}
                      borderColor={theme.colors.gray700}
                    />
                  ))}
                </View>
                <StatusBadge status={expenseStatus(item)} />
              </View>
            </CardPressable>
          );
        }}
      />

      {activityExpenses.length > 0 ? (
        <Fab
          label="Nova"
          accessibilityLabel="Nova despesa"
          onPress={() => setExpenseForm({ visible: true, expense: null })}
        />
      ) : null}

      <ActivityFormSheet
        visible={editingActivity}
        activity={activity}
        onClose={() => setEditingActivity(false)}
        onDeleted={onBack}
      />
      <ExpenseFormSheet
        visible={expenseForm.visible}
        activityId={activity.id}
        expense={expenseForm.expense}
        onClose={() => setExpenseForm({ visible: false, expense: null })}
      />
      <ExpenseDetailSheet
        expense={selectedExpense}
        onClose={() => setSelectedExpenseId(null)}
        onEdit={(expense) => {
          setSelectedExpenseId(null);
          setExpenseForm({ visible: true, expense });
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  headerBlock: { paddingHorizontal: 24, gap: 20 },
  headerRow: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  titleBlock: { flex: 1, gap: 12 },
  backLabel: {
    fontFamily: theme.fonts.textMedium,
    fontSize: 14,
    lineHeight: 21,
    color: theme.colors.greenLight,
  },
  titleDate: { gap: 2 },
  title: {
    fontFamily: theme.fonts.textSemiBold,
    fontSize: 20,
    lineHeight: 30,
    color: theme.colors.gray100,
  },
  dateText: {
    fontFamily: theme.fonts.text,
    fontSize: 14,
    lineHeight: 21,
    color: theme.colors.gray300,
  },
  summaryRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: 12,
  },
  summaryPeople: { gap: 2 },
  avatarStack: { flexDirection: "row" },
  totalBlock: { alignItems: "flex-end" },
  total: {
    fontFamily: theme.fonts.textSemiBold,
    fontSize: 16,
    lineHeight: 24,
    color: theme.colors.greenLight,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 4,
  },
  sectionTitle: {
    fontFamily: theme.fonts.text,
    fontSize: 16,
    lineHeight: 24,
    color: theme.colors.gray200,
  },
  sectionCount: {
    fontFamily: theme.fonts.text,
    fontSize: 14,
    lineHeight: 21,
    color: theme.colors.textMuted,
  },
  // Card de despesa alinha pelo topo (valor + "/ pessoa" a direita).
  cardTop: { alignItems: "flex-start", gap: 8 },
  cardAmounts: { alignItems: "flex-end" },
  perPersonText: {
    fontFamily: theme.fonts.text,
    fontSize: 12,
    lineHeight: 18,
    color: theme.colors.gray300,
  },
  cardBottom: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: theme.colors.gray600,
    paddingTop: 13,
  },
});
