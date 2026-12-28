DEDUKTOR 1.1.20
Rozpakuj ZIP, umiesc wszystkie pliki w katalogu glownym repozytorium GitHub. Settings > Pages > Deploy from a branch > main / (root). Otworz opublikowany adres HTTPS w Safari na iPadzie, wybierz Udostepnij > Dodaj do ekranu poczatkowego. Po pierwszym pelnym zaladowaniu aplikacja dziala offline. Dane pozostaja lokalnie w przegladarce; regularnie eksportuj kopie JSON. Nie ma automatycznego rozwiazywania. Aktualizacje: zmien wersje CACHE w sw.js i opublikuj wszystkie pliki.

Aktualizacja: wgraj wszystkie 8 plikow do tego samego repozytorium. Przycisk Aktualizacja sprawdza version.json oraz service worker. Dane pozostaja w localStorage.

1.0.4: usunieto przycisk Gumka. Ponowne dotkniecie tym samym kolorem usuwa reczne oznaczenie.

1.0.5: jednorazowy komunikat po uruchomieniu nowej wersji, takze po aktualizacji automatycznej.

1.0.6: kontrastowe oznaczenie aktywnego narzedzia, przygaszenie pozostalych kolorow.

1.0.7: biblioteka spraw, wyszukiwanie, filtry, sortowanie, zmiana nazwy, usuwanie i licznik recznych oznaczen. Starsze sprawy bez daty modyfikacji zachowuja kolejnosc dodania.

1.0.9: poprawa kontrastu biblioteki i okien dialogowych w obu motywach.

1.1.1: osobne oznaczenia zbrodni, automatyczne wnioski i wykluczenia. Dane schema 2 pozostaja bez zmian.

1.1.1: naglowki tylko dla oznaczen zbrodni; stare kolorowe oznaczenia naglowkow usuwane.

1.1.4: fioletowe tlo i obramowanie wierszy oraz kolumn zbrodni, gwiazdka na potwierdzonym przecieciu, globalny przelacznik wyróżnienia. Bez zmiany formatu danych.

1.1.4: automatyczne odpowiedzi na podstawie oznaczen zbrodni; wpisy reczne pozostaja niezalezne.

1.1.5: nowe sprawy z pelna baza otrzymuja automatyczny rozmiar i niezaleznie losowane naglowki. Czwarta odpowiedz to lista wyboru z etykieta z bazy. Istniejace sprawy zachowuja postep; opcja Wczytaj uklad z bazy wymaga potwierdzenia i resetuje oznaczenia. Baze JSON importuj lokalnie, nie publikuj jej w GitHub.

1.1.6: ikona konfiguracji w naglowku otwiera modalne okno ustawien sprawy. Przeniesiono edycje, automatyzacje, wyroznianie zbrodni, wczytanie ukladu i czyszczenie oznaczen. Wczytanie ukladu widoczne tylko gdy kompletna baza rozni sie od aktualnych naglowkow lub rozmiaru. Uklad macierzy i panelu rozwiazania, schema 2 oraz klucz localStorage pozostaja bez zmian.

1.1.7: szybki wybor zagadki przez numer, strzalki, filtry statusu i pierwsza nierozpoczeta. Dane i format JSON bez zmian.

1.1.8: eksport i import kopii aplikacji przeniesiono do Konfiguracji > Zarzadzanie danymi. Konfiguracja dostepna takze przy pustej bibliotece. Import bazy odpowiedzi pozostaje w bibliotece. Format kopii i lokalny zapis bez zmian.

1.1.10: reczne oznaczenia zbrodni bez propagacji; opcjonalne wyroznianie wierszy i kolumn w konfiguracji (domyslnie wylaczone dla nowych ustawien). Dotkniecie naglowka pokazuje pelna nazwe, ponowne dotkniecie ja ukrywa.

1.1.11: podglad nazwy przy naglowku, pozycjonowanie przy przewijaniu i zmianie skali; wersja obok nazwy aplikacji.

1.1.12: strzalki w edycji sprawy pozwalaja ustawic kolejnosc naglowkow w kazdej kategorii. Przy zmianie kolejnosci oznaczenia przechodza razem z naglowkami.

1.1.13: opcjonalne headerOrder we wpisie bazy podaje kolejnosc nazw osobno dla kazdej kategorii. Kazda lista musi zawierac dokladnie raz wszystkie nazwy z odpowiadajacej kolumny rows. Jesli pole jest pominiete, kolejnosc naglowkow jest losowana.

1.1.14: opcjonalne matrixLayouts w bazie definiuje uklad macierzy dla wybranych zagadek. Dla kazdego numeru rows i columns podaja indeksy kategorii od zera, a labels nazwy kategorii w kolejnosci kolumn danych rows we wpisie. Wpis musi miec headerOrder. Nowa sprawa stosuje uklad z bazy i zapisuje go razem z postepem.

1.1.15: opcjonalne matrixLayouts[numer].icons podaje symbole w kolejnosci headerOrder. Nowe sprawy wczytuja je automatycznie. W rozpoczetych sprawach przycisk Wczytaj ikony z bazy dopasowuje symbole po nazwie i zachowuje wlasne obrazy.

1.1.16: w kazdej kategorii mozna zaznaczyc tylko jeden element jako Zbrodnia. Ponowne stukniecie zaznaczonego elementu zdejmuje oznaczenie.

1.1.17: przycisk Wyczysc macierz na pasku narzedzi usuwa oznaczenia biezacej sprawy po potwierdzeniu. Operacje mozna cofnac.

1.1.18: wieksza gwiazdka pod macierza podswietla sie na zloto po poprawnym sprawdzeniu zagadki bez wczesniejszego odsloniecia odpowiedzi. Aplikacja zapamietuje odsloniecie i zdobyte wyroznienie w danej sprawie.

1.1.19: gwiazdka jest wskaznikiem automatycznego wyroznienia. Dawne reczne oznaczenia gwiazdki sa usuwane przy wczytywaniu spraw.

1.1.20: pole Sprawa zakonczona jest wskaznikiem. Zaznacza sie automatycznie po sprawdzeniu poprawnego rozwiazania.

1.1.22: tryb cykliczny pola macierzy przelacza zielony znacznik, czerwony znacznik i puste pole. Przyciski w panelu rozwiazania maja rowna szerokosc.
