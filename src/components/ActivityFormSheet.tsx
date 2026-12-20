import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";

import type { Activity } from "@/@types";
import { BottomSheet } from "@/components/BottomSheet";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { DateField, DatePickerSheet } from "@/components/DateField";
import { Button, ErrorText, IconCircleButton, Input } from "@/components/ui";
import { errorMessage } from "@/api/client";
import { useApp } from "@/context/app.context";
import { theme } from "@/theme";

type Props = {
  visible: boolean;
  activity: Activity | null;
  onClose: () => void;
  onSaved?: (activity: Activity) => void;
  onDeleted?: () => void;
};

export function ActivityFormSheet({
  visible,
  activity,
  onClose,
  onSaved,
  onDeleted,
}: Readonly<Props>) {
  const { createActivity, updateActivity, deleteActivity } = useApp();
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    setTitle(activity?.title ?? "");
    // Nova atividade ja abre com a data de hoje preenchida.
    const today = new Date();
    const todayIso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    setDate(activity?.date ?? todayIso);
    setError(null);
    setConfirmingDelete(false);
    setCalendarOpen(false);
    setSaving(false);
    setDeleting(false);
    setDeleteError(null);
  }, [visible, activity]);

  async function handleSave() {
    if (saving) return;
    if (!title.trim()) {
      setError("Informe o título da atividade.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      if (activity) {
        await updateActivity(activity.id, title, date);
        onSaved?.({ ...activity, title: title.trim(), date });
      } else {
        const created = await createActivity(title, date);
        onSaved?.(created);
      }
      onClose();
    } catch (saveError) {
      // A folha fica aberta com o motivo, sem perder o que foi digitado.
      setError(errorMessage(saveError));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!activity || deleting) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await deleteActivity(activity.id);
      setConfirmingDelete(false);
      onClose();
      onDeleted?.();
    } catch (error) {
      setDeleteError(errorMessage(error));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <BottomSheet
        visible={visible}
        variant="dialog"
        title={activity ? "Editar atividade" : "Nova atividade"}
        onClose={onClose}
      >
        <View style={styles.form}>
          <Input
            placeholder="Título"
            value={title}
            onChangeText={setTitle}
            autoCapitalize="sentences"
            returnKeyType="next"
          />
          <DateField value={date} onPress={() => setCalendarOpen(true)} />
          <ErrorText message={error} />
        </View>
        {activity ? (
          <View style={styles.actionsRow}>
            <IconCircleButton
              icon="trash"
              iconColor={theme.colors.dangerLight}
              label="Excluir atividade"
              onPress={() => setConfirmingDelete(true)}
            />
            <Button
              title="Salvar"
              loading={saving}
              onPress={() => void handleSave()}
            />
          </View>
        ) : (
          <Button
            title="Salvar"
            loading={saving}
            onPress={() => void handleSave()}
          />
        )}
      </BottomSheet>

      {/* Irma do card, nao filha: dentro do card o overlay absoluto da
          folha ficaria confinado a area do formulario e cortaria o
          calendario. Aqui ela cobre a tela inteira, sobre o card. */}
      <DatePickerSheet
        visible={calendarOpen}
        value={date}
        onChange={setDate}
        onClose={() => setCalendarOpen(false)}
      />

      <ConfirmDialog
        visible={confirmingDelete}
        title="Excluir atividade?"
        message={`"${activity?.title ?? ""}" e todas as despesas dela serão apagadas. Essa ação não pode ser desfeita.`}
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
  form: { gap: 8 },
  actionsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
});
