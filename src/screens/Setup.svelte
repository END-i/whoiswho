<script>
  import Avatar from '../components/Avatar.svelte';
  import Sheet from '../components/Sheet.svelte';
  import PhotoEditor from '../components/PhotoEditor.svelte';
  import Info from '../components/Info.svelte';
  import { newId } from '../lib/storage.js';
  import { assignColors } from '../lib/theme.js';
  import { t } from '../lib/lang.svelte.js';
  import { LANGS, LANG_NAMES } from '../lib/i18n.js';
  import { DESIGNS } from '../lib/designs.js';

  // players — масив { id, name, photo, template } ($state у App, змінюється на місці)
  // packs — описи наборів (meta.pack) у порядку показу; gamePack — набір поточної гри
  let { players = $bindable(), settings = $bindable(), packs = [], gamePack = null, inGame, ask, onstart, historyCount = 0, onhistory = () => {}, showInstall = false, oninstall = () => {}, onabout = () => {}, voiceAvailable = false, audioCount = 0, audioFull = false, wakeLock = true, audio = null } = $props();
  let photoFor = $state(null);
  const uid = $props.id(); // id для підписів і підказок ⓘ
  // svelte-ignore state_referenced_locally — потрібне лише початкове значення: у грі блок налаштувань відкритий
  let showOpts = $state(inGame);
  // що зараз вибрано — видно й у згорнутому блоці
  const optsSummary = $derived([LANG_NAMES[settings.lang], t(`design.${settings.design}`), settings.mode === 'wheel' && '🎡', !settings.sounds && '🔕'].filter(Boolean).join(' · '));

  const MIN = 2;
  const pack = $derived(packs.find((p) => p.id === (inGame ? gamePack : settings.pack)) ?? packs[0] ?? { minPlayers: 2, maxPlayers: 8 });
  const MAX = $derived(pack.maxPlayers);
  const names = $derived(players.map((p) => p.name.trim()));
  const empty = $derived(names.some((n) => !n));
  const dups = $derived([...new Set(names.filter((n, i) => n && names.findIndex((m) => m.toLowerCase() === n.toLowerCase()) !== i))]);
  const fits = $derived(players.length >= pack.minPlayers && players.length <= pack.maxPlayers);
  const canStart = $derived(fits && !empty);
  const limit = $derived(pack.minPlayers === pack.maxPlayers
    ? t('setup.limitExact', { n: pack.maxPlayers })
    : t('setup.limitRange', { min: pack.minPlayers, max: pack.maxPlayers }));

  const ADULT_Q = () => t('setup.adultConfirm');
  async function choosePack(p) {
    if (p.id === settings.pack) return;
    if (p.adults && !(await ask(ADULT_Q()))) return;
    settings.pack = p.id;
  }
  // 18+ — підтвердження ще й перед кожною новою грою: телефон міг перейти до дітей
  async function start() {
    if (!inGame && pack.adults && !(await ask(ADULT_Q()))) return;
    onstart();
  }

  function add() {
    if (players.length >= MAX) return;
    // колір — вільний серед тих, хто вже грає
    players.push(assignColors([...players, { id: newId(), name: '', photo: null, template: null, tplPos: { x: 0, y: 0, s: 1 } }]).at(-1));
    requestAnimationFrame(() => document.querySelectorAll('.players input')[players.length - 1]?.focus());
  }
  // «Далі» на клавіатурі: наступне ім'я, а після останнього — сховати клавіатуру (вона закривала «Почати гру»)
  function nextName(e, i) {
    if (e.key !== 'Enter' || e.isComposing) return;
    e.preventDefault();
    const next = e.currentTarget.closest('.players').querySelectorAll('input')[i + 1];
    if (next) next.focus(); else e.currentTarget.blur();
  }
  async function remove(i) {
    if (players.length <= MIN) return;
    const who = players[i].name.trim() || t('setup.playerNom', { n: i + 1 });
    if (inGame && !(await ask(t('setup.removeConfirm', { who })))) return;
    players.splice(i, 1);
  }
  async function clearPhotos() {
    if (!(await ask(t('setup.clearPhotosConfirm')))) return;
    for (const p of players) { p.photo = null; p.template = null; p.tplPos = { x: 0, y: 0, s: 1 }; }
  }
  function move(i, d) {
    const j = i + d; if (j < 0 || j >= players.length) return;
    [players[i], players[j]] = [players[j], players[i]];
  }
</script>

{#if showInstall && !inGame}<button class="installbar" onclick={oninstall}>{t('setup.installBar')} <b>→</b></button>{/if}
<header class="hero">
  <div class="logo" aria-hidden="true"><span>🙋</span><span>❓</span><span>💛</span></div>
  <h1>{inGame ? t('setup.titleInGame') : t('app.title')}</h1>
  <p>{inGame ? t('setup.subtitleInGame') : t('setup.subtitle')}</p>
</header>

<section class="panel">
  <!-- кола з аватарками немає (16.12): воно займало третину першого екрана й повторювало цей список -->
  <h2>{t('setup.players')} <small>{t('setup.order')}</small></h2>
  <ol class="players">
    {#each players as p, i (p.id)}
      <li>
        <span class="no">{i + 1}</span>
        <button class="ph" onclick={() => (photoFor = i)} aria-label={t('setup.photoFor', { name: p.name || t('setup.playerNom', { n: i + 1 }) })}>
          <Avatar player={p} size={50} /><span class="cam" aria-hidden="true">📷</span>
        </button>
        <input bind:value={p.name} placeholder={t('setup.namePh', { n: i + 1 })} maxlength="16" autocomplete="off" enterkeyhint={i < players.length - 1 ? 'next' : 'done'} onkeydown={(e) => nextName(e, i)} aria-label={t('setup.nameLabel', { n: i + 1 })} />
        <div class="ord">
          <button onclick={() => move(i, -1)} disabled={i === 0} aria-label={t('setup.up')}>▲</button>
          <button onclick={() => move(i, 1)} disabled={i === players.length - 1} aria-label={t('setup.down')}>▼</button>
        </div>
        <button class="del" onclick={() => remove(i)} disabled={players.length <= MIN} aria-label={t('setup.removeLabel', { n: i + 1 })}>✕</button>
      </li>
    {/each}
  </ol>
  {#if players.length < MAX}<button class="add" onclick={add}>{t('setup.add')} <small>({t('common.of', { a: players.length, b: MAX })})</small></button>{/if}
  {#if players.some((p) => p.photo)}
    <button class="clearph" onclick={clearPhotos}>{t('setup.clearPhotos')}</button>
  {/if}
  {#if dups.length}<p class="warn">{t('setup.dups', { names: dups.join(', ') })}</p>{/if}
</section>

<section class="panel packs">
  <h2>{t('setup.packs')}</h2>
  <div class="packlist" role="radiogroup" aria-label={t('setup.packs')}>
    {#each packs as p (p.id)}
      <button role="radio" class="pack" class:on={pack.id === p.id} aria-checked={pack.id === p.id} disabled={inGame} onclick={() => choosePack(p)}>
        <span class="pe" aria-hidden="true">{p.emoji}</span>
        <span><b>{p.title}</b><small>{p.description}</small></span>
      </button>
    {/each}
  </div>
  {#if pack.kids}
  <!-- без підпису «Хто грає»: кнопки «Уся родина / Лише діти» кажуть самі за себе (відгук 18.11);
       одразу під наборами — це вибір усередині сімейного набору, а не загальне налаштування -->
  <div class="opt choice aud">
    <div class="seg" role="radiogroup" aria-label={t('setup.audience')}>
      <button role="radio" aria-checked={settings.audience === 'family'} class:on={settings.audience === 'family'} disabled={inGame} onclick={() => (settings.audience = 'family')}>{t('setup.audFamily')}</button>
      <button role="radio" aria-checked={settings.audience === 'kids'} class:on={settings.audience === 'kids'} disabled={inGame} onclick={() => (settings.audience = 'kids')}>{t('setup.audKids')}</button>
    </div>
  </div>
  {/if}
  <!-- одна примітка на панель: у сімейному наборі — про набір і аудиторію разом -->
  {#if inGame}<p class="note">{t(pack.kids ? 'setup.audLocked' : 'setup.packLocked')}</p>{/if}
</section>

<!-- простіший перший екран (беклог 18.11): решта налаштувань — у згорнутому блоці з готовими значеннями;
     у заголовку — коротко, що вибрано. Під час гри («Гравці й налаштування») блок одразу відкритий -->
<button class="settings" aria-expanded={showOpts} aria-controls="{uid}-opts" onclick={() => (showOpts = !showOpts)}>
  <span class="sum"><span class="lbl">{t('setup.settings')}</span><small>{optsSummary}</small></span>
  <span class="chev" aria-hidden="true">▾</span>
</button>
<div id="{uid}-opts" class="optwrap" hidden={!showOpts}>
<section class="panel opts">
  <div class="opt choice langs">
    <span class="lbl">{t('lang.label')}</span>
    <div class="seg" role="radiogroup" aria-label={t('lang.label')}>
      {#each LANGS as l}
        <button role="radio" lang={l} aria-checked={settings.lang === l} class:on={settings.lang === l} onclick={() => (settings.lang = l)}>{LANG_NAMES[l]}</button>
      {/each}
    </div>
  </div>
  <!-- підписи — у ⓘ, «Навмання» → «Автоматичний вибір питання» (відгук 19.11) -->
  <div class="opt sw tipped">
    <label class="lbl" for="{uid}-auto">{t('setup.auto')}</label>
    <Info id="{uid}-auto-tip" text={t('cats.autoHint')} what={t('setup.autoLabel')} />
    <input id="{uid}-auto" type="checkbox" role="switch" checked={settings.mode === 'wheel'} onchange={(e) => (settings.mode = e.currentTarget.checked ? 'wheel' : 'tiles')} aria-label={t('setup.autoLabel')} aria-describedby="{uid}-auto-tip" />
  </div>
  <!-- бали — завжди, перемикача немає (власник 23.11) -->
  <div class="opt choice stack">
    <span class="lbl" id="{uid}-design">{t('setup.design')}</span>
    <div class="seg designs" role="radiogroup" aria-labelledby="{uid}-design">
      {#each DESIGNS as d}
        <button role="radio" aria-checked={settings.design === d} class:on={settings.design === d} onclick={() => (settings.design = d)}>{t(`design.${d}`)}</button>
      {/each}
    </div>
  </div>
</section>

<section class="panel opts">
  <!-- без заголовка «🔊 Звук» (відгук 19.11): рядки кажуть самі за себе -->
  <div class="opt sw tipped">
    <label class="lbl" for="{uid}-sounds">{t('setup.sounds')}</label>
    <Info id="{uid}-sounds-tip" text={t('setup.soundsHint')} what={t('setup.soundsLabel')} />
    <input id="{uid}-sounds" type="checkbox" role="switch" bind:checked={settings.sounds} aria-label={t('setup.soundsLabel')} aria-describedby="{uid}-sounds-tip" />
  </div>
  <!-- мова ще без озвучки (audioCount 0): читати нічого — ні автоматичного читання, ні голосу телефону -->
  {#if audioCount}
  <div class="opt sw tipped">
    <label class="lbl" for="{uid}-read">{t('setup.autoRead')}</label>
    <Info id="{uid}-read-tip" text={t('setup.autoReadHint')} what={t('setup.autoReadLabel')} />
    <input id="{uid}-read" type="checkbox" role="switch" bind:checked={settings.autoRead} aria-label={t('setup.autoReadLabel')} aria-describedby="{uid}-read-tip" />
  </div>
  <!-- голос браузера потрібен лише там, де немає записаної озвучки -->
  {#if !audioFull}
  <label class="opt sw" class:off={!voiceAvailable}>
    <span><span class="lbl">{t('setup.voice')}</span><small>{voiceAvailable
      ? t('setup.voiceHint') + t('setup.voiceRecorded', { n: audioCount })
      : t('setup.voiceNone')}</small></span>
    <input type="checkbox" role="switch" bind:checked={settings.voice} disabled={!voiceAvailable} aria-label={t('setup.voiceLabel')} />
  </label>
  {/if}
  {/if}
  {#if audio?.total}
    <div class="opt audio">
      <span><span class="lbl">{t('setup.offline')}</span>
        <small>{audio.done >= audio.total ? t('setup.offlineDone', { n: audio.total }) : audio.busy ? t('setup.offlineBusy', { a: audio.done, b: audio.total })
          : audio.done ? t('setup.offlinePart', { a: audio.done, b: audio.total }) : t('setup.offlineAsk')}{#if audio.done < audio.total && audio.mb}{' '}{t('setup.offlineSize', { mb: audio.mb })}{/if}</small>
        <span class="bar" aria-hidden="true"><i style="width:{(audio.done / audio.total) * 100}%"></i></span>
      </span>
      {#if audio.done < audio.total}<button class="mini" onclick={audio.fetch} disabled={audio.busy}>{t('setup.download')}</button>
      {:else}<button class="mini danger" onclick={audio.remove}>{t('setup.delete')}</button>{/if}
    </div>
  {/if}
</section>
</div>
{#if !wakeLock}<p class="note wake">{t('setup.noWake')}</p>{/if}

{#if !fits}<p class="warn" role="status">{t('setup.limit', { pack: pack.title, limit })} {players.length > pack.maxPlayers ? t('setup.tooMany') : t('setup.tooFew')}</p>{/if}
<button class="chunky start" disabled={!canStart} onclick={start}>{inGame ? t('setup.back') : t('setup.start')}</button>
{#if empty}<p class="hint2">{t('setup.fillNames')}</p>{/if}
{#if historyCount && !inGame}<button class="hist" onclick={onhistory}>{t('setup.history', { n: historyCount })}</button>{/if}
<button class="about" onclick={onabout}>{t('setup.about', { v: __APP_VERSION__ })}</button>

{#if photoFor !== null}
  <Sheet title={t('setup.photoTitle', { name: players[photoFor].name || t('setup.playerNom', { n: photoFor + 1 }) })} onclose={() => (photoFor = null)}>
    <PhotoEditor bind:player={players[photoFor]} />
  </Sheet>
{/if}

<style>
  .packlist { display: flex; flex-direction: column; gap: 8px; }
  .pack { display: flex; align-items: center; gap: 12px; text-align: left; padding: 10px 14px; border-radius: 18px; border: 3px solid transparent; background: var(--soft); color: var(--ink); }
  .pack.on { border-color: var(--accent); background: var(--card); }
  .pack:disabled:not(.on) { opacity: .5; }
  .pack .pe { font-size: 30px; }
  .pack b { display: block; font-size: 17px; font-weight: 900; }
  .pack small { display: block; color: var(--dim); font-weight: 700; font-size: 13px; }
  .installbar { width: 100%; display: flex; justify-content: space-between; align-items: center; gap: 8px; text-align: left; min-height: 48px; padding: 8px 14px; border-radius: 16px; border: 2px dashed var(--accent); background: var(--soft); font-weight: 800; margin-bottom: 8px; }
  .hero { text-align: center; margin: 6px 0 16px; }
  .logo { display: flex; justify-content: center; gap: 6px; margin-bottom: 6px; }
  .logo span { width: 50px; height: 50px; display: grid; place-items: center; font-size: 26px; border-radius: 16px; background: var(--card); box-shadow: 0 4px 0 var(--line), var(--shadow); animation: bob 2.4s ease-in-out infinite; }
  .logo span:nth-child(2) { animation-delay: .3s; transform: rotate(6deg); }
  .logo span:nth-child(3) { animation-delay: .6s; }
  /* під вікном логотип стоїть: інакше телефон щокадру заново розмиває весь екран */
  :global(body:has([aria-modal="true"])) .logo span { animation-play-state: paused; }
  @keyframes bob { 50% { transform: translateY(-5px) rotate(-3deg); } }
  h1 { font-size: 34px; margin: 0; font-weight: 1000; letter-spacing: -.02em;
    background: linear-gradient(90deg, #FF7A1A, #E8467A 45%, #5B3DF0); -webkit-background-clip: text; background-clip: text; color: transparent; }
  .hero p { margin: 4px 0 0; color: var(--dim); font-weight: 700; }
  .settings {
    display: flex; align-items: center; gap: 10px; width: 100%; min-height: 56px; margin-bottom: 14px; padding: 8px 16px; text-align: left;
    background: var(--card); border: 2px solid var(--line); border-radius: 22px; box-shadow: 0 3px 0 var(--line);
  }
  /* вибране — другим рядком під назвою: справа в один рядок воно обрізалось уже на 390 px */
  .settings .sum { flex: 1; min-width: 0; display: flex; flex-direction: column; }
  .settings small { color: var(--dim); font-size: 14px; font-weight: 700; }
  .settings .chev { color: var(--dim); transition: transform .2s; }
  .settings[aria-expanded='true'] .chev { transform: rotate(180deg); }
  .note.wake { margin: 0 4px 14px; }
  .panel { background: var(--card); border: 2px solid var(--line); border-radius: 26px; padding: 16px; margin-bottom: 14px; box-shadow: var(--shadow); }
  h2 { margin: 0 0 4px; font-size: 18px; font-weight: 900; }
  .players { list-style: none; padding: 0; margin: 6px 0 10px; display: flex; flex-direction: column; gap: 8px; }
  li { display: flex; align-items: center; gap: 8px; background: var(--soft); border-radius: 18px; padding: 6px 6px 6px 8px; animation: rise .3s cubic-bezier(.2, 1.4, .4, 1); }
  @keyframes rise { from { transform: scale(.9); opacity: 0; } }
  .no { width: 22px; text-align: center; font-weight: 900; color: var(--dim); font-size: 14px; }
  .ph { position: relative; border: none; background: none; padding: 0; }
  .cam { position: absolute; right: -5px; bottom: -5px; font-size: 13px; background: var(--card); border-radius: 50%; width: 24px; height: 24px; display: grid; place-items: center; box-shadow: 0 2px 0 var(--line); }
  input:not([type]) { flex: 1; min-width: 0; height: 50px; border: none; background: var(--card); border-radius: 14px; padding: 0 12px; font: inherit; font-size: 18px; font-weight: 800; color: var(--ink); outline: none; box-shadow: inset 0 2px 0 var(--line); }
  input:not([type]):focus { box-shadow: inset 0 0 0 2px var(--accent); }
  input::placeholder { color: var(--dim); font-weight: 600; }
  .ord { display: flex; flex-direction: column; gap: 2px; }
  .ord button { width: 34px; height: 24px; border: none; border-radius: 8px; background: var(--card); color: var(--dim); font-size: 11px; }
  .ord button:disabled { opacity: .3; }
  .del { width: 40px; height: 40px; border-radius: 12px; border: none; background: var(--card); color: var(--no); font-weight: 900; }
  .del:disabled { opacity: .3; }
  /* найвужчі телефони: полю імені лишалось ~35 px, і «Тарас» обрізався */
  @media (max-width: 360px) {
    .players li { gap: 4px; padding-inline: 6px; }
    .no { width: 14px; }
    .players input { padding-inline: 8px; font-size: 16px; }
    .ord button { width: 28px; }
    .del { width: 32px; }
  }
  .add { width: 100%; min-height: 54px; border-radius: 18px; border: 2px dashed var(--line); background: transparent; color: var(--ink); font-weight: 900; }
  .add small { color: var(--dim); font-weight: 700; }
  .clearph { width: 100%; min-height: 44px; margin-top: 8px; border: none; background: none; color: var(--no); font-weight: 800; }
  .warn { font-size: 13px; color: #b7791f; margin: 8px 0 0; font-weight: 700; }
  .opts { display: flex; flex-direction: column; gap: 10px; }
  .opt { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
  .lbl { font-weight: 900; display: block; }
  /* рядок з ⓘ: назва (дотик — перемикає), ⓘ, перемикач; підказка ⓘ — під рядком */
  .tipped { position: relative; justify-content: flex-start; }
  .tipped .lbl { flex: 0 1 auto; min-width: 0; cursor: pointer; }
  .tipped input { margin-left: auto; }
  @media (max-width: 360px) { .tipped .lbl { font-size: 15px; } }
  small { display: block; color: var(--dim); font-size: 13px; font-weight: 700; }
  .sw input { appearance: none; width: 54px; height: 32px; border-radius: 20px; background: var(--line); position: relative; flex: none; transition: background .2s; cursor: pointer; }
  .sw input::after { content: ''; position: absolute; top: 3px; left: 3px; width: 26px; height: 26px; border-radius: 50%; background: #fff; box-shadow: 0 2px 4px rgba(0, 0, 0, .2); transition: transform .2s; }
  .sw input:checked { background: var(--ok); }
  .sw input:checked::after { transform: translateX(22px); }
  .off { opacity: .5; }
  .audio > span { flex: 1; min-width: 0; }
  .bar { display: block; height: 8px; border-radius: 6px; background: var(--line); margin-top: 6px; overflow: hidden; }
  .bar i { display: block; height: 100%; background: var(--ok); transition: width .3s; }
  .mini { min-height: 40px; padding: 0 12px; border-radius: 12px; border: none; background: var(--soft); font-weight: 900; box-shadow: 0 3px 0 var(--line); flex: none; }
  .mini.danger { color: var(--no); }
  .seg { display: flex; background: var(--soft); border-radius: 14px; padding: 4px; gap: 4px; }
  .seg button { border: none; background: none; padding: 10px 10px; border-radius: 11px; font-weight: 900; font-size: 14px; color: var(--dim); white-space: nowrap; }
  /* шість дизайнів — сіткою 3 × 2 на всю ширину, під назвою */
  .opt.stack { flex-direction: column; align-items: stretch; gap: 8px; }
  .designs { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .designs button { white-space: normal; line-height: 1.15; min-height: 44px; padding: 6px 4px; }
  .seg button.on { background: var(--card); color: var(--ink); box-shadow: 0 3px 0 var(--line); }
  .seg button:disabled:not(.on) { opacity: .4; }
  .note, .hint2 { font-size: 13px; color: var(--dim); margin: 0; font-weight: 700; }
  .hint2 { text-align: center; margin-top: 10px; }
  .about { width: 100%; min-height: 44px; margin-top: 8px; border: none; background: none; color: var(--dim); font-weight: 800; }
  .hist { width: 100%; min-height: 52px; margin-top: 12px; border-radius: 18px; border: 2px solid var(--line); background: var(--card); font-weight: 900; box-shadow: 0 3px 0 var(--line); }
  .start { width: 100%; font-size: 21px; min-height: 64px; }
  @media (max-width: 380px) { .opt.choice { flex-direction: column; align-items: stretch; } .seg button { flex: 1; } }
  /* мов чотири й більше — у ряд не вміщаються: назва над кнопками, кнопки сіткою (на вузькому — 2 × 2) */
  .opt.langs { flex-direction: column; align-items: stretch; }
  .langs .seg { display: grid; grid-template-columns: repeat(auto-fit, minmax(7.5em, 1fr)); }
  .aud { margin-top: 10px; }
  .packs .note { margin-top: 8px; }
  .aud .seg { flex: 1; }
  .aud .seg button { flex: 1; }
</style>
