const routes = {
  home: ['Обзор', 'LayoutGrid', home],
  workouts: ['Тренировки', 'Dumbbell', programs],
  nutrition: ['Питание', 'Utensils', nutrition],
  wellness: ['Восстановление', 'HeartPulse', recovery],
  progress: ['Аналитика', 'ChartNoAxesCombined', lab],
  map: ['Карта мышц', 'PersonStanding', mapView],
  calendar: ['Календарь', 'CalendarDays', calendar],
  evolution: ['Достижения', 'Trophy', evolution],
  social: ['Сообщество', 'Users', social],
  coach: ['AI-тренер', 'Sparkles', coach],
  profile: ['Профиль', 'UserRound', profile],
  gym: ['Тренировка', 'Timer', gym],
  admin: ['Панель владельца', 'Settings', admin],
}
const widgetNames = {
  hero: 'Прогресс дня',
  workout: 'Тренировка',
  macro: 'Питание',
  water: 'Вода',
  muscle: 'Карта мышц',
  ready: 'Готовность',
  mass: 'Вес и шаги',
  level: 'Достижения',
}
const defaultOrder = Object.keys(widgetNames)
function ring(n) {
  let progress = n * 20
  return `<div class="dial"><svg viewBox="0 0 240 240"><defs><linearGradient id="titan" x1="0" y1="0" x2=".8" y2="1"><stop stop-color="#f6ffbc"/><stop offset=".25" stop-color="#b6fa27"/><stop offset=".57" stop-color="#6b9412"/><stop offset="1" stop-color="#d6ff69"/></linearGradient><linearGradient id="track"><stop stop-color="#404534"/><stop offset=".45" stop-color="#222720"/><stop offset="1" stop-color="#454a38"/></linearGradient></defs>
 <g fill="none" transform="rotate(-90 120 120)"><circle cx="120" cy="120" r="115" stroke="#fcffeb40" stroke-dasharray="1 5" stroke-width="4"/><circle cx="120" cy="120" r="105" stroke="url(#titan)" stroke-width="1.6"/><circle cx="120" cy="120" r="94" stroke="url(#track)" stroke-width="14"/><circle cx="120" cy="120" r="94" stroke="#c5ff42" stroke-width="14" pathLength="100" stroke-dasharray="${progress} 100" class="progressArc"/><circle cx="120" cy="120" r="94" stroke="#d0ed7766" stroke-dasharray="1 3.92" stroke-width="13"/><circle cx="120" cy="120" r="83" stroke="#adf92d77" stroke-width="1"/><circle cx="120" cy="120" r="78" stroke="#ecffdb62" stroke-dasharray="2 12.455" stroke-width="3"/><circle cx="120" cy="120" r="94" pathLength="100" stroke="black" stroke-width="15" stroke-dasharray=".65 19.35"/><circle cx="214" cy="120" r="5" fill="#c6ff3d" class="dot" transform="rotate(${progress * 3.6} 120 120)"/></g></svg>
 <div>${ic('Zap', 23)}<strong><span data-count="${progress}">${progress}</span><sup>%</sup></strong><span>${n} из 5 целей</span></div></div>`
}
function hero() {
  let tasks = dailyTasks(day),
    s = S.well.sleep[day],
    stats = life()
  return `<section class="hero panel" data-tilt>${head('Прогресс дня', 'Activity', ib('ArrowUpRight', 'Цели дня', dailyDetail))}${btn(ring(tasks.filter((x) => x[1]).length), dailyDetail, '', 'ringButton', 'aria-label="Дневные цели"')}
 <div class="heroStats">${[
   ['Flame', 'Серия', stats.streak + ' дн.', () => go('evolution')],
   ['Footprints', 'Шаги', S.steps[day] != null ? num(S.steps[day]) : '—', measure],
   ['Moon', 'Сон', s ? dur(s.minutes) : '—', wellForm],
 ]
   .map(([i, l, v, fn]) => btn(`<div><small>${l}</small><b>${v}</b></div>`, fn, i, 'heroStat'))
   .join('')}</div></section>`
}
function nextCard() {
  let a = S.active,
    scheduled = S.calendar[day],
    p = a || scheduled || plan({ dumbbell: 6, gym: 4, barbell: 10 }[P().gear] || 0),
    rest = p.key === 'rest'
  return `<section class="panel next" data-tilt>${head(
    a ? 'В процессе' : scheduled ? 'По плану' : 'Тренировка дня',
    'Dumbbell',
    ib('CalendarDays', 'Календарь', () => go('calendar')),
  )}
 <div class="bellSpace">${rest ? ic('Wind', 78) : '<div class="bell"></div>'}</div>
 <div><h2>${esc(p.title)}</h2><small>${rest ? 'Дай мышцам восстановиться' : (a ? 'Gym Mode · ' : !scheduled ? esc(p.detail.split(' · ')[0]) + ' · ' : '') + planInfo(p)}</small></div>
 ${btn(rest ? 'Восстановление' : a ? 'Продолжить' : 'Начать тренировку', () => (rest ? go('wellness') : a ? go('gym') : startWorkout(p)), rest ? 'Wind' : 'Play', 'primary launch')}</section>`
}
function home() {
  let n = score(day).n,
    s = life(),
    dates = Object.keys(S.well.weight)
      .sort()
      .filter((d) => d <= day),
    last = S.well.weight[dates[dates.length - 1]],
    prev = S.well.weight[dates[dates.length - 2]]
  let widgets = {
    hero,
    workout: nextCard,
    macro: () =>
      box(
        'Питание',
        macroChart() +
          btn(
            S.food.goals.kcal ? 'Добавить еду' : 'Настроить цели',
            S.food.goals.kcal ? () => findFood() : editGoals,
            S.food.goals.kcal ? 'Plus' : 'Target',
            'ghost tiny',
          ),
        'Utensils',
        ib('Plus', 'Добавить продукт', () => findFood(), 'soft'),
        'macros',
      ),
    water: waterCard,
    muscle: muscleCard,
    ready: () =>
      box(
        'Готовность',
        `<div class="big"><strong>${n ?? '—'}</strong> / 100</div>${note(advice(day))}${btn('Самочувствие', wellForm, 'HeartPulse')}`,
        'Gauge',
        ib('ArrowUpRight', 'Восстановление', () => go('wellness')),
      ),
    mass: () =>
      box(
        'Вес и шаги',
        `<div class="big"><strong>${last ? num(last) : '—'}</strong> кг</div>${note((prev ? 'Изменение ' + num(last - prev) + ' кг · ' : '') + (last ? short(dates[dates.length - 1]) : 'Добавь первое измерение'))}${P().steps ? bar(((S.steps[day] || 0) / P().steps) * 100) : ''}${btn('Добавить замер', measure, 'Plus')}`,
        'Scale',
        ib('ArrowUpRight', 'Аналитика', () => go('progress')),
      ),
    level: () =>
      box(
        'Достижения',
        `<div class="big"><strong>${s.xp}</strong> XP</div>${bar(s.xp % 100)}${note(
          'Уровень ' +
            s.level +
            ' · ' +
            (rewards()
              .filter((x) => x[1])
              .sort((a, b) => a[1].localeCompare(b[1]))
              .slice(-1)[0]?.[0] || 'Впереди первая награда'),
        )}${btn('Мои задания', dailyDetail, 'Zap')}`,
        'Trophy',
        ib('ArrowUpRight', 'Награды', () => go('evolution')),
      ),
  }
  return `<div class="bento">${order()
    .filter((k) => !S.hidden.includes(k))
    .map((k) => widgets[k]())
    .join('')}</div>`
}
function order() {
  return [...new Set([...S.widgets, ...defaultOrder])].filter((k) => defaultOrder.includes(k))
}
function customize() {
  let a = order()
  function move(i, n) {
    let t = a.splice(i, 1)[0]
    a.splice(n, 0, t)
    S.widgets = a
    save(false)
    render()
    customize()
  }
  modal(
    'Виджеты',
    a
      .map(
        (k, i) =>
          `<div class="between"><b>${widgetNames[k]}</b>${flex(
            i ? ib('ChevronLeft', 'Выше', () => move(i, i - 1), 'up ghost') : '',
            i < a.length - 1 ? ib('ChevronRight', 'Ниже', () => move(i, i + 1), 'up ghost') : '',
            ib(S.hidden.includes(k) ? 'EyeOff' : 'Eye', 'Показать или скрыть', () => {
              if (S.hidden.includes(k)) S.hidden = S.hidden.filter((v) => v !== k)
              else if (S.hidden.length < a.length - 1) S.hidden.push(k)
              S.widgets = a
              save(false)
              render()
              customize()
            }),
          )}</div>`,
      )
      .join('') +
      btn(
        'Вернуть стандартный вид',
        () => {
          S.hidden = []
          S.widgets = []
          save()
        },
        'RotateCcw',
      ),
  )
}
function quick() {
  modal(
    'Добавить запись',
    [
      ['Тренировка', 'Dumbbell', () => go(S.active ? 'gym' : 'workouts')],
      ['Еда', 'Utensils', () => findFood()],
      ['Вода', 'Droplet', waterEditor],
      ['Сон и самочувствие', 'Moon', wellForm],
      ['Вес, шаги и замеры', 'Scale', measure],
      ['Фото формы', 'Camera', addPhoto],
    ]
      .map(([t, i, fn]) => row(t, '', fn, 'Plus', ic(i)))
      .join(''),
  )
}
function mobileMenu() {
  modal(
    'Разделы',
    Object.entries(routes)
      .slice(3, 11)
      .map(([k, [l, i]]) => row(l, '', () => go(k), 'ChevronRight', ic(i)))
      .join('') + btn('Виджеты', customize, 'Settings2'),
  )
}
function navigation() {
  let stats = life(),
    name = P().name || 'Мой профиль'
  let item = (k) =>
    btn(
      routes[k][0],
      () => go(k),
      routes[k][1],
      screenId === k ? 'here' : '',
      'title="' + routes[k][0] + '" aria-label="' + routes[k][0] + '"',
    )
  return `<aside>${brand}<nav>${['home', 'workouts', 'nutrition', 'wellness', 'progress'].map(item).join('')}<small>ИНСТРУМЕНТЫ</small>${['map', 'calendar', 'evolution', 'social', 'coach'].map(item).join('')}</nav>
 <div class="sideBottom">${btn(`<span class="avatar">${P().name ? esc(P().name[0].toUpperCase()) : ic('UserRound')}</span><span class="grow"><b>${esc(name)}</b><small>Уровень ${stats.level} · ${stats.xp} XP</small></span>${ic('ChevronRight', 16)}`, () => go('profile'), '', 'userButton')}</div></aside>
 <div class="mobhead">${brand}${flex(
   ib('Settings2', 'Виджеты', customize),
   ib('UserRound', 'Профиль', () => go('profile'), 'soft'),
 )}</div>
 <nav class="bottom">${['home', 'workouts', 'nutrition', 'progress'].map((k) => goto(k, { home: 'Обзор', progress: 'Аналитика' }[k] || routes[k][0], routes[k][1], screenId === k ? 'here' : '')).join('')}${btn('Ещё', mobileMenu, 'Menu', !['home', 'workouts', 'nutrition', 'progress'].includes(screenId) ? 'here' : '')}</nav>`
}
function render() {
  disposeScreen?.()
  disposeScreen = null
  uiEpoch++
  if (!owns(routes, screenId) || (screenId === 'gym' && !S.active)) screenId = 'home'
  let [name, icon, fn] = routes[screenId],
    homePage = screenId === 'home'
  let theme = S.theme === 'light'
  document.documentElement.classList.toggle('day', theme)
  document.documentElement.classList.toggle('lite', lite())
  document.title = 'EVOLIFT · ' + name
  let title = homePage ? (P().name ? 'Привет, ' + esc(P().name) + '!' : 'Обзор дня') : name
  root.innerHTML =
    screenId === 'gym'
      ? gym()
      : navigation() +
        `<main><header><div><h1>${title}</h1>${
          homePage
            ? btn(
                cap(long(day)),
                () =>
                  modal(
                    'День обзора',
                    form(
                      dateField(),
                      (a) => {
                        day = a.day
                        dismiss()
                        render()
                      },
                      'Выбрать',
                    ) +
                      btn('Сегодня', () => {
                        day = today()
                        dismiss()
                        render()
                      }),
                  ),
                'CalendarDays',
                'headerDate',
              )
            : ''
        }</div><div class="actions">${homePage ? ib('SlidersHorizontal', 'Настроить обзор', customize, 'soft desktopOnly') : ''}${S.active ? ib('Timer', 'Продолжить тренировку', () => go('gym'), 'primary') : ''}${btn('<span>Добавить</span>', quick, 'Plus', 'primary add', 'aria-label="Добавить"')}</div></header>
 <div id="clientNotices">${clientNotices()}</div>${blocked ? note('Локальное хранилище недоступно. Скачай резервную копию перед выходом.') : ''}${fn()}<footer>EVOLIFT <i></i> ENGINEER YOUR EVOLUTION</footer></main>`
  gc()
  if (screenId === 'workouts' && trainingTab === 'library') hookLibrary()
  if (screenId === 'gym') hookGym()
  if (screenId === 'map') hookAtlas()
  if (screenId === 'progress') hookLab()
  if (screenId === 'social') loadSocial()
  if (screenId === 'admin') loadAdmin()
  if (screenId === 'coach') hookCoach()
}
function go(k, animate = true) {
  let prev = screenId,
    shared = { workouts: '.next', gym: '.next', nutrition: '.macros', map: '.bodyCard' }[k]
  dismiss()
  if (prev === 'gym' && document.fullscreenElement) document.exitFullscreen().catch(() => {})
  if (day > today() && k !== 'nutrition') day = today()
  let change = () => {
    screenId = k
    render()
    window.scrollTo(0, 0)
    if (animate) animateValues()
    if (
      session?.analytics &&
      [
        'home',
        'workouts',
        'progress',
        'wellness',
        'nutrition',
        'profile',
        'calendar',
        'social',
        'evolution',
      ].includes(k)
    )
      api('analytics', { action: 'visit', section: k }).catch(() => {})
  }
  if (animate && prev !== k && !lite() && document.startViewTransition && !document.hidden) {
    let source = prev === 'home' && shared ? $(shared) : null
    if (source) source.style.viewTransitionName = 'expand'
    const vt = document.startViewTransition(() => {
      change()
      if (source) ($('main') || $('.gym')).style.viewTransitionName = 'expand'
    })
    vt.finished
      .finally(() => {
        for (let v of $$('[style*="view-transition-name"]')) v.style.viewTransitionName = ''
      })
      .catch(() => {})
  } else change()
}
