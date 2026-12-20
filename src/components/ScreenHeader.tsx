import { Pressable, StyleSheet, Text, View } from "react-native";

import { Icon } from "@/components/Icon";
import { LogoCompact } from "@/components/Logo";
import { useApp } from "@/context/app.context";
import { theme } from "@/theme";

type Props = { title: string; subtitle: string };

export function ScreenHeader({ title, subtitle }: Readonly<Props>) {
  const { logout } = useApp();
  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <LogoCompact />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Sair da conta"
          hitSlop={14}
          onPress={logout}
          style={({ pressed }) => pressed && styles.pressed}
        >
          <Icon name="logout" size={20} color={theme.colors.textMuted} />
        </Pressable>
      </View>
      <View style={styles.titleBlock}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Cabecalho do layout: padding horizontal 24, logo, titulo e subtitulo
  // com gap 16 entre os blocos e gap 4 entre titulo e subtitulo.
  container: { paddingHorizontal: 24, gap: 16 },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  titleBlock: { gap: 4 },
  title: {
    fontFamily: theme.fonts.textSemiBold,
    fontSize: 20,
    lineHeight: 30,
    color: theme.colors.gray100,
  },
  subtitle: {
    fontFamily: theme.fonts.text,
    fontSize: 16,
    lineHeight: 24,
    color: theme.colors.gray300,
  },
  pressed: { opacity: 0.6 },
});
