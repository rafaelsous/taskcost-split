import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  BackHandler,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Icon } from "@/components/Icon";
import { useKeyboardOffset } from "@/hooks/useKeyboardOffset";
import { theme } from "@/theme";

type Props = {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  /**
   * "sheet": folha inferior do layout (nova/detalhe de despesa) -- gray-700,
   * cantos superiores raio 20, padding 24/32, gap 32.
   * "dialog": card centralizado do layout (nova/editar atividade) --
   * gray-700, raio 10, padding 24, gap 24, largura 358.
   */
  variant?: "sheet" | "dialog";
  /** Titulo grande do detalhe da despesa (20px) com subtitulo verde. */
  subtitle?: string;
};

type SheetVisibility = {
  /** True enquanto alguma folha esta aberta (a barra de abas some). */
  sheetOpen: boolean;
  register: () => () => void;
};

const SheetVisibilityContext = createContext<SheetVisibility>({
  sheetOpen: false,
  register: () => () => {},
});

/**
 * Como a folha renderiza na tela (nao num Modal), a barra de abas
 * ficaria visivel e tocavel abaixo dela, e a area da tela e menor que
 * a janela. Este provider avisa as rotas para esconder a barra de abas
 * enquanto uma folha esta aberta, igual ao comportamento do Modal.
 */
export function SheetVisibilityProvider({
  children,
}: Readonly<{ children: ReactNode }>) {
  const [openCount, setOpenCount] = useState(0);
  const register = useCallback(() => {
    setOpenCount((count) => count + 1);
    return () => setOpenCount((count) => Math.max(0, count - 1));
  }, []);
  const value = useMemo(
    () => ({ sheetOpen: openCount > 0, register }),
    [openCount, register],
  );
  return (
    <SheetVisibilityContext.Provider value={value}>
      {children}
    </SheetVisibilityContext.Provider>
  );
}

export function useSheetOpen(): boolean {
  return useContext(SheetVisibilityContext).sheetOpen;
}

/**
 * Folha propria (sem biblioteca) sobre overlay rgba(0,0,0,0.6), como no
 * layout. Renderiza NA TELA (overlay absoluto), nao num Modal do sistema:
 * medido no aparelho (janela=894, offset=270, folha=566), dentro do Modal
 * o Android deslocava a janela ao focar e o formulario ficava cortado
 * numa faixa no topo com bloco escuro acima do teclado, mesmo com a
 * folha na altura certa. Na tela, o modo resize encolhe a janela ate o
 * topo do teclado e a folha ancorada embaixo acompanha, como nas telas.
 */
export function BottomSheet({
  visible,
  title,
  onClose,
  children,
  variant = "sheet",
  subtitle,
}: Readonly<Props>) {
  const keyboardOffset = useKeyboardOffset();
  const { height: windowHeight, width: windowWidth } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { register } = useContext(SheetVisibilityContext);
  const [backdropHeight, setBackdropHeight] = useState(0);
  const isDialog = variant === "dialog";
  // No Android o resize ja encolhe a janela ate o topo do teclado;
  // o empurrao manual fica so para o iOS.
  const manualOffset = Platform.OS === "ios" ? keyboardOffset : 0;
  // A folha nunca passa da area real do overlay (a tela, sem a barra
  // de abas): sem esse teto, a altura calculada da janela estourava a
  // area da tela e cortava o topo da folha com o teclado aberto.
  const windowMaxHeight = windowHeight - manualOffset - insets.top - 16;
  const maxHeight = Math.max(
    260,
    backdropHeight > 0
      ? Math.min(windowMaxHeight, backdropHeight - 16)
      : windowMaxHeight,
  );

  useEffect(() => {
    if (!visible) return;
    return register();
  }, [visible, register]);

  useEffect(() => {
    if (!visible) return;
    const subscription = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        onClose();
        return true;
      },
    );
    return () => subscription.remove();
  }, [visible, onClose]);

  if (!visible) return null;

  const card = (
    <View
      style={[
        isDialog ? styles.dialog : styles.sheet,
        isDialog
          ? { maxHeight, width: Math.min(358, windowWidth - 32) }
          : {
              maxHeight,
              paddingBottom: 32 + insets.bottom,
            },
      ]}
    >
      <View style={styles.header}>
        <View style={styles.titleBlock}>
          <Text style={subtitle ? styles.titleLarge : styles.title}>
            {title}
          </Text>
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Fechar"
          hitSlop={16}
          onPress={onClose}
          style={({ pressed }) => pressed && styles.pressed}
        >
          <Icon name="x" size={16} color={theme.colors.gray300} />
        </Pressable>
      </View>
      <ScrollView
        style={styles.scrollAuto}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={isDialog ? styles.dialogContent : styles.content}
      >
        {children}
      </ScrollView>
    </View>
  );

  return (
    <View
      onLayout={(event) => {
        const height = event.nativeEvent.layout.height;
        setBackdropHeight((current) =>
          Math.abs(current - height) > 1 ? height : current,
        );
      }}
      style={[
        styles.backdrop,
        isDialog && styles.backdropCentered,
        { paddingBottom: manualOffset },
      ]}
    >
      <Pressable
        accessibilityLabel="Fechar"
        onPress={onClose}
        style={styles.backdropTouch}
      />
      {card}
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 10,
    elevation: 10,
    backgroundColor: theme.colors.overlay,
  },
  backdropCentered: { alignItems: "center", justifyContent: "center" },
  backdropTouch: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  sheet: {
    marginTop: "auto",
    backgroundColor: theme.colors.gray700,
    borderTopLeftRadius: theme.radius.section,
    borderTopRightRadius: theme.radius.section,
    paddingHorizontal: 24,
    paddingTop: 32,
  },
  dialog: {
    backgroundColor: theme.colors.gray700,
    borderRadius: theme.radius.card,
    padding: 24,
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 16,
  },
  titleBlock: { flex: 1, gap: 4 },
  title: {
    fontFamily: theme.fonts.textSemiBold,
    fontSize: 16,
    lineHeight: 24,
    color: theme.colors.gray100,
  },
  titleLarge: {
    fontFamily: theme.fonts.textSemiBold,
    fontSize: 20,
    lineHeight: 30,
    color: theme.colors.gray100,
  },
  subtitle: {
    fontFamily: theme.fonts.textSemiBold,
    fontSize: 16,
    lineHeight: 24,
    color: theme.colors.greenLight,
  },
  scrollAuto: { flexShrink: 1 },
  content: { gap: 32, paddingTop: 32, paddingBottom: 8 },
  dialogContent: { gap: 24, paddingTop: 24 },
  pressed: { opacity: 0.6 },
});
