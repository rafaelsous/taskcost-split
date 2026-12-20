# TaskCost Split

[![CI](https://github.com/rafaelsous/taskcost-split/actions/workflows/ci.yml/badge.svg)](https://github.com/rafaelsous/taskcost-split/actions/workflows/ci.yml)

App de divisão de despesas em grupo: crie atividades (viagem, jantar, cinema...), registre as despesas de cada uma, divida o valor igualmente entre os participantes e acompanhe quem já pagou e quem ainda deve.

Layout dark com verde `#30A65D`/`#71D697`, fontes Inter e Sora, a partir do design no Figma.

## Funcionalidades

- **Conta na API**: cadastro e login reais na Expense Split API (JWT Bearer). Só o token e o usuário ficam salvos no aparelho — a senha nunca é guardada. Ícone de sair no topo das telas principais.
- **Atividades**: lista com valor total, data, número de pessoas e de despesas; criar, editar e excluir (com confirmação) em card centralizado, como no layout. A data abre já com o dia atual e é escolhida num calendário (react-native-calendars, em português e no tema do app), sem digitar manualmente.
- **Despesas**: criar, editar e excluir dentro de uma atividade, com divisão igual entre os participantes calculada pelo servidor. Participantes são **usuários cadastrados na API**: no formulário você busca por nome ou e-mail e seleciona — quem ainda não tem conta precisa criar uma no app para aparecer. Ao criar a despesa, quem selecionou também entra como participante da atividade, e o pagador registrado é você (o layout não tem campo de pagador).
- **Status de pagamento**: no detalhe da despesa, o interruptor Pendente/Pago de cada participante (o switch do layout) alterna o status no servidor (endpoint de toggle) e a tela recarrega do detalhe da atividade; o status da despesa (Pago, Pendente ou Parcial) vem do servidor.
- **Resumo**: suas contas (quanto você já pagou e quanto está pendente, em quantas despesas), total geral de despesas e contadores de atividades, despesas e participantes, vindos das estatísticas do servidor (`GET /users/me/statistics`).
- **Participantes**: pessoas das suas atividades e em quantas atividades cada uma está.
- **Estados de carregamento, erro e vazio** em todas as telas: erro de rede/servidor aparece com a mensagem da API em português (o app envia `Accept-Language: pt-BR`; status HTTP e caminho ficam só no console, não na tela) e botão "Tentar de novo"; puxar para atualizar recarrega do servidor. Formulários travam o botão enquanto salvam e, se der erro, a folha fica aberta com o motivo, sem perder o que foi digitado.

Ao criar uma despesa, você já entra como participante (pode se remover) e como pagador.

## Tecnologias

- React Native 0.88 + Expo SDK 58 + TypeScript (strict)
- React Navigation (abas inferiores + pilha nativa)
- AsyncStorage só para a sessão (token + usuário)
- Cliente HTTP próprio em `src/api/` (sem biblioteca): URL base adaptável com sondagem de candidatos (host do Expo, 10.0.2.2 no emulador, localhost na web), timeout, `Accept-Language: pt-BR` e mensagens de erro amigáveis (a do servidor quando houver, sem expor status/caminho na tela)
- Fontes Inter (Regular/Medium/SemiBold/Bold) e Sora (Regular/SemiBold/Bold) via `@expo-google-fonts`
- Logo e ícones são os vetores reais do Figma, convertidos para `react-native-svg` (`src/components/Icon.tsx` e `Logo.tsx`)

## Como rodar

Pré-requisitos: Node.js 22, o app Expo Go no celular (ou um emulador Android) e a **Expense Split API rodando** (docker compose) na porta 8080 do PC.

```bash
npm install
npx expo start
```

Escaneie o QR code com o Expo Go. Splash e ícone personalizados só aparecem em build nativo, não no Expo Go.

### URL da API: funciona onde você estiver executando

O app descobre o endereço da API sozinho. Se `EXPO_PUBLIC_API_URL` estiver definida no `.env` (veja `.env.example`; o sufixo `/api/v1` é opcional), ela manda e é a única usada. Sem ela, o app sonda os candidatos abaixo na primeira requisição (timeout curto; qualquer resposta da API conta) e guarda o primeiro que responder:

1. **o host de onde o Expo está servindo o app** (o `hostUri` do Metro) na porta 8080 — no Expo Go em aparelho físico é o IP do PC na rede local, a mesma máquina onde o docker compose roda;
2. **`10.0.2.2:8080` no Android** — é o PC visto de dentro do emulador, o caminho do **APK instalado no emulador** (sem Metro não há `hostUri` para derivar);
3. `localhost:8080` (web na mesma máquina da API).

Isso importa porque **`localhost` dentro do aparelho/emulador é ele próprio**, não o seu PC — uma URL fixa em `localhost` nunca alcançaria a API no Android. Para o caminho automático funcionar: API no ar via docker compose na 8080, aparelho e PC na mesma rede Wi-Fi e firewall do Windows liberando a porta 8080 (e a do Metro, no Expo Go).

**APK em aparelho físico** é a exceção: sem Metro e fora do emulador, o app não tem como adivinhar o IP do PC. Defina `EXPO_PUBLIC_API_URL=http://<IP-do-PC-na-LAN>:8080` no `.env` **antes de gerar o APK** — variáveis `EXPO_PUBLIC_` são embutidas no build, mudar depois não altera um APK já gerado — com aparelho e PC na mesma Wi-Fi e o firewall liberando a 8080.

Como a API local roda em HTTP (sem TLS), o plugin local `plugins/with-cleartext-traffic.js` declara `android:usesCleartextTraffic="true"` no manifest (a chave equivalente do `app.json` é ignorada pelo Expo SDK 58): sem isso o Android bloqueia o tráfego HTTP de um APK release mesmo com o endereço certo. É uma concessão para desenvolvimento local; em produção o certo é servir a API em HTTPS e remover esse plugin.

Contas da versão local antiga **não existem no servidor**: crie uma conta nova na tela de cadastro. Os dados locais antigos são apagados na primeira abertura desta versão.

## Scripts

| Script               | O que faz                            |
| -------------------- | ------------------------------------ |
| `npm start`          | Inicia o Metro/Expo                  |
| `npm run android`    | Build e instalação nativa no Android |
| `npm run ios`        | Build e instalação nativa no iOS     |
| `npm run web`        | Roda no navegador                    |
| `npm run typecheck`  | Verifica os tipos (`tsc --noEmit`)   |
| `npm run lint:sonar` | Regras do SonarLint fora da IDE      |

## Estrutura

```
src/
  app/          Telas: Login, Register, Activities, ActivityDetails, Summary, Participants
  components/   BottomSheet, formulários de atividade/despesa, detalhe da despesa, UI
  api/          Cliente HTTP da Expense Split API e mapeadores de resposta
  context/      Estado global (sessão, atividades, despesas, estatísticas)
  hooks/        useKeyboardOffset (folhas acima do teclado)
  routes/       Navegação (abas + pilha) e troca login/app
  storage/      Sessão (token + usuário) no AsyncStorage
  theme/        Cores e fontes do style guide
  utils/        Formatação (moeda, data), divisão de valores e status
plugins/        Plugins locais: CMake 3.31.6 no build Android e cleartext HTTP para a API local
assets/         Ícone, ícone adaptativo, favicon e splash
```

## Fidelidade ao layout e contraste

As telas seguem os valores exatos do Figma (cores, fontes/pesos/tamanhos, paddings, gaps e raios), incluindo o login/cadastro em duas seções — topo gray-800 com a logo e formulário na seção inferior gray-700 com cantos superiores arredondados.

Único desvio deliberado, por contraste: o layout usa gray-400 (`#585860`) em textos e ícones pequenos sobre gray-700/800 (placeholder, textos de estado vazio, metadados dos cards, aba inativa), o que rende só 2,4–2,8:1. Nesses pontos usamos o próximo tom da própria escala, gray-300 (`#92929A`, 5,5–6,4:1), registrado como `textMuted` no tema. Áreas de toque têm no mínimo 48px (com `hitSlop` onde o desenho é menor, como o X de fechar de 16px).

## Persistência e sessão

Atividades, despesas e participantes vivem na API; o aparelho guarda só a sessão (token JWT + usuário) na chave `@taskcost-split:session` do AsyncStorage — a senha nunca é salva. Ao abrir, o app valida o token em `GET /users/me`: se o servidor responder 401, a sessão é encerrada e volta para o login; se for falha de rede (API fora do ar, por exemplo), a sessão é mantida e as telas mostram o erro com "Tentar de novo", para você não perder o login só porque o docker compose estava desligado. Qualquer resposta 401 durante o uso também encerra a sessão. Sair da conta apaga a sessão do aparelho.

Depois de cada criação, edição, exclusão ou alternância de pagamento, o app recarrega os dados do servidor (o detalhe da atividade é a fonte das despesas e dos status), então o que aparece na tela é sempre o estado do backend.

## Teclado

O `softwareKeyboardLayoutMode` fica em `resize` no `app.json`: a janela encolhe até o topo do teclado e os botões ficam encostados nele, sem vão e sem campo coberto. As folhas (nova/editar atividade e despesa, detalhe da despesa) renderizam na própria tela, sobre um overlay, e não num `Modal` do sistema: medido no aparelho, dentro do `Modal` o Android deslocava a janela ao focar num campo e o formulário ficava cortado numa faixa no topo, com um bloco escuro acima do teclado, mesmo com a folha na altura certa. Na tela, a folha acompanha o `resize` como o restante do app; enquanto ela está aberta a barra de abas some (senão ficaria visível e tocável abaixo da folha), e a altura da folha é limitada à área real do overlay. Pelo mesmo motivo, uma folha aberta a partir de outra (o calendário da data, aberto do card de atividade) renderiza como irmã do card, na raiz da tela — dentro do card, o overlay absoluto ficaria confinado à área do formulário e cortaria o calendário; tocar no campo de data também fecha o teclado antes de abrir o calendário. No iOS, onde a janela não encolhe, o `useKeyboardOffset` empurra a folha para cima do teclado medindo onde ele realmente começa na tela. Mudar o modo de teclado exige novo prebuild e build nativo.

## Build local do APK no Windows

1. Mantenha o projeto em um caminho curto e sem espaços, por exemplo `C:\dev\taskcost-split`. Caminhos longos ou com espaço quebram a compilação nativa (limite de 260 caracteres do Windows).
2. `npm ci`
3. `npx expo prebuild --platform android --clean`
4. `cd android` e `.\gradlew.bat assembleRelease`
5. O APK sai em `android\app\build\outputs\apk\release\app-release.apk`.

O plugin `plugins/with-cmake-version.js` força o CMake 3.31.6 no build gerado, porque o CMake 3.22.1 padrão falha com caminhos longos no Windows. O CMake 3.31.6 precisa estar instalado no Android SDK (Android Studio > SDK Manager > SDK Tools > CMake). Se o build falhar, confira no log qual Ninja foi executado: se ainda for o do `cmake\3.22.1`, o plugin não entrou — rode o prebuild com `--clean`.

As pastas `android/` e `ios/` são geradas pelo prebuild e não são versionadas.

## Qualidade e CI

O workflow `.github/workflows/ci.yml` roda em push e pull request: instala com `npm ci --ignore-scripts`, verifica tipos, roda as regras do SonarLint (`lint:sonar`) e exporta o bundle Android. O `npm ci` local continua normal.
