const { AndroidConfig, withAndroidManifest } = require("@expo/config-plugins");

/**
 * A API local (docker compose) roda em HTTP, sem TLS, e o Android
 * bloqueia trafego HTTP (cleartext) em APK release por padrao -- o app
 * nao conectava no emulador mesmo com o endereco certo (10.0.2.2).
 * A chave android.usesCleartextTraffic do app.json nao e aplicada pelo
 * Expo SDK 58 (conferido no manifest gerado), entao o atributo entra
 * por este plugin. Concessao para desenvolvimento local: em producao,
 * servir a API em HTTPS e remover este plugin.
 */
function withCleartextTraffic(config) {
  return withAndroidManifest(config, (config) => {
    const application = AndroidConfig.Manifest.getMainApplicationOrThrow(
      config.modResults,
    );
    application.$["android:usesCleartextTraffic"] = "true";
    return config;
  });
}

module.exports = withCleartextTraffic;
