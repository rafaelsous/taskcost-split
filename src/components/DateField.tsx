import { Keyboard, Pressable, StyleSheet, Text } from "react-native";
import { Calendar, LocaleConfig } from "react-native-calendars";

import { BottomSheet } from "@/components/BottomSheet";
import { Icon } from "@/components/Icon";
import { theme } from "@/theme";
import { formatDateShort } from "@/utils/format";

LocaleConfig.locales["pt-br"] = {
  monthNames: [
    "Janeiro",
    "Fevereiro",
    "Março",
    "Abril",
    "Maio",
    "Junho",
    "Julho",
    "Agosto",
    "Setembro",
    "Outubro",
    "Novembro",
    "Dezembro",
  ],
  monthNamesShort: [
    "Jan",
    "Fev",
    "Mar",
    "Abr",
    "Mai",
    "Jun",
    "Jul",
    "Ago",
    "Set",
    "Out",
    "Nov",
    "Dez",
  ],
  dayNames: [
    "Domingo",
    "Segunda-feira",
    "Terça-feira",
    "Quarta-feira",
    "Quinta-feira",
    "Sexta-feira",
    "Sábado",
  ],
  dayNamesShort: ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"],
  today: "Hoje",
};
LocaleConfig.defaultLocale = "pt-br";

type FieldProps = {
  /** Data selecionada em ISO (AAAA-MM-DD). */
  value: string;
  onPress: () => void;
};

type SheetProps = {
  visible: boolean;
  /** Data selecionada em ISO (AAAA-MM-DD). */
  value: string;
  onChange: (isoDate: string) => void;
  onClose: () => void;
};

/**
 * Campo de data: mostra DD/MM/AA como o input do layout. Ao tocar, fecha
 * o teclado (se o titulo estava em foco) e avisa quem chamou para abrir
 * a folha do calendario.
 *
 * A folha NAO renderiza aqui dentro: o campo vive dentro do card de
 * nova/editar atividade, e o overlay absoluto da folha ficaria confinado
 * a area do formulario (o pai), cortando o calendario. Quem usa o campo
 * renderiza a DatePickerSheet como irma do card, na raiz da tela -- o
 * mesmo padrao do ConfirmDialog.
 */
export function DateField({ value, onPress }: Readonly<FieldProps>) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Data: ${formatDateShort(value)}. Toque para escolher no calendário.`}
      onPress={() => {
        Keyboard.dismiss();
        onPress();
      }}
      style={({ pressed }) => [styles.field, pressed && styles.pressed]}
    >
      <Icon name="calendar" size={20} color={theme.colors.gray200} />
      <Text style={styles.fieldText}>{formatDateShort(value)}</Text>
    </Pressable>
  );
}

/**
 * Folha com o calendario (react-native-calendars, JS puro -- roda no
 * Expo Go), no tema dark/verde do app e com meses/dias em portugues.
 * Tocar num dia seleciona e fecha.
 */
export function DatePickerSheet({
  visible,
  value,
  onChange,
  onClose,
}: Readonly<SheetProps>) {
  return (
    <BottomSheet visible={visible} title="Escolher data" onClose={onClose}>
      <Calendar
        current={value}
        markedDates={{
          [value]: {
            selected: true,
            selectedColor: theme.colors.greenBase,
            selectedTextColor: theme.colors.gray800,
          },
        }}
        onDayPress={(day) => {
          onChange(day.dateString);
          onClose();
        }}
        theme={{
          backgroundColor: theme.colors.gray700,
          calendarBackground: theme.colors.gray700,
          monthTextColor: theme.colors.gray100,
          textMonthFontFamily: theme.fonts.textSemiBold,
          textMonthFontSize: 16,
          dayTextColor: theme.colors.gray200,
          textDayFontFamily: theme.fonts.text,
          textDayFontSize: 14,
          textSectionTitleColor: theme.colors.gray300,
          textDayHeaderFontFamily: theme.fonts.textMedium,
          textDayHeaderFontSize: 12,
          todayTextColor: theme.colors.greenLight,
          arrowColor: theme.colors.greenLight,
          selectedDayBackgroundColor: theme.colors.greenBase,
          selectedDayTextColor: theme.colors.gray800,
          textDisabledColor: theme.colors.gray500,
        }}
        style={styles.calendar}
      />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  // Mesmo visual do Input do layout: gray-800, borda gray-600, raio 8.
  field: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 48,
    backgroundColor: theme.colors.gray800,
    borderWidth: 1,
    borderColor: theme.colors.gray600,
    borderRadius: theme.radius.sm,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  fieldText: {
    fontFamily: theme.fonts.text,
    fontSize: 16,
    lineHeight: 24,
    color: theme.colors.gray200,
  },
  pressed: { opacity: 0.75 },
  calendar: { borderRadius: theme.radius.card, overflow: "hidden" },
});
