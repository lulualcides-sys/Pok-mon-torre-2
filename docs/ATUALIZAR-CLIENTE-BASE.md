# Como atualizar o cliente-base (Poké Arena 2D)

O Torre 2 não compila o Poké Arena 2D: ele **sobrepõe** módulos próprios sobre um artefato fixo do cliente-base (hoje Alpha 1.4.1, commit `b6be7bed…`).
Os valores ficam em `.github/workflows/torre2-alpha0762-publish.yml` (`TORRE2_ALPHA141_RUN`, `_COMMIT`, `_DIGEST`).

## Como a publicação funciona
1. O workflow baixa o artefato fixado e confere o digest.
2. `tools/pokearena/publish-alpha0762.mjs` copia o artefato para `_site`, aplica as sobreposições (`overlayNames`), instala módulos novos (`newModuleNames`) e faz trocas de texto protegidas por `exactly()` (exige exatamente uma ocorrência).
3. Os testes Node e de navegador rodam; só então publica no GitHub Pages.
4. A versão no ar se confere em `RELEASE-0762.json` (`patchCommit`) — o merge sozinho não prova publicação.

## Para trocar de versão do cliente-base
1. Capturar o novo artefato (workflow de captura do cliente; só com autorização dos donos).
2. Atualizar `RUN`, `COMMIT` e `DIGEST` no workflow e a tabela `BASES` do publicador.
3. Rodar o publicador localmente: cada `exactly()` que falhar mostra uma âncora de texto que mudou no cliente novo. Corrija uma por vez; nunca afrouxe a checagem.
4. Comparar o kit de todas as espécies originais antes/depois (regra de fonte nativa inviolável do AGENTS.md).
5. Conferir os VFX repetidos e os exclusivos, rodar `npm test` e os testes de navegador.
6. Abrir PR, esperar o CI (incluindo "Alpha 1.4.1 — QA e publicação") e verificar o SHA servido pelas Pages.

## Armadilhas conhecidas
- Módulo novo vai em `newModuleNames`; módulo que já existe no cliente-base vai em `overlayNames`. Trocar os dois quebra a publicação.
- Cada sobreposição nova precisa de caminho literal (sem `*`) nos dois `paths` do workflow e de entrada em `tests/release-publish-triggers.test.js`.
- Workflows antigos (varredura da Pokédex, T07/T08) rodam contra o pipeline 0.77.3 e podem falhar sem relação com a 1.4.1.
