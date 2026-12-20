# Multiplayer por código (Pokémon Torre 2)

Pasta separada de propósito: aqui mora **tudo** da sala por código de 4 letras. Não misture este código com outros patches.

| Arquivo | Papel |
|---|---|
| `torre2-multiplayer.js` | Tela MULTIPLAYER, link WebRTC e relay da sala (publicado como `torre2/multiplayer.js`) |
| `torre2-mqtt.js` | Cliente MQTT 3.1.1 mínimo sobre WebSocket (publicado como `torre2/mqtt.js`) |
| `torre2-multiplayer-core.js` | Código da sala, validações, histórico, perfil (publicado como `torre2/multiplayer-core.js`) |
| `torre2-sala-teams-patch.mjs` | Patch da sala nativa (1x1/3x3) aplicado na publicação |
| `torre2-online-result-patch.mjs` | Patch do resultado online aplicado na publicação |

## Por que MQTT e não ntfy.sh
O ntfy.sh responde `403 blocked` para a origem `lulualcides-sys.github.io` (verificado em 19/12/2026), então nenhuma sala era achada. A sala fala com **vários brokers públicos ao mesmo tempo** (emqx, hivemq, mosquitto); basta um responder nos dois aparelhos. Só o aperto de mão (hello/offer/answer) passa por eles; a partida é WebRTC direto.

## Regras para mexer aqui
1. Os nomes **publicados** (`torre2/*.js`) não mudam: os imports internos usam esses nomes.
2. Qualquer arquivo novo desta pasta entra em `newModuleNames` (publish-alpha0762.mjs), nas duas listas `paths` do workflow de publicação e em `tests/release-publish-triggers.test.js`.
3. Rode `node --test tests/multiplayer-core.test.js tests/multiplayer-teams.test.js tests/multiplayer-mqtt.test.js` e, para mudanças no relay, teste dois navegadores no Chromium contra um broker MQTT local.
4. Não volte ao ntfy.sh nem a outro serviço sem testar da origem real do site.
