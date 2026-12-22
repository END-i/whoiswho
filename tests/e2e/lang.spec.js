import { test, expect } from './fixtures.js';
import { fresh, setPlayers, numberOf, openSettings } from './helpers.js';

const lang = (page, name) => page.getByRole('radio', { name });

test('мова: за замовчуванням українська; «Русский» перекладає інтерфейс і зберігається після перезавантаження', async ({ page }) => {
  await fresh(page);
  await openSettings(page);
  await expect(lang(page, 'Українська')).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('html')).toHaveAttribute('lang', 'uk');
  await lang(page, 'Русский').click();
  await expect(page.getByRole('heading', { name: 'Кто есть кто' })).toBeVisible();
  await expect(page.getByRole('button', { name: /Начать игру/ })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'ru');
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Кто есть кто' })).toBeVisible();
  await openSettings(page);
  await expect(lang(page, 'Русский')).toHaveAttribute('aria-checked', 'true');
  // назад
  await lang(page, 'Українська').click();
  await expect(page.getByRole('button', { name: /Почати гру/ })).toBeVisible();
});

test('назва під іконкою — мовою гри: маніфест і назва для iPhone змінюються разом з мовою', async ({ page, request }) => {
  await fresh(page);
  const manifest = page.locator('link[rel="manifest"]');
  const appleTitle = page.locator('meta[name="apple-mobile-web-app-title"]');
  await expect(manifest).toHaveAttribute('href', '/manifest-uk.webmanifest');
  await expect(appleTitle).toHaveAttribute('content', 'Хто є хто');
  await openSettings(page);
  await lang(page, 'Polski').click();
  await expect(manifest).toHaveAttribute('href', '/manifest-pl.webmanifest');
  await expect(appleTitle).toHaveAttribute('content', 'Kto jest kim');
  const m = await (await request.get('/manifest-pl.webmanifest')).json();
  expect(m).toMatchObject({ short_name: 'Kto jest kim', lang: 'pl', id: '/', display: 'standalone' });
  // після перезавантаження — та сама мова, той самий маніфест
  await page.reload();
  await expect(manifest).toHaveAttribute('href', '/manifest-pl.webmanifest');
});

test('мова змінюється й посеред гри: меню й підписи — російською', async ({ page }) => {
  await fresh(page);
  await openSettings(page);
  await setPlayers(page, ['Оля', 'Тарас']);
  await page.getByRole('button', { name: /Почати гру/ }).click();
  await page.getByRole('button', { name: /Граємо!/ }).click();
  await page.getByRole('button', { name: 'Меню' }).click();
  await page.getByRole('button', { name: /Гравці й налаштування/ }).click();
  await lang(page, 'Русский').click();
  await page.getByRole('button', { name: /Вернуться к игре/ }).click();
  await expect(page.getByRole('heading', { name: 'Выбери категорию' })).toBeVisible();
  await expect(page.getByText('Сейчас ходит')).toBeVisible();
});

test('гра російською: категорії й питання російською, 🔊 грає файл з audio/ru, а де його немає — кнопки немає', async ({ page }) => {
  const hits = [];
  const MP3 = Buffer.from('ID3\u0003\u0000\u0000\u0000\u0000\u0000\u0000', 'binary');
  await page.route('**/audio/**/*.mp3', (r) => { hits.push(new URL(r.request().url()).pathname); r.fulfill({ status: 200, contentType: 'audio/mpeg', body: MP3 }); });
  await fresh(page);
  await openSettings(page);
  await lang(page, 'Русский').click();
  await setPlayers(page, ['Оля', 'Тарас']);
  await page.getByRole('button', { name: /Начать игру/ }).click();
  await expect(page.getByText('Передавайте телефон по очереди и отвечайте на карточки.')).toBeVisible();
  await page.getByRole('button', { name: /Играем!/ }).click();
  await expect(page.locator('.cat .title').first()).toHaveText('Угадай');
  const s = await page.evaluate(() => JSON.parse(localStorage.getItem('whoiswho.v2')));
  await page.locator('.cat', { hasText: 'Угадай' }).first().click();
  hits.length = 0; // до цього у фоні качалась озвучка для офлайну
  await page.getByRole('button', { name: `Карта ${s.game.deck.guess.indexOf('gs-01') + 1}`, exact: true }).click();
  const card = page.getByRole('dialog');
  await expect(card.getByText('Что этот человек любит есть больше всего?')).toBeVisible();
  await expect(card.locator('.who').nth(1)).not.toContainText('выбрала игра'); // підпис прибрано 23.11
  // картка читає сама — файл з audio/ru
  await expect.poll(() => hits).toContain('/audio/ru/gs-01.mp3');
  await expect(card.getByRole('button', { name: /Прослушать вопрос|Остановить озвучку/ })).toBeVisible();
  expect(hits).not.toContain('/audio/gs-01.mp3');
  // am-02 озвучено лише українською (E2E_AUDIO_IDS_RU=gs-01) — російською кнопки немає
  await card.getByRole('button', { name: /Пропустить/ }).click();
  await page.locator('.cat', { hasText: 'Что о тебе знают' }).click();
  await page.getByRole('button', { name: `Карта ${s.game.deck.aboutme.indexOf('am-02') + 1}`, exact: true }).click();
  await expect(page.getByRole('dialog').getByText('Что этот человек больше всего любит делать в выходные?')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Прослушать вопрос' })).toHaveCount(0);
});

test('історія російською: дата гри — російською, не українською', async ({ page }) => {
  await fresh(page);
  await openSettings(page);
  await lang(page, 'Русский').click();
  await setPlayers(page, ['Оля', 'Тарас']);
  await page.getByRole('button', { name: /Начать игру/ }).click();
  await page.getByRole('button', { name: /Играем!/ }).click();
  // порожню гру історія не записує — зіграємо одну карту (gs-01: відповідає той, чия черга)
  await page.locator('.cat').first().click();
  await page.getByRole('button', { name: `Карта ${await numberOf(page, 'guess', 'gs-01')}`, exact: true }).click();
  await page.getByRole('button', { name: 'Угадано', exact: true }).click();
  await page.getByRole('button', { name: 'Меню' }).click();
  await page.getByRole('button', { name: /Завершить игру/ }).click();
  await page.getByRole('button', { name: /История/ }).click();
  const month = new Date().toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
  await expect(page.locator('.date').first()).toContainText(month);
});

test('російські питання — окремим файлом: українська гра їх не вантажить; збережена російська — одразу російською, без блимання', async ({ page }) => {
  const js = [];
  page.on('request', (r) => { if (r.resourceType() === 'script') js.push(new URL(r.url()).pathname); });
  await fresh(page);
  await openSettings(page);
  await expect(page.getByRole('radio', { name: /Сімейний/ })).toBeVisible();
  const ukOnly = js.length;
  await lang(page, 'Русский').click();
  await expect(page.getByRole('radio', { name: /Семейный/ })).toBeVisible();
  expect(js.length).toBeGreaterThan(ukOnly); // довантажились російські набори
  // після перезавантаження — з першого кадру російською
  await page.reload();
  await expect(page.getByRole('radio', { name: /Семейный/ })).toBeVisible();
  await expect(page.getByRole('radio', { name: /Сімейний/ })).toHaveCount(0);
});

test('гра англійською: інтерфейс, правила, категорії й питання англійською, 🔊 — файл з audio/en; збережена англійська — одразу англійською', async ({ page }) => {
  const hits = [];
  const MP3 = Buffer.from('ID3\u0003\u0000\u0000\u0000\u0000\u0000\u0000', 'binary');
  await page.route('**/audio/**/*.mp3', (r) => { hits.push(new URL(r.request().url()).pathname); r.fulfill({ status: 200, contentType: 'audio/mpeg', body: MP3 }); });
  await fresh(page);
  await openSettings(page);
  await lang(page, 'English').click();
  await expect(page.getByRole('heading', { name: "Who's Who" })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByRole('radio', { name: /Family/ })).toBeVisible();
  await setPlayers(page, ['Olya', 'Taras']);
  await page.getByRole('button', { name: /Start the game/ }).click();
  await expect(page.getByText('Pass the phone around and answer the cards.')).toBeVisible();
  await page.getByRole('button', { name: /Let's play!/ }).click();
  await expect(page.locator('.cat .title').first()).toHaveText('Guess');
  await page.locator('.cat', { hasText: 'Guess' }).first().click();
  hits.length = 0;
  await page.getByRole('button', { name: `Card ${await numberOf(page, 'guess', 'gs-01')}`, exact: true }).click();
  const card = page.getByRole('dialog');
  await expect(card.getByText('What does this person love to eat most?')).toBeVisible();
  await expect.poll(() => hits).toContain('/audio/en/gs-01.mp3');
  expect(hits).not.toContain('/audio/gs-01.mp3');
  await card.getByRole('button', { name: 'Guessed', exact: true }).click();
  await expect(page.getByText('+20 — Olya')).toBeVisible();
  // після перезавантаження — з першого кадру англійською, а дата в історії — англійською
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Pick a category' })).toBeVisible();
  await page.getByRole('button', { name: 'Menu' }).click();
  await page.getByRole('button', { name: /End the game/ }).click();
  await page.getByRole('button', { name: /History/ }).click();
  const month = new Date().toLocaleDateString('en-US', { day: 'numeric', month: 'long' });
  await expect(page.locator('.date').first()).toContainText(month);
});

test('гра іспанською: інтерфейс, правила, категорії й питання іспанською, 🔊 — файл з audio/es, дата — іспанською', async ({ page }) => {
  const hits = [];
  const MP3 = Buffer.from('ID3\u0003\u0000\u0000\u0000\u0000\u0000\u0000', 'binary');
  await page.route('**/audio/**/*.mp3', (r) => { hits.push(new URL(r.request().url()).pathname); r.fulfill({ status: 200, contentType: 'audio/mpeg', body: MP3 }); });
  await fresh(page);
  await openSettings(page);
  await lang(page, 'Español').click();
  await expect(page.getByRole('heading', { name: 'Quién es quién' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'es');
  await setPlayers(page, ['Olya', 'Taras']);
  await page.getByRole('button', { name: /Empezar a jugar/ }).click();
  await expect(page.getByText('Pásense el teléfono por turnos y respondan las cartas.')).toBeVisible();
  await page.getByRole('button', { name: /¡A jugar!/ }).click();
  await page.locator('.cat', { hasText: 'Adivina' }).first().click();
  hits.length = 0;
  await page.getByRole('button', { name: `Carta ${await numberOf(page, 'guess', 'gs-01')}`, exact: true }).click();
  const card = page.getByRole('dialog');
  await expect(card.getByText('¿Qué es lo que más le gusta comer a esta persona?')).toBeVisible();
  await expect.poll(() => hits).toContain('/audio/es/gs-01.mp3');
  await card.getByRole('button', { name: 'Acertado', exact: true }).click();
  await page.getByRole('button', { name: 'Menú' }).click();
  await page.getByRole('button', { name: /Terminar la partida/ }).click();
  await page.getByRole('button', { name: /Historial/ }).click();
  const month = new Date().toLocaleDateString('es-ES', { day: 'numeric', month: 'long' });
  await expect(page.locator('.date').first()).toContainText(month);
});

test('гра болгарською: інтерфейс, правила, категорії й питання болгарською, 🔊 — файл з audio/bg, дата — болгарською', async ({ page }) => {
  const hits = [];
  const MP3 = Buffer.from('ID3\u0003\u0000\u0000\u0000\u0000\u0000\u0000', 'binary');
  await page.route('**/audio/**/*.mp3', (r) => { hits.push(new URL(r.request().url()).pathname); r.fulfill({ status: 200, contentType: 'audio/mpeg', body: MP3 }); });
  await fresh(page);
  await openSettings(page);
  await lang(page, 'Български').click();
  await expect(page.getByRole('heading', { name: 'Кой кой е' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'bg');
  await setPlayers(page, ['Olya', 'Taras']);
  await page.getByRole('button', { name: /Започни играта/ }).click();
  await expect(page.getByText('Подавайте си телефона поред и отговаряйте на картите.')).toBeVisible();
  await page.getByRole('button', { name: /Да играем!/ }).click();
  await page.locator('.cat', { hasText: 'Познай' }).first().click();
  hits.length = 0;
  await page.getByRole('button', { name: `Карта ${await numberOf(page, 'guess', 'gs-01')}`, exact: true }).click();
  const card = page.getByRole('dialog');
  await expect(card.getByText('Какво обича да яде най-много този човек?')).toBeVisible();
  await expect.poll(() => hits).toContain('/audio/bg/gs-01.mp3');
  await card.getByRole('button', { name: 'Познато', exact: true }).click();
  await page.getByRole('button', { name: 'Меню' }).click();
  await page.getByRole('button', { name: /Край на играта/ }).click();
  await page.getByRole('button', { name: /История/ }).click();
  const month = new Date().toLocaleDateString('bg-BG', { day: 'numeric', month: 'long' });
  await expect(page.locator('.date').first()).toContainText(month);
});

test('гра німецькою без озвучки: інтерфейс і питання німецькою, а кнопки 🔊 і перемикачів читання вголос немає', async ({ page }) => {
  const hits = [];
  await page.route('**/audio/**/*.mp3', (r) => { hits.push(new URL(r.request().url()).pathname); r.abort(); });
  await fresh(page);
  await openSettings(page);
  // українською озвучка є — перемикачі на місці
  await expect(page.getByRole('switch', { name: 'Читати питання вголос' })).toBeVisible();
  await lang(page, 'Deutsch').click();
  await expect(page.getByRole('heading', { name: 'Wer ist wer' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'de');
  await expect(page.getByRole('switch', { name: 'Töne' })).toBeVisible();
  await expect(page.getByRole('switch', { name: 'Fragen vorlesen' })).toHaveCount(0);
  await expect(page.getByRole('switch', { name: 'Browserstimme' })).toHaveCount(0);
  await setPlayers(page, ['Olya', 'Taras']);
  await page.getByRole('button', { name: /Spiel starten/ }).click();
  await expect(page.getByText('Gebt das Handy der Reihe nach weiter und beantwortet die Karten.')).toBeVisible();
  await page.getByRole('button', { name: /Los geht's!/ }).click();
  await page.locator('.cat', { hasText: 'Rate mal' }).first().click();
  await page.getByRole('button', { name: `Karte ${await numberOf(page, 'guess', 'gs-01')}`, exact: true }).click();
  const card = page.getByRole('dialog');
  await expect(card.getByText('Was isst diese Person am allerliebsten?')).toBeVisible();
  await expect(card.getByRole('button', { name: /Frage anhören|Stimme anhalten/ })).toHaveCount(0);
  expect(hits).toEqual([]);
});

test('гра французькою без озвучки: інтерфейс і питання французькою, кнопки 🔊 немає', async ({ page }) => {
  await fresh(page);
  await openSettings(page);
  await lang(page, 'Français').click();
  await expect(page.getByRole('heading', { name: 'Qui est qui' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
  await expect(page.getByRole('switch', { name: 'Lire les questions à voix haute' })).toHaveCount(0);
  await setPlayers(page, ['Olya', 'Taras']);
  await page.getByRole('button', { name: /Lancer la partie/ }).click();
  await expect(page.getByText('Passez-vous le téléphone à tour de rôle et répondez aux cartes.')).toBeVisible();
  await page.getByRole('button', { name: /On joue/ }).click();
  await page.locator('.cat', { hasText: 'Devine' }).first().click();
  await page.getByRole('button', { name: `Carte ${await numberOf(page, 'guess', 'gs-01')}`, exact: true }).click();
  const card = page.getByRole('dialog');
  // перед «?» — вузький нерозривний пробіл: знак не переноситься сам на новий рядок
  await expect(card.getByText('Qu\'est-ce que cette personne adore manger par-dessus tout ?')).toBeVisible();
  await expect(card.getByRole('button', { name: /Écouter la question|Arrêter la voix/ })).toHaveCount(0);
});

test('гра португальською без озвучки: інтерфейс і питання португальською, кнопки 🔊 немає', async ({ page }) => {
  await fresh(page);
  await openSettings(page);
  await lang(page, 'Português').click();
  await expect(page.getByRole('heading', { name: 'Quem é quem' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt');
  await expect(page).toHaveTitle('Quem é quem');
  await expect(page.getByRole('switch', { name: 'Ler as perguntas em voz alta' })).toHaveCount(0);
  await setPlayers(page, ['Olya', 'Taras']);
  await page.getByRole('button', { name: /Começar o jogo/ }).click();
  await expect(page.getByText('Passem o celular de mão em mão e respondam às cartas.')).toBeVisible();
  await page.getByRole('button', { name: /Vamos jogar/ }).click();
  await page.locator('.cat', { hasText: 'Adivinhe' }).first().click();
  await page.getByRole('button', { name: `Carta ${await numberOf(page, 'guess', 'gs-01')}`, exact: true }).click();
  const card = page.getByRole('dialog');
  await expect(card.getByText('O que essa pessoa mais adora comer?')).toBeVisible();
  await expect(card.getByRole('button', { name: /Ouvir a pergunta|Parar a voz/ })).toHaveCount(0);
});

test('гра польською без озвучки: інтерфейс і питання польською, кнопки 🔊 немає', async ({ page }) => {
  await fresh(page);
  await openSettings(page);
  await lang(page, 'Polski').click();
  await expect(page.getByRole('heading', { name: 'Kto jest kim' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'pl');
  await expect(page.getByRole('switch', { name: 'Czytaj pytania na głos' })).toHaveCount(0);
  // «ę», «ł» — у Nunito, а не системним шрифтом посеред слова: файл latin-ext справді завантажився
  await expect.poll(() => page.evaluate(async () => {
    await document.fonts.ready;
    return [...document.fonts].some((f) => f.family.replace(/['"]/g, '') === 'Nunito' && f.unicodeRange.toUpperCase().includes('U+100-2BA') && f.status === 'loaded');
  })).toBe(true);
  await setPlayers(page, ['Olya', 'Taras']);
  await page.getByRole('button', { name: /Zacznij grę/ }).click();
  await expect(page.getByText('Podawajcie sobie telefon po kolei i odpowiadajcie na karty.')).toBeVisible();
  await page.getByRole('button', { name: /Gramy/ }).click();
  await page.locator('.cat', { hasText: 'Zgadnij' }).first().click();
  await page.getByRole('button', { name: `Karta ${await numberOf(page, 'guess', 'gs-01')}`, exact: true }).click();
  const card = page.getByRole('dialog');
  await expect(card.getByText('Co ta osoba najbardziej lubi jeść?')).toBeVisible();
  await expect(card.getByRole('button', { name: /Posłuchaj pytania|Zatrzymaj głos/ })).toHaveCount(0);
});

test('гра італійською без озвучки: інтерфейс і питання італійською, кнопки 🔊 немає', async ({ page }) => {
  await fresh(page);
  await openSettings(page);
  await lang(page, 'Italiano').click();
  await expect(page.getByRole('heading', { name: 'Chi è chi' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'it');
  await expect(page.getByRole('switch', { name: 'Leggi le domande ad alta voce' })).toHaveCount(0);
  await setPlayers(page, ['Olya', 'Taras']);
  await page.getByRole('button', { name: /Inizia la partita/ }).click();
  await expect(page.getByText('Passatevi il telefono a turno e rispondete alle carte.')).toBeVisible();
  await page.getByRole('button', { name: /Giochiamo/ }).click();
  await page.locator('.cat', { hasText: 'Indovina' }).first().click();
  await page.getByRole('button', { name: `Carta ${await numberOf(page, 'guess', 'gs-01')}`, exact: true }).click();
  const card = page.getByRole('dialog');
  await expect(card.getByText('Che cosa ama mangiare più di tutto questa persona?')).toBeVisible();
  await expect(card.getByRole('button', { name: /Ascolta la domanda|Ferma la voce/ })).toHaveCount(0);
});

// Перший запуск — мова телефону (startLang). Решта тестів іде з українською мовою браузера (playwright.config.js).
test.describe('мова телефону болгарська', () => {
  test.use({ locale: 'bg-BG' });

  test('перший запуск — гра одразу болгарською; вибрана потім мова не змінюється', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Кой кой е' })).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'bg');
    // заголовок вкладки й опис сторінки — теж болгарською
    await expect(page).toHaveTitle('Кой кой е');
    await expect(page.locator('meta[name=description]')).toHaveAttribute('content', /^Семейна игра за разговори/);
    await openSettings(page);
    await expect(lang(page, 'Български')).toHaveAttribute('aria-checked', 'true');
    // вибір у налаштуваннях важить більше, ніж мова телефону
    await lang(page, 'Українська').click();
    await expect(page).toHaveTitle('Хто є хто');
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Хто є хто' })).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'uk');
    await expect(page.locator('meta[name=description]')).toHaveAttribute('content', /^Сімейна гра-розмова/);
  });

  test('перший запуск болгарською — і питання болгарські, без українських між ними', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    const inputs = page.locator('.players input');
    await inputs.nth(0).fill('Olya');
    await inputs.nth(1).fill('Taras');
    await page.getByRole('button', { name: /Започни играта/ }).click();
    await expect(page.getByText('Подавайте си телефона поред и отговаряйте на картите.')).toBeVisible();
    await page.getByRole('button', { name: /Да играем!/ }).click();
    await page.locator('.cat', { hasText: 'Познай' }).first().click();
    await page.getByRole('button', { name: `Карта ${await numberOf(page, 'guess', 'gs-01')}`, exact: true }).click();
    await expect(page.getByRole('dialog').getByText('Какво обича да яде най-много този човек?')).toBeVisible();
  });

  test('хто вже грав (є збереження без мови) — лишається українська, а не раптом мова телефону', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => { localStorage.clear(); localStorage.setItem('whoiswho.v2', JSON.stringify({ names: {} })); });
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Хто є хто' })).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'uk');
  });
});

test.describe('мова телефону, якої гра не знає', () => {
  test.use({ locale: 'ja-JP' });

  test('перший запуск — українська', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Хто є хто' })).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'uk');
  });
});
