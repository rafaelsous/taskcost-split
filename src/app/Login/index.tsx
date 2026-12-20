import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { AuthLayout } from "@/components/AuthLayout";
import { Button, ErrorText, Input } from "@/components/ui";
import { useApp } from "@/context/app.context";

type Props = { onCreateAccount: () => void };

export function Login({ onCreateAccount }: Readonly<Props>) {
  const { login } = useApp();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleLogin() {
    if (submitting) return;
    if (!email.trim() || !password) {
      setError("Informe e-mail e senha para entrar.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      setError(await login(email, password));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout
      title="Entre no app"
      footerText="Ainda não tem cadastro?"
      footerButtonTitle="Criar conta"
      onFooterPress={onCreateAccount}
    >
      <View style={styles.form}>
        <Input
          icon="mail"
          placeholder="E-mail"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          textContentType="emailAddress"
          returnKeyType="next"
        />
        <Input
          icon="asterisk"
          placeholder="Senha"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          textContentType="password"
          returnKeyType="done"
          onSubmitEditing={() => void handleLogin()}
        />
        <ErrorText message={error} />
      </View>
      <View style={styles.action}>
        <Button
          title="Entrar"
          loading={submitting}
          onPress={() => void handleLogin()}
        />
      </View>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  form: { alignSelf: "stretch", gap: 12 },
  action: { alignSelf: "stretch" },
});
