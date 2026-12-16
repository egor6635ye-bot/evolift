let period = 30,
  metric = 'weight',
  labTab = 'stats',
  filterLift = '',
  photoPair = [],
  storyPeriod = 7
const metrics = {
  weight: 'Вес, кг',
  waist: 'Талия, см',
  chest: 'Грудь, см',
  hips: 'Бёдра, см',
  arm: 'Рука, см',
  volume: 'Объём, кг',
  sets: 'Подходы',
  count: 'Тренировки',
  strength: 'Вес снаряда, кг',
  rm: 'Оценка 1ПМ, кг',
  pr: 'Рекорды',
  kcal: 'Энергия, ккал',
  protein: 'Белок, г',
  fat: 'Жиры, г',
  carbs: 'Углеводы, г',
  sleep: 'Сон, ч',
  steps: 'Шаги',
  water: 'Вода, мл',
  score: 'Готовность',
  goals: 'Цели дня, %',
}
function point(d, recs) {
  let ws = historyDay(d),
    food = foodsOn(d),
    sets = ws.flatMap((w) =>
      w.results.filter((x) => x.name === filterLift && !x.timed).flatMap((x) => x.sets.filter(prWeight)),
    ),
    est = sets.map(oneRM).filter(Boolean)
  return {
    day: d,
    ...S.measure[d],
    weight: S.well.weight[d],
    volume: sum(ws, (w) => w.volume),
    sets: sum(ws, (w) => w.sets),
    count: ws.length,
    strength: sets.length ? Math.max(...sets.map((t) => t.weight)) : null,
    rm: est.length ? Math.max(...est) : null,
    pr: recs.filter((t) => t.day === d).length,
    ...(food.length ? totalFood(food) : {}),
    sleep: S.well.sleep[d]?.minutes / 60 || null,
    water: S.water[d],
    steps: S.steps[d],
    score: score(d).n,
    goals: 20 * dailyTasks(d).filter((t) => t[1]).length,
  }
}
function lab() {
  let list = [...new Set(S.history.flatMap((w) => w.results.filter((x) => !x.timed).map((x) => x.name)))]
  if (!list.includes(filterLift)) filterLift = list[0] || ''
  return (
    `<div class="toolbar">${tabs(
      labTab,
      { stats: 'Обзор', time: 'Хронология', photo: 'Фото', wrapped: 'Итоги' },
      (v) => {
        labTab = v
        render()
      },
    )}${flex(btn('Рекорды', vault, 'Trophy'), btn('Замеры', measure, 'Scale'), btn('Отчёт CSV', downloadCSV, 'Download'))}</div>` +
    { stats: labOverview, photo: photoView, time: timeline, wrapped: wrapped }[labTab](list)
  )
}
function labData() {
  let r = records().list
  return dates(period * 2).map((d) => point(d, r))
}
function labOverview(list) {
  let a = labData(),
    current = a.slice(period),
    prev = a.slice(0, period),
    agg = ['volume', 'sets', 'count', 'pr'].includes(metric)
  function stat(arr) {
    let v = arr.map((x) => x[metric]).filter(Number.isFinite)
    return v.length ? sum(v) / (agg ? 1 : v.length) : null
  }
  let cur = stat(current),
    past = stat(prev),
    delta = cur != null && past != null ? cur - past : null
  let l = Object.entries(loads(period)).sort((a, b) => b[1].sets - a[1].sets)
  return `<div class="stack">${box(
    'Динамика',
    grid(
      sel('metric', 'Показатель', metrics, metric),
      ['strength', 'rm'].includes(metric) ? sel('pickLift', 'Упражнение', list, filterLift) : '',
    ) +
      `<div class="between"><div class="big"><strong>${cur == null ? '—' : num(cur)}</strong> ${agg ? 'всего' : 'в среднем'}</div><small>${delta == null ? 'Нет сравнения' : (delta > 0 ? '+' : '') + num(delta) + ' к предыдущему периоду'}</small></div>${graph(current)}<small>${short(current[0].day)} — ${short(today())} · ${agg ? 'Сумма за период' : metric === 'goals' ? 'Среднее за все дни' : 'Среднее по заполненным дням'}${metric === 'rm' ? ' · Эпли, 1–10 повторов' : ''}</small>`,
    'Activity',
    tabs(period, { 7: '7 дн.', 30: '30 дн.', 90: '90 дн.' }, (k) => {
      period = +k
      render()
    }),
  )}
 <div class="split">${box('По мышцам', l.map(([k, a]) => `<div class="between"><b>${esc(muscles[k] || k)}</b>${a.sets} подх. · ${num(a.kg)} кг</div>${bar((a.sets / l[0][1].sets) * 100)}`).join('') + row('Карта нагрузки', 'По основным мышцам', () => go('map'), 'ArrowUpRight'), 'BicepsFlexed')}
 ${box(
   'За ' + period + ' дней',
   [
     ['count', 'Тренировок'],
     ['volume', 'Объём, кг'],
     ['pr', 'Рекордов'],
     ['kcal', 'В среднем, ккал'],
     ['protein', 'В среднем белка, г'],
     ['sleep', 'В среднем сна, ч'],
   ]
     .map(([k, l], i) => {
       let v = current.map((x) => x[k]).filter(Number.isFinite)
       return btn(
         `<span class="grow">${l}</span><b>${v.length ? num(sum(v) / (i > 2 ? v.length : 1)) : '—'}</b>`,
         () => {
           metric = k
           render()
           window.scrollTo(0, 0)
         },
         '',
         'row',
       )
     })
     .join(''),
   'ChartColumn',
 )}</div></div>`
}
function graph(arr) {
  const pts = arr.map((r, i) => [i, r[metric], r.day]).filter((t) => Number.isFinite(t[1]))
  if (!pts.length)
    return `<div class="noChart">${ic('ChartSpline', 42)}${note('Нет записей за этот период.')}${btn('Добавить данные', quick, 'Plus')}</div>`
  let data = pts.map((p) => p[1]),
    min = Math.min(...data),
    max = Math.max(...data),
    span = max - min || 1
  let xy = pts.map(([i, v]) => [
      12 + (776 * i) / (arr.length - 1),
      196 - ((v - min) * 152) / span - (max === min ? 80 : 0),
    ]),
    path = xy.map(([x, y]) => x + ',' + y).join(' L')
  return `<div class="graph"><svg viewBox="0 0 800 238" preserveAspectRatio="none"><defs><linearGradient id="chartFill" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#bafa2a" stop-opacity=".28"/><stop offset="1" stop-color="#bbef26" stop-opacity="0"/></linearGradient></defs>${[30, 80, 130, 180, 230].map((y) => `<path d="M0 ${y} H800" stroke="var(--line)" stroke-dasharray="4 5"/>`).join('')}<path fill="url(#chartFill)" d="M${path} V235 H${xy[0][0]}Z"/><path class="spark" fill="none" stroke="var(--lime)" vector-effect="non-scaling-stroke" stroke-linecap="round" stroke-linejoin="round" stroke-width="3" pathLength="1" d="M${path}"/>${xy.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${arr.length > 40 ? 3 : 6}" fill="var(--lime)" data-tip="${short(pts[i][2])} · ${num(pts[i][1])}"/>`).join('')}</svg><output id="tip">${short(pts[pts.length - 1][2])} · ${num(pts[pts.length - 1][1])}</output></div>`
}
function hookLab() {
  if ($('[name=metric]'))
    $('[name=metric]').onchange = (e) => {
      metric = e.target.value
      render()
    }
  if ($('[name=pickLift]'))
    $('[name=pickLift]').onchange = (e) => {
      filterLift = e.target.value
      render()
    }
  let graph = $('.graph')
  if (graph)
    graph.onpointermove = (e) => {
      let dots = $$('.graph circle'),
        diff = (t) => Math.abs(t.getBoundingClientRect().x - e.clientX)
      let c = dots.reduce((a, b) => (diff(a) < diff(b) ? a : b))
      dots.forEach((v) => v.classList.toggle('point', v === c))
      $('#tip').textContent = c.dataset.tip
    }
  if ($('#wipe')) $('#wipe').oninput = (e) => $('.compare').style.setProperty('--pos', e.target.value + '%')
  for (let [i, el] of $$('[name=photoA],[name=photoB]').entries())
    el.onchange = () => {
      photoPair[i] = +el.value
      render()
    }
}
function downloadCSV() {
  const cols = Object.keys(metrics)
  let a = labData().slice(period),
    text = [
      'Дата;' + Object.values(metrics).join(';'),
      ...a.map((r) =>
        [
          r.day,
          ...cols.map((k) => (r[k] == null ? '' : String(Math.round(r[k] * 100) / 100).replace('.', ','))),
        ].join(';'),
      ),
    ].join('\r\n')
  fileSave('EVOLIFT-' + period + 'd.csv', '\ufeff' + text, 'text/csv')
}
function vault() {
  let { best, list } = records()
  const line = (t) =>
    `<div class="row"><span class="grow">${esc(t.name)}<small>${short(t.day)}</small></span><b>${setText(t, t.timed)}</b></div>`
  modal(
    'Личные рекорды',
    note('Лучший рабочий вес, при равном весе — больше повторов. Для упражнений на время — секунды.') +
      (best.length
        ? best.map(line).join('') +
          '<details><summary>Вся история · ' +
          list.length +
          '</summary>' +
          list.reverse().map(line).join('') +
          '</details>'
        : row('Начать тренировку', 'Отметь первый подход', () => go('workouts'))),
  )
}
function timeline() {
  let d = [
    ...new Set([
      ...activityDates(),
      ...Object.keys(S.well.weight),
      ...Object.keys(S.measure),
      ...Object.keys(S.steps),
      ...photoData.map((x) => x.day),
    ]),
  ]
    .sort()
    .reverse()
  return box(
    'Хронология',
    d
      .map(
        (k) =>
          `<div class="event"><h3>${cap(long(k))} · ${k.slice(0, 4)}</h3>${note(
            [
              S.well.weight[k] ? num(S.well.weight[k]) + ' кг' : '',
              S.steps[k] != null ? S.steps[k] + ' шагов' : '',
              S.well.sleep[k] ? dur(S.well.sleep[k].minutes) + ' сна' : '',
              S.water[k] ? S.water[k] + ' мл' : '',
              foodsOn(k).length ? num(totalFood(foodsOn(k)).kcal) + ' ккал' : '',
              S.calendar[k]?.key === 'rest' ? 'Отдых' : '',
              ...rewards()
                .filter((x) => x[1] === k)
                .map((x) => '✦ ' + x[0]),
            ]
              .filter(Boolean)
              .join(' · '),
          )}${photoData
            .filter((x) => x.day === k)
            .map((x) =>
              btn(`<img class="thumb" width="72" height="90" src="${x.src}" alt="Форма">`, () => {
                photoPair = [0, photoData.indexOf(x)]
                labTab = 'photo'
                render()
              }),
            )
            .join('')}${historyDay(k).length ? historyList(historyDay(k)) : ''}${btn(
            'К дневнику',
            () => {
              day = k
              go('home')
            },
            'ArrowRight',
            'ghost',
          )}</div>`,
      )
      .join('') || row('Начать историю', 'Добавь замер или фото', quick, 'Plus'),
    'History',
  )
}
function wrapped() {
  let now = new Date(),
    start = localDay(new Date(now.getFullYear(), storyPeriod === 365 ? 0 : now.getMonth(), 1)),
    ws = S.history.filter((x) => (x.day || localDay(new Date(x.date))) >= start),
    active = activityDates().filter((d) => d >= start),
    recordsN = records().list.filter((v) => v.day >= start).length
  return `<section class="panel wrapstory"><div class="between">${brand}${tabs(
    storyPeriod === 365 ? 365 : 7,
    { 7: 'Месяц', 365: 'Год' },
    (v) => {
      storyPeriod = +v
      render()
    },
  )}</div><div><h3>${short(start)} — ${short(today())}</h3><h1>${active.length}</h1><h2>Дней с отметками</h2></div>${flex(
    ...[
      [ws.length, 'Тренировок'],
      [num(sum(ws, (x) => x.volume)), 'Килограммов'],
      [recordsN, 'Рекордов'],
    ].map(([v, l]) => `<div><strong>${v}</strong><small>${l}</small></div>`),
  )}</section>`
}
async function resizeImage(file, limit = 1200) {
  if (!file?.size || file.size > 18000000 || !/^image\/(jpeg|png|webp)$/.test(file.type))
    throw Error('Выбери JPEG, PNG или WebP до 18 МБ')
  let img = await createImageBitmap(file),
    c = document.createElement('canvas'),
    s = Math.min(1, limit / Math.max(img.height, img.width))
  c.width = img.width * s
  c.height = img.height * s
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
  img.close()
  return c.toDataURL('image/jpeg', 0.84)
}
async function storePhotos(a) {
  await disk('put', accountKey() + '.photos', await crypt(a, session?.key))
  photoData = a
  photoPair = []
  dismiss()
  render()
}
const filePick = '<input type="file" name="pic" accept="image/jpeg,image/png,image/webp" required>'
function addPhoto() {
  modal(
    'Фото формы',
    form(
      note(
        'Только на этом устройстве. Фото не отправляются в облако, тренеру или другим пользователям. В гостевом режиме их видят другие пользователи этого браузера.',
      ) +
        dateField() +
        filePick,
      async (a) => {
        let src = await resizeImage(a.pic)
        await storePhotos([...photoData, { day: a.day, src }].sort((a, b) => a.day.localeCompare(b.day)))
        labTab = 'photo'
        go('progress')
      },
    ),
  )
}
function photoView() {
  let a = photoData,
    i = photoPair[0] ?? 0,
    j = photoPair[1] ?? a.length - 1,
    choices = Object.fromEntries(a.map((x, k) => [k, x.day + ' · ' + (k + 1)]))
  return box(
    'Сравнение формы',
    note('Приватный альбом на этом устройстве. Сохрани нужные снимки перед очисткой браузера.') +
      (a.length
        ? grid(sel('photoA', 'До', choices, i), sel('photoB', 'После', choices, j)) +
          `<div class="compare"><img src="${a[i].src}" alt="До"><img src="${a[j].src}" alt="После"></div><input id="wipe" aria-label="Граница сравнения" type="range" min="0" max="100" value="50">` +
          flex(
            ...a.map((x, k) =>
              btn(
                x.day,
                () =>
                  modal(
                    'Фото ' + x.day,
                    `<img class="savedPhoto" src="${x.src}" alt="Форма">` +
                      flex(
                        btn(
                          'Скачать',
                          () => {
                            let link = document.createElement('a')
                            link.href = x.src
                            link.download = x.day + '.jpg'
                            link.click()
                          },
                          'Download',
                        ),
                        btn(
                          'Удалить',
                          () =>
                            askConfirm('Удалить снимок?', x.day, () => storePhotos(a.filter((z) => z !== x))),
                          'Trash2',
                          'danger',
                        ),
                      ),
                  ),
                'Image',
              ),
            ),
          )
        : note('Для сравнения добавь два снимка.')) +
      primary('Добавить снимок', addPhoto, 'Camera'),
    'Images',
  )
}
