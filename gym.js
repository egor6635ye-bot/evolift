const emptySet = () => ({ weight: '', reps: '', rpe: '', rir: '', type: 'work', done: false })
function liveExercise(x) {
  return { ...x, sets: Array.from({ length: clamp(x.setCount || 3, 20, 1) }, emptySet) }
}
function startWorkout(p) {
  if (S.active)
    return modal(
      'Есть активная тренировка',
      note(esc(S.active.title)) +
        primary('Продолжить', () => go('gym'), 'Play') +
        btn('Вернуться к планам', () => go('workouts')),
    )
  S.active = {
    title: p.title,
    key: p.key || p.id || uid(),
    index: 0,
    start: Date.now(),
    exercises: p.exercises.map(liveExercise),
    rest: 90,
    end: 0,
  }
  save(false)
  go('gym')
}
const prWeight = (t) => !t.timed && t.type !== 'warm'
const oneRM = (t) =>
  t.weight > 0 && t.reps >= 1 && t.reps <= 10 && prWeight(t)
    ? t.reps === 1
      ? t.weight
      : t.weight * (1 + t.reps / 30)
    : null
function records() {
  let best = new Map(),
    list = []
  for (let w of [...S.history].sort((a, b) => a.date.localeCompare(b.date)))
    for (let x of w.results) {
      let key = x.name + (x.timed ? ' (сек)' : ''),
        old = best.get(key),
        t = x.sets.filter((z) => z.type !== 'warm').sort((a, b) => b.weight - a.weight || b.reps - a.reps)[0]
      if (t && (!old || t.weight > old.weight || (t.weight === old.weight && t.reps > old.reps))) {
        let r = {
          ...t,
          name: x.name,
          date: w.date,
          day: w.day || localDay(new Date(w.date)),
          timed: !!x.timed,
        }
        best.set(key, r)
        list.push(r)
      }
    }
  return { best: [...best.values()], list }
}
const setText = (t, timed = false) => (timed ? t.reps + ' с' : num(t.weight) + ' кг × ' + t.reps)
function gym() {
  let a = S.active
  if (!a) return programs()
  let i = a.index,
    x = a.exercises[i],
    last = S.history
      .slice()
      .reverse()
      .flatMap((w) => w.results)
      .find((e) => e.name === x.name),
    all = a.exercises.flatMap((x) => x.sets),
    done = all.filter((t) => t.done).length
  let next = (j) => {
    a.watch = 0
    a.index = (j + a.exercises.length) % a.exercises.length
    save()
    window.scrollTo(0, 0)
  }
  let hints = last
    ? note(
        'Было · ' +
          last.sets.map((t) => setText(t, x.timed)).join(', ') +
          (last.sets.every((t) => t.rir !== '' && +t.rir >= 3)
            ? '<br>Если техника стабильна, можно добавить один повтор.'
            : '<br>Ориентируйся на технику и запас повторов.'),
      )
    : ''
  function watch() {
    if (a.watch) {
      let target = x.sets.find((t) => !t.done)
      if (target) target.reps = String(clamp(Math.floor((Date.now() - a.watch) / 1000), 86400, 1))
      a.watch = 0
    } else {
      if (x.sets.every((t) => t.done)) return toast('Все подходы отмечены')
      a.watch = Date.now()
      a.end = 0
    }
    save()
  }
  function replace() {
    if (x.sets.some((t) => t.done)) return toast('Сними отметки, чтобы заменить упражнение')
    chooseEx(
      (e) => {
        a.watch = 0
        a.exercises[i] = liveExercise({ ...lift(e.i, x.sets.length), super: x.super })
        save()
      },
      dismiss,
      { m: x.m },
    )
  }
  function checkSet(t, b) {
    let el = b.parentNode
    for (let input of el.querySelectorAll('input')) if (!input.reportValidity()) return
    t.done = !t.done
    if (t.done) {
      a.watch = 0
      haptic()
      let pair = x.super ? i - 1 : a.exercises[i + 1]?.super ? i + 1 : null
      a.end = Date.now() + a.rest * 1000
      if (pair != null && a.exercises[pair]?.sets.some((z) => !z.done)) {
        a.index = pair
        if (pair > i) a.end = 0
      }
    }
    save()
  }
  function field(t, k, j) {
    return `<input type="number" aria-label="${k} ${j + 1}" name="${k}" inputmode="${k === 'reps' ? 'numeric' : 'decimal'}" min="${['rpe', 'reps'].includes(k) ? 1 : 0}" max="${k === 'weight' ? 1000 : k === 'reps' ? (x.timed ? 86400 : 1000) : 10}" step="${k === 'reps' ? 1 : 'any'}" value="${esc(t[k])}" placeholder="${k === 'weight' ? '0' : '–'}" ${k === 'reps' ? 'required' : ''}>`
  }
  return `<div class="gym"><div class="between">${ib('ChevronLeft', 'Свернуть', () => go('workouts'))}<b>${esc(a.title)}</b>${ib('Maximize', 'На весь экран', toggleFull)}</div>${bar((done / all.length) * 100)}
 <div class="between"><span class="tag">${i + 1} / ${a.exercises.length} ${x.super || a.exercises[i + 1]?.super ? '· Суперсет' : ''}</span><b id="elapsed"></b></div>
 <div class="between"><h1>${esc(x.name)}</h1>${flex(
   ib('Info', 'Техника', () => exerciseCard(exerciseFor(x))),
   ib('Shuffle', 'Заменить', replace),
 )}</div>${x.target ? note('План · ' + esc(x.target) + (x.timed ? ' сек' : ' повт.')) : ''}${hints}
 ${x.timed ? flex(btn(a.watch ? 'Записать время' : 'Засечь время', watch, a.watch ? 'Pause' : 'Timer'), '<strong id="stopwatch">00:00</strong>') : ''}
 <div class="sets ${x.timed ? 'timed' : ''}"><div class="setHeader"><span>Тип</span>${x.timed ? '' : '<span>кг</span>'}<span>${x.timed ? 'сек' : 'Повт.'}</span><span>RPE</span><span>RIR</span><span>Готово</span></div>
 ${x.sets.map((t, j) => `<div class="set ${t.done ? 'checked' : ''}" data-j="${j}"><select aria-label="Тип подхода">${opts({ work: '№ ' + (j + 1), warm: 'Разм.', drop: 'Дроп' }, t.type)}</select>${(x.timed ? ['reps', 'rpe', 'rir'] : ['weight', 'reps', 'rpe', 'rir']).map((k) => field(t, k, j)).join('')}${ib('Check', 'Готово ' + (j + 1), (b) => checkSet(t, b), t.done ? 'primary' : 'soft')}</div>`).join('')}</div>
 ${flex(
   btn(
     'Подход',
     () => {
       if (x.sets.length >= 20) return toast('Максимум 20')
       x.sets.push(emptySet())
       save()
     },
     'Plus',
   ),
   x.sets.length > 1
     ? ib('Minus', 'Убрать последний подход', () => {
         if (x.sets.at(-1).done) return toast('Сними отметку')
         x.sets.pop()
         save()
       })
     : '',
   btn(
     'RPE / RIR',
     () =>
       modal(
         'Интенсивность',
         note(
           'RPE — насколько тяжёлым был подход, от 1 до 10. RIR — сколько повторов осталось в запасе. Оба поля необязательны. Разминка учитывается в журнале, но исключается из рекордов. Дроп — подход со снижением веса.',
         ),
       ),
     'Info',
     'ghost',
   ),
 )}
 <section class="panel timer"><div class="between"><div><small>Отдых</small><strong id="rest"></strong></div>${flex(
   ib('Minus', 'Минус 15 секунд', () => adjustRest(-15)),
   ib('Plus', 'Плюс 15 секунд', () => adjustRest(15)),
   ib(
     a.end ? 'Pause' : 'Play',
     a.end ? 'Сбросить' : 'Запустить',
     () => {
       a.end = a.end ? 0 : Date.now() + a.rest * 1000
       save()
     },
     'primary',
   ),
   ib('Wind', 'Дыхание', breath),
 )}</div>${bar(100)}</section>
 ${grid(
   btn('Назад', () => next(i - 1), 'ChevronLeft'),
   btn('Дальше', () => next(i + 1), 'ChevronRight'),
 )}
 ${primary('Завершить · ' + done + ' / ' + all.length, finishWorkout, 'Check')}${btn(
   'Отменить тренировку',
   () =>
     askConfirm('Отменить тренировку?', 'Текущие подходы будут потеряны.', () => {
       S.active = null
       save(false)
       go('workouts')
     }),
   '',
   'danger ghost',
 )}</div>`
}
function hookGym() {
  $$('.set').forEach(
    (row) =>
      (row.oninput = (e) => {
        let a = S.active,
          t = a.exercises[a.index].sets[row.dataset.j],
          el = e.target
        t[el.name || 'type'] = el.value
        if (t.done) {
          t.done = false
          row.classList.remove('checked')
          row.querySelector('button').className = 'iconbtn soft'
          const arr = a.exercises.flatMap((x) => x.sets),
            n = arr.filter((x) => x.done).length
          $('.gym>.track i').style.setProperty('--pct', (100 * n) / arr.length + '%')
          $('.gym>button.primary').innerHTML = ic('Check') + 'Завершить · ' + n + ' / ' + arr.length
        }
        save(false)
      }),
  )
  tick()
}
function adjustRest(s) {
  let a = S.active
  let old = a.rest
  a.rest = clamp(a.rest + s, 600, 15)
  if (a.end) a.end = Math.max(Date.now(), a.end + (a.rest - old) * 1000)
  save(false)
  tick()
}
function tick() {
  let a = S.active
  if (!a) return
  if (a.watch && $('#stopwatch'))
    $('#stopwatch').textContent = fmtTime(Math.floor((Date.now() - a.watch) / 1000))
  if (a.end && Date.now() >= a.end) {
    a.end = 0
    save(false)
    haptic(true)
    toast('Время отдыха вышло')
    if (screenId === 'gym' && !sheet.open && !document.activeElement?.matches('input')) render()
  }
  if ($('#rest')) {
    let s = a.end ? Math.ceil((a.end - Date.now()) / 1000) : a.rest
    $('#rest').textContent = fmtTime(s)
    $('.timer i').style.setProperty('--pct', clamp((s / a.rest) * 100) + '%')
    $('#elapsed').textContent = fmtTime(Math.max(0, Math.floor((Date.now() - a.start) / 1000)))
  }
}
async function toggleFull() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    toast('Браузер не поддерживает полный экран')
  }
}
async function finalize(w, a) {
  let old = level()
  S.history.push(w)
  S.active = null
  try {
    if (!save(false)) throw Error()
    await saveChain
  } catch {
    S.history.pop()
    S.active = a
    return toast('Не удалось записать тренировку. Данные не сброшены')
  }
  knownLevel = level()
  trainingTab = 'history'
  go('workouts', false)
  recap(w)
  if (old !== level()) {
    levelUp(level())
  } else if (records().list.some((t) => t.date === w.date)) celebrate('Личный рекорд!')
}
function finishWorkout() {
  let a = S.active,
    results = a.exercises
      .map((x) => ({
        ...x,
        sets: x.sets
          .filter((t) => t.done)
          .map((t) => ({ ...t, weight: x.timed ? 0 : +t.weight, reps: +t.reps, timed: !!x.timed })),
      }))
      .filter((x) => x.sets.length)
  let sets = results.flatMap((x) => x.sets)
  if (!sets.length) return toast('Отметь выполненные подходы')
  let w = {
    name: a.title,
    planKey: a.key,
    day: today(),
    date: new Date().toISOString(),
    duration: Math.floor((Date.now() - a.start) / 1000),
    sets: sets.length,
    exercises: results.length,
    results,
    volume: sum(sets, (t) => t.weight * t.reps),
  }
  askConfirm(
    'Завершить тренировку?',
    `Сохранятся отмеченные подходы · ${sets.length}`,
    () => finalize(w, a),
    'Сохранить',
  )
}
function recap(w) {
  modal(
    w.name,
    note(
      `${short(w.day || localDay(new Date(w.date)))} · ${w.sets} подх. · ${num(w.volume)} кг${w.duration ? ' · ' + fmtTime(w.duration) : ''}`,
    ) +
      w.results
        .map(
          (x) =>
            `<div class="inset"><b>${esc(x.name)}</b>${x.sets.map((t) => `<small>${t.type === 'warm' ? 'Разминка · ' : t.type === 'drop' ? 'Дроп · ' : ''}${setText(t, x.timed)}${t.rpe ? ' · RPE ' + esc(t.rpe) : ''}${t.rir !== '' && t.rir != null ? ' · RIR ' + esc(t.rir) : ''}${oneRM(t) ? ' · ≈1ПМ ' + num(oneRM(t)) + ' кг' : ''}</small>`).join('')}</div>`,
        )
        .join('') +
      note('Оценка 1ПМ по Эпли для 2–10 повторов. Для одного повтора показан поднятый вес.') +
      btn(
        'Повторить тренировку',
        () =>
          startWorkout({
            title: w.name,
            exercises: w.results.map((x) => ({ ...x, setCount: x.sets.length })),
          }),
        'Repeat',
      ),
  )
}
