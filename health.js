function addWater(n) {
  let amount = clamp((S.water[day] || 0) + n, 100000)
  S.water[day] = amount
  haptic()
  save()
}
function waterEditor() {
  modal(
    'Вода',
    form(nf('amount', 'Всего за ' + short(day) + ', мл', S.water[day] || 0, 0, 100000, 1), (a) => {
      S.water[day] = +a.amount
      save()
    }) + flex(...[150, 250, 500].map((n) => btn('+' + n + ' мл', () => addWater(n)))),
  )
}
function waterCard() {
  let w = S.water[day] || 0
  return box(
    'Вода',
    `<div class="big"><strong data-count="${w}">${num(w)}</strong> <span>/ ${num(P().water)} мл</span></div>
 <div class="wave" style="--water:${clamp(w / P().water, 1)}"><svg preserveAspectRatio="none" viewBox="0 0 400 90"><defs><linearGradient id="ocean" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#57caff" stop-opacity=".68"/><stop offset="1" stop-color="#3387f2" stop-opacity=".05"/></linearGradient></defs>${[0, 1, 2].map((i) => `<path fill="url(#ocean)" stroke="#6acfef" stroke-width="1" opacity="${0.44 + i * 0.18}" transform="translate(0 ${i * 9})" d="M-50 30 Q 20 ${i ? 34 : -8}, 85 25 T 220 22 T 350 22 T 490 22 V130 H-50Z"/>`).join('')}</svg></div>
 <div class="waterControls">${[150, 250, 500].map((n) => btn('+' + n + ' мл', () => addWater(n), '', 'waterAdd')).join('')}</div>`,
    'Droplet',
    ib('Pencil', 'Изменить воду', waterEditor),
    'water',
  )
}
function measure() {
  let m = S.measure[day] || {}
  modal(
    'Вес и замеры',
    form(
      dateField() +
        grid(
          nf('weight', 'Вес, кг', S.well.weight[day], 1, 500, 0.1, false),
          ...Object.entries({ waist: 'Талия', chest: 'Грудь', hips: 'Бёдра', arm: 'Рука' }).map(([k, l]) =>
            nf(k, l + ', см', m[k], 1, 400, 0.1, false),
          ),
          nf('steps', 'Шаги', S.steps[day], 0, 200000, 1, false),
        ),
      (a) => {
        let d = a.day
        if (![a.weight, a.waist, a.chest, a.hips, a.arm, a.steps].some(Boolean))
          return toast('Введи хотя бы одно значение')
        if (a.weight) S.well.weight[d] = +a.weight
        if (a.steps) S.steps[d] = +a.steps
        for (let k of ['waist', 'chest', 'hips', 'arm']) if (a[k]) (S.measure[d] ??= {})[k] = +a[k]
        day = d
        save()
      },
    ) +
      (S.well.weight[day] || S.measure[day] || S.steps[day] != null
        ? btn(
            'Удалить замеры дня',
            () =>
              askConfirm('Очистить замеры?', short(day) + ' · вес, шаги и обхваты', () => {
                delete S.well.weight[day]
                delete S.measure[day]
                delete S.steps[day]
                save()
              }),
            'Trash2',
            'danger ghost',
          )
        : ''),
  )
  $('dialog [name=day]').onchange = (e) => {
    if (e.target.value && e.target.checkValidity()) {
      day = e.target.value
      render()
      measure()
    }
  }
}
const factors = {
  energy: 'Энергия',
  feeling: 'Самочувствие',
  quality: 'Качество сна',
  stress: 'Стресс',
  soreness: 'Болезненность мышц',
  fatigue: 'Усталость',
}
function score(d) {
  let s = S.well.sleep[d]
  if (!s) return { n: null, values: [] }
  let values = [['Сон относительно цели', clamp((100 * s.minutes) / (60 * P().sleep))]]
  for (let [k, l] of Object.entries(factors))
    if (s[k] >= 1 && s[k] <= 5)
      values.push([l, (['stress', 'soreness', 'fatigue'].includes(k) ? 5 - s[k] : s[k] - 1) * 25])
  return { n: Math.round(sum(values, (x) => x[1]) / values.length), values }
}
function advice(d) {
  let s = S.well.sleep[d]
  if (S.calendar[d]?.key === 'rest')
    return 'Сегодня запланирован отдых. Можно уделить пару минут спокойному дыханию.'
  if (!s) return 'Запиши сон и самочувствие, чтобы оценить готовность к нагрузке.'
  if (s.feeling < 3 || s.energy < 3 || s.soreness >= 4 || s.fatigue >= 4 || score(d).n < 50)
    return 'По твоим отметкам лучше снизить нагрузку или отдохнуть. Не тренируйся через боль.'
  return s.minutes < P().sleep * 60
    ? 'Сон короче твоей цели. Оставь время на восстановление.'
    : 'Оцени самочувствие на разминке и сверься с планом дня.'
}
function wellForm() {
  let s = S.well.sleep[day] || {}
  modal(
    'Сон и самочувствие',
    form(
      dateField() +
        grid(
          textField('bed', 'Лёг спать', s.bed, 'time', 'required'),
          textField('wake', 'Проснулся', s.wake, 'time', 'required'),
        ) +
        '<b id="sleepDuration"></b>' +
        note('Дата пробуждения. На шкале 1 означает низкий уровень, 5 — высокий.') +
        grid(
          ...Object.entries(factors).map(([k, l]) =>
            sel(
              k,
              l,
              { '': 'Оценка', 1: '1 / 5', 2: '2 / 5', 3: '3 / 5', 4: '4 / 5', 5: '5 / 5' },
              s[k] || '',
              'required',
            ),
          ),
        ),
      (a) => {
        let minutes = sleepTime(a)
        if (!minutes) return toast('Время сна и подъёма совпадает')
        day = a.day
        for (let k in factors) a[k] = +a[k]
        S.well.sleep[day] = { ...a, minutes }
        save()
      },
    ) +
      (s.minutes
        ? btn(
            'Удалить запись',
            () =>
              askConfirm('Удалить сон?', short(day), () => {
                delete S.well.sleep[day]
                save()
              }),
            'Trash2',
            'ghost danger',
          )
        : ''),
  )
  let f = sheet.querySelector('form')
  f.oninput = () => {
    let m = sleepTime(Object.fromEntries(new FormData(f)))
    $('#sleepDuration').textContent = m ? dur(m) : ''
  }
  f.oninput()
  $('dialog [name=day]').onchange = (e) => {
    if (e.target.value && e.target.checkValidity()) {
      day = e.target.value
      render()
      wellForm()
    }
  }
}
function sleepTime({ bed, wake }) {
  let t = (v) => v.split(':').reduce((n, x) => n * 60 + Number(x), 0)
  return bed && wake ? (t(wake) - t(bed) + 1440) % 1440 : 0
}
function breath() {
  modal(
    'Минута тишины',
    `<div class="breathing"><div id="orb">Вдох</div></div><b id="seconds"></b>${note('Дыши комфортно. Если закружилась голова, остановись и вернись к обычному ритму.')}${flex(btn('Закончить', dismiss, 'Check'), btn('Сначала', breath, 'RotateCcw'))}`,
  )
  let start = Date.now(),
    id = setInterval(() => {
      let s = (Date.now() - start) / 1000
      $('#seconds').textContent = Math.ceil(Math.max(0, 60 - s)) + ' с'
      $('#orb').textContent = s >= 60 ? 'Готово' : s % 10 < 4 ? 'Вдох' : 'Выдох'
      if (s >= 60) {
        clearInterval(id)
        $('#orb').style.animation = 'none'
        haptic()
      }
    }, 160)
  disposePanel = () => clearInterval(id)
}
function recovery() {
  let { n, values } = score(day),
    s = S.well.sleep[day]
  return `<div class="toolbar">${dayControl()}${primary(s ? 'Изменить запись' : 'Записать сон', wellForm, 'Moon')}</div><div class="split"><div class="stack">
 ${box('Готовность к тренировке', `<div class="big score"><strong>${n ?? '—'}</strong> / 100</div>${note(advice(day))}${values.map(([k, v]) => `<div class="between"><b>${k}</b>${num(v)}%</div>${bar(v)}`).join('')}<details><summary>Как считается оценка</summary>${note('Длительность сна делим на личную цель и ограничиваем 100%. Оценки 1–5 переводим в 0–100 с шагом 25, стресс, болезненность и усталость учитываем в обратном порядке. Итог — среднее заполненных факторов с округлением. Это ориентир по дневнику, не медицинское измерение.')}</details>`, 'Gauge')}
 ${box(
   'Восстановление',
   row('Дыхание', '1 минута · 6 циклов', breath, 'Wind') +
     row('Мягкая растяжка', '4 упражнения', () => showPlan(plan(7)), 'PersonStanding') +
     row(
       'День отдыха',
       'Записать на ' + short(day),
       () => {
         if (S.calendar[day] && !confirm('Заменить план на день отдыха?')) return
         S.calendar[day] = restDay
         save()
       },
       'CalendarCheck',
     ),
   'HeartPulse',
 )}</div><div class="stack">${muscleCard()}${box(
   'Дневник сна',
   Object.keys(S.well.sleep)
     .sort()
     .reverse()
     .map((d) =>
       row(short(d) + ' · ' + dur(S.well.sleep[d].minutes), 'Готовность ' + score(d).n + ' из 100', () => {
         day = d
         render()
         wellForm()
       }),
     )
     .join('') || row('Первая запись', 'Укажи время засыпания и подъёма', wellForm, 'Plus'),
   'Moon',
 )}</div></div>`
}
function dailyTasks(d) {
  const s = S.well.sleep[d],
    rest = S.calendar[d]?.key === 'rest'
  return [
    [
      rest ? 'Отдых по плану' : 'Тренировка или отдых',
      !!historyDay(d).length || rest,
      50,
      () => go('workouts'),
      'Dumbbell',
    ],
    ['Запись питания', foodsOn(d).length > 0, 15, () => findFood(), 'Utensils'],
    ['Запись воды', S.water[d] > 0, 10, waterEditor, 'Droplet'],
    ['Дневник сна', !!s?.minutes, 15, wellForm, 'Moon'],
    ['Самочувствие', !!s?.feeling, 10, wellForm, 'HeartPulse'],
  ]
}
function activityDates() {
  return [
    ...new Set([
      ...S.history.map((x) => x.day || localDay(new Date(x.date))),
      ...Object.keys(S.calendar).filter((d) => S.calendar[d]?.key === 'rest'),
      ...Object.keys(S.well.sleep),
      ...Object.keys(S.water).filter((d) => S.water[d] > 0),
      ...S.food.entries.map((x) => x.day),
    ]),
  ]
    .filter((d) => d <= today())
    .sort()
}
function life() {
  let a = activityDates(),
    xp = 0,
    streak = 0,
    d = today(),
    set = new Set(a)
  if (!set.has(d)) d = shift(d, -1)
  while (set.has(d)) {
    streak++
    d = shift(d, -1)
  }
  const sports = new Set([
      ...S.history.map((x) => x.day || localDay(new Date(x.date))),
      ...Object.keys(S.calendar).filter((d) => S.calendar[d].key === 'rest'),
    ]),
    foods = new Set(S.food.entries.map((e) => e.day))
  for (let k of a) {
    let s = S.well.sleep[k],
      v =
        50 * sports.has(k) + 15 * foods.has(k) + 10 * (S.water[k] > 0) + 15 * !!s?.minutes + 10 * !!s?.feeling
    xp += v + (v === 100 ? 20 : 0)
  }
  return { xp, streak, level: Math.floor(xp / 100) + 1, days: a }
}
const level = () => life().level
function dailyDetail() {
  let t = dailyTasks(day)
  modal(
    'Прогресс дня',
    note('Каждая отметка даёт 20%. За все пять — ещё 20 XP. Отдых по плану равноценен тренировке.') +
      t
        .map(([name, done, xp, fn, i]) =>
          row(
            name,
            (done ? 'Готово · ' : '') + '+' + xp + ' XP',
            fn,
            done ? 'CheckCheck' : 'ChevronRight',
            ic(i),
          ),
        )
        .join('') +
      btn(
        'Запланировать отдых',
        () => {
          if (S.calendar[day] && !confirm('Заменить план?')) return
          S.calendar[day] = restDay
          save()
        },
        'Moon',
      ),
  )
}
const challengeNames = { active: 'Тренировка или отдых', sleep: 'Запись сна', food: 'Дневник питания' }
function challengeCount(q) {
  return dates(7, q.end).filter(
    (d) =>
      d <= today() &&
      {
        active: historyDay(d).length || S.calendar[d]?.key === 'rest',
        sleep: S.well.sleep[d],
        food: foodsOn(d).length,
      }[q.metric],
  ).length
}
function newQuest(friend) {
  modal(
    'Испытание на неделю',
    form(
      sel('metric', 'Привычка', challengeNames) +
        nf('goal', 'Дней за неделю', 3, 1, 7, 1) +
        note(
          friend
            ? 'Друг увидит только число дней после принятия приглашения. Дневники останутся закрытыми.'
            : 'Учитываем отметку один раз за день.',
        ),
      async (a) => {
        if (friend)
          return challengeAction({ action: 'create', code: friend, goal: +a.goal, metric: a.metric })
        S.quests.push({ metric: a.metric, goal: +a.goal, end: shift(today(), 6) })
        save()
      },
      friend ? 'Пригласить' : 'Начать',
    ),
  )
}
function rewards() {
  let stats = life(),
    d = stats.days,
    rest = Object.keys(S.calendar)
      .filter((k) => k <= today() && S.calendar[k].key === 'rest')
      .sort(),
    s = Object.keys(S.well.sleep).sort()
  return [
    ['Старт', d[0], 'Zap'],
    ['Первый подход', S.history[0]?.date?.slice(0, 10), 'Dumbbell'],
    ['На паузе', rest[0], 'Wind'],
    ['Семь дней', d[6], 'CalendarCheck'],
    ['Ночной режим', s[6], 'Moon'],
    ['10 тренировок', S.history[9]?.date?.slice(0, 10), 'Trophy'],
    ['Месяц с EVOLIFT', d[29], 'Crown'],
  ]
}
function evolution() {
  let { xp, level: l, streak } = life()
  return `<div class="split"><div class="stack">${box(
    'Уровень ' + l,
    `<div class="rank tier${Math.min(3, Math.floor(l / 5))}">${ic(l > 9 ? 'Crown' : l >= 5 ? 'Trophy' : 'Zap', 54)}</div><h2>${l >= 25 ? 'Легенда' : l >= 5 ? 'Атлет' : 'Новичок'} · ${xp} XP</h2>${bar(xp % 100)}${note(100 - (xp % 100) + ' XP до следующего уровня · серия ' + streak + ' дн.')}${row(
      'Цели на сегодня',
      'Бонус за все пять действий',
      () => {
        day = today()
        dailyDetail()
      },
    )}`,
    'Award',
  )}
 ${box(
   'Испытания',
   S.quests
     .concat([{ metric: 'sleep', goal: 3, end: shift(today(), 6 - ((new Date().getDay() + 6) % 7)) }])
     .map(
       (q) =>
         `<b>${challengeNames[q.metric]} · ${challengeCount(q)}/${q.goal}</b>${bar((challengeCount(q) * 100) / q.goal)}<small>${challengeCount(q) >= q.goal ? 'Выполнено' : q.end < today() ? 'Завершено' : 'До ' + short(q.end)}</small>`,
     )
     .join('') +
     flex(
       btn('Новое', () => newQuest(), 'Plus'),
       goto('social', 'С друзьями', 'Users'),
     ),
   'Target',
 )}</div><div class="stack">${box(
   'Коллекция',
   rewards()
     .map(
       ([n, d, i]) =>
         `<div class="award ${d ? 'earned' : ''}">${ic(i, 27)}<b>${n}</b><small>${d ? short(d) : 'Закрыто'}</small></div>`,
     )
     .join('') + row('Личные рекорды', 'Все достижения по упражнениям', vault, 'Trophy'),
   'Trophy',
 )}</div></div>`
}
