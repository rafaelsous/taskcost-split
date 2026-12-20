import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import type { Expense, Participant } from "@/@types";
import { errorMessage } from "@/api/client";
import { BottomSheet } from "@/components/BottomSheet";
import { Icon } from "@/components/Icon";
import { Avatar, Button, ErrorText, Input } from "@/components/ui";
import { useApp } from "@/context/app.context";
import { theme } from "@/theme";
import {
  formatCurrency,
  maskCurrencyInput,
  normalizeName,
  parseCurrencyInput,
  splitAmount,
} from "@/utils/format";

type Props = {
  visible: boolean;
  activityId: string;
  expense: Expense | null;
  onClose: () => void;
};

/**
 * Participantes sao usuarios cadastrados na API (GET /users): o campo
 * que era "digite um nome" virou busca por nome/e-mail e os chips de
 * sugestao viraram os usuarios encontrados, mantendo o visual do layout.
 */
export function ExpenseFormSheet({
  visible,
  activityId,
  expense,
  onClose,
}: Readonly<Props>) {
  const { user, loadUsers, createExpense, updateExpense } = useApp();
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [selected, setSelected] = useState<Participant[]>([]);
  const [search, setSearch] = useState("");
  const [users, setUsers] = useState<Participant[] | null>(null);
  const [usersError, setUsersError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const fetchUsers = useCallback(async () => {
    setUsersError(null);
    try {
      setUsers(await loadUsers());
    } catch (loadError) {
      setUsersError(errorMessage(loadError));
    }
  }, [loadUsers]);

  useEffect(() => {
    if (!visible) return;
    setTitle(expense?.title ?? "");
    setAmount(expense ? formatCurrency(expense.amountCents) : "");
    // Nova despesa ja comeca com voce entre os participantes (removivel),
    // para o Resumo conseguir calcular as suas contas.
    if (expense) {
      setSelected(
        expense.shares.map((share) => ({
          id: share.participantId,
          name: share.name,
          email: share.email,
        })),
      );
    } else {
      setSelected(
        user ? [{ id: user.id, name: user.name, email: user.email }] : [],
      );
    }
    setSearch("");
    setError(null);
    setSaving(false);
    setUsers(null);
    void fetchUsers();
  }, [visible, expense, fetchUsers, user]);

  const candidates = useMemo(() => {
    if (!users) return [];
    const term = normalizeName(search);
    return users
      .filter(
        (candidate) =>
          !selected.some((item) => item.id === candidate.id) &&
          (term === "" ||
            normalizeName(candidate.name).includes(term) ||
            normalizeName(candidate.email).includes(term)),
      )
      .slice(0, 6);
  }, [users, selected, search]);

  const onlyMeRegistered = users !== null && users.length <= 1 && !expense;

  const amountCents = parseCurrencyInput(amount);
  const perPerson =
    selected.length > 0 ? splitAmount(amountCents, selected.length)[0] : 0;

  function addParticipant(participant: Participant) {
    setSelected((current) => [...current, participant]);
    setSearch("");
    setError(null);
  }

  async function handleSave() {
    if (saving) return;
    if (!title.trim()) {
      setError("Informe o título da despesa.");
      return;
    }
    if (amountCents <= 0) {
      setError("Informe um valor maior que zero.");
      return;
    }
    if (selected.length === 0) {
      setError("Selecione pelo menos um participante para dividir a despesa.");
      return;
    }
    const input = {
      activityId,
      title,
      amountCents,
      participantIds: selected.map((item) => item.id),
      payerId: expense?.payerId ?? user?.id,
    };
    setSaving(true);
    setError(null);
    try {
      if (expense) await updateExpense(expense.id, input);
      else await createExpense(input);
      onClose();
    } catch (saveError) {
      // A folha fica aberta com o motivo, sem perder o que foi digitado.
      setError(errorMessage(saveError));
    } finally {
      setSaving(false);
    }
  }

  return (
    <BottomSheet
      visible={visible}
      title={expense ? "Editar despesa" : "Nova despesa"}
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
        <Input
          prefix="R$"
          placeholder="0,00"
          value={amount.replace(/^R\$\s?/, "")}
          onChangeText={(value) => setAmount(maskCurrencyInput(value))}
          keyboardType="number-pad"
        />
        <Input
          icon="usersGroup"
          placeholder="Buscar participante por nome ou e-mail"
          value={search}
          onChangeText={setSearch}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
        />
      </View>

      {users === null && !usersError ? (
        <View style={styles.usersState}>
          <ActivityIndicator color={theme.colors.greenLight} />
          <Text style={styles.hint}>Carregando usuários cadastrados...</Text>
        </View>
      ) : null}

      {usersError ? (
        <View style={styles.usersState}>
          <ErrorText message={usersError} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Tentar carregar os usuários de novo"
            hitSlop={8}
            onPress={() => void fetchUsers()}
            style={({ pressed }) => [styles.chip, pressed && styles.pressed]}
          >
            <Text style={styles.chipText}>Tentar de novo</Text>
          </Pressable>
        </View>
      ) : null}

      {onlyMeRegistered ? (
        <Text style={styles.hint}>
          Só você tem conta na API por enquanto. Para dividir com outras
          pessoas, elas precisam criar uma conta no app primeiro — aí aparecem
          aqui para selecionar.
        </Text>
      ) : null}

      {candidates.length > 0 ? (
        <View style={styles.suggestions}>
          {candidates.map((candidate) => (
            <Pressable
              key={candidate.id}
              accessibilityRole="button"
              accessibilityLabel={`Adicionar ${candidate.name}`}
              onPress={() => addParticipant(candidate)}
              style={({ pressed }) => [styles.chip, pressed && styles.pressed]}
            >
              <Text style={styles.chipText}>{candidate.name}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}

      {users !== null && search.trim() !== "" && candidates.length === 0 ? (
        <Text style={styles.hint}>
          Nenhum usuário cadastrado encontrado para essa busca. A pessoa precisa
          criar uma conta no app para participar.
        </Text>
      ) : null}

      <View style={styles.list}>
        {selected.map((participant) => (
          <View key={participant.id} style={styles.participantRow}>
            <Avatar name={participant.name} size={32} />
            <View style={styles.participantInfo}>
              <Text style={styles.participantName} numberOfLines={1}>
                {participant.name}
                {participant.id === user?.id ? " (você)" : ""}
              </Text>
              <Text style={styles.participantEmail} numberOfLines={1}>
                {participant.email}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Remover ${participant.name}`}
              hitSlop={16}
              onPress={() =>
                setSelected((current) =>
                  current.filter((item) => item.id !== participant.id),
                )
              }
              style={({ pressed }) => pressed && styles.pressed}
            >
              <Icon name="trash" size={16} color={theme.colors.dangerLight} />
            </Pressable>
          </View>
        ))}
      </View>

      {selected.length > 0 && amountCents > 0 ? (
        <Text style={styles.perPerson}>
          {formatCurrency(perPerson)} por pessoa
        </Text>
      ) : null}
      <ErrorText message={error} />
      <Button
        title="Salvar"
        loading={saving}
        onPress={() => void handleSave()}
      />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  form: { gap: 8 },
  usersState: { gap: 12, alignItems: "flex-start" },
  hint: {
    fontFamily: theme.fonts.text,
    fontSize: 14,
    lineHeight: 21,
    color: theme.colors.textMuted,
  },
  suggestions: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    minHeight: 48,
    justifyContent: "center",
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.gray600,
    borderWidth: 1,
    borderColor: theme.colors.gray500,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  chipText: {
    fontFamily: theme.fonts.textMedium,
    fontSize: 14,
    lineHeight: 21,
    color: theme.colors.gray200,
  },
  // Lista do layout: padding vertical 12, gap 12 entre pessoas.
  list: { paddingVertical: 12, gap: 12 },
  participantRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 48,
  },
  participantInfo: { flex: 1 },
  participantName: {
    fontFamily: theme.fonts.textSemiBold,
    fontSize: 16,
    lineHeight: 24,
    color: theme.colors.gray200,
  },
  participantEmail: {
    fontFamily: theme.fonts.text,
    fontSize: 12,
    lineHeight: 18,
    color: theme.colors.textMuted,
  },
  perPerson: {
    fontFamily: theme.fonts.text,
    fontSize: 14,
    lineHeight: 21,
    color: theme.colors.greenLight,
  },
  pressed: { opacity: 0.7 },
});
