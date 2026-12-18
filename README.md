# Logic Path

Hra k predmetu **Logické systémy** (FEI STU Bratislava): od bitov a pravdivostných tabuliek cez Karnaughove mapy, minimalizáciu a CMOS hradlá až po preklápacie obvody, konečné automaty a počítadlá.

**Hraj:** https://vratislavr.github.io/logic-path/

**Autor:** Ing. Vratislav Režo, PhD.

## Ako to funguje

- Mapa má 12 hexov — jeden za každú kapitolu zbierky *Logické systémy — Zbierka riešených príkladov* (Nagy, Stopjaková, STU 2024) — v troch pásoch: Základy, Kombinačné obvody, Sekvenčné obvody. K nim patrí 9 nepovinných vedľajších hexov: výroková logika, zákony algebry, hazardy, kombinačné bloky (sčítačky, multiplexory, 7-segmentový displej), napätie a spotreba, časovanie, ďalšie návrhy automatov, registre a čítače, VHDL.
- Každý hex má 3–4 výzvy. Úlohy sa generujú náhodne podľa postupov zo zbierky, takže každý pokus je iný.
- **(i)** otvorí teóriu ku kapitole, **💡 Nápoveda** ukáže ďalší krok riešenia (−3 XP), **Ukáž riešenie** vyplní odpoveď a vysvetlí ju.
- ★★★ za výzvu bez nápovied, diamant ◆ za test (5 otázok, všetky správne), korunka 👑 za všetko.
- Postup sa ukladá v prehliadači (localStorage). Tlačidlo **Prehľad hexov** ukáže obsah všetkých hexov aj s ukážkami úloh, aj tých zamknutých. Pre učiteľov: `?vsetko` na konci adresy odomkne celú mapu.

Typy úloh: prepínanie bitov, vypĺňanie pravdivostných tabuliek a K-máp, **kreslenie slučiek v K-mape** (s kontrolou pravidiel zo zbierky), zápis výrazov s okamžitým zobrazením negácií čiarou (ÚDNF, MDNF, NAND/NOR, pull-up/pull-down), čítanie hradlových a CMOS schém, **časové priebehy** preklápacích obvodov, redukcia stavov automatu, tabuľky stavov a budiacich premenných.

## Vývoj

Bez závislostí a bez build kroku — čisté HTML, CSS a JavaScript moduly.

```sh
node --test          # testy jadra a všetkých generátorov úloh
npx serve .          # alebo akýkoľvek statický server
```

| Súbor | Čo |
|---|---|
| `js/logic.js` | Booleova algebra: parser výrazov, PT, K-mapa, slučky, presná minimalizácia, kontrola tvarov (ÚDNF, MDNF, NAND…) |
| `js/seq.js` | Preklápacie obvody, časové priebehy, redukcia stavov, počítadlá |
| `js/levels.js` | Hexy kapitol, výzvy a generátory úloh s nápovedami a vysvetleniami |
| `js/lectures.js` | Nepovinné vedľajšie hexy (doplnkové témy) |
| `js/kit.js` | Spoločné pomôcky generátorov úloh |
| `js/widgets.js` | Interaktívne prvky (tabuľka, K-mapa, výraz, priebeh, …) |
| `js/figures.js` | SVG hradlových a CMOS schém |
| `js/theory.js` | Teória (i) ku kapitolám |
| `js/main.js` | Menu, mapa, výzvy, testy, ukladanie postupu |

Jadro je overené na riešených príkladoch zo zbierky (redukcia automatov 10.1 a 10.2, počty tranzistorov z Obr. 7.2/7.3, priebeh JK z Obr. 9.4, počítadlá z Tab. 12.1/12.2).

## Zdroje

- L. Nagy, V. Stopjaková: *Logické systémy — Zbierka riešených príkladov*. STU v Bratislave, 2024. ISBN 978-80-227-5414-9. Licencia [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Zmeny: texty sú skrátené a prepísané, príklady sa generujú náhodne podľa postupov zo zbierky.
- P. Kaprálik: *Logické systémy* (učebný text) a príklady k predmetu — hex Výroková logika.
- Ostatné vedľajšie hexy sú doplnkové témy nad rámec zbierky.
- Herná mechanika je inšpirovaná hrou [Embedded Path](https://zdenekru.github.io/embedded-path/); kód aj texty Logic Path sú pôvodným dielom autora.

Hra nie je oficiálnym materiálom FEI STU.

## Licencia

© 2026 Ing. Vratislav Režo, PhD. Všetky autorské práva vyhradené okrem práv udelených licenciou.

Logic Path je dostupný pod licenciou [PolyForm Noncommercial License 1.0.0](LICENSE).

- **Zadarmo** na akékoľvek nekomerčné použitie: hranie, učenie sa, výučbu v školách, hobby projekty, výskum, neziskové a verejné inštitúcie. Kód môžeš čítať, upravovať a šíriť za rovnakých podmienok.
- **Komerčné použitie** (predaj, použitie v platenom produkte alebo kurze, či vo firme na jej podnikanie) vyžaduje samostatnú licenciu. Požiadaj o ňu [otvorením issue](https://github.com/VratislavR/logic-path/issues).

Obsah prevzatý zo zbierky Nagy & Stopjaková ostáva dielom autorov pod licenciou CC BY 4.0 (pozri Zdroje); pri šírení ho treba uvádzať.
