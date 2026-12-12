# Auditoria de golpes da campanha — 2026-12-12

Gerado a partir do jogo publicado (módulo move-pool, biblioteca de campanha). Somente leitura: nenhum golpe foi alterado.

## Espécies Kanto com poucos golpes de dano (nível 100)

Das 151 espécies, só duas ficam abaixo de 5 golpes de dano reais:

- **Ditto**: 0 (esperado: só usa Transform).
- **Magikarp**: 4 (esperado: Splash/Tackle).

O Crobat tinha só Struggle e foi corrigido em #713 (herda Zubat/Golbat).

## Golpes por dano / (cooldown + carga) — valores base da biblioteca

Atenção: o cooldown base da biblioteca é 1s para a maioria dos golpes fortes; a campanha ajusta slot e cooldown por tabela () e as lutas nativas usam . Esta lista indica candidatos a revisar, não valores finais.

| # | Golpe | Tipo | Dano | CD | Dano/s |
|---|---|---|---|---|---|
| 1 | leaf-storm | GRASS | 34 | 1 | 34.0 |
| 2 | hyper-beam | NORMAL | 42 | 1 | 30.0 |
| 3 | sky-attack | FLYING | 30 | 1 | 30.0 |
| 4 | shadow-blast | FLYING | 36 | 1 | 27.7 |
| 5 | pulverizing-pancake | NORMAL | 26.9 | 1 | 26.9 |
| 6 | blast-burn | FIRE | 26.4 | 1 | 26.4 |
| 7 | dragon-ascent | FLYING | 26 | 1 | 26.0 |
| 8 | aeroblast | FLYING | 33.6 | 1 | 25.8 |
| 9 | blizzard | ICE | 24 | 1 | 24.0 |
| 10 | heavy-slam | STEEL | 24 | 1 | 24.0 |
| 11 | sacred-sword | FIGHTING | 24 | 1 | 24.0 |
| 12 | expanding-force | PSYCHIC | 22 | 1 | 22.0 |
| 13 | infestation | BUG | 22 | 1 | 22.0 |
| 14 | hydro-cannon | WATER | 28.4 | 1 | 21.8 |
| 15 | v-create | FIRE | 26 | 1 | 21.7 |
| 16 | foul-play | DARK | 21 | 1 | 21.0 |
| 17 | fire-blast | FIRE | 20 | 1 | 20.0 |
| 18 | fury-swipes | NORMAL | 20 | 1 | 20.0 |
| 19 | heat-wave | FIRE | 20 | 1 | 20.0 |
| 20 | psycho-boost | PSYCHIC | 30 | 1 | 20.0 |
| 21 | sacred-fire | FIRE | 30 | 1 | 18.8 |
| 22 | bug-buzz | BUG | 24 | 1 | 18.5 |
| 23 | crush-grip | NORMAL | 18 | 1 | 18.0 |
| 24 | seismic-toss | FIGHTING | 18 | 1 | 18.0 |
| 25 | shattered-psyche | PSYCHIC | 18 | 1 | 18.0 |
| 26 | leaf-tornado | GRASS | 28 | 1 | 17.5 |
| 27 | reversal | FIGHTING | 17 | 1 | 17.0 |
| 28 | dragon-claw | DRAGON | 9 | 0.55 | 16.4 |
| 29 | explosion | NORMAL | 26 | 1 | 16.2 |
| 30 | giga-impact | NORMAL | 16 | 1 | 16.0 |

Total de golpes na biblioteca: 343 (com dano e cooldown: 284).
