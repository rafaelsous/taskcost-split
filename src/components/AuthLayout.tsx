import type { ReactNode } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui";
import { theme } from "@/theme";

type Props = {
  title: string;
  children: ReactNode;
  footerText: string;
  footerButtonTitle: string;
  onFooterPress: () => void;
};

/**
 * Login/cadastro como no layout: duas secoes de cores diferentes.
 * Superior gray-800 (362px no desenho) com a logo centralizada; inferior
 * gray-700 ancorada embaixo, cantos superiores com raio 20, padding
 * 32/40 e gap 32, com titulo, formulario, acao e rodape separado por
 * borda superior. Com o teclado aberto (resize) a tela rola e o
 * formulario continua visivel, sem vao.
 */
export function AuthLayout({
  title,
  children,
  footerText,
  footerButtonTitle,
  onFooterPress,
}: Readonly<Props>) {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <View style={[styles.topSection, { paddingTop: insets.top }]}>
        <Logo />
      </View>
      <View
        style={[
          styles.bottomSection,
          { paddingBottom: 40 + insets.bottom },
        ]}
      >
        <Text style={styles.title}>{title}</Text>
        {children}
        <View style={styles.footer}>
          <Text style={styles.footerText}>{footerText}</Text>
          <View style={styles.footerButton}>
            <Button
              title={footerButtonTitle}
              variant="secondary"
              onPress={onFooterPress}
            />
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.colors.gray800 },
  content: { flexGrow: 1 },
  topSection: {
    flex: 1,
    minHeight: 362,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.colors.gray800,
  },
  bottomSection: {
    backgroundColor: theme.colors.gray700,
    borderTopLeftRadius: theme.radius.section,
    borderTopRightRadius: theme.radius.section,
    paddingHorizontal: 32,
    paddingTop: 40,
    gap: 32,
    alignItems: "center",
  },
  title: {
    fontFamily: theme.fonts.textSemiBold,
    fontSize: 20,
    lineHeight: 30,
    color: theme.colors.gray100,
    textAlign: "center",
  },
  footer: {
    alignSelf: "stretch",
    borderTopWidth: 1,
    borderTopColor: theme.colors.gray600,
    paddingTop: 32,
    gap: 16,
    alignItems: "center",
  },
  footerText: {
    fontFamily: theme.fonts.text,
    fontSize: 14,
    lineHeight: 21,
    color: theme.colors.gray200,
    textAlign: "center",
  },
  footerButton: { alignSelf: "stretch" },
});
