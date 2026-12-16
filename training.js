const muscles = {
  chest: 'Грудь',
  shoulders: 'Плечи',
  biceps: 'Бицепс',
  triceps: 'Трицепс',
  forearms: 'Предплечья',
  abdominals: 'Пресс',
  traps: 'Трапеция',
  lats: 'Широчайшие',
  'middle back': 'Середина спины',
  'lower back': 'Поясница',
  quadriceps: 'Квадрицепсы',
  hamstrings: 'Задняя часть бедра',
  adductors: 'Приводящие',
  abductors: 'Отводящие',
  glutes: 'Ягодицы',
  calves: 'Икры',
  neck: 'Шея',
}
const gear = {
  'body only': 'Свой вес',
  barbell: 'Штанга',
  dumbbell: 'Гантели',
  cable: 'Блок',
  machine: 'Тренажёр',
  kettlebells: 'Гири',
  bands: 'Резинки',
  'medicine ball': 'Медбол',
  'exercise ball': 'Фитбол',
  'foam roll': 'Ролл',
  'e-z curl bar': 'EZ-гриф',
  other: 'Другое',
}
const levels = { beginner: 'Начальный', intermediate: 'Средний', expert: 'Продвинутый' },
  kinds = {
    strength: 'Силовые',
    stretching: 'Растяжка',
    plyometrics: 'Плиометрика',
    powerlifting: 'Пауэрлифтинг',
    'olympic weightlifting': 'Тяжёлая атлетика',
    cardio: 'Кардио',
    strongman: 'Силовой экстрим',
  }
const basePlans = [
  ['Всё тело', 25, [95, 575, 109, 546], 'Дома · начальный'],
  ['Грудь и трицепс', 55, [44, 346, 112, 838, 462, 767], 'В зале · средний'],
  ['Сила · день A', 45, [64, 44, 634], 'Штанга и блок'],
  ['Сила · день B', 40, [47, 245, 871], 'В зале · средний'],
  ['Верх тела', 40, [44, 634, 245, 225], 'Мышечная масса'],
  ['Низ тела', 45, [419, 611, 455, 417], 'Мышечная масса'],
  ['С гантелями', 30, [248, 227, 85, 311], 'Дома · средний'],
  ['Мягкая растяжка', 12, [146, 669, 314, 141], 'Мобильность'],
  ['Кардио', 20, [858, 619], 'В зале · начальный'],
  ['Без инвентаря', 18, [96, 190, 109], 'Дома · начальный'],
  ['Со штангой', 35, [64, 80, 49, 45], 'Силовая · средний'],
  ['Спина и бицепс', 40, [871, 634, 85, 311], 'В зале · средний'],
]
const exById = Object.create(null),
  exByName = Object.create(null)
let trainingTab = 'program',
  libraryFilter = {},
  calendarDay = today(),
  searchLimit = 30
function initExercises() {
  const translations = {
    press: 'жим',
    curl: 'сгибание',
    triceps: 'трицепс',
    dip: 'брусья',
    squat: 'присед',
    lunge: 'выпады',
    overhead: 'над головой',
    'chin-up': 'подтягивания',
    row: 'тяга',
    deadlift: 'становая тяга',
    raise: 'подъем',
    incline: 'наклон',
    stretch: 'растяжка',
    'push-up': 'отжимания',
    crunch: 'скручивания',
    lateral: 'в стороны',
    bridge: 'мост',
    running: 'бег',
    bench: 'скамья лежа',
    jump: 'прыжок',
    extension: 'разгибание',
    flyes: 'разведение',
    'pull-up': 'подтягивания',
    'lat pulldown': 'тяга блока',
    plank: 'планка',
    twist: 'поворот',
    clean: 'взятие',
    snatch: 'рывок',
  }
  for (let x of EX) {
    const words = Object.keys(translations)
      .filter((k) => tidy(x.en).includes(k))
      .map((k) => translations[k])
    x.keywords = tidy([x.name, x.en, muscles[x.m], gear[x.gear], kinds[x.kind], ...words].join(' '))
    exById[x.i] = x
    exByName[x.name] = x
    exByName[x.en] = x
  }
}
const exerciseFor = (x) => exById[x.i] || exByName[x.name] || x
function lift(i, setCount = 3) {
  let x = exById[i]
  return {
    i,
    name: x.name,
    m: x.m,
    setCount: ['cardio', 'stretching'].includes(x.kind) ? 1 : setCount,
    timed: ['cardio', 'stretching'].includes(x.kind) || i === 546,
  }
}
const plan = (i) => {
  let [title, minutes, ids, detail] = basePlans[i]
  return { title, minutes, detail, key: 'b' + i, exercises: ids.map((x) => lift(x)) }
}
function planInfo(p) {
  return `${p.exercises.length} упр.${p.minutes ? ' · ' + num(p.minutes) + ' мин' : ''} · ${sum(p.exercises, (e) => e.setCount || 3)} подх.`
}
function programs() {
  const a = S.active
  let sections = {
    program: () =>
      `<div class="cards">${basePlans.map(([name, time, list, sub], i) => btn(`<div class="between"><span class="tag">${esc(sub)}</span>${ic('ArrowUpRight')}</div><h2>${esc(name)}</h2><small>${planInfo(plan(i))}</small>`, () => showPlan(plan(i)), '', 'panel plan tint' + i)).join('')}</div>`,
    library: () => box('Библиотека · ' + EX.length, library(), 'BookOpen'),
    saved: () =>
      box(
        'Мои тренировки',
        S.plans.map((p) => row(p.title, planInfo(p), () => showPlan(p))).join('') ||
          row('Создать тренировку', 'Упражнения, подходы и суперсеты', () => builder(), 'Plus'),
      ),
    history: () => box('Журнал', historyList(S.history)),
  }
  return (
    (a
      ? box(
          'Тренировка идёт',
          row(a.title, 'Продолжить', () => go('gym'), 'Play'),
          'Timer',
        )
      : '') +
    `<div class="toolbar">${tabs(
      trainingTab,
      { program: 'Программы', library: 'Упражнения', saved: 'Мои', history: 'История' },
      (k) => {
        trainingTab = k
        render()
      },
    )}${flex(
      btn('Таблица RPE / RIR', effortGuide, 'BookOpen', 'effortLink'),
      btn('Календарь', () => go('calendar'), 'CalendarDays'),
      btn('Подобрать', generator, 'Shuffle'),
      primary('Собрать', () => builder()),
    )}</div>` +
    sections[trainingTab]()
  )
}
const historyDay = (d) => S.history.filter((w) => (w.day || localDay(new Date(w.date))) === d)
function historyList(list) {
  return (
    list
      .slice()
      .reverse()
      .map((w) =>
        row(
          w.name,
          short(w.day || localDay(new Date(w.date))) + ' · ' + num(w.volume) + ' кг · ' + w.sets + ' подх.',
          () => recap(w),
        ),
      )
      .join('') ||
    row(
      'С чего начать',
      'Выбери программу или составь свою',
      () => {
        trainingTab = 'program'
        go('workouts')
      },
      'ArrowRight',
    )
  )
}
function showPlan(p, back = null) {
  modal(
    p.title,
    note((p.detail ? esc(p.detail) + ' · ' : '') + planInfo(p)) +
      p.exercises
        .map((x, j) =>
          row(
            x.name,
            (x.super ? 'Суперсет · ' : '') +
              (x.setCount || 3) +
              ' подх. ' +
              (x.target ? ' × ' + x.target : ''),
            () => exerciseCard(exerciseFor(x), () => showPlan(p, back)),
            'ChevronRight',
            `<span class="idx">${pad(j + 1)}</span>`,
          ),
        )
        .join('') +
      flex(
        primary('Начать тренировку', () => startWorkout(p), 'Play'),
        btn('В календарь', () => schedule(p), 'Calendar'),
        btn(p.id ? 'Изменить' : 'Настроить', () => builder(copy(p)), 'Pencil'),
        p.id
          ? ib('Trash2', 'Удалить шаблон', () =>
              askConfirm('Удалить шаблон?', 'Запланированные занятия и история останутся.', () => {
                S.plans = S.plans.filter((v) => v.id !== p.id)
                save()
              }),
            )
          : '',
        back ? btn('Назад', back) : '',
      ),
  )
}
function exerciseCard(x, back) {
  const alt = EX.filter((e) => e.m === x.m && e.i !== x.i && e.kind === x.kind)
    .sort((a, b) => Number(b.gear === P().gear) - Number(a.gear === P().gear))
    .slice(0, 3)
  const advice =
    {
      stretching: 'Не пружинь в крайнем положении. Оставь комфортную амплитуду.',
      cardio: 'Избегай резкого старта. Начни с лёгкого темпа.',
      plyometrics: 'Избегай жёсткого приземления и спешки между повторениями.',
    }[x.kind] ||
    {
      chest: 'Не отрывай плечи от опоры в жимах. Контролируй нижнюю точку.',
      quadriceps: 'Не заваливай колени внутрь. Сохраняй устойчивую опору.',
      biceps: 'Старайся не раскачивать корпус. Следи за положением локтей.',
      abdominals: 'Не тяни голову руками. Контролируй положение поясницы.',
    }[x.m] ||
    'Избегай рывков, не теряй контроль при возврате. Снизь нагрузку, если меняется техника.'
  const img = x.local
    ? `<div class="demo">${[0, 1].map((i) => `<img src="${asset('ex/' + x.i + '-' + i + '.webp')}" alt="Фаза ${i + 1}">`).join('')}</div>`
    : x.images
      ? `<div id="demobox">${btn(
          'Показать движение онлайн',
          () => {
            let box = $('#demobox')
            box.className = 'demo'
            box.innerHTML = x.images
              .map(
                (p, j) =>
                  `<img alt="Фаза ${j + 1}" referrerpolicy="no-referrer" src="https://raw.githubusercontent.com/yuhonas/free-exercise-db/1970b4a8326c2e2f65d289aca7f9b7420fddf48e/exercises/${p.split('/').map(encodeURIComponent).join('/')}">`,
              )
              .join('')
            box.querySelectorAll('img').forEach(
              (t) =>
                (t.onerror = () => {
                  box.textContent = 'Фото недоступны. Описание техники ниже.'
                }),
            )
          },
          'Images',
        )}</div>`
      : ''
  modal(
    x.name,
    flex(
      back ? btn('Назад', back, 'ArrowLeft') : '',
      btn(
        'В тренировку',
        () =>
          builder({
            title: 'Мой план',
            exercises: [x.i != null ? lift(x.i) : { name: x.name, m: x.m, timed: !!x.timed, setCount: 3 }],
          }),
        'Plus',
      ),
    ) +
      img +
      note([muscles[x.m], gear[x.gear], levels[x.level], kinds[x.kind]].filter(Boolean).join(' · ')) +
      (x.aux?.length ? note('Помогают ' + x.aux.map((k) => muscles[k]).join(', ')) : '') +
      (x.steps
        ? `${cues[x.i] ? `<p>${esc(cues[x.i])}</p>` : ''}<details ${cues[x.i] ? '' : 'open'}><summary>Техника · ${esc(x.en)}</summary><ol>${x.steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol></details><b>На что обратить внимание</b>${note(advice)}<h3>Замены</h3>${alt.map((e) => row(e.name, gear[e.gear], () => exerciseCard(e, back))).join('')}<small>Free Exercise DB · Unlicense</small>`
        : note('Своё упражнение')),
  )
}
function library() {
  const f = libraryFilter
  return `<input id="exquery" type="search" aria-label="Поиск упражнения" placeholder="Например, жим или squat" value="${esc(f.q)}">${grid(sel('muscle', 'Группа', { '': 'Все мышцы', ...muscles }, f.m), sel('gear', 'Инвентарь', { '': 'Любой', ...gear }, f.gear), sel('kind', 'Тип', { '': 'Любой', ...kinds, home: 'Дома', mass: 'Гипертрофия', functional: 'Функциональные', mob: 'Мобильность', cal: 'Калистеника' }, f.kind), sel('level', 'Уровень', { '': 'Любой', ...levels }, f.level))}<div id="exlist"></div>`
}
function hookLibrary(pick = null) {
  if (!$('#exquery')) return
  let f = libraryFilter
  const update = () => {
    let q = tidy(f.q).replace(/гантел[а-я]*/g, 'гантел'),
      list = EX.filter(
        (x) =>
          (!f.m || f.m === x.m) &&
          (!f.level || f.level === x.level) &&
          (!f.gear || f.gear === x.gear) &&
          (!f.kind ||
            x.kind === f.kind ||
            {
              home: x.gear === 'body only',
              mass: x.kind === 'strength',
              mob: x.kind === 'stretching',
              functional: ['plyometrics', 'cardio'].includes(x.kind),
              cal: x.kind === 'strength' && x.gear === 'body only',
            }[f.kind]) &&
          (!q || q.split(/\s+/).every((t) => x.keywords.includes(t))),
      )
    $('#exlist').innerHTML =
      `<small>Найдено · ${list.length}</small>` +
      list
        .slice(0, searchLimit)
        .map((x) =>
          row(
            x.name,
            muscles[x.m] + ' · ' + gear[x.gear] + ' · ' + levels[x.level],
            () => (pick ? pick(x) : exerciseCard(x)),
            pick ? 'Plus' : 'ChevronRight',
            x.local
              ? `<img width="52" height="46" class="thumb" src="${asset('ex/' + x.i + '-0.webp')}" alt="">`
              : '',
          ),
        )
        .join('') +
      (list.length > searchLimit
        ? btn('Показать ещё', () => {
            searchLimit += 30
            update()
          })
        : '')
    gc()
  }
  let scope = $('#exquery').parentElement
  for (let [selector, key] of Object.entries({
    '#exquery': 'q',
    '[name=muscle]': 'm',
    '[name=gear]': 'gear',
    '[name=kind]': 'kind',
    '[name=level]': 'level',
  }))
    scope.querySelector(selector).oninput = (e) => {
      f[key] = e.target.value
      searchLimit = 30
      update()
    }
  update()
}
function chooseEx(fn, back, filter = {}) {
  libraryFilter = filter
  modal('Выбрать упражнение', btn('Назад', back, 'ArrowLeft') + library(), true)
  hookLibrary(fn)
}
function builder(p = { title: '', exercises: [] }) {
  let rows = p.exercises
  const read = () => {
    p.title = sheet.querySelector('[name=title]').value.trim()
    rows.forEach((x, i) => {
      x.setCount = clamp(parseInt($('[name=count' + i + ']').value) || 1, 20, 1)
      x.target = $('[name=target' + i + ']').value
      x.super = !!$('[name=super' + i + ']')?.checked
    })
  }
  const refresh = () => builder(p)
  modal(
    'Конструктор',
    form(
      textField('title', 'Название', p.title) +
        rows
          .map(
            (x, i) =>
              `<div class="inset">${head(
                esc(x.name),
                '',
                flex(
                  i
                    ? ib('ArrowUp', 'Выше', () => {
                        read()
                        rows.splice(i - 1, 0, rows.splice(i, 1)[0])
                        refresh()
                      })
                    : '',
                  ib('Trash2', 'Удалить', () => {
                    read()
                    rows.splice(i, 1)
                    refresh()
                  }),
                ),
              )}${grid(nf('count' + i, 'Подходы', x.setCount || 3, 1, 20, 1), textField('target' + i, x.timed ? 'Цель, сек' : 'Повторения', x.target || '', 'text', 'maxlength="16" placeholder="По желанию"'))}${i ? check('super' + i, 'Суперсет с предыдущим', x.super) : ''}</div>`,
          )
          .join('') +
        flex(
          btn(
            'Из библиотеки',
            () => {
              read()
              chooseEx((x) => {
                rows.push(lift(x.i))
                refresh()
              }, refresh)
            },
            'Plus',
          ),
          btn(
            'Своё движение',
            () => {
              read()
              modal(
                'Новое упражнение',
                form(
                  textField('name', 'Название') +
                    sel('m', 'Основная группа', muscles) +
                    check('timed', 'Считать секунды'),
                  (a) => {
                    rows.push({ name: a.name, m: a.m, setCount: 3, timed: !!a.timed })
                    refresh()
                  },
                ),
              )
            },
            'Pencil',
          ),
        ),
      () => {
        read()
        if (!rows.length || rows.length > 30) return toast('Добавь от 1 до 30 упражнений')
        if (rows.some((x, i) => x.super && rows[i - 1]?.super))
          return toast('Объедини движения по два без пересечений')
        let item = { id: p.id || uid(), title: p.title, exercises: rows, revision: Date.now() }
        S.plans = [item, ...S.plans.filter((x) => x.id !== item.id)]
        trainingTab = 'saved'
        save()
        showPlan(item)
      },
      'Сохранить шаблон',
    ),
  )
}
function generator() {
  modal(
    'Подбор тренировки',
    form(
      sel(
        'time',
        'Сколько есть времени?',
        { 10: '10 минут', 20: '20 минут', 30: '30 минут', 45: '45 минут', 60: '60 минут' },
        30,
      ) +
        sel(
          'gear',
          'Инвентарь',
          {
            'body only': 'Без инвентаря',
            dumbbell: 'Гантели',
            barbell: 'Штанга и стойки',
            gym: 'Тренажёрный зал',
          },
          P().gear,
        ) +
        sel('goal', 'Задача', ['Общая форма', 'Сила', 'Набор мышечной массы', 'Мобильность'], P().target) +
        note(
          'Группы с меньшим числом подходов за последние 3 дня идут первыми. Длительность ориентировочная.',
        ),
      (a) => {
        let load = loads(),
          ids =
            a.goal === 'Мобильность'
              ? [146, 669, 141, 252, 472, 331]
              : {
                  'body only': [95, 575, 109, 546, 190, 96, 811, 694],
                  dumbbell: [248, 85, 227, 225, 311, 231, 675, 764],
                  barbell: [64, 80, 49, 45, 59, 611, 55],
                  gym: [419, 634, 245, 455, 44, 871, 838, 225, 417],
                }[a.gear]
        const minutes = +a.time,
          n = Math.min(
            ids.length,
            Math.floor(minutes / (a.goal === 'Мобильность' ? 3 : minutes <= 20 ? 5 : 7)),
          )
        const chosen = ids
          .map((i) => ({
            ...lift(i, minutes <= 20 ? 2 : 3),
            target: a.goal === 'Мобильность' ? '20' : a.goal === 'Сила' ? '5–7' : '8–12',
          }))
          .sort((a, b) => (load[a.m]?.sets || 0) - (load[b.m]?.sets || 0))
        const result = []
        for (let x of chosen) if (!result.some((y) => y.m === x.m)) result.push(x)
        showPlan(
          {
            title: a.goal,
            minutes,
            detail: 'Подбор EVOLIFT',
            exercises: result
              .concat(chosen.filter((x) => !result.includes(x)))
              .slice(0, n)
              .map((x) => ({ ...x, target: x.timed ? '20' : x.target })),
          },
          generator,
        )
      },
      'Подобрать',
    ),
  )
}
function schedule(p) {
  modal(
    'В календарь',
    form(dateField(calendarDay, true) + note(esc(p.title)), (a) => {
      if (S.calendar[a.day] && !confirm('Заменить план на эту дату?')) return
      S.calendar[a.day] = copy(p)
      calendarDay = a.day
      save()
      toast('План сохранён')
    }),
  )
}
const restDay = { key: 'rest', title: 'День отдыха' }
function calendar() {
  let first = calendarDay.slice(0, 8) + '01',
    d = dt(first),
    len = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(),
    p = S.calendar[calendarDay],
    change = (i) => {
      d.setMonth(d.getMonth() + i)
      calendarDay = localDay(d)
      render()
    }
  const entries = [restDay, ...basePlans.map((_, i) => plan(i)), ...S.plans]
  return `<div class="split">${box(
    cap(d.toLocaleDateString('ru', { month: 'long', year: 'numeric' })),
    `<div class="cal">${['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map((x) => '<small>' + x + '</small>').join('')}${'<span></span>'.repeat((d.getDay() + 6) % 7)}${dates(
      len,
      shift(first, len - 1),
    )
      .map((k, i) =>
        btn(
          String(i + 1),
          () => {
            calendarDay = k
            render()
          },
          '',
          (k === calendarDay ? 'active ' : '') +
            (historyDay(k).length ? 'done' : S.calendar[k] ? 'planned' : ''),
        ),
      )
      .join('')}</div>` +
      note('Лаймовая точка — занятие завершено. Голубая — есть план.') +
      btn('Сегодня', () => {
        calendarDay = today()
        render()
      }),
    'Calendar',
    flex(
      ib('ChevronLeft', 'Назад', () => change(-1)),
      ib('ChevronRight', 'Вперёд', () => change(1)),
    ),
  )}${box(
    cap(long(calendarDay)),
    (p
      ? row(p.title, 'В плане', () => (p.exercises ? showPlan(p) : go('wellness'))) +
        btn(
          'Убрать из плана',
          () => {
            delete S.calendar[calendarDay]
            save()
          },
          'Trash2',
        )
      : note('План свободен')) +
      form(
        sel(
          'index',
          'Запланировать',
          entries.reduce((o, x, i) => ({ ...o, [i]: x.title }), {}),
        ),
        (a) => {
          S.calendar[calendarDay] = copy(entries[+a.index])
          save()
        },
        'Поставить в план',
      ) +
      (historyDay(calendarDay).length ? historyList(historyDay(calendarDay)) : ''),
  )}</div>`
}
