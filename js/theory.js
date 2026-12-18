/**
 * Vysvetlivky (i) ku každému hexu. Spracované podľa: L. Nagy, V. Stopjaková: Logické systémy —
 * Zbierka riešených príkladov, STU Bratislava 2024 (CC BY 4.0). Bonus podľa prednášok P. Kaprálika.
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
<p>Keďže 2<sup>4</sup> = 16, každé <b>štyri bity</b> sú jedna hex číslica. Číslo rozdeľ po štvoriciach od LSB (zľava doplň nuly): 423<sub>D</sub> = 1 1010 0111<sub>B</sub> = 0001 | 1010 | 0111 = 1A7<sub>H</sub>. Naspäť: C2<sub>H</sub> = 1100 0010<sub>B</sub> = 128 + 64 + 2 = 194<sub>D</sub>.</p>
<p class="src">Zbierka, kapitola 1.</p>`,

  pt: `
<h3>Pravdivostná tabuľka (PT)</h3>
<p>Pri N vstupných a M výstupných premenných má PT N + M stĺpcov a <b>2<sup>N</sup> riadkov</b> (všetky kombinácie vstupov). Vstupy vyplníš ako binárne čísla 0, 1, 2, … alebo tak, že prvý stĺpec má polovicu núl a polovicu jednotiek, ďalší striedavo po štvrtinách atď. Prvá premenná je MSB.</p>
<h3>Elementárne funkcie</h3>
<p>NOT ${ov('A')}, AND A.B, OR A + B, NAND ${ov('A.B')}, NOR ${ov('A + B')}. Negácia, súčin a súčet tvoria <b>úplný súbor logických funkcií (ÚSBF)</b> — dá sa z nich zložiť čokoľvek. V predmete znamená „+“ vždy logický súčet a „.“ logický súčin.</p>
<h3>De Morganovo pravidlo</h3>
<p>${ov('A + B')} = ${ov('A')}.${ov('B')} &nbsp; a &nbsp; ${ov('A.B')} = ${ov('A')} + ${ov('B')}. Súčet sa mení na súčin (a naopak) a negácia sa pridá v dvoch úrovniach: nad každú premennú a nad celú stranu.</p>
<h3>Postup (vzorový príklad 2.2)</h3>
<ol><li>vyplň vstupnú časť PT,</li><li>priprav negované premenné,</li><li>vypočítaj každý člen zvlášť,</li><li>sčítaj členy (f = 1, ak je aspoň jeden člen 1).</li></ol>
<p>Dve funkcie sú <b>ekvivalentné</b>, ak majú v každom riadku rovnaký výstup.</p>
<p class="src">Zbierka, kapitola 2.</p>`,

  kmapa: `
<h3>Karnaughova mapa</h3>
<p>K-mapa je grafická podoba PT s 2<sup>N</sup> políčkami. Číslo políčka = číslo riadku PT. <b>Pruh premennej</b> označuje oblasť, kde je premenná v logickej 1; mimo pruhu je 0. V predmete používame toto rozloženie (pruhy A, B vpravo, C, D hore):</p>
<table class="tt small knum"><tr><td>0</td><td>1</td><td>3</td><td>2</td></tr><tr><td>4</td><td>5</td><td>7</td><td>6</td></tr><tr><td>12</td><td>13</td><td>15</td><td>14</td></tr><tr><td>8</td><td>9</td><td>11</td><td>10</td></tr></table>
<p>Poradie nie je monotónne (0 1 <b>3 2</b>) — susedné políčka sa líšia vždy len v jednej premennej (Grayov kód).</p>
<h3>3D mapa</h3>
<p>K-mapa je v skutočnosti trojrozmerná: <b>ľavý a pravý okraj susedia</b>, rovnako horný a dolný. Pri minimalizácii je to kľúčové (napr. štyri rohy tvoria jednu slučku).</p>
<p class="src">Zbierka, kapitola 3.</p>`,

  udnf: `
<h3>Jednotkové a nulové body</h3>
<p>Jednotkový (nulový) bod je riadok PT, kde má funkcia hodnotu 1 (0).</p>
<h3>Elementárny súčin a súčet</h3>
<p><b>Elementárny súčin</b> jednotkového bodu obsahuje všetky premenné; premenná, ktorá je v bode 0, je negovaná. Napr. bod A B C = 0 1 1 → ${ov('A')}.B.C.</p>
<p><b>Elementárny súčet</b> nulového bodu obsahuje všetky premenné; negovaná je tá, ktorá je v bode 1. Napr. bod 1 0 1 → (${ov('A')} + B + ${ov('C')}).</p>
<h3>ÚDNF a ÚKNF</h3>
<p><b>ÚDNF</b> = súčet elementárnych súčinov všetkých jednotkových bodov. <b>ÚKNF</b> = súčin elementárnych súčtov všetkých nulových bodov. ÚDNF je výhodná pri málo jednotkách, ÚKNF pri málo nulách. Odvodiť ich vieš z PT aj z K-mapy (podľa pruhov).</p>
<p class="src">Zbierka, kapitola 4.</p>`,

  min: `
<h3>MDNF a MKNF</h3>
<p>Minimálna forma má najmenej operácií a písmen — hardvér je potom menší, rýchlejší, úspornejší a spoľahlivejší. MDNF je súčet mintermov (Sum of Products), MKNF súčin maxtermov (Product of Sums).</p>
<h3>Pravidlá slučiek (grafická minimalizácia)</h3>
<ul><li>počet bodov v slučke je mocnina 2: 1, 2, 4, 8, 16,</li><li>slučky čo najväčšie,</li><li>čo najmenej slučiek,</li><li>každý jednotkový (nulový) bod je aspoň v jednej slučke,</li><li>slučky sa môžu prekrývať,</li><li>nikdy diagonálne,</li><li>okraje mapy susedia (3D),</li><li>X (stav, na ktorom nezáleží) môžeš použiť ako 1 aj ako 0.</li></ul>
<h3>Opis slučky</h3>
<p>Prejdi všetky premenné: ak premenná v slučke <b>mení hodnotu, vypadne</b>. Ak je stále 1, píšeš ju priamo, ak stále 0, negovane (pre MDNF). Pri slučkách núl (MKNF) je to naopak: premenná stále v 0 sa píše priamo. Slučka s 2<sup>k</sup> bodmi má N − k písmen.</p>
<p>Funkcia môže mať viac rovnako dobrých MDNF (vzorový príklad 5.3).</p>
<h3>Algebrická minimalizácia</h3>
<p>Používa zákony Booleovej algebry (distributívny, idempotencia, komplementárnosť, absorpcia…). Napr. A.C + B.C + A.B.C + A.C → B + A.C + ${ov('A')}.${ov('C')}.</p>
<p class="src">Zbierka, kapitola 5.</p>`,

  opt: `
<h3>Minimalizácia vs. optimalizácia</h3>
<p>Optimalizácia upraví už minimálnu formu tak, aby ju realizovalo menej tranzistorov. Najčastejšie: <b>MDNF iba cez NAND</b> a <b>MKNF iba cez NOR</b> pomocou De Morganových pravidiel.</p>
<h3>MDNF → NAND</h3>
<p>Nad celý výraz daj dvojitú negáciu a spodnú rozbi De Morganom:<br>A + B.C = ${ov(`${ov('A')}.${ov('B.C')}`)}</p>
<h3>MKNF → NOR</h3>
<p>B.(A + C) = ${ov(`${ov('B')} + ${ov('A + C')}`)}</p>
<p>Prevod MDNF na NAND a MKNF na NOR je priamočiary; opačné kombinácie potrebujú dvojité negácie navyše. Optimalizovaný tvar je stále ekvivalentný s pôvodnou funkciou.</p>
<p class="src">Zbierka, kapitola 6.</p>`,

  hradla: `
<h3>Logické hradlá</h3>
<p>Značky (IEC): <b>&amp;</b> = AND, <b>≥1</b> = OR, <b>=1</b> = XOR, <b>1</b> = invertor; krúžok na výstupe znamená negáciu (NAND, NOR).</p>
<h3>Postup kreslenia schémy</h3>
<ol><li>vľavo hore zvislé čiary pre vstupné premenné,</li><li>invertory pre negované vstupy,</li><li>hradlá podľa funkcie, pravouhlé spoje,</li><li>kontrola uzlov a názvov.</li></ol>
<h3>Počet tranzistorov (CMOS)</h3>
<table class="tt small"><tr><th>Hradlo</th><th>Tranzistorov</th></tr><tr><td>NOT</td><td>2</td></tr><tr><td>NAND, NOR s k vstupmi</td><td>2k</td></tr><tr><td>AND, OR s k vstupmi</td><td>2k + 2</td></tr></table>
<p>Príklad zbierky: f = ${ov('A')}.D + A.${ov('B')}.C + A.B.${ov('D')} → AND–OR 36 T, NAND–NAND 28 T (o 22 % menej).</p>
<h3>Slovné úlohy</h3>
<p>Nakresli blokovú schému (vstupy, výstupy), zostav PT podľa zadania, minimalizuj v K-mape a nakresli schému. Spoločné mintermy viacerých výstupov zdieľaj (selektor 2-na-2).</p>
<p class="src">Zbierka, kapitola 7.</p>`,

  cmos: `
<h3>CMOS hradlo</h3>
<p><b>Pull-up</b> (PMOS) pripája výstup k VDD (log. 1), <b>pull-down</b> (NMOS) k GND (log. 0). Súčin = tranzistory <b>v sérii</b>, súčet = <b>paralelne</b>.</p>
<h3>Postup</h3>
<ol><li>PT a K-mapa funkcie,</li><li>slučky ako pri minimalizácii,</li><li>PU = MDNF z jednotiek — všetky premenné negované,</li><li>PD = nulové slučky opísané „ako jednotky“ — všetky premenné priamo (PD vedie, keď f = 0),</li><li>kontrola: PU a PD majú rovnaký počet písmen, súčin a súčet sú „do kríža“,</li><li>nakresli schému (negácie pre PMOS nekreslíme — PMOS vedie pri 0).</li></ol>
<p>Príklad: f = ${ov('A.B + C')}: PU = (${ov('A')} + ${ov('B')}).${ov('C')}, PD = A.B + C → 6 tranzistorov namiesto 10 (AND + NOR) — úspora 40 %.</p>
<p>CMOS hradlo prirodzene realizuje <b>negované</b> funkcie; pre nenegovanú pridáme invertor (2 T).</p>
<p class="src">Zbierka, kapitola 8.</p>`,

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
<p>Nauč sa ju odvodiť, nie naspamäť.</p>
<p class="src">Zbierka, kapitoly 9 a 11.</p>`,

  redukcia: `
<h3>Prečo redukovať</h3>
<p>Ručne navrhnutý automat môže mať nadbytočné (ekvivalentné) stavy. Menej stavov = menej bitov pamäte.</p>
<h3>Postup</h3>
<ol><li>tabuľka prechodov automatu,</li><li><b>E<sub>1</sub></b>: stavy s rovnakými výstupmi do jednej množiny,</li><li><b>E<sub>2</sub></b>: dva stavy ostanú spolu, ak pre každý vstup vedú do stavov, ktoré sú spolu v E<sub>1</sub>,</li><li>opakuj, kým E<sub>i+1</sub> = E<sub>i</sub>,</li><li>každá množina = nový stav,</li><li>prepíš tabuľku cez „prekladový slovník“,</li><li>nakresli diagram.</li></ol>
<p>Vzor: E<sub>1</sub> = {A, C, D, E}{B, F} → E<sub>2</sub> = {A, C, E}{D}{B, F} = E<sub>3</sub> → 3 stavy namiesto 6. Ak sa rozpadnú všetky množiny, automat nie je redukovateľný.</p>
<p class="src">Zbierka, kapitola 10; Kaprálik: ekvivalencia automatov.</p>`,

  fsm: `
<h3>Mealy a Moore</h3>
<p>Mealyho automat počíta výstup zo stavu <b>aj vstupov</b>; Mooreov iba zo stavu (dva bloky kombinačnej logiky). Návrh Mealyho býva jednoduchší.</p>
<h3>Postup návrhu</h3>
<ol><li>bloková schéma a stavový diagram (CLK a RST sú vždy),</li><li>redukcia stavov,</li><li>kódovanie stavov — počiatočný stav po resete = samé nuly; K stavov potrebuje ⌈log<sub>2</sub>K⌉ bitov (one-hot: K bitov),</li><li><b>tabuľka stavov</b>: vstupy + starý stav → nový stav + výstup + budiace premenné podľa tabuľky prechodov zvoleného obvodu,</li><li>K-mapy a minimalizácia (X pomáhajú!),</li><li>De Morgan a schéma.</li></ol>
<h3>Turniket</h3>
<p>Dva stavy (zamknuté/odomknuté), vstupy Minca a Tlak. S JK obvodom vyjde J = Minca, K = Tlak — celé riadenie je jediný preklápací obvod.</p>
<p class="src">Zbierka, kapitola 11.</p>`,

  pocitadla: `
<h3>Synchrónne počítadlo</h3>
<p>Je to Mooreov automat: hodiny budia všetky preklápacie obvody naraz a výstupom je priamo obsah pamäte. Navrhuje sa ako FSM — tabuľka stavov, budiace premenné, K-mapy. Stavy mimo postupnosti nikdy nenastanú → <b>X</b>.</p>
<p>Krok môže byť ľubovoľný (napr. 10 → 0 krokom 2). Ak bit nikdy nezmení hodnotu, preklápací obvod netreba — pripojí sa natrvalo na 0 alebo 1.</p>
<h3>Reset vs. set</h3>
<p>Ak má počítadlo začať číslom, ktoré nie je 0, bity v 1 použijú <b>set</b> a bity v 0 <b>reset</b> (napr. 5 = 101: Q2 a Q0 set, Q1 reset).</p>
<h3>Asynchrónne počítadlo</h3>
<p>Kaskáda obvodov zapojených ako T s T = 1 (D obvod so spätnou väzbou z ${ov('Q')}); hodinami je budený len LSB. Počíta iba s krokom 1. Neúplný cyklus sa skráti <b>interným reštartom</b>: detektor čísla N + 1 okamžite vynuluje počítadlo. Napr. 0 až 14: R<sub>int</sub> = ${ov('Q3.Q2.Q1.Q0')}, zlúčený reštart R = Restart . R<sub>int</sub>.</p>
<p class="src">Zbierka, kapitola 12.</p>`,

  vyroky: `
<h3>Výroková logika</h3>
<p>Formula je <b>tautológia</b>, ak je pravdivá pri každom ohodnotení, <b>kontradikcia</b>, ak nie je pravdivá nikdy, inak je <b>splniteľná</b>.</p>
<h3>Spojky</h3>
<table class="tt small"><tr><th>p</th><th>q</th><th>p → q</th><th>p ↔ q</th></tr><tr><td>0</td><td>0</td><td>1</td><td>1</td></tr><tr><td>0</td><td>1</td><td>1</td><td>0</td></tr><tr><td>1</td><td>0</td><td>0</td><td>0</td></tr><tr><td>1</td><td>1</td><td>1</td><td>1</td></tr></table>
<p>Užitočné ekvivalencie: p → q ≡ ${ov('p')} + q ≡ ${ov('q')} → ${ov('p')}; p ↔ q ≡ (p → q).(q → p).</p>
<p>Formuly a, b sú tautologicky ekvivalentné, ak a ↔ b je tautológia (rovnaká pravdivostná tabuľka).</p>
<p class="src">P. Kaprálik: Logické systémy (úvod, výroková logika); príklady z LS.</p>`,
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
