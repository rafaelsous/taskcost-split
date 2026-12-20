import { useCallback, useState } from "react";

import { useFocusEffect } from "@react-navigation/native";

/**
 * Recarrega do servidor toda vez que a tela ganha foco (abrir a aba ou
 * voltar para ela). A falha nao e tratada aqui: quem mostra o erro e a
 * tela, pelo estado de carga do contexto.
 */
export function useFocusRefresh(refresh: () => Promise<unknown>): void {
  useFocusEffect(
    useCallback(() => {
      refresh().catch(() => undefined);
    }, [refresh]),
  );
}

/** Estado do pull-to-refresh: gira enquanto a recarga nao termina. */
export function usePullRefresh(refresh: () => Promise<unknown>): {
  refreshing: boolean;
  onRefresh: () => void;
} {
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = useCallback(() => {
    setRefreshing(true);
    refresh()
      .catch(() => undefined)
      .finally(() => setRefreshing(false));
  }, [refresh]);
  return { refreshing, onRefresh };
}
