import { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ScreenHeader } from "@/components/ScreenHeader";
import { Avatar, EmptyState, RefreshableList, sharedStyles } from "@/components/ui";
import { useApp } from "@/context/app.context";
import { useFocusRefresh } from "@/hooks/useRefresh";
import { theme } from "@/theme";
import { plural } from "@/utils/format";

export function Participants() {
  const { user, activities, expenses, loading, loadError, refresh } = useApp();
  const insets = useSafeAreaInsets();

  useFocusRefresh(refresh);

  // Pessoas das suas atividades (participantes da atividade ou de alguma
  // despesa dela), com em quantas atividades cada uma esta.
  const rows = useMemo(() => {
    const byId = new Map<
      string,
      { participant: { id: string; name: string; email: string }; activityIds: Set<string> }
    >();
    for (const activity of activities) {
      for (const participant of activity.participants) {
        const entry = byId.get(participant.id) ?? {
          participant,
          activityIds: new Set<string>(),
        };
        entry.activityIds.add(activity.id);
        byId.set(participant.id, entry);
      }
    }
    for (const expense of expenses) {
      for (const share of expense.shares) {
        const entry = byId.get(share.participantId) ?? {
          participant: {
            id: share.participantId,
            name: share.name,
            email: share.email,
          },
          activityIds: new Set<string>(),
        };
        entry.activityIds.add(expense.activityId);
        byId.set(share.participantId, entry);
      }
    }
    return [...byId.values()]
      .map((entry) => ({
        participant: entry.participant,
        activityCount: entry.activityIds.size,
      }))
      .sort((a, b) =>
        a.participant.name.localeCompare(b.participant.name, "pt-BR"),
      );
  }, [activities, expenses]);

  return (
    <View style={[sharedStyles.screenWithGap, { paddingTop: insets.top + 16 }]}>
      <ScreenHeader
        title="Participantes"
        subtitle="Pessoas com quem você já dividiu tarefas"
      />
      <RefreshableList
        data={rows}
        keyExtractor={(item) => item.participant.id}
        contentContainerStyle={sharedStyles.list}
        loadError={loadError}
        refresh={refresh}
        loading={loading}
        loadingMessage="Carregando participantes..."
        empty={
          <EmptyState
            icon="users"
            message={"Você ainda não adicionou\nparticipantes em atividades"}
          />
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Avatar name={item.participant.name} size={42} />
            <View style={styles.info}>
              <Text style={styles.name} numberOfLines={1}>
                {item.participant.name}
                {item.participant.id === user?.id ? " (você)" : ""}
              </Text>
              <Text style={styles.caption}>
                Em {plural(item.activityCount, "atividade", "atividades")}
              </Text>
            </View>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  // Card do layout: fundo gray-800, borda gray-600, raio 10, padding 13.
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    backgroundColor: theme.colors.gray800,
    borderWidth: 1,
    borderColor: theme.colors.gray600,
    borderRadius: theme.radius.card,
    padding: 13,
  },
  info: { flex: 1 },
  name: {
    fontFamily: theme.fonts.textSemiBold,
    fontSize: 16,
    lineHeight: 24,
    color: theme.colors.gray100,
  },
  caption: {
    fontFamily: theme.fonts.text,
    fontSize: 14,
    lineHeight: 21,
    color: theme.colors.textMuted,
  },
});
