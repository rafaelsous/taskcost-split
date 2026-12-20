import { useCallback, useMemo, useState } from "react";
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useFocusEffect } from "@react-navigation/native";

import { ActivityFormSheet } from "@/components/ActivityFormSheet";
import { Icon, type IconName } from "@/components/Icon";
import { ScreenHeader } from "@/components/ScreenHeader";
import { Button, EmptyState, ErrorBanner, LoadingState } from "@/components/ui";
import { useApp } from "@/context/app.context";
import { theme } from "@/theme";
import { formatCurrency, plural, splitAmount } from "@/utils/format";

function SummaryCard({
  icon,
  iconColor,
  iconBackground,
  amountCents,
  caption,
  captionBold,
}: Readonly<{
  icon: IconName;
  iconColor: string;
  iconBackground: string;
  amountCents: number;
  caption: string;
  captionBold?: string;
}>) {
  const formatted = formatCurrency(amountCents);
  const value = formatted.replace(/^R\$\s?/, "");
  return (
    <View style={styles.card}>
      <View style={[styles.cardIcon, { backgroundColor: iconBackground }]}>
        <Icon name={icon} size={16} color={iconColor} />
      </View>
      <View style={styles.cardInfo}>
        <Text style={styles.cardAmount}>
          <Text style={styles.cardAmountPrefix}>R$ </Text>
          {value}
        </Text>
        <Text style={styles.cardCaption}>
          {caption}
          {captionBold ? (
            <Text style={styles.cardCaptionBold}>{captionBold}</Text>
          ) : null}
        </Text>
      </View>
    </View>
  );
}

export function Summary() {
  const {
    user,
    activities,
    expenses,
    statistics,
    loading,
    loadError,
    refresh,
  } = useApp();
  const insets = useSafeAreaInsets();
  const [creating, setCreating] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  useFocusEffect(
    useCallback(() => {
      refresh().catch(() => undefined);
    }, [refresh]),
  );

  // "Minhas contas" vem das estatisticas do servidor
  // (GET /users/me/statistics); se elas nao vierem, deriva das despesas
  // carregadas procurando a cota do usuario logado pelo id.
  const stats = useMemo(() => {
    if (statistics) {
      return {
        paidCents: statistics.amountPaidCents,
        paidCount: statistics.paidExpensesCount,
        pendingCents: statistics.amountToPayCents,
        pendingCount: statistics.expensesToPayCount,
        totalCents: statistics.totalExpensesAmountCents,
        activitiesCount: statistics.activitiesCount,
        expensesCount: statistics.expensesCount,
        participantCount: statistics.uniqueParticipantsCount,
      };
    }
    let paidCents = 0;
    let paidCount = 0;
    let pendingCents = 0;
    let pendingCount = 0;
    for (const expense of expenses) {
      if (!user) break;
      const index = expense.shares.findIndex(
        (share) => share.participantId === user.id,
      );
      if (index < 0) continue;
      const share = expense.shares[index];
      const amount =
        share.amountOwedCents ??
        splitAmount(expense.amountCents, expense.shares.length)[index];
      if (share.paid) {
        paidCents += amount;
        paidCount += 1;
      } else {
        pendingCents += amount;
        pendingCount += 1;
      }
    }
    const activeParticipants = new Set(
      expenses.flatMap((expense) =>
        expense.shares.map((share) => share.participantId),
      ),
    );
    return {
      paidCents,
      paidCount,
      pendingCents,
      pendingCount,
      totalCents: expenses.reduce(
        (sum, expense) => sum + expense.amountCents,
        0,
      ),
      activitiesCount: activities.length,
      expensesCount: expenses.length,
      participantCount: activeParticipants.size,
    };
  }, [user, activities, expenses, statistics]);

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 16 }]}>
      <ScreenHeader
        title="Resumo"
        subtitle="Acompanhe as informações principais sobre suas atividades"
      />
      {loadError ? (
        <ErrorBanner
          message={loadError}
          onRetry={() => void refresh().catch(() => undefined)}
        />
      ) : null}
      {activities.length === 0 && loading ? (
        <LoadingState message="Carregando resumo..." />
      ) : null}
      {activities.length === 0 && !loading ? (
        <EmptyState
          icon="chart"
          message={"Para começar a acompanhar,\ncrie uma atividade"}
        >
          <Button
            title="Criar atividade"
            icon="plus"
            onPress={() => setCreating(true)}
          />
        </EmptyState>
      ) : null}
      {activities.length > 0 ? (
        <ScrollView
          contentContainerStyle={styles.content}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                refresh()
                  .catch(() => undefined)
                  .finally(() => setRefreshing(false));
              }}
              tintColor={theme.colors.greenLight}
              colors={[theme.colors.greenBase]}
            />
          }
        >
          <Text style={styles.sectionTitle}>Minhas contas</Text>
          <SummaryCard
            icon="check"
            iconColor={theme.colors.successLight}
            iconBackground={theme.colors.successLow}
            amountCents={stats.paidCents}
            caption="Pago em "
            captionBold={plural(stats.paidCount, "despesa", "despesas")}
          />
          <SummaryCard
            icon="alert"
            iconColor={theme.colors.dangerLight}
            iconBackground={theme.colors.dangerLow}
            amountCents={stats.pendingCents}
            caption="Pendente em "
            captionBold={plural(stats.pendingCount, "despesa", "despesas")}
          />

          <Text style={[styles.sectionTitle, styles.sectionSpacing]}>
            Informações gerais
          </Text>
          <SummaryCard
            icon="chart"
            iconColor={theme.colors.greenLight}
            iconBackground={theme.colors.gray700}
            amountCents={stats.totalCents}
            caption="Total de despesas"
          />
          <View style={styles.countersRow}>
            <View style={styles.counterCard}>
              <Text style={styles.counterValue}>
                {String(stats.activitiesCount).padStart(2, "0")}
              </Text>
              <Text style={styles.counterLabel}>Atividades</Text>
              <View style={styles.counterIcon}>
                <Icon name="list" size={16} color={theme.colors.greenLight} />
              </View>
            </View>
            <View style={styles.counterCard}>
              <Text style={styles.counterValue}>{stats.expensesCount}</Text>
              <Text style={styles.counterLabel}>Despesas</Text>
              <View style={styles.counterIcon}>
                <Icon name="money" size={16} color={theme.colors.greenLight} />
              </View>
            </View>
            <View style={styles.counterCard}>
              <Text style={styles.counterValue}>{stats.participantCount}</Text>
              <Text style={styles.counterLabel}>Participantes</Text>
              <View style={styles.counterIcon}>
                <Icon name="users" size={16} color={theme.colors.greenLight} />
              </View>
            </View>
          </View>
        </ScrollView>
      ) : null}

      <ActivityFormSheet
        visible={creating}
        activity={null}
        onClose={() => setCreating(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.colors.gray800, gap: 16 },
  content: { paddingHorizontal: 24, paddingBottom: 24, gap: 12 },
  sectionTitle: {
    fontFamily: theme.fonts.textMedium,
    fontSize: 14,
    lineHeight: 21,
    color: theme.colors.gray100,
  },
  sectionSpacing: { marginTop: 4 },
  // Card do layout: fundo gray-800, borda gray-600, raio 10, padding 17.
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    backgroundColor: theme.colors.gray800,
    borderWidth: 1,
    borderColor: theme.colors.gray600,
    borderRadius: theme.radius.card,
    padding: 17,
  },
  cardIcon: {
    borderRadius: theme.radius.sm,
    padding: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  cardInfo: { flex: 1 },
  cardAmount: {
    fontFamily: theme.fonts.heading,
    fontSize: 20,
    lineHeight: 26,
    letterSpacing: -0.4,
    color: theme.colors.gray200,
  },
  cardAmountPrefix: {
    fontFamily: theme.fonts.headingSemiBold,
    fontSize: 14,
  },
  cardCaption: {
    fontFamily: theme.fonts.text,
    fontSize: 14,
    lineHeight: 21,
    color: theme.colors.gray300,
  },
  cardCaptionBold: { fontFamily: theme.fonts.textBold },
  countersRow: { flexDirection: "row", gap: 8 },
  counterCard: {
    flex: 1,
    backgroundColor: theme.colors.gray800,
    borderWidth: 1,
    borderColor: theme.colors.gray600,
    borderRadius: theme.radius.card,
    padding: 13,
    gap: 4,
  },
  counterValue: {
    fontFamily: theme.fonts.heading,
    fontSize: 20,
    lineHeight: 26,
    letterSpacing: -0.4,
    color: theme.colors.gray200,
  },
  counterLabel: {
    fontFamily: theme.fonts.text,
    fontSize: 12,
    lineHeight: 18,
    color: theme.colors.gray300,
  },
  counterIcon: { position: "absolute", top: 8, right: 8 },
});
