import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { Activity } from "@/@types";
import { ActivityFormSheet } from "@/components/ActivityFormSheet";
import { Icon, type IconName } from "@/components/Icon";
import { ScreenHeader } from "@/components/ScreenHeader";
import {
  CardPressable,
  EmptyState,
  Fab,
  RefreshableList,
  sharedStyles,
} from "@/components/ui";
import { useApp } from "@/context/app.context";
import { useFocusRefresh } from "@/hooks/useRefresh";
import { theme } from "@/theme";
import { formatCurrency, formatDateShort, plural } from "@/utils/format";

type Props = { onOpenActivity: (activity: Activity) => void };

function MetaItem({ icon, text }: Readonly<{ icon: IconName; text: string }>) {
  return (
    <View style={sharedStyles.metaItem}>
      <Icon name={icon} size={16} color={theme.colors.textMuted} />
      <Text style={sharedStyles.metaText}>{text}</Text>
    </View>
  );
}

export function Activities({ onOpenActivity }: Readonly<Props>) {
  const { activities, loading, loadError, refresh } = useApp();
  const insets = useSafeAreaInsets();
  const [creating, setCreating] = useState(false);

  // Ao voltar para a aba, busca a lista atualizada no servidor.
  useFocusRefresh(refresh);

  return (
    <View style={[sharedStyles.screenWithGap, { paddingTop: insets.top + 16 }]}>
      <ScreenHeader
        title="Atividades"
        subtitle="Organize suas despesas divididas"
      />
      <RefreshableList
        data={activities}
        extraData={activities}
        keyExtractor={(item) => item.id}
        contentContainerStyle={sharedStyles.listWithFab}
        loadError={loadError}
        refresh={refresh}
        loading={loading}
        loadingMessage="Carregando atividades..."
        empty={
          <EmptyState
            icon="list"
            message={"Você ainda não tem\natividades criadas"}
          />
        }
        renderItem={({ item }) => (
          <CardPressable
            accessibilityLabel={`Abrir atividade ${item.title}`}
            onPress={() => onOpenActivity(item)}
          >
            <View style={sharedStyles.cardTop}>
              <Text style={sharedStyles.cardTitle} numberOfLines={1}>
                {item.title}
              </Text>
              <Text style={sharedStyles.cardTotal}>
                {formatCurrency(item.totalCents)}
              </Text>
            </View>
            <View style={styles.cardMeta}>
              <MetaItem icon="calendar" text={formatDateShort(item.date)} />
              <MetaItem
                icon="users"
                text={plural(item.participants.length, "pessoa", "pessoas")}
              />
              <MetaItem
                icon="money"
                text={plural(item.expensesCount, "despesa", "despesas")}
              />
            </View>
          </CardPressable>
        )}
      />
      <Fab
        label="Criar"
        accessibilityLabel="Criar atividade"
        onPress={() => setCreating(true)}
      />

      <ActivityFormSheet
        visible={creating}
        activity={null}
        onClose={() => setCreating(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  cardMeta: {
    flexDirection: "row",
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: theme.colors.gray600,
    paddingTop: 17,
  },
});
