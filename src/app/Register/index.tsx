import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { AuthLayout } from "@/components/AuthLayout";
import { Button, ErrorText, Input } from "@/components/ui";
import { useApp } from "@/context/app.context";

type Props = { onLogin: () => void };

export function Register({ onLogin }: Readonly<Props>) {
  const { register } = useApp();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleRegister() {
    if (submitting) return;
    if (!name.trim()) {
      setError("Informe seu nome.");
      return;
    }
    const emailParts = email.trim().split("@");
    if (
      emailParts.length !== 2 ||
      !emailParts[0] ||
      !emailParts[1].includes(".")
    ) {
      setError("Informe um e-mail válido.");
      return;
    }
    if (password.length < 8) {
      setError("A senha precisa ter pelo menos 8 caracteres.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      setError(await register(name, email, password));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout
      title="Crie sua conta"
      footerText="Já tem cadastro?"
      footerButtonTitle="Entrar na conta"
      onFooterPress={onLogin}
    >
      <View style={styles.form}>
        <Input
          icon="userCircle"
          placeholder="Nome"
          value={name}
          onChangeText={setName}
          autoCapitalize="words"
          textContentType="name"
          returnKeyType="next"
        />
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
          textContentType="newPassword"
          returnKeyType="done"
          onSubmitEditing={() => void handleRegister()}
        />
        <ErrorText message={error} />
      </View>
      <View style={styles.action}>
        <Button
          title="Cadastrar"
          loading={submitting}
          onPress={() => void handleRegister()}
        />
      </View>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  form: { alignSelf: "stretch", gap: 12 },
  action: { alignSelf: "stretch" },
});
