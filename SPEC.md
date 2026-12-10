# SPEC — „Collatz on the Cylinder” (strona-artykuł na GitHub Pages)

Status: **szkic do akceptacji**. Nic poza tym plikiem jeszcze nie powstało.

## 0. Dwie sprawy do potwierdzenia przed budową

**A. Niezmiennik nawojów jest tożsamością teleskopową (czyli TRIVIAL, nie OPEN).**
Skok to (φ_{i+1} − φ_i) mod 1, więc suma skoków ≡ φ_koniec − φ_start (mod 1). Trajektoria kończy się w 1, a φ(1) = 0, więc φ_start + Σ skoków jest zawsze liczbą całkowitą.
To samo dotyczy walca Graya ze skokami w (−1/2, 1/2]: każdy reprezentant różnicy mod 1 daje tę samą resztę. W widżecie C wyszłoby więc zawsze 100%.
Propozycja: niezmiennik oznaczam jako TRIVIAL (z jednolinijkowym dowodem). Jako OPEN pokazuję to, co nietrywialne, czyli **którą liczbę całkowitą** dostajemy (sam numer nawoju W(n)): jego rozkład, związek z liczbą kroków nieparzystych i porównanie W zwykłego z W Graya.
W widżecie C zamiast „% spełniających niezmiennik” pokażę: (1) potwierdzenie 100% liczone dokładnie na BigInt (jako test poprawności kodu), (2) histogram W_zwykły i W_Gray dla zakresu n oraz ich korelację, (3) statystyki R(n) (patrz B).

**B. Definicja R(n) — potrzebuję doprecyzowania.** Moja robocza interpretacja:
dla każdego kroku i: φ = φ₂(x_i), Δφ = skok do następnej wartości, R_i = Δφ / (1 − φ).
Geometrycznie: R_i to minus nachylenie prostej przez punkt (φ, Δφ) i punkt (1, 0). Kroki o tym samym R leżą na jednej prostej przez (1, 0).
Pytania: czy Δφ to skok mod 1 (zawsze ≥ 0)? Czy R liczymy dla każdego kroku, czy jedno R na liczbę (np. dla kroku 3x+1 z danego n)? Które punkty łączysz w wariancie 3x−1 (np. cykle {1,2}, {5,7,10,14,20}, {17,…})?
Jeśli nie odpowiesz, buduję według tej interpretacji i opisuję ją na stronie jako „working definition”.

## 1. Technologia (dlaczego tak)

- Statyczny HTML + CSS + JavaScript (moduły ES), bez kroku budowania i bez bibliotek: GitHub Pages serwuje to bez konfiguracji.
- Wykresy na Canvas (szybki przy tysiącach punktów wieży parzystości), skalowane do szerokości ekranu i gęstości pikseli telefonu.
- Wzory pisane HTML-em (indeksy, Unicode), bez KaTeX. Nie zależymy od zewnętrznych serwerów.
- Arytmetyka: trajektorie zawsze na BigInt (dokładnie dla każdego n). Fazy φ liczone z najwyższych 53 bitów, a weryfikacja niezmiennika na dokładnych ułamkach diadycznych w BigInt.

Pliki:
```
index.html            artykuł (6 sekcji)
css/style.css
js/collatz.js         czysta matematyka, bez DOM (działa w przeglądarce i w Node)
js/draw.js            wspólne rysowanie tarczy, osi, etykiet
js/widgets/*.js       intro, A, B, C, D, mini-wizualizacje TRIVIAL
test/collatz.test.mjs testy: node --test
SPEC.md, README.md
```
Uwaga: moduły ES nie działają z pliku otwartego dwuklikiem (file://). Lokalnie trzeba uruchomić `python3 -m http.server`; na GitHub Pages działa od razu.

## 2. Styl wizualny (wybrany skillem antialgorithm)

Odrzucony domysł: granatowe tło + złoty zegar albo steampunkowe mosiężne zębatki na kremowym papierze.
Wybór: **podzielnica (dividing plate)**. To tarcza z otworami na koncentrycznych okręgach, której zegarmistrzowie i ślusarze używają do dzielenia okręgu na równe części przy nacinaniu zębatek. To dosłownie „wstawianie punktów na okręgu”, więc motyw wynika z tematu, a nie jest naklejoną dekoracją.
- Widżety to „płyty” pokryte niebieskim tuszem traserskim (layout dye), w którym linie są wydrapane rysikiem: jasne, stalowe kreski na głębokim niebieskim. Punkty diadyczne to nawiercone otwory, a głębokość poziomu to rozmiar otworu.
- Tekst artykułu leży na jasnym, chłodnym tle surowego metalu (jasnoszary, nie kremowy), szeroka kolumna, czytelny szeryfowy krój systemowy (Charter/Georgia), liczby w kroju o stałej szerokości.
- Etykiety jak tłoczone znaczki stemplem ślusarskim: **KNOWN** (pełna stal, z linkiem do źródła), **TRIVIAL** (konturowy znaczek, obok jednolinijkowy dowód), **OPEN** (czerwony tusz traserski, „jeszcze nieobrobione”). Kolor zawsze idzie w parze z tekstem etykiety, więc daltoniści też odczytają.
- Faktura tylko w tle płyt, nigdy na danych: osie, liczby, przyciski i etykiety zostają ostre i kontrastowe. Na telefonie płyty mają pełną szerokość, a kontrolki są duże.

## 3. Struktura strony

1. **Intro**: krótko, czym jest Collatz i walec (φ₂). Duża animacja trajektorii n = 27 na tarczy: punkt skacze do przodu po okręgu, kroki /2 widać jako „stanie w miejscu”. Pole n i przycisk play.
2. **What is known** (wszystko KNOWN): każdy punkt sprawdzę w internecie. Bez potwierdzonego źródła punkt wypada (zapiszę w README, co wypadło i dlaczego). Kandydaci: przegląd Lagariasa; mapa 2-adyczna i sprzężenie z przesunięciem (Lagarias; Bernstein–Lagarias); wektory parzystości (Terras); heurystyka dryfu log(3/4); Tao 2019; Benford (Kontorovich–Miller, Lagarias–Soundararajan); Stern–Brocot, ?(x) Minkowskiego, van der Corput, twierdzenie o trzech odstępach, kod Graya ↔ mapa namiotowa, odometr. Każdy punkt to 1–3 zdania i jeden link (DOI/arXiv/strona autora).
3. **What is trivial** (wszystko TRIVIAL, każde z jednolinijkowym dowodem):
   φ₂(2n) = φ₂(n); φ₃(3n) = φ₃(n); φ₃(3n+1) = φ₃(n) + 1/3^(k₃+1); „konflikt dwóch zegarów” jako wniosek; liczby nieparzyste ↔ nowe punkty diadyczne; 1/2 + … + 1/2^k = (2^k−1)/2^k; krok na torusie = stały wektor + O(1/n); niezmiennik nawojów (teleskop, patrz 0.A). Mini-wizualizacje: dwa małe zegary obok siebie (×2 i ×3 „niewidoczne”), animacja wstawiania punktów 1, 3, 5, 7, 9…
4. **Playground** (OPEN / EXPERIMENTAL): widżety A–D (sekcja 4).
5. **Open questions**: zebrane pytania z widżetów + wątek „Farey/Stern–Brocot neighbours and 3x−1 basins: preliminary anti-correlation, decisive test pending”, wyraźnie oznaczony jako niezweryfikowany (bez liczb, których nie mam).
6. **Footer**: link do kodu, zaproszenie do eksperymentów, informacja, że to amatorska eksploracja zrobiona z pomocą AI.

## 4. Widżety

Każdy ma: pole n (albo zakres), suwak liczby kroków, przycisk Animate i ramkę „What to look at / Open question”.

- **A. Cylinder + parity tower**: tarcza φ₂ z trajektorią, przewijana lista skoków, licznik nawojów z weryfikacją niezmiennika na żywo (dokładny BigInt, ✓/✗). Pod spodem wieża parzystości dla zakresu (domyślnie n ∈ [1024, 2047], co daje równe kolumny): x = φ₂(n), y = numer kroku pełnej trajektorii, kolor = parzystość.
- **B. Two clocks + torus**: tarcza φ₂ i tarcza φ₃ obok siebie (na telefonie jedna pod drugą), zsynchronizowane wspólnym suwakiem. Na φ₃ dwie warstwy: pierwsza cyfra trójkowa 1 (wewnętrzny pierścień) i 2 (zewnętrzny). Pod spodem kwadrat torusa ({log₂ n}, {log₃ n}): każdy krok rysowany jako stały wektor plus poprawka log(1 + 1/(3n)), poprawka jako osobny kolorowy odcinek z długością w tooltipie. Wykres poprawek w funkcji kroku.
- **C. Gray clock**: tarcza φ₂ i tarcza φ_G obok siebie, nawoje ze znakiem (skoki w (−1/2, 1/2]). Dla zakresu n: wyniki z punktu 0.A (100% teleskopu, histogramy W, korelacja) oraz R(n) w obu orientacjach (wykres punktów (φ, Δφ) z prostymi przez (1, 0)).
- **D. Clock builder**: lista poziomów; na każdym wybór liczby wstawianych punktów w łuk (1 → podział 2, 2 → podział 3, …) i kierunek: zgodnie / przeciwnie / naprzemiennie (naprzemiennie = odwracamy numerację w co drugim łuku-rodzicu; to jest potrzebne, żeby preset Gray dawał dokładnie φ_G).
  Presety: binarny (2,2,2…), trójkowy (3,3,3…), Gray (2,2,2…, naprzemiennie), 2-3-2-3 (wstawiane 1,2,1,2…).
  Animacja powstawania punktów (n = 1, 2, 3, …) i trajektoria Collatza w tej numeracji. Notka: przy pełnej dowolności reguł system opisuje prawie wszystko, więc ciekawe są reguły „ślepe” na jakąś operację (np. ×6 dla 2-3-2-3); widżet pokazuje na żywo, czy φ(6n) = φ(n) dla bieżącej reguły.
  Założenie (wywiedzione z Twoich przykładów binarnego i trójkowego): po iloczynach B₀ = 1, B_L = d₁·…·d_L, poziom L to liczby n ∈ [B_L, B_{L+1}), pozycja = ((n − B_L) mod B_L) / B_L, warstwa = ⌊(n − B_L)/B_L⌋. Dla 2,2,2… daje φ₂, dla 3,3,3… daje φ₃ z dwiema warstwami, a dla 2-3-2-3 rzeczywiście φ(6n) = φ(n).

## 5. Testy (`node --test`)

Sprawdzają dla wielu n (losowe do 10^6 i kilka BigInt ~10^30):
φ₂(2n) = φ₂(n); φ₃(3n) = φ₃(n); φ₃(3n+1) = φ₃(n) + 1/3^(k₃+1) (dokładnie, na ułamkach); liczby nieparzyste w [2^k, 2^(k+1)) dają dokładnie nowe punkty o mianowniku 2^k; suma 1/2 + … + 1/2^k = (2^k−1)/2^k; krok torusa minus stały wektor = log(1+1/(3n)) i jest < 1/(3n ln2); niezmiennik nawojów (zwykły i Gray) dokładnie; φ_G(n) = gray(n − 2^k)/2^k jest permutacją punktów poziomu k; builder: presety binarny/trójkowy/Gray odtwarzają φ₂/φ₃/φ_G, a 2-3-2-3 spełnia φ(6n) = φ(n); długości trajektorii zgodne ze znanymi wartościami (27 → 111 kroków).

## 6. Kryteria „gotowe”

- [ ] Jest 6 sekcji; każde twierdzenie ma etykietę KNOWN / TRIVIAL / OPEN; każdy KNOWN ma działający link (sprawdzony).
- [ ] Widżety A–D działają dla n ≤ 10^6 płynnie, a dla większych n (BigInt) poprawnie; zakresy w wieży i statystykach są ograniczone tak, żeby przeglądarka się nie zawieszała (limit opisany w UI).
- [ ] `node --test` przechodzi.
- [ ] Sprawdzone lokalnie w Chromium: zrzuty ekranu każdego widżetu w widoku komputera i telefonu, zero błędów w konsoli.
- [ ] Strona działa z GitHub Pages bez kroku budowania (tylko ścieżki względne).
- [ ] Nigdzie nie ma słów „proof of Collatz”, „new number system”, „discovery” ani tematu „1/2 + 1/4 + … ≠ 1”.

## 7. Czego nie robię

Backend, konta, komentarze, analityka, zewnętrzne biblioteki i fonty, tryb ciemny, tłumaczenie na polski.

## 8. Zmiany w trakcie budowy (po akceptacji)

- Numer nawoju na zwykłym zegarze ma wzór **W = E − O − k₂(n)** (krok 3x+1 dokłada 1 albo 2 bity i zawija przez 12 dokładnie przy 2). Trafił do TRIVIAL i do testów. Jako OPEN zostaje nawój Graya W_G (empirycznie W_G ≈ −0,09·O, korelacja ≈ −0,89, ale to nie jest funkcja O).
- R(n): przy roboczej definicji punkty (φ, Δφ) leżą na dwóch prostych Δφ ≈ (1+φ)/2 i (3−φ)/4, co jest trywialne. Efektu „proste przez (1, 0)” to nie odtwarza, więc na stronie panel ma status placeholder, a w Open questions jest pytanie o dokładną definicję.
- Wieża parzystości przybliża oś x do zakresu φ₂ pokrytego przez wybrane n.
- Linki KNOWN zweryfikowano wyszukiwarką; z maszyny budującej nie dało się ich otworzyć (sieć zablokowana).

## 9. Rozbudowa: widżet E „Collatz Sun” (plan do akceptacji, 2026-12-10)

Źródło: `prompt_widget_E.md`. Styl strony bez zmian (bez antialgorithm).

**Sprawdzone przed planem (Python, pierwsze 100 000 startów n ≡ 3 mod 6):** max C = 0,32555 przy n = 993; wzór W = ⌈μ + s(log₂3 − 1)⌉ działa bez wyjątku; drogi wejścia 17→13→5: 46,1%, 35→53→5: 44,9%. Zgadza się z promptem.

**Zmiany:**
1. `js/collatz.js`: funkcja `oddPath(n)` (ścieżka po nieparzystych: s, liczba dzieleń, C, skoki, droga wejścia) w Number z przełączeniem na BigInt, gdy x > 2^53/3.
2. Sekcja 03 TRIVIAL: nowe karty: L = W − m; przejście przez 12 ⇔ 3x+1 ma o 2 bity więcej; skoki w [1/2, 2/3] (wzory (1+a)/2 i (3−a)/4); W = μ + s(log₂3 − 1) + C i wniosek z sufitem; łańcuch poprzedników x → 4x+1. Wzór „W = dzielenia − s − ⌊log₂n⌋” to ta sama tożsamość co istniejąca W = E − O − k₂, więc dopiszę go jako drugą postać w istniejącej karcie, bez duplikatu. Karta OPEN: „C < ok. 0,326” (empiryczne).
3. Widżet E w Playground (`js/widgets/widgetE.js` + `js/sunWorker.js`): tarcza, kąt μ/m, promień W/L, kolor s / droga wejścia / jednolity, suwak podświetlający jedno s, 30 tys. / 1 mln / 5 mln / 20 mln startów, Web Workery z paskiem postępu, powyżej 30 tys. tylko gęstość końców, obcięcie najdalszych 0,2%. Ramka „What to look at”.
4. Pod nim test kontrolny: prawdziwe słońce + model A + model B (30 tys.), przycisk „Reroll”.
5. Sekcja 05: dwa nowe punkty OPEN (korale = drogi wejścia; rytmy korony = przybliżenia log₂3, z zastrzeżeniem o klasycznej heurystyce).
6. Testy `node --test`: każda nowa tożsamość + na 100 000 startów C < 0,33 i wzór z sufitem bez wyjątku.

**Założenia:** liczba „s” w kolorze = liczba kroków 3x+1 na ścieżce nieparzystej; „droga wejścia” = dwie ostatnie nieparzyste przed 5 (top 6 + „other”; starty, które nie przechodzą przez 5, np. kończące się przez …→ 1 bez 5, idą do „other”). 20 mln liczę przyrostowo i można przerwać.

**R(n) (Konrad nie ma dokładnej definicji):** propozycja: usunąć wykres R i akapit R z widżetu C oraz punkt 4 z Open questions; zostaje panel z histogramami W i W_G. Kod `Rvalue` usuwam razem z panelem.

**Gotowe, gdy:** testy przechodzą; widżet E działa dla 30 tys. i 1 mln bez zawieszenia (20 mln z paskiem), na komputerze i telefonie, zero błędów w konsoli; modele A i B obok prawdziwego słońca; oba nowe punkty w Open questions.

**Zrobione (2026-12-10).** Odstępstwa od promptu: (1) skoki nie zawsze mieszczą się w [1/2, 2/3]: górna granica to 2/3 + 1/(3·2^k), przekraczają ją tylko liczby 1010…1₂ (3, 5, 11, 21, 43, …); tak to opisano i przetestowano. (2) W jest całkowite, więc przy promieniu W końce leżą na okręgach; falbanki widać jako łuki na kolejnych okręgach. (3) Panel R usunięty z widżetu C (bez definicji R(n)). Pomiary w Chrome: 1 mln startów ≈ 0,8 s, 20 mln ≈ 14 s; do 1,2·10⁸ żadna ścieżka nie przekroczyła 2^53/3, ale przełącznik na BigInt jest i ma test.

## 10. Widżet F „Skok fazowy y·x ± z” (2026-12-10)
- Przywraca wykres (faza φ, skok) usunięty razem z panelem R; przy y=3, z=+1 pokazuje stary obraz (dwie proste (1+φ)/2 i (3−φ)/4).
- Lewa część: jeden krok na tarczy (np. 3 → 10: z 1/2 do 1/4, skok 3/4), dokładne ułamki (BigInt).
- Prawa część: skok względem fazy dla wszystkich nieparzystych x ≤ N, z przewidzianymi prostymi i ich wzorami; dowolne y, z ≥ 0, znak ±.
- Testy: 3→10 daje 3/4, proste dla y=3, pokrycie [0,1) dla y ≤ 300, odchylenie ≤ z/2^k.

## 11. Widżet G „Cykle jako gwiazdy” + przegląd (2026-12-10)
- Cykl mapy y·x ± z na tarczy jako wielokąt gwiaździsty; 3x−1: cykl 5 = {2/1}, cykl 17 = {7/4}. Te same punkty na wykresie skoku z widżetu F.
- Tożsamość (Trivial): W = s·{log₂ y} + C, C = Σ log₂(1 ± z/(y·x)).
- Przegląd w przeglądarce: y = 3, 5, 7, nieparzyste z ≤ 99, oba znaki; udział gwiazd wg długości cyklu, ułamki W/s a ułamki łańcuchowe {log₂ y}.

## 12. Rodzaje cykli, słowo przejść, schody (2026-12-10)
- Reguła (Trivial): rozrzut s·(max E − min E) < 1 i gcd(W, s) = 1 ⇒ gwiazda {s/(W mod s)}; 1 < gcd < s ⇒ gwiazda złożona.
- Widżet G pokazuje rodzaj cyklu i słowo przejść (zrównoważone / nie); przegląd liczy 4 rodzaje.
- Panel „Staircase”: W/s każdego cyklu 3x + c, |c| ≤ 999, kolor = rodzaj.

## 13. Wprowadzenie: podwajający się walec (2026-12-10)
- Animacja na początku sekcji 01 (walec stałej wielkości, przy każdym podwojeniu oś kurczy się o połowę w 0,9 s): walec toczy się po osi liczbowej, obwód 1 na [0,2], potem 2^k na [2^k, 2^(k+1)]; jeden obrót na oktawę, czerwony punkt odciska 0, 1, 2, 4, 8, 16, 32; liczba n odciska się w miejscu φ₂(n).
