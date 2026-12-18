/**
 * Vysvetlivky (i) ku každému hexu. Spracované podľa: L. Nagy, V. Stopjaková: Logické systémy —
 * Zbierka riešených príkladov, STU Bratislava 2024 (CC BY 4.0). Vedľajšie hexy: doplnkové témy, vlastné texty. Zdroje sa uvádzajú v dialógu „Zdroje a licencia“.
 */

const ov = (s) => `<span class="ov">${s}</span>`;

export const THEORY = {
  sustavy: `
<h3>Pozičné číselné sústavy</h3>
<p>Číslo v sústave so základom z je súčet číslic krát váhy: a<sub>N</sub>·z<sup>N</sup> + … + a<sub>1</sub>·z + a<sub>0</sub>. Číslice idú od 0 po z − 1. V predmete používame desiatkovú (D), dvojkovú (B) a šestnástkovú (H) sústavu; v hexe sú číslice 10–15 písmená A–F.</p>
<h3>Desiatková → dvojková</h3>
<p>Celočíselne deľ dvomi a zapisuj zvyšky. <b>Prvý zvyšok je LSB</b> (najmenej významový bit), posledný je MSB. Napr. 3025<sub>D</sub> = 1011 1101 0001<sub>B</sub>.</p>
<h3>Dvojková → desiatková</h3>
<p>Sčítaj bitové váhy tam, kde je jednotka: 10011101<sub>B</sub> = 128 + 16 + 8 + 4 + 1 = 157<sub>D</sub>.</p>
<table class="tt small"><tr><th>2<sup>7</sup></th><th>2<sup>6</sup></th><th>2<sup>5</sup></th><th>2<sup>4</sup></th><th>2<sup>3</sup></th><th>2<sup>2</sup></th><th>2<sup>1</sup></th><th>2<sup>0</sup></th></tr><tr><td>128</td><td>64</td><td>32</td><td>16</td><td>8</td><td>4</td><td>2</td><td>1</td></tr></table>
<h3>Šestnástková sústava</h3>
<p>Keďže 2<sup>4</sup> = 16, každé <b>štyri bity</b> sú jedna hex číslica. Číslo rozdeľ po štvoriciach od LSB (zľava doplň nuly): 423<sub>D</sub> = 1 1010 0111<sub>B</sub> = 0001 | 1010 | 0111 = 1A7<sub>H</sub>. Naspäť: C2<sub>H</sub> = 1100 0010<sub>B</sub> = 128 + 64 + 2 = 194<sub>D</sub>.</p>`,

  pt: `
<h3>Pravdivostná tabuľka (PT)</h3>
<p>Pri N vstupných a M výstupných premenných má PT N + M stĺpcov a <b>2<sup>N</sup> riadkov</b> (všetky kombinácie vstupov). Vstupy vyplníš ako binárne čísla 0, 1, 2, … alebo tak, že prvý stĺpec má polovicu núl a polovicu jednotiek, ďalší striedavo po štvrtinách atď. Prvá premenná je MSB.</p>
<h3>Elementárne funkcie</h3>
<p>NOT ${ov('A')}, AND A.B, OR A + B, NAND ${ov('A.B')}, NOR ${ov('A + B')}. Negácia, súčin a súčet tvoria <b>úplný súbor logických funkcií (ÚSBF)</b> — dá sa z nich zložiť čokoľvek. V predmete znamená „+“ vždy logický súčet a „.“ logický súčin.</p>
<h3>De Morganovo pravidlo</h3>
<p>${ov('A + B')} = ${ov('A')}.${ov('B')} &nbsp; a &nbsp; ${ov('A.B')} = ${ov('A')} + ${ov('B')}. Súčet sa mení na súčin (a naopak) a negácia sa pridá v dvoch úrovniach: nad každú premennú a nad celú stranu.</p>
<h3>Postup</h3>
<ol><li>vyplň vstupnú časť PT,</li><li>priprav negované premenné,</li><li>vypočítaj každý člen zvlášť,</li><li>sčítaj členy (f = 1, ak je aspoň jeden člen 1).</li></ol>
<p>Dve funkcie sú <b>ekvivalentné</b>, ak majú v každom riadku rovnaký výstup.</p>`,

  kmapa: `
<h3>Karnaughova mapa</h3>
<p>K-mapa je grafická podoba PT s 2<sup>N</sup> políčkami. Číslo políčka = číslo riadku PT. <b>Pruh premennej</b> označuje oblasť, kde je premenná v logickej 1; mimo pruhu je 0. V predmete používame toto rozloženie (pruhy A, B vpravo, C, D hore):</p>
<table class="tt small knum"><tr><td>0</td><td>1</td><td>3</td><td>2</td></tr><tr><td>4</td><td>5</td><td>7</td><td>6</td></tr><tr><td>12</td><td>13</td><td>15</td><td>14</td></tr><tr><td>8</td><td>9</td><td>11</td><td>10</td></tr></table>
<p>Poradie nie je monotónne (0 1 <b>3 2</b>) — susedné políčka sa líšia vždy len v jednej premennej (Grayov kód).</p>
<h3>3D mapa</h3>
<p>K-mapa je v skutočnosti trojrozmerná: <b>ľavý a pravý okraj susedia</b>, rovnako horný a dolný. Pri minimalizácii je to kľúčové (napr. štyri rohy tvoria jednu slučku).</p>`,

  udnf: `
<h3>Jednotkové a nulové body</h3>
<p>Jednotkový (nulový) bod je riadok PT, kde má funkcia hodnotu 1 (0).</p>
<h3>Elementárny súčin a súčet</h3>
<p><b>Elementárny súčin</b> jednotkového bodu obsahuje všetky premenné; premenná, ktorá je v bode 0, je negovaná. Napr. bod A B C = 0 1 1 → ${ov('A')}.B.C.</p>
<p><b>Elementárny súčet</b> nulového bodu obsahuje všetky premenné; negovaná je tá, ktorá je v bode 1. Napr. bod 1 0 1 → (${ov('A')} + B + ${ov('C')}).</p>
<h3>ÚDNF a ÚKNF</h3>
<p><b>ÚDNF</b> = súčet elementárnych súčinov všetkých jednotkových bodov. <b>ÚKNF</b> = súčin elementárnych súčtov všetkých nulových bodov. ÚDNF je výhodná pri málo jednotkách, ÚKNF pri málo nulách. Odvodiť ich vieš z PT aj z K-mapy (podľa pruhov).</p>`,

  min: `
<h3>MDNF a MKNF</h3>
<p>Minimálna forma má najmenej operácií a písmen — hardvér je potom menší, rýchlejší, úspornejší a spoľahlivejší. MDNF je súčet mintermov (Sum of Products), MKNF súčin maxtermov (Product of Sums).</p>
<h3>Pravidlá slučiek (grafická minimalizácia)</h3>
<ul><li>počet bodov v slučke je mocnina 2: 1, 2, 4, 8, 16,</li><li>slučky čo najväčšie,</li><li>čo najmenej slučiek,</li><li>každý jednotkový (nulový) bod je aspoň v jednej slučke,</li><li>slučky sa môžu prekrývať,</li><li>nikdy diagonálne,</li><li>okraje mapy susedia (3D),</li><li>X (stav, na ktorom nezáleží) môžeš použiť ako 1 aj ako 0.</li></ul>
<h3>Opis slučky</h3>
<p>Prejdi všetky premenné: ak premenná v slučke <b>mení hodnotu, vypadne</b>. Ak je stále 1, píšeš ju priamo, ak stále 0, negovane (pre MDNF). Pri slučkách núl (MKNF) je to naopak: premenná stále v 0 sa píše priamo. Slučka s 2<sup>k</sup> bodmi má N − k písmen.</p>
<p>Funkcia môže mať viac rovnako dobrých MDNF.</p>
<h3>Algebrická minimalizácia</h3>
<p>Používa zákony Booleovej algebry (distributívny, idempotencia, komplementárnosť, absorpcia…). Napr. A.C + B.C + A.B.C + A.C → B + A.C + ${ov('A')}.${ov('C')}.</p>`,

  opt: `
<h3>Minimalizácia vs. optimalizácia</h3>
<p>Optimalizácia upraví už minimálnu formu tak, aby ju realizovalo menej tranzistorov. Najčastejšie: <b>MDNF iba cez NAND</b> a <b>MKNF iba cez NOR</b> pomocou De Morganových pravidiel.</p>
<h3>MDNF → NAND</h3>
<p>Nad celý výraz daj dvojitú negáciu a spodnú rozbi De Morganom:<br>A + B.C = ${ov(`${ov('A')}.${ov('B.C')}`)}</p>
<h3>MKNF → NOR</h3>
<p>B.(A + C) = ${ov(`${ov('B')} + ${ov('A + C')}`)}</p>
<p>Prevod MDNF na NAND a MKNF na NOR je priamočiary; opačné kombinácie potrebujú dvojité negácie navyše. Optimalizovaný tvar je stále ekvivalentný s pôvodnou funkciou.</p>`,

  hradla: `
<h3>Logické hradlá</h3>
<p>Značky (IEC): <b>&amp;</b> = AND, <b>≥1</b> = OR, <b>=1</b> = XOR, <b>1</b> = invertor; krúžok na výstupe znamená negáciu (NAND, NOR).</p>
<h3>Postup kreslenia schémy</h3>
<ol><li>vľavo hore zvislé čiary pre vstupné premenné,</li><li>invertory pre negované vstupy,</li><li>hradlá podľa funkcie, pravouhlé spoje,</li><li>kontrola uzlov a názvov.</li></ol>
<h3>Počet tranzistorov (CMOS)</h3>
<table class="tt small"><tr><th>Hradlo</th><th>Tranzistorov</th></tr><tr><td>NOT</td><td>2</td></tr><tr><td>NAND, NOR s k vstupmi</td><td>2k</td></tr><tr><td>AND, OR s k vstupmi</td><td>2k + 2</td></tr></table>
<p>Príklad: f = ${ov('A')}.D + A.${ov('B')}.C + A.B.${ov('D')} → AND–OR 36 T, NAND–NAND 28 T (o 22 % menej).</p>
<h3>Slovné úlohy</h3>
<p>Nakresli blokovú schému (vstupy, výstupy), zostav PT podľa zadania, minimalizuj v K-mape a nakresli schému. Spoločné mintermy viacerých výstupov zdieľaj (selektor 2-na-2).</p>`,

  cmos: `
<h3>CMOS hradlo</h3>
<p><b>Pull-up</b> (PMOS) pripája výstup k VDD (log. 1), <b>pull-down</b> (NMOS) k GND (log. 0). Súčin = tranzistory <b>v sérii</b>, súčet = <b>paralelne</b>.</p>
<h3>Postup</h3>
<ol><li>PT a K-mapa funkcie,</li><li>slučky ako pri minimalizácii,</li><li>PU = MDNF z jednotiek — všetky premenné negované,</li><li>PD = nulové slučky opísané „ako jednotky“ — všetky premenné priamo (PD vedie, keď f = 0),</li><li>kontrola: PU a PD majú rovnaký počet písmen, súčin a súčet sú „do kríža“,</li><li>nakresli schému (negácie pre PMOS nekreslíme — PMOS vedie pri 0).</li></ol>
<p>Príklad: f = ${ov('A.B + C')}: PU = (${ov('A')} + ${ov('B')}).${ov('C')}, PD = A.B + C → 6 tranzistorov namiesto 10 (AND + NOR) — úspora 40 %.</p>
<p>CMOS hradlo prirodzene realizuje <b>negované</b> funkcie; pre nenegovanú pridáme invertor (2 T).</p>`,

  pamat: `
<h3>Latch a preklápací obvod</h3>
<p>RS latch (dve NAND alebo NOR v spätnej väzbe) reaguje na úroveň. <b>Preklápací obvod</b> (flip-flop) zapisuje pri <b>hrane hodín</b> — nábežnej alebo dobežnej.</p>
<h3>Funkcie</h3>
<table class="tt small"><tr><th>Obvod</th><th>Správanie pri hrane</th></tr>
<tr><td>SR</td><td>S = 1 nastaví, R = 1 vynuluje, 00 pamätá, 11 zakázané</td></tr>
<tr><td>JK</td><td>00 Memory, 10 Jump (1), 01 Kill (0), 11 Toggle</td></tr>
<tr><td>T</td><td>T = 0 pamätá, T = 1 preklopí (JK so spojenými J a K)</td></tr>
<tr><td>D</td><td>Q = D (jednobitový register)</td></tr></table>
<h3>Reset a set</h3>
<p>Reset zapíše 0, set zapíše 1. <b>Synchrónny</b> čaká na hranu hodín, <b>asynchrónny</b> pôsobí okamžite. Aktívny môže byť v logickej 0 (značí sa čiarou: ${ov('R')}) alebo v 1. Po zapnutí je obsah pamäte neznámy — preto obvod najprv resetujeme.</p>
<h3>Tabuľka prechodov</h3>
<table class="tt small"><tr><th>Q<sub>t−1</sub>→Q<sub>t</sub></th><th>SR</th><th>JK</th><th>T</th><th>D</th></tr>
<tr><td>0 → 0</td><td>0X</td><td>0X</td><td>0</td><td>0</td></tr><tr><td>0 → 1</td><td>10</td><td>1X</td><td>1</td><td>1</td></tr>
<tr><td>1 → 0</td><td>01</td><td>X1</td><td>1</td><td>0</td></tr><tr><td>1 → 1</td><td>X0</td><td>X0</td><td>0</td><td>1</td></tr></table>
<p>Nauč sa ju odvodiť, nie naspamäť.</p>`,

  redukcia: `
<h3>Prečo redukovať</h3>
<p>Ručne navrhnutý automat môže mať nadbytočné (ekvivalentné) stavy. Menej stavov = menej bitov pamäte.</p>
<h3>Postup</h3>
<ol><li>tabuľka prechodov automatu,</li><li><b>E<sub>1</sub></b>: stavy s rovnakými výstupmi do jednej množiny,</li><li><b>E<sub>2</sub></b>: dva stavy ostanú spolu, ak pre každý vstup vedú do stavov, ktoré sú spolu v E<sub>1</sub>,</li><li>opakuj, kým E<sub>i+1</sub> = E<sub>i</sub>,</li><li>každá množina = nový stav,</li><li>prepíš tabuľku cez „prekladový slovník“,</li><li>nakresli diagram.</li></ol>
<p>Vzor: E<sub>1</sub> = {A, C, D, E}{B, F} → E<sub>2</sub> = {A, C, E}{D}{B, F} = E<sub>3</sub> → 3 stavy namiesto 6. Ak sa rozpadnú všetky množiny, automat nie je redukovateľný.</p>`,

  fsm: `
<h3>Mealy a Moore</h3>
<p>Mealyho automat počíta výstup zo stavu <b>aj vstupov</b>; Mooreov iba zo stavu (dva bloky kombinačnej logiky). Návrh Mealyho býva jednoduchší.</p>
<h3>Postup návrhu</h3>
<ol><li>bloková schéma a stavový diagram (CLK a RST sú vždy),</li><li>redukcia stavov,</li><li>kódovanie stavov — počiatočný stav po resete = samé nuly; K stavov potrebuje ⌈log<sub>2</sub>K⌉ bitov (one-hot: K bitov),</li><li><b>tabuľka stavov</b>: vstupy + starý stav → nový stav + výstup + budiace premenné podľa tabuľky prechodov zvoleného obvodu,</li><li>K-mapy a minimalizácia (X pomáhajú!),</li><li>De Morgan a schéma.</li></ol>
<h3>Turniket</h3>
<p>Dva stavy (zamknuté/odomknuté), vstupy Minca a Tlak. S JK obvodom vyjde J = Minca, K = Tlak — celé riadenie je jediný preklápací obvod.</p>`,

  pocitadla: `
<h3>Synchrónne počítadlo</h3>
<p>Je to Mooreov automat: hodiny budia všetky preklápacie obvody naraz a výstupom je priamo obsah pamäte. Navrhuje sa ako FSM — tabuľka stavov, budiace premenné, K-mapy. Stavy mimo postupnosti nikdy nenastanú → <b>X</b>.</p>
<p>Krok môže byť ľubovoľný (napr. 10 → 0 krokom 2). Ak bit nikdy nezmení hodnotu, preklápací obvod netreba — pripojí sa natrvalo na 0 alebo 1.</p>
<h3>Reset vs. set</h3>
<p>Ak má počítadlo začať číslom, ktoré nie je 0, bity v 1 použijú <b>set</b> a bity v 0 <b>reset</b> (napr. 5 = 101: Q2 a Q0 set, Q1 reset).</p>
<h3>Asynchrónne počítadlo</h3>
<p>Kaskáda obvodov zapojených ako T s T = 1 (D obvod so spätnou väzbou z ${ov('Q')}); hodinami je budený len LSB. Počíta iba s krokom 1. Neúplný cyklus sa skráti <b>interným reštartom</b>: detektor čísla N + 1 okamžite vynuluje počítadlo. Napr. 0 až 14: R<sub>int</sub> = ${ov('Q3.Q2.Q1.Q0')}, zlúčený reštart R = Restart . R<sub>int</sub>.</p>`,

  vyroky: `
<h3>Výroková logika</h3>
<p>Formula je <b>tautológia</b>, ak je pravdivá pri každom ohodnotení, <b>kontradikcia</b>, ak nie je pravdivá nikdy, inak je <b>splniteľná</b>.</p>
<h3>Spojky</h3>
<table class="tt small"><tr><th>p</th><th>q</th><th>p → q</th><th>p ↔ q</th></tr><tr><td>0</td><td>0</td><td>1</td><td>1</td></tr><tr><td>0</td><td>1</td><td>1</td><td>0</td></tr><tr><td>1</td><td>0</td><td>0</td><td>0</td></tr><tr><td>1</td><td>1</td><td>1</td><td>1</td></tr></table>
<p>Užitočné ekvivalencie: p → q ≡ ${ov('p')} + q ≡ ${ov('q')} → ${ov('p')}; p ↔ q ≡ (p → q).(q → p).</p>
<p>Formuly a, b sú tautologicky ekvivalentné, ak a ↔ b je tautológia (rovnaká pravdivostná tabuľka).</p>`,

  zakony: `
<h3>Zákony Booleovej algebry</h3>
<table class="tt small"><tr><th>Zákon</th><th>Súčin</th><th>Súčet</th></tr>
<tr><td>Asociatívny</td><td>A.(B.C) = (A.B).C</td><td>A + (B + C) = (A + B) + C</td></tr>
<tr><td>Komutatívny</td><td>A.B = B.A</td><td>A + B = B + A</td></tr>
<tr><td>Distributívny</td><td>A.(B + C) = A.B + A.C</td><td>A + B.C = (A + B).(A + C)</td></tr>
<tr><td>Agresivita a neutralita</td><td>A.0 = 0, A.1 = A</td><td>A + 1 = 1, A + 0 = A</td></tr>
<tr><td>Komplementárnosť</td><td>A.${ov('A')} = 0</td><td>A + ${ov('A')} = 1</td></tr>
<tr><td>Idempotencia</td><td>A.A = A</td><td>A + A = A</td></tr>
<tr><td>Absorpcia</td><td>A.(A + B) = A</td><td>A + A.B = A</td></tr>
<tr><td>Absorpcia s negáciou</td><td>A.(${ov('A')} + B) = A.B</td><td>A + ${ov('A')}.B = A + B</td></tr></table>
<p>Pozor na druhý tvar distributívneho zákona: v bežnej algebre neplatí, v Booleovej áno.</p>
<h3>Ako algebraicky minimalizovať</h3>
<ol><li>Odstráň negácie nad skupinami (De Morgan) a roznásob zátvorky.</li><li>Vyber spoločnú premennú pred zátvorku.</li><li>V zátvorke hľadaj B + ${ov('B')} = 1 alebo 1 + čokoľvek = 1.</li><li>Skús absorpciu A + ${ov('A')}.B = A + B.</li></ol>
<p>Postup vyžaduje cvik a nezaručí, že nájdeš minimum. Výsledok si over pravdivostnou tabuľkou alebo K-mapou.</p>
<h3>Zložené operácie</h3>
<p>XOR (nezhoda): A ⊕ B = ${ov('A')}.B + A.${ov('B')}. NXOR (zhoda): A.B + ${ov('A')}.${ov('B')}. Implikácia: A → B = ${ov('A')} + B. NAND ani NOR nie sú asociatívne.</p>`,

  hazardy: `
<h3>Čo je hazard</h3>
<p>Reálne hradlá a spoje majú oneskorenie. Pri zmene vstupu preto môže výstup na krátky čas nadobudnúť nesprávnu hodnotu, aj keď je pravdivostná tabuľka v poriadku.</p>
<ul><li><b>Hazard statickej 1</b>: výstup má ostať 1, ale krátko klesne do 0.</li><li><b>Hazard statickej 0</b>: výstup má ostať 0, ale krátko vyskočí do 1.</li><li><b>Dynamický hazard</b>: pri jednej zmene vstupu sa výstup zmení viackrát, kým sa ustáli.</li><li><b>Funkčný hazard</b>: spôsobujú ho rozdielne oneskorenia prepojov, keď sa naraz zmení viac vstupov.</li></ul>
<h3>Ako ho nájsť v K-mape</h3>
<p>Hľadaj dva susedné jednotkové body, ktoré <b>nemajú spoločnú slučku</b>. Pri f = A.B + ${ov('A')}.C sú to body 011 a 111: keď sa mení A, jednotku odovzdáva jeden člen druhému a výstup môže medzitým klesnúť.</p>
<h3>Ako ho odstrániť</h3>
<p>Pridaj nadbytočnú slučku, ktorá oba body spojí: f = A.B + ${ov('A')}.C + <b>B.C</b>. Člen B.C drží výstup v 1 počas celého prechodu. Funkcia sa nezmení, obvod je však väčší. Ak chceš odstrániť dynamické hazardy, musíš odstrániť všetky statické.</p>`,

  bloky: `
<h3>Kombinačný obvod</h3>
<p>Výstupy závisia iba od okamžitých vstupov, obvod nemá pamäť.</p>
<h3>Sčítačky</h3>
<p><b>Polosčítačka (HA)</b>: Y = A ⊕ B, C<sub>OUT</sub> = A.B. <b>Úplná sčítačka (FA)</b> pridáva vstupný prenos: Y = A ⊕ B ⊕ C<sub>IN</sub>, C<sub>OUT</sub> = A.B + A.C<sub>IN</sub> + B.C<sub>IN</sub>.</p>
<p>Viacbitová <b>paralelná sčítačka</b> je rad úplných sčítačiek; prenos sa šíri od LSB, preto je pomalá. <b>Carry look-ahead</b> počíta prenosy vopred: P = A ⊕ B (prenos prejde), G = A.B (prenos vznikne), C<sub>i+1</sub> = G<sub>i</sub> + P<sub>i</sub>.C<sub>i</sub>.</p>
<h3>Multiplexor a demultiplexor</h3>
<p><b>MUX</b> prepustí na výstup jeden vybraný vstup: Y = ${ov('A0')}.X0 + A0.X1. S n adresnými bitmi vyberá z 2<sup>n</sup> vstupov. <b>DEMUX</b> robí opak: jeden vstup pošle na vybraný výstup. <b>Selektor</b> je ich spojenie.</p>
<h3>Dekóder pre 7-segmentový displej</h3>
<p>Z BCD čísla ABCD vytvorí signály segmentov a až g: <b>a</b> hore, <b>b</b>, <b>c</b> vpravo, <b>d</b> dole, <b>e</b>, <b>f</b> vľavo, <b>g</b> v strede. Pri spoločnej anóde sa segment zapína <b>nulou</b> (negatívna logika). Kombinácie, ktoré nenastanú, sú X a zjednodušia minimalizáciu.</p>`,

  elektro: `
<h3>Napäťové úrovne</h3>
<p>V<sub>OH</sub>, V<sub>OL</sub> sú najhoršie úrovne 1 a 0, ktoré hradlo dáva na <b>výstupe</b>. V<sub>IH</sub>, V<sub>IL</sub> sú hranice, ktoré ešte rozozná na <b>vstupe</b>. Medzi V<sub>IL</sub> a V<sub>IH</sub> je <b>zakázané pásmo</b>.</p>
<h3>Šumová imunita</h3>
<p>NM<sub>H</sub> = V<sub>OH</sub> − V<sub>IH</sub>, NM<sub>L</sub> = V<sub>IL</sub> − V<sub>OL</sub>. Je to najväčšie rušenie, ktoré sa ešte neprejaví. Napr. V<sub>OH</sub> = 4,7 V, V<sub>IH</sub> = 3,7 V, V<sub>IL</sub> = 1,3 V, V<sub>OL</sub> = 0,2 V → 1,0 V a 1,1 V.</p>
<h3>Spotreba CMOS</h3>
<ul><li><b>Dynamická</b> (pri prepínaní): P = α . C . V<sub>DD</sub><sup>2</sup> . f. Znižuje ju nižšie V<sub>DD</sub>, nižšia frekvencia a <b>clock gating</b>.</li><li><b>Skratová</b>: počas prechodu na okamih vedie pull-up aj pull-down.</li><li><b>Statická</b>: podprahové prúdy, tečú aj v pokoji. Znižuje ju <b>power gating</b> a vyššie prahové napätie.</li></ul>
<p>Nižšie V<sub>DD</sub> šetrí energiu, ale spomaľuje hradlá.</p>
<h3>SRAM a DRAM</h3>
<table class="tt small"><tr><th></th><th>SRAM</th><th>DRAM</th></tr><tr><td>Bunka</td><td>6 tranzistorov</td><td>tranzistor + kondenzátor</td></tr><tr><td>Obnova</td><td>netreba</td><td>pravidelná (refresh)</td></tr><tr><td>Vlastnosti</td><td>rýchla, drahá</td><td>hustá, lacná</td></tr><tr><td>Použitie</td><td>cache</td><td>operačná pamäť</td></tr></table>
<p>Word line aktivuje riadok buniek, bit line prenáša dáta. Čítanie DRAM je deštruktívne, obsah treba zapísať späť.</p>`,

  casovanie: `
<h3>Latch a preklápací obvod</h3>
<p><b>D latch</b> reaguje na <b>úroveň</b>: kým je otvorený, Q kopíruje každú zmenu D; keď sa zavrie, drží poslednú hodnotu. <b>Preklápací obvod</b> prečíta D iba raz, pri <b>hrane</b>. Skladá sa z dvoch latchov s opačnými hodinami (master-slave).</p>
<h3>Hodinový signál</h3>
<p>f = 1/T. Strieda je pomer trvania jednotky a nuly T<sub>H</sub>/T<sub>L</sub>; v katalógoch sa duty cycle zvyčajne udáva ako T<sub>H</sub>/T v percentách.</p>
<h3>Setup a hold</h3>
<p><b>Setup time</b>: koľko <b>pred</b> hranou musia byť dáta stabilné. <b>Hold time</b>: koľko <b>po</b> hrane musia stabilné ostať. Pri porušení hrozí zápis zlej hodnoty alebo <b>metastabilita</b>.</p>
<h3>Najvyššia frekvencia</h3>
<p>T<sub>min</sub> = T<sub>CTO</sub> + T<sub>logika</sub> + T<sub>SETUP</sub>, kde T<sub>CTO</sub> je oneskorenie z hodín na výstup registra. f<sub>max</sub> = 1/T<sub>min</sub>.</p>
<h3>Synchrónny a asynchrónny reset</h3>
<p>Synchrónny pôsobí až pri hrane: je odolný voči rušeniu, ale potrebuje hodiny. Asynchrónny pôsobí hneď, je však citlivý na presluchy a po uvoľnení treba dodržať reset recovery time.</p>`,

  navrhy: `
<h3>Postup návrhu</h3>
<ol><li>slovné zadanie,</li><li>diagram a tabuľka stavov,</li><li>výber pamäťového elementu,</li><li>tabuľka prechodov zvoleného elementu,</li><li>minimalizácia,</li><li>optimalizácia,</li><li>implementácia.</li></ol>
<h3>Jeden obvod z druhého</h3>
<p>Ak máš napr. T obvod a potrebuješ D obvod, urob tabuľku: vstup D a starý stav Q<sub>t−1</sub> určia nový stav Q<sub>t</sub>. Z prechodu Q<sub>t−1</sub> → Q<sub>t</sub> odčítaj potrebné T. Vyjde T = D ⊕ Q. Rovnako postupuješ pri každej dvojici obvodov, X využiješ pri minimalizácii.</p>
<h3>Zmysluplné stavy</h3>
<p>Stav si pamätá iba to, čo obvod potrebuje vedieť o minulosti: automat na nápoje vhodenú sumu, sériová sčítačka prenos, porovnanie so vstupom spred dvoch taktov posledné dva bity.</p>`,

  registre: `
<h3>Register</h3>
<p>N preklápacích obvodov D so spoločnými hodinami uchová N bitov. Paralelný register zapíše všetky bity naraz, <b>posuvný</b> ich pri každom takte posunie o jedno miesto.</p>
<ul><li>sériovo → paralelne: N taktov zápisu, potom čítaš všetky výstupy naraz,</li><li>paralelne → sériovo: multiplexory prepínajú medzi zápisom a posunom,</li><li>sériové čítanie je deštruktívne.</li></ul>
<h3>Špeciálne čítače</h3>
<table class="tt small"><tr><th>Čítač</th><th>Spätná väzba</th><th>Stavov</th></tr><tr><td>dvojkový</td><td>kombinačná logika</td><td>2<sup>N</sup></td></tr><tr><td>kruhový (one-hot)</td><td>Q0 ← posledný Q</td><td>N</td></tr><tr><td>Johnsonov</td><td>Q0 ← negácia posledného Q</td><td>2N</td></tr></table>
<h3>Mód, kapacita a delenie frekvencie</h3>
<p><b>Mód</b> je počet stavov, <b>kapacita</b> najväčšie číslo: čítač 0 až 7 má mód 8 a kapacitu 7. T obvod s T = 1 delí frekvenciu dvoma, preto má výstup Q<sub>k</sub> dvojkového čítača frekvenciu f<sub>CLK</sub>/2<sup>k+1</sup>.</p>`,

  vhdl: `
<h3>Opis hardvéru</h3>
<p>HDL (VHDL, Verilog, SystemVerilog) obvod <b>opisuje</b>, neprogramuje. Príkazy mimo <code>process</code> platia všetky naraz.</p>
<h3>Entita a architektúra</h3>
<pre class="steps">entity hradlo is
  port ( a, b : in std_logic;
         y    : out std_logic );
end hradlo;

architecture rtl of hradlo is
begin
  y &lt;= a nand b;
end rtl;</pre>
<p><b>Entita</b> je rozhranie (názvy, smer a šírka portov), <b>architektúra</b> funkcia alebo štruktúra. Opis môže byť behaviorálny, štrukturálny alebo data flow.</p>
<h3>Process</h3>
<p>Spustí sa pri zmene signálu zo zoznamu v zátvorke, jeho príkazy sa vyhodnocujú postupne. <code>rising_edge(clk)</code> znamená nábežnú hranu. Reset testovaný <b>pred</b> hranou je asynchrónny, <b>vnútri</b> podmienky na hranu synchrónny. Podmienka iba na úroveň vytvorí latch.</p>
<h3>Od opisu k čipu</h3>
<p>HDL opis → simulácia → <b>syntéza</b> (hradlová schéma) → <b>place and route</b> (rozmiestnenie a prepojenie) → ASIC alebo FPGA.</p>`,
};

export const HOWTO = `
<h3>Ako sa hrá</h3>
<p>Mapa sleduje kapitoly zbierky <i>Logické systémy — Zbierka riešených príkladov</i> (Nagy, Stopjaková, STU 2024). Každý hex má niekoľko výziev; keď splníš všetky, hex je <b>zvládnutý</b> a otvoria sa ďalšie.</p>
<ul>
<li><b>(i)</b> otvorí teóriu ku kapitole — kedykoľvek, zadarmo.</li>
<li><b>💡 Nápoveda</b> ukáže ďalší krok riešenia. Každá stojí 3 XP z odmeny za úlohu.</li>
<li><b>Ukáž riešenie</b> vyplní správnu odpoveď (úloha potom dá 0 XP). Pozri si vysvetlenie a choď ďalej.</li>
<li>Úlohy sa generujú náhodne, takže každý pokus je iný.</li>
<li>Výzva bez nápovied = ★★★. Diamant ◆ je test: 5 otázok bez nápovied, všetky musia byť správne. Korunka 👑 = všetky výzvy na ★★★ a test.</li>
</ul>
<h3>Zápis výrazov</h3>
<p>Negácia <code>A'</code> alebo <code>!A</code>, skupina <code>!(A+B)</code>; súčin <code>A.B</code> alebo <code>AB</code>; súčet <code>A+B</code>; XOR <code>A⊕B</code> alebo <code>A^B</code>. Pod políčkom sa výraz hneď zobrazí s čiarami nad negáciami.</p>`;
