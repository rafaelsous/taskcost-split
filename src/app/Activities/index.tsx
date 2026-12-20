import { useCallback, useState } from "react";
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useFocusEffect } from "@react-navigation/native";

import type { Activity } from "@/@types";
import { ActivityFormSheet } from "@/components/ActivityFormSheet";
import { Icon } from "@/components/Icon";
import { ScreenHeader } from "@/components/ScreenHeader";
import { EmptyState, ErrorBanner, LoadingState } from "@/components/ui";
import { useApp } from "@/context/app.context";
import { theme } from "@/theme";
import { formatCurrency, formatDateShort, plural } from "@/utils/format";

type Props = { onOpenActivity: (activity: Activity) => void };

export function Activities({ onOpenActivity }: Readonly<Props>) {
  const { activities, loading, loadError, refresh } = useApp();
  const insets = useSafeAreaInsets();
  const [creating, setCreating] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Ao voltar para a aba, busca a lista atualizada no servidor.
  useFocusEffect(
    useCallback(() => {
      refresh().catch(() => undefined);
    }, [refresh]),
  );

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 16 }]}>
      <ScreenHeader
        title="Atividades"
        subtitle="Organize suas despesas divididas"
      />
      {loadError ? (
        <ErrorBanner
          message={loadError}
          onRetry={() => void refresh().catch(() => undefined)}
        />
      ) : null}
      <FlatList
        data={activities}
        extraData={activities}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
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
        ListEmptyComponent={
          loading ? (
            <LoadingState message="Carregando atividades..." />
          ) : (
            <EmptyState
              icon="list"
              message={"Você ainda não tem\natividades criadas"}
            />
          )
        }
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Abrir atividade ${item.title}`}
            onPress={() => onOpenActivity(item)}
            style={({ pressed }) => [styles.card, pressed && styles.pressed]}
          >
            <View style={styles.cardTop}>
              <Text style={styles.cardTitle} numberOfLines={1}>
                {item.title}
              </Text>
              <Text style={styles.cardTotal}>
                {formatCurrency(item.totalCents)}
              </Text>
            </View>
            <View style={styles.cardMeta}>
              <View style={styles.metaItem}>
                <Icon
                  name="calendar"
                  size={16}
                  color={theme.colors.textMuted}
                />
                <Text style={styles.metaText}>
                  {formatDateShort(item.date)}
                </Text>
              </View>
              <View style={styles.metaItem}>
                <Icon name="users" size={16} color={theme.colors.textMuted} />
                <Text style={styles.metaText}>
                  {plural(item.participants.length, "pessoa", "pessoas")}
                </Text>
              </View>
              <View style={styles.metaItem}>
                <Icon name="money" size={16} color={theme.colors.textMuted} />
                <Text style={styles.metaText}>
                  {plural(item.expensesCount, "despesa", "despesas")}
                </Text>
              </View>
            </View>
          </Pressable>
        )}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Criar atividade"
        onPress={() => setCreating(true)}
        style={({ pressed }) => [styles.fab, pressed && styles.pressed]}
      >
        <Icon name="plus" size={24} color={theme.colors.gray800} />
        <Text style={styles.fabLabel}>Criar</Text>
      </Pressable>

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
  list: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingBottom: 96,
    gap: 8,
  },
  // Card do layout: gray-700, borda gray-600, raio 10, padding 17, gap 12.
  card: {
    backgroundColor: theme.colors.gray700,
    borderWidth: 1,
    borderColor: theme.colors.gray600,
    borderRadius: theme.radius.card,
    padding: 17,
    gap: 12,
  },
  cardTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  cardTitle: {
    flex: 1,
    fontFamily: theme.fonts.textSemiBold,
    fontSize: 16,
    lineHeight: 24,
    color: theme.colors.gray100,
  },
  cardTotal: {
    fontFamily: theme.fonts.textMedium,
    fontSize: 14,
    lineHeight: 21,
    color: theme.colors.gray200,
  },
  cardMeta: {
    flexDirection: "row",
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: theme.colors.gray600,
    paddingTop: 17,
  },
  metaItem: { flexDirection: "row", alignItems: "center", gap: 8 },
  metaText: {
    fontFamily: theme.fonts.text,
    fontSize: 14,
    lineHeight: 21,
    color: theme.colors.textMuted,
  },
  // Botao flutuante do layout: verde com borda verde-claro, padding 16/12.
  fab: {
    position: "absolute",
    right: 24,
    bottom: 24,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: theme.colors.greenBase,
    borderWidth: 1,
    borderColor: theme.colors.greenLight,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 16,
    paddingVertical: 12,
    minHeight: 48,
  },
  fabLabel: {
    fontFamily: theme.fonts.textSemiBold,
    fontSize: 16,
    lineHeight: 24,
    paddingHorizontal: 4,
    color: theme.colors.gray800,
  },
  pressed: { opacity: 0.75 },
});
