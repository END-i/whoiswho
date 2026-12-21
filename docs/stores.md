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
- [x] Скриншоти магазину (18.12): `npm run build:app && npm run store:shots` → тека `store-shots/<мова>/` (uk, en, es, bg; не в репозиторії): по 5 скриншотів iPhone 6,9" (1320 × 2868) і Android (1080 × 2160) з підписами та банер Google 1024 × 500. Гра на них зіграна по-справжньому зі збірки застосунку; підписи, імена гравців і банер кожною мовою — `STORE_TEXTS` у `scripts/store-shots.mjs`, написи кнопок — зі словників гри. На iPad гра йде як iPhone-застосунок, окремі скриншоти не потрібні.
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
