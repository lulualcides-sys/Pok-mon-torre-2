# Porta Poké Arena 2D 1.9.0 — estado (21/12/2026)

Base atual: Alpha 1.4.1 (código legível). Alvo: 1.9.0 (`src-fb9915d2b0`), capturado pelos HARs do dono.

## O que já foi verificado
- O código público do 1.9.0 é **minificado** (nomes locais trocados), sem source map. Formatar (prettier) deixa legível a estrutura, não os nomes.
- Os **nomes exportados** dos módulos continuam iguais: os 63 imports nomeados que os módulos `torre2-*` fazem do base existem no 1.9.0.
- O publicador já aceita `src-fb9915d2b0` como base `1.9.0` (verificação de `VERSION` do config.js dispensada, pois a versão fica no `version.json`).
- Ao rodar o publicador sobre uma árvore montada (1.4.1 auditado com o código 1.9.0 formatado), a primeira âncora quebra: *native PMD package routing*. O `paquetes.js` do 1.9.0 foi reestruturado e o 1.4.1 auditado tinha roteamento de PMD solto próprio, então a árvore precisa das transformações da "porta" além da troca de código.

## Âncoras de texto exato a reescrever (linha do publish-alpha0762.mjs)
| Linha | Alvo | Âncora |
|---|---|---|
| 209 | `packs` | native PMD package routing |
| 221 | `sourceRoster` | native 0.71.3 roster factory |
| 241 | `nativeSkills` | Wobbuffet dependency injection |
| 242 | `nativeSkills` | Wobbuffet renderer registration |
| 250 | `nativeSkills` | native move presentation |
| 264 | `nativeSkills` |  guard |
| 279 | `fighter` | campaign HP scaling |
| 287 | `fighter` | campaign final damage |
| 292 | `fighter` | poison HP hit pathway |
| 294 | `fighter` | previous poison guard |
| 298 | `fighter` | previous poison regeneration guard |
| 311 | `fighter` | native cosmetic-first dex getter |
| 319 | `fighter` | native sprite update |
| 348 | `combat` | native fighter sprite preload |
| 396 | `titleBase` | title PLAY entry |
| 445 | `rosterPatched` | native gym arena list |
| 483 | `rosterPatched` | native fast Surf (Zigzagoon ULT) |
| 496 | `rosterPatched` |  full |
| 525 | `main` | native news/patch-notes start |
| 528 | `main` | campaign scene import |
| 586 | `viva` | , |
| 614 | `sv` | Survivors result |
| 620 | `sv` | Survivors run reset |
| 621 | `sv` | Survivors update |
| 628 | `ti` | Survivors unlock rule |
| 633 | `ti` | Survivors chooser title |
| 641 | `gymScene` | gymScene portrait preload |
| 648 | `gymScene` | gym medal preload |
| 654 | `ti` | tournament menu anchor |
| 657 | `ti` | tournament menu handler |
| 660 | `ti` | tournament method anchor |
| 665 | `cmb` | combat exit |
| 672 | `mainJs` | main JohtoLab import |
| 673 | `mainJs` | main scene list |
| 705 | `html` | native main entrypoint |

## Plano
1. Reconstruir a base 1.9.0 (código formatado + transformações da porta: PMD solto, mirror local, auditoria de direitos).
2. Reescrever cada âncora acima contra o código formatado, uma por vez, com teste.
3. Sprites dos Pokémon novos: SpriteCollab (autorizado pelo dono).
4. Comparar kits nativos antes/depois e os VFX; Thief, Powder Snow e Zap Cannon passam a usar os efeitos nativos (decisão do dono, 21/12/2026).
5. Testes de navegador, CI e conferência do SHA no Pages.
