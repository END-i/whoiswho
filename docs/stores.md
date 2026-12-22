# Реліз у Google Play та App Store

Застосунки — тека `mobile/` (Expo, React Native). Уся гра лежить усередині, інтернет не потрібен. Як зібрати й перевірити — README, розділ «Застосунки».

## Що вже готово

- Обидва застосунки збираються на GitHub Actions (`Mobile`) і проходять справжню гру в емуляторі Android та симуляторі iPhone.
- APK для свого Android-телефона: GitHub → Actions → Mobile → останній зелений запуск → Artifacts → `android-apk`. Підпис тестовий: для магазину не підходить.
- Іконки, заставка, дозволи, номер збірки (з версії гри), сторінка приватності `https://whoiswho-akj.pages.dev/privacy`.

## Потрібно від власника

1. **Google Play Console** — $25 один раз. Новий особистий акаунт мусить провести закрите тестування: 12 тестувальників, 14 днів поспіль. Це найдовша частина, тож починати варто з неї.
2. **Apple Developer Program** — $99 на рік. Без нього iPhone-версію не поставити навіть на свій телефон через TestFlight.
3. **Ідентифікатор** `com.endi.whoiswho` (`mobile/app.config.ts`) — тимчасовий (рішення 16.12): поки лишаємо, згодом змінити. Зробити це треба **до першого завантаження в магазин** — потім змінити вже не можна. Разом із ним змінити `appId` у `mobile/.maestro/game.yaml`.
4. **Контактна пошта** для магазинів: її видно всім на сторінці застосунку. Відкладено 16.12: вирішити перед заповненням сторінок магазинів.

## Далі (код, після акаунтів)

- [ ] **Спершу:** змінити ідентифікатор застосунку на остаточний (див. вище).
- [ ] Ключ підпису Android у секретах GitHub і збірка `.aab`.
- [ ] Сертифікат і профіль Apple (ключ App Store Connect API в секретах), збірка `.ipa`, завантаження в TestFlight.
- [ ] Окремий ручний workflow «Release», що завантажує обидві збірки.
- [x] Скриншоти магазину (18.12): `npm run build:app && npm run store:shots` → тека `store-shots/<мова>/` (uk, en, es, bg, de, fr, pt, pl, it; не в репозиторії): по 5 скриншотів iPhone 6,9" (1320 × 2868) і Android (1080 × 2160) з підписами та банер Google 1024 × 500. Гра на них зіграна по-справжньому зі збірки застосунку; підписи, імена гравців і банер кожною мовою — `STORE_TEXTS` у `scripts/store-shots.mjs`, написи кнопок — зі словників гри. На iPad гра йде як iPhone-застосунок, окремі скриншоти не потрібні.
- [ ] Перевірка на справжніх телефонах: звук, камера, «Поділитися», екран не гасне.

## Анкети магазинів

| Питання | Відповідь |
|---|---|
| Які дані збираються | Жодних (App Store: Data Not Collected; Google: no data collected or shared) |
| Реклама, покупки, акаунти | Немає |
| Шифрування (Apple) | Лише стандартне, `ITSAppUsesNonExemptEncryption = false` |
| Вікова категорія | Заповнити анкету за справжнім вмістом: наборів 18+ у застосунку немає |
| Цільова аудиторія (Google) | Вирішити власнику. Якщо вказати дітей до 13 років, діють правила Google Families; «для всієї родини, від 13» простіше |
| Категорія | Ігри → Сімейні / Слова чи Казуальні |

## Тексти для магазину

**Назва (до 30 символів):** Хто є хто: гра для компанії

**Короткий опис (Google, до 80):** Питання для родини, пар і друзів. Один телефон на всіх, без інтернету.

**Підзаголовок (Apple, до 30):** Питання для родини та друзів

**Повний опис:**

> Дізнайтеся одне про одного більше. Передавайте телефон по черзі, тягніть картку й відповідайте: вгадуйте думки рідних, згадуйте спільні історії, показуйте без слів і сперечайтеся, хто з вас найдовше говорить по телефону.
>
> • Понад 800 питань: для всієї родини, для пар, для друзів, на свята й у дорогу
> • Від 2 до 8 гравців на одному телефоні
> • Питання звучать уголос українською, російською, англійською, іспанською та болгарською
> • Колесо, якщо не хочеться вибирати категорію
> • Фото гравців з короною, вусами чи котячими вушками
> • Працює без інтернету. Без реклами, акаунтів і збору даних

### Англійською (з версії 1.13.0)

У магазинах — окремий опис для англійської; назва застосунку на англомовному телефоні — «Who's Who» (`mobile/locales/en.json`). Скриншоти — `store-shots/en/` (`npm run store:shots`).

**Назва (до 30 символів):** Who's Who: Party Question Game

**Короткий опис (Google, до 80):** Questions for family, couples and friends. One phone for all, works offline.

**Підзаголовок (Apple, до 30):** Questions for family & friends

**Повний опис:**

> Get to know each other better. Pass the phone around, draw a card and answer: guess what your family thinks, remember shared stories, act things out without words, and argue over which of you talks on the phone the longest.
>
> • Over 800 questions: for the whole family, for couples, for friends, for holidays and for road trips
> • 2 to 8 players on one phone
> • Every question is read aloud in English, Spanish, Bulgarian, Ukrainian and Russian
> • A wheel, if you don't feel like picking a category
> • Player photos with a crown, a mustache or cat ears
> • Works offline. No ads, no accounts, no data collection

### Іспанською (з версії 1.14.0)

Назва застосунку на іспаномовному телефоні — «Quién es quién» (`mobile/locales/es.json`). Іспанська — без «vosotros», щоб її однаково розуміли в Іспанії й Латинській Америці. Скриншоти — `store-shots/es/` (`npm run store:shots`).

**Назва (до 30 символів):** Quién es quién: preguntas

**Короткий опис (Google, до 80):** Preguntas para familia, parejas y amistades. Un teléfono, sin internet.

**Підзаголовок (Apple, до 30):** Preguntas para familia y amigos

**Повний опис:**

> Conózcanse mejor. Pásense el teléfono por turnos, saquen una carta y respondan: adivinen lo que piensa la familia, recuerden historias compartidas, representen sin palabras y discutan quién habla más rato por teléfono.
>
> • Más de 800 preguntas: para toda la familia, en pareja, en grupo, para las fiestas y para los viajes
> • De 2 a 8 jugadores en un solo teléfono
> • Cada pregunta se lee en voz alta en español, inglés, búlgaro, ucraniano y ruso
> • Una ruleta, si no apetece elegir categoría
> • Fotos de jugadores con corona, bigote u orejas de gato
> • Funciona sin internet. Sin anuncios, sin cuentas y sin recopilar datos

### Болгарською (з версії 1.15.0)

Назва застосунку на болгарськомовному телефоні — «Кой кой е» (`mobile/locales/bg.json`). Тексти без роду гравця: «този човек», «половинката ти», без форм минулого часу на -л/-ла про гравця. Скриншоти — `store-shots/bg/` (`npm run store:shots`).

**Назва (до 30 символів):** Кой кой е: въпроси

**Короткий опис (Google, до 80):** Въпроси за семейство, двойки и приятели. Един телефон, без интернет.

**Підзаголовок (Apple, до 30):** Въпроси за цялото семейство

**Повний опис:**

> Опознайте се по-добре. Подавайте си телефона поред, теглете карта и отговаряйте: познайте какво мисли семейството, спомнете си общи истории, покажете без думи и спорете кой говори най-дълго по телефона.
>
> • Над 800 въпроса: за цялото семейство, за двойки, за приятели, за празници и за път
> • От 2 до 8 играчи на един телефон
> • Всеки въпрос се чете на глас на български, английски, испански, украински и руски
> • Колело на късмета, ако не ви се избира категория
> • Снимки на играчите с корона, мустаци или котешки уши
> • Работи без интернет. Без реклами, без акаунти и без събиране на данни

### Німецькою (з версії 1.17.0)

Назва застосунку на телефоні цією мовою — «Wer ist wer» (`mobile/locales/de.json`). Звертання на «ihr» до всієї компанії, про гравців — «Personen», без родових форм. Озвучки цією мовою поки немає, тож рядка «питання звучать уголос» в описі немає — додати, коли буде. Скриншоти — `store-shots/de/` (`npm run store:shots`).

**Назва (до 30 символів):** Wer ist wer: Fragespiel

**Короткий опис (Google, до 80):** Fragen für Familie, Paare und Freunde. Ein Handy für alle, ohne Internet.

**Підзаголовок (Apple, до 30):** Fragen für Familie & Freunde

**Повний опис:**

> Lernt euch besser kennen. Gebt das Handy reihum weiter, zieht eine Karte und antwortet: Ratet, was eure Familie denkt, erinnert euch an gemeinsame Geschichten, stellt Dinge ohne Worte dar und streitet darüber, wer von euch am längsten telefoniert.
>
> • Über 800 Fragen: für die ganze Familie, für Paare, für Freunde, für Feiertage und für unterwegs
> • 2 bis 8 Personen an einem Handy
> • Spielbar auf Deutsch und in neun weiteren Sprachen
> • Ein Glücksrad, wenn ihr keine Kategorie wählen wollt
> • Fotos mit Krone, Schnurrbart oder Katzenohren
> • Funktioniert ohne Internet. Keine Werbung, keine Konten, keine Datenerfassung

### Французькою (з версії 1.18.0)

Назва застосунку на телефоні цією мовою — «Qui est qui» (`mobile/locales/fr.json`). Звертання на «vous» до всієї компанії; перед «:» — вузький нерозривний пробіл (U+202F), як у грі. Озвучки цією мовою поки немає, тож рядка «питання звучать уголос» в описі немає — додати, коли буде. Скриншоти — `store-shots/fr/` (`npm run store:shots`).

**Назва (до 30 символів):** Qui est qui : jeu de questions

**Короткий опис (Google, до 80):** Questions pour famille, couples et amis. Un téléphone pour tous, hors ligne.

**Підзаголовок (Apple, до 30):** Le jeu de questions en famille

**Повний опис:**

> Apprenez à mieux vous connaître. Passez-vous le téléphone à tour de rôle, tirez une carte et répondez : devinez ce que pense votre famille, évoquez des souvenirs communs, mimez sans un mot et débattez pour savoir qui passe le plus de temps au téléphone.
>
> • Plus de 800 questions : pour toute la famille, en couple, entre amis, pour les fêtes et pour les voyages
> • De 2 à 8 personnes sur un seul téléphone
> • Jouable en français et dans neuf autres langues
> • Une roue, si vous n'avez pas envie de choisir une catégorie
> • Des photos avec couronne, moustache ou oreilles de chat
> • Fonctionne hors ligne. Sans publicité, sans compte, sans collecte de données

### Португальською (з версії 1.19.0)

Назва застосунку на телефоні цією мовою — «Quem é quem» (`mobile/locales/pt.json`). Бразильська португальська («celular», «você»), як і в грі. Озвучки цією мовою поки немає, тож рядка «питання звучать уголос» в описі немає — додати, коли буде. Скриншоти — `store-shots/pt/` (`npm run store:shots`).

**Назва (до 30 символів):** Quem é quem: jogo de perguntas

**Короткий опис (Google, до 80):** Perguntas para família, casais e amigos. Um celular para todos, sem internet.

**Підзаголовок (Apple, до 30):** Perguntas para toda a família

**Повний опис:**

> Conheçam-se melhor. Passem o celular de mão em mão, tirem uma carta e respondam: adivinhem o que a família pensa, lembrem histórias em comum, façam mímica e discutam quem fala mais tempo ao telefone.
>
> • Mais de 800 perguntas: para toda a família, para casais, para amigos, para as festas e para viagens
> • De 2 a 8 pessoas em um só celular
> • Dá para jogar em português e em mais nove idiomas
> • Uma roleta, se não quiserem escolher a categoria
> • Fotos com coroa, bigode ou orelhas de gato
> • Funciona sem internet. Sem anúncios, sem contas e sem coleta de dados

### Польською (з версії 1.20.0)

Назва застосунку на телефоні цією мовою — «Kto jest kim» (`mobile/locales/pl.json`). Звертання на «wy» до всієї компанії; про гравців — «osoba», без родових форм минулого часу. Озвучки цією мовою поки немає, тож рядка «питання звучать уголос» в описі немає — додати, коли буде. Скриншоти — `store-shots/pl/` (`npm run store:shots`).

**Назва (до 30 символів):** Kto jest kim: gra w pytania

**Короткий опис (Google, до 80):** Pytania dla rodziny, par i przyjaciół. Jeden telefon, bez internetu.

**Підзаголовок (Apple, до 30):** Pytania dla całej rodziny

**Повний опис:**

> Poznajcie się lepiej. Podawajcie sobie telefon po kolei, wyciągajcie karty i odpowiadajcie: zgadujcie, co myśli rodzina, wspominajcie wspólne historie, pokazujcie bez słów i spierajcie się, kto z was najdłużej rozmawia przez telefon.
>
> • Ponad 800 pytań: dla całej rodziny, dla par, dla przyjaciół, na święta i w podróż
> • Od 2 do 8 osób na jednym telefonie
> • Gra po polsku i w dziewięciu innych językach
> • Koło fortuny, jeśli nie chce się wybierać kategorii
> • Zdjęcia z koroną, wąsami albo kocimi uszami
> • Działa bez internetu. Bez reklam, bez kont i bez zbierania danych

### Італійською (з версії 1.21.0)

Назва застосунку на телефоні цією мовою — «Chi è chi» (`mobile/locales/it.json`). Звертання на «voi» до всієї компанії, про гравців — «persona». Озвучки цією мовою поки немає, тож рядка «питання звучать уголос» в описі немає — додати, коли буде. Скриншоти — `store-shots/it/` (`npm run store:shots`).

**Назва (до 30 символів):** Chi è chi: gioco di domande

**Короткий опис (Google, до 80):** Domande per famiglia, coppie e amici. Un solo telefono, senza internet.

**Підзаголовок (Apple, до 30):** Domande per famiglia e amici

**Повний опис:**

> Conoscetevi meglio. Passatevi il telefono a turno, pescate una carta e rispondete: indovinate cosa pensa la famiglia, ricordate storie vissute insieme, mimate senza parole e discutete su chi di voi parla più a lungo al telefono.
>
> • Oltre 800 domande: per tutta la famiglia, per le coppie, per gli amici, per le feste e per i viaggi
> • Da 2 a 8 persone su un solo telefono
> • Si gioca in italiano e in altre nove lingue
> • Una ruota, se non avete voglia di scegliere la categoria
> • Foto con corona, baffi o orecchie da gatto
> • Funziona senza internet. Niente pubblicità, niente account, nessuna raccolta di dati
