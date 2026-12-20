import type { ReactElement, ReactNode } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
  type ListRenderItem,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from "react-native";

import { Icon, type IconName } from "@/components/Icon";
import { usePullRefresh } from "@/hooks/useRefresh";
import { theme } from "@/theme";
import type { ExpenseStatus } from "@/@types";
import { initials } from "@/utils/format";

type ButtonProps = {
  title: string;
  onPress: () => void;
  variant?: "primary" | "secondary" | "danger";
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
  flex?: boolean;
};

/**
 * Botao do layout: pilula, padding 16/12, gap 8, rotulo Inter SemiBold 16.
 * Primario verde-base com borda verde-claro e texto gray-800; secundario
 * gray-600 com borda gray-500 e texto gray-200.
 */
export function Button({
  title,
  onPress,
  variant = "primary",
  icon,
  loading = false,
  disabled = false,
  flex = false,
}: Readonly<ButtonProps>) {
  const isPrimary = variant === "primary";
  let labelColor: string = theme.colors.gray200;
  if (isPrimary) labelColor = theme.colors.gray800;
  else if (variant === "danger") labelColor = theme.colors.dangerLight;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={onPress}
      disabled={loading || disabled}
      style={({ pressed }) => [
        styles.button,
        isPrimary && styles.buttonPrimary,
        variant === "secondary" && styles.buttonSecondary,
        variant === "danger" && styles.buttonDanger,
        flex && styles.flex,
        (loading || disabled) && styles.disabled,
        pressed && styles.pressed,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={labelColor} />
      ) : (
        <>
          {icon ? <Icon name={icon} size={24} color={labelColor} /> : null}
          <Text style={[styles.buttonLabel, { color: labelColor }]}>
            {title}
          </Text>
        </>
      )}
    </Pressable>
  );
}

/** Botao circular so com icone (excluir/editar): 48px, gray-600/gray-500. */
export function IconCircleButton({
  icon,
  iconColor,
  label,
  onPress,
}: Readonly<{
  icon: IconName;
  iconColor: string;
  label: string;
  onPress: () => void;
}>) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.iconCircle, pressed && styles.pressed]}
    >
      <Icon name={icon} size={24} color={iconColor} />
    </Pressable>
  );
}

type InputProps = TextInputProps & { icon?: IconName; prefix?: string };

/**
 * Input do layout: fundo gray-800, borda gray-600, raio 8, padding 16/12,
 * icone de 20px em gray-200, texto Inter 16 gray-200. O placeholder usa
 * textMuted (gray-300) em vez do gray-400 do layout por contraste.
 */
export function Input({ icon, prefix, style, ...rest }: Readonly<InputProps>) {
  return (
    <View style={styles.inputBox}>
      {icon ? <Icon name={icon} size={20} color={theme.colors.gray200} /> : null}
      {prefix ? <Text style={styles.inputPrefix}>{prefix}</Text> : null}
      <TextInput
        placeholderTextColor={theme.colors.textMuted}
        style={[styles.input, style]}
        {...rest}
      />
    </View>
  );
}

/** Avatar do layout: circulo gray-600, iniciais Sora SemiBold gray-200. */
export function Avatar({
  name,
  size = 42,
  borderColor,
}: Readonly<{ name: string; size?: number; borderColor?: string }>) {
  return (
    <View
      style={[
        styles.avatar,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          borderWidth: borderColor ? 1 : 0,
          borderColor,
        },
      ]}
    >
      <Text style={[styles.avatarText, { fontSize: size / 3 }]}>
        {initials(name)}
      </Text>
    </View>
  );
}

const statusConfig: Record<
  ExpenseStatus,
  { label: string; color: string; background: string }
> = {
  paid: {
    label: "Pago",
    color: theme.colors.successLight,
    background: theme.colors.successLow,
  },
  pending: {
    label: "Pendente",
    color: theme.colors.dangerLight,
    background: theme.colors.dangerLow,
  },
  partial: {
    label: "Parcial",
    color: theme.colors.alertLight,
    background: theme.colors.alertLow,
  },
};

/** Badge do layout: raio 8, padding 8/4, Inter Regular 12. */
export function StatusBadge({ status }: Readonly<{ status: ExpenseStatus }>) {
  const config = statusConfig[status];
  return (
    <View style={[styles.badge, { backgroundColor: config.background }]}>
      <Text style={[styles.badgeText, { color: config.color }]}>
        {config.label}
      </Text>
    </View>
  );
}

/**
 * Switch Pendente/Pago do layout (StatusSelect do Figma): trilho gray-800
 * com borda gray-600, raio 8 e padding 4; opcao ativa em badge raio 6
 * (danger-low/danger-light ou success-low/success-light), inativa em
 * gray-300. Tocar alterna o status do participante.
 */
export function StatusSwitch({
  paid,
  participantName,
  onToggle,
  disabled = false,
}: Readonly<{
  paid: boolean;
  participantName: string;
  onToggle: () => void;
  disabled?: boolean;
}>) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: paid }}
      accessibilityLabel={`${participantName}: ${paid ? "pago" : "pendente"}. Toque para marcar como ${paid ? "pendente" : "pago"}.`}
      hitSlop={8}
      disabled={disabled}
      onPress={onToggle}
      style={({ pressed }) => [
        styles.statusSwitch,
        disabled && styles.disabled,
        pressed && styles.pressed,
      ]}
    >
      <View
        style={[
          styles.statusOption,
          !paid && styles.statusOptionPending,
        ]}
      >
        <Text
          style={[
            styles.badgeText,
            { color: paid ? theme.colors.gray300 : theme.colors.dangerLight },
          ]}
        >
          Pendente
        </Text>
      </View>
      <View style={[styles.statusOption, paid && styles.statusOptionPaid]}>
        <Text
          style={[
            styles.badgeText,
            { color: paid ? theme.colors.successLight : theme.colors.gray300 },
          ]}
        >
          Pago
        </Text>
      </View>
    </Pressable>
  );
}

/** Estado vazio do layout: icone 24, texto 14 centralizado em 200px, gap 16. */
export function EmptyState({
  icon,
  message,
  children,
}: Readonly<{ icon: IconName; message: string; children?: ReactNode }>) {
  return (
    <View style={styles.empty}>
      <Icon name={icon} size={24} color={theme.colors.textMuted} />
      <Text style={styles.emptyText}>{message}</Text>
      {children}
    </View>
  );
}

export function ErrorText({ message }: Readonly<{ message: string | null }>) {
  if (!message) return null;
  return <Text style={styles.error}>{message}</Text>;
}

/** Carregando do servidor, no lugar do estado vazio. */
export function LoadingState({ message }: Readonly<{ message: string }>) {
  return (
    <View style={styles.empty}>
      <ActivityIndicator color={theme.colors.greenLight} size="large" />
      <Text style={styles.emptyText}>{message}</Text>
    </View>
  );
}

/**
 * Erro de carga da API com o motivo tecnico e botao de tentar de novo,
 * nas cores de feedback do layout (danger-low/danger-light).
 */
export function ErrorBanner({
  message,
  onRetry,
}: Readonly<{ message: string; onRetry: () => void }>) {
  return (
    <View style={styles.errorBanner}>
      <Text style={styles.errorBannerText}>{message}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Tentar de novo"
        hitSlop={8}
        onPress={onRetry}
        style={({ pressed }) => [styles.retryButton, pressed && styles.pressed]}
      >
        <Text style={styles.retryLabel}>Tentar de novo</Text>
      </Pressable>
    </View>
  );
}

/**
 * Botao flutuante do layout: verde com borda verde-claro, icone + de 24,
 * rotulo Inter SemiBold 16, padding 16/12, ancorado embaixo a direita.
 */
export function Fab({
  label,
  accessibilityLabel,
  onPress,
}: Readonly<{ label: string; accessibilityLabel: string; onPress: () => void }>) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [styles.fab, pressed && styles.pressed]}
    >
      <Icon name="plus" size={24} color={theme.colors.gray800} />
      <Text style={styles.fabLabel}>{label}</Text>
    </Pressable>
  );
}

/** Pull-to-refresh nas cores do layout (verde-claro/verde-base). */
export function AppRefreshControl({
  refreshing,
  onRefresh,
}: Readonly<{ refreshing: boolean; onRefresh: () => void }>) {
  return (
    <RefreshControl
      refreshing={refreshing}
      onRefresh={onRefresh}
      tintColor={theme.colors.greenLight}
      colors={[theme.colors.greenBase]}
    />
  );
}

type RefreshableListProps<T> = {
  data: readonly T[];
  keyExtractor: (item: T) => string;
  renderItem: ListRenderItem<T>;
  extraData?: unknown;
  contentContainerStyle?: StyleProp<ViewStyle>;
  loadError: string | null;
  /** Recarga do pull-to-refresh; o "Tentar de novo" usa a mesma, salvo onRetry. */
  refresh: () => Promise<unknown>;
  onRetry?: () => void;
  loading: boolean;
  loadingMessage: string;
  empty: ReactElement;
};

/**
 * Lista das telas principais: banner de erro com "Tentar de novo",
 * pull-to-refresh e estado vazio (carregando ou vazio de verdade).
 */
export function RefreshableList<T>(props: Readonly<RefreshableListProps<T>>) {
  const { loadError, loading, loadingMessage, empty } = props;
  const { refreshing, onRefresh } = usePullRefresh(props.refresh);
  const onRetry =
    props.onRetry ?? (() => void props.refresh().catch(() => undefined));
  return (
    <>
      {loadError ? <ErrorBanner message={loadError} onRetry={onRetry} /> : null}
      <FlatList
        data={props.data}
        extraData={props.extraData}
        keyExtractor={props.keyExtractor}
        contentContainerStyle={props.contentContainerStyle}
        refreshControl={
          <AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          loading ? <LoadingState message={loadingMessage} /> : empty
        }
        renderItem={props.renderItem}
      />
    </>
  );
}

/** Card tocavel do layout (gray-700, raio 10, padding 17). */
export function CardPressable({
  accessibilityLabel,
  onPress,
  children,
}: Readonly<{
  accessibilityLabel: string;
  onPress: () => void;
  children: ReactNode;
}>) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [
        sharedStyles.card,
        pressed && sharedStyles.pressed,
      ]}
    >
      {children}
    </Pressable>
  );
}

/**
 * Estilos compartilhados das telas de lista (valores do layout):
 * tela gray-800, lista com padding 24, card gray-700/borda gray-600/
 * raio 10/padding 17 e textos de card/metadados.
 */
export const sharedStyles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.colors.gray800 },
  screenWithGap: { flex: 1, backgroundColor: theme.colors.gray800, gap: 16 },
  list: { flexGrow: 1, paddingHorizontal: 24, paddingBottom: 24, gap: 8 },
  // Lista com FAB por cima: respiro embaixo para o ultimo card nao
  // ficar escondido atras do botao flutuante.
  listWithFab: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingBottom: 96,
    gap: 8,
  },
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
  metaItem: { flexDirection: "row", alignItems: "center", gap: 8 },
  metaText: {
    fontFamily: theme.fonts.text,
    fontSize: 14,
    lineHeight: 21,
    color: theme.colors.textMuted,
  },
  pressed: { opacity: 0.75 },
});

const styles = StyleSheet.create({
  flex: { flex: 1 },
  disabled: { opacity: 0.55 },
  pressed: { opacity: 0.75 },
  button: {
    minHeight: 48,
    borderRadius: theme.radius.pill,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  buttonPrimary: {
    backgroundColor: theme.colors.greenBase,
    borderColor: theme.colors.greenLight,
  },
  buttonSecondary: {
    backgroundColor: theme.colors.gray600,
    borderColor: theme.colors.gray500,
  },
  buttonDanger: {
    backgroundColor: theme.colors.dangerLow,
    borderColor: theme.colors.dangerLight,
  },
  buttonLabel: {
    fontFamily: theme.fonts.textSemiBold,
    fontSize: 16,
    lineHeight: 24,
    paddingHorizontal: 4,
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.gray600,
    borderWidth: 1,
    borderColor: theme.colors.gray500,
    alignItems: "center",
    justifyContent: "center",
  },
  inputBox: {
    minHeight: 48,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.gray800,
    borderWidth: 1,
    borderColor: theme.colors.gray600,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  inputPrefix: {
    fontFamily: theme.fonts.text,
    fontSize: 16,
    lineHeight: 24,
    color: theme.colors.gray200,
  },
  input: {
    flex: 1,
    fontFamily: theme.fonts.text,
    fontSize: 16,
    lineHeight: 24,
    color: theme.colors.gray200,
    padding: 0,
  },
  avatar: {
    backgroundColor: theme.colors.gray600,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    fontFamily: theme.fonts.headingSemiBold,
    color: theme.colors.gray200,
  },
  badge: {
    borderRadius: theme.radius.sm,
    paddingHorizontal: 8,
    paddingVertical: 4,
    alignSelf: "flex-start",
  },
  badgeText: {
    fontFamily: theme.fonts.text,
    fontSize: 12,
    lineHeight: 18,
  },
  statusSwitch: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.colors.gray800,
    borderWidth: 1,
    borderColor: theme.colors.gray600,
    borderRadius: theme.radius.sm,
    padding: 4,
  },
  statusOption: {
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  statusOptionPending: {
    backgroundColor: theme.colors.dangerLow,
    borderWidth: 1,
    borderColor: theme.colors.gray600,
  },
  statusOptionPaid: {
    backgroundColor: theme.colors.successLow,
    borderWidth: 1,
    borderColor: theme.colors.gray600,
  },
  empty: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
    paddingHorizontal: 24,
  },
  emptyText: {
    fontFamily: theme.fonts.text,
    fontSize: 14,
    lineHeight: 21,
    color: theme.colors.textMuted,
    textAlign: "center",
    width: 200,
  },
  error: {
    fontFamily: theme.fonts.text,
    fontSize: 14,
    lineHeight: 21,
    color: theme.colors.dangerLight,
  },
  errorBanner: {
    marginHorizontal: 24,
    backgroundColor: theme.colors.dangerLow,
    borderWidth: 1,
    borderColor: theme.colors.dangerLight,
    borderRadius: theme.radius.card,
    padding: 16,
    gap: 12,
  },
  errorBannerText: {
    fontFamily: theme.fonts.text,
    fontSize: 14,
    lineHeight: 21,
    color: theme.colors.dangerLight,
  },
  retryButton: {
    alignSelf: "flex-start",
    minHeight: 48,
    justifyContent: "center",
    borderRadius: theme.radius.pill,
    borderWidth: 1,
    borderColor: theme.colors.dangerLight,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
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
  retryLabel: {
    fontFamily: theme.fonts.textSemiBold,
    fontSize: 14,
    lineHeight: 21,
    color: theme.colors.dangerLight,
  },
});
