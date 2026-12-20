import { Modal, Pressable, StyleSheet, Text, View } from "react-native";

import { Button, ErrorText } from "@/components/ui";
import { theme } from "@/theme";

type Props = {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  onCancel: () => void;
  onConfirm: () => void;
  /** Exclusao em andamento: trava os botoes e mostra o spinner. */
  loading?: boolean;
  /** Erro da exclusao; o dialogo fica aberto com o motivo. */
  error?: string | null;
};

export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel,
  onCancel,
  onConfirm,
  loading = false,
  error = null,
}: Readonly<Props>) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
    >
      <View style={styles.backdrop}>
        <Pressable style={styles.backdropTouch} onPress={onCancel} />
        <View style={styles.card}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.message}>{message}</Text>
          <ErrorText message={error} />
          <View style={styles.actions}>
            <Button
              title="Cancelar"
              variant="secondary"
              flex
              disabled={loading}
              onPress={onCancel}
            />
            <Button
              title={confirmLabel}
              variant="danger"
              flex
              loading={loading}
              onPress={onConfirm}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: theme.colors.overlay,
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
  },
  backdropTouch: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0 },
  card: {
    width: "100%",
    maxWidth: 358,
    backgroundColor: theme.colors.gray700,
    borderRadius: theme.radius.card,
    padding: 24,
    gap: 24,
  },
  title: {
    fontFamily: theme.fonts.textSemiBold,
    fontSize: 16,
    lineHeight: 24,
    color: theme.colors.gray100,
  },
  message: {
    fontFamily: theme.fonts.text,
    fontSize: 14,
    lineHeight: 21,
    color: theme.colors.gray300,
  },
  actions: { flexDirection: "row", gap: 12 },
});
