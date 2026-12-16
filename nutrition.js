const macros = ['kcal', 'protein', 'fat', 'carbs'],
  labels = ['Энергия, ккал', 'Белки, г', 'Жиры, г', 'Углеводы, г'],
  colors = ['var(--accent)', '#b9f43e', '#ad94ff', '#ffb55e'],
  meals = ['Завтрак', 'Обед', 'Ужин', 'Перекус']
const totalFood = (list) =>
    Object.fromEntries(macros.map((k) => [k, sum(list, (e) => (e.grams * e[k]) / 100)])),
  foodsOn = (d, list = S.food.entries) => list.filter((e) => e.day === d),
  fid = (p) => JSON.stringify([p.name, ...macros.map((k) => p[k])]),
  foodNames = [
    'Клетчатка, г',
    'Сахара, г',
    'Насыщенные жиры, г',
    'Натрий, мг',
    'Холестерин, мг',
    'Кальций, мг',
    'Железо, мг',
    'Калий, мг',
    'Витамин C, мг',
    'Вода, г',
    'Соль, г',
  ]
let foodTab = 'diary',
  sourceFood = [],
  foodSearch = [],
  recipe = null
function macroText(v) {
  return `${num(v.kcal)} ккал · Б ${num(v.protein)} · Ж ${num(v.fat)} · У ${num(v.carbs)}`
}
function macroChart(d = day, entries = S.food.entries) {
  const t = totalFood(foodsOn(d, entries)),
    g = S.food.goals
  return `<div class="big"><strong data-count="${t.kcal}">${num(t.kcal)}</strong> <span>${g.kcal ? '/ ' + num(g.kcal) : ''} ккал</span></div>${macros
    .slice(1)
    .map(
      (k, i) =>
        `<div class="macro"><div class="between"><b><em style="background:${colors[i + 1]}"></em>${labels[i + 1].split(',')[0]}</b><span>${num(t[k])}${g[k] ? ' / ' + num(g[k]) : ''} г</span></div>${bar(g[k] ? (100 * t[k]) / g[k] : 0, colors[i + 1])}</div>`,
    )
    .join('')}`
}
function editGoals() {
  modal(
    'Дневные цели',
    form(
      note('Задай свои ориентиры. Пустое поле отключает цель.') +
        grid(
          ...macros.map((k, i) => nf(k, labels[i], S.food.goals[k], 1, 20000, 'any', false)),
          nf('water', 'Вода, мл', P().water, 100, 10000),
          nf('sleep', 'Сон, ч', P().sleep, 1, 24, 0.25),
          nf('steps', 'Шаги', P().steps, 1, 100000, 1, false),
          nf('weight', 'Целевой вес, кг', P().weight, 1, 500, 0.1, false),
        ),
      (a) => {
        S.food.goals = Object.fromEntries(macros.filter((k) => a[k]).map((k) => [k, +a[k]]))
        for (let k of ['water', 'sleep', 'steps', 'weight']) P()[k] = +a[k] || null
        save()
      },
    ),
  )
}
function nutrition() {
  let menu = foodTab === 'menu',
    entries = menu ? S.menu : S.food.entries
  let foodlist = meals
    .map((m) => {
      let items = foodsOn(day, entries).filter((x) => x.meal === m)
      return `<div class="meal">${head(
        m,
        '',
        flex(
          items.length ? ib('Copy', 'Копировать', () => copyMeal(items, menu)) : '',
          ib('Plus', 'Добавить · ' + m, () => findFood(m, menu), 'soft'),
        ),
      )}${items.map((x) => row(x.name, `${num(x.grams)} г · ${num((x.kcal * x.grams) / 100)} ккал`, () => portion(x, { m, menu, editing: x.id }), 'Pencil')).join('')}</div>`
    })
    .join('')
  let days = dates(7, shift(day, 6))
  return (
    `<div class="toolbar">${tabs(
      foodTab,
      { diary: 'Дневник', menu: 'Меню', recipes: 'Рецепты', supp: 'Добавки' },
      (k) => {
        foodTab = k
        render()
      },
    )}${flex(
      btn('Цели', editGoals, 'Target'),
      primary('Добавить еду', () => findFood('Завтрак', menu)),
    )}</div>` +
    (foodTab === 'supp'
      ? supplements()
      : foodTab === 'recipes'
        ? box(
            'Мои блюда',
            S.products.mine
              .filter((x) => x.ingredients)
              .map((x) => row(x.name, macroText(x) + ' · 100 г', () => recipeForm(copy(x))))
              .join('') + btn('Создать рецепт', () => recipeForm(), 'Plus'),
            'BookOpen',
          )
        : `<div class="split">${box(
            menu ? 'План питания' : 'Приёмы пищи',
            dayControl(menu) +
              foodlist +
              (menu
                ? btn(
                    'Записать съеденное',
                    () => {
                      let items = foodsOn(day, S.menu)
                      if (day > today() || !items.length)
                        return toast('Выбери заполненный день до сегодняшнего включительно')
                      askConfirm('Добавить в дневник?', macroText(totalFood(items)), () => {
                        S.food.entries.push(...items.map((e) => ({ ...e, id: uid() })))
                        foodTab = 'diary'
                        save()
                      })
                    },
                    'Check',
                  )
                : ''),
            'Utensils',
          )}<div class="stack">${box(menu ? 'По плану' : 'Энергия и КБЖУ', macroChart(day, entries) + btn('Изменить цели', editGoals, 'Target', 'ghost'), 'Flame')}${
            menu
              ? box(
                  'Меню на 7 дней',
                  days
                    .map((d) =>
                      row(cap(long(d)), num(totalFood(foodsOn(d, S.menu)).kcal) + ' ккал', () => {
                        day = d
                        render()
                      }),
                    )
                    .join('') + primary('Список покупок', () => groceries(days), 'ShoppingBasket'),
                  'CalendarDays',
                )
              : waterCard()
          }</div></div>`)
  )
}
function copyMeal(items, menu) {
  modal(
    'Скопировать приём',
    form(
      dateField(day, true) +
        sel('meal', 'Приём пищи', meals, items[0].meal) +
        check('menu', 'В план питания', menu),
      (a) => {
        if (!a.menu && a.day > today()) return toast('Для будущей даты выбери план')
        ;(a.menu ? S.menu : S.food.entries).push(
          ...items.map((e) => ({ ...e, id: uid(), day: a.day, meal: a.meal })),
        )
        day = a.day
        foodTab = a.menu ? 'menu' : 'diary'
        save()
      },
    ),
  )
}
function groceries(days) {
  const totals = new Map()
  function add(x, g) {
    if (x.ingredients?.length) {
      for (let z of x.ingredients) add(z, (g * z.grams) / x.yield)
      return
    }
    totals.set(x.name, (totals.get(x.name) || 0) + g)
  }
  S.menu.filter((x) => days.includes(x.day)).forEach((x) => add(x, x.grams))
  modal(
    'Список покупок',
    note(short(days[0]) + ' — ' + short(days[6])) +
      (totals.size
        ? [...totals]
            .map(([n, g], i) => check('product' + i, n + ' · ' + num(g) + ' г', S.bought[days[0] + n + g]))
            .join('') +
          btn(
            'Скачать список',
            () =>
              fileSave(
                'EVOLIFT-list.txt',
                [...totals].map(([n, g]) => n + ' · ' + num(g) + ' г').join('\n'),
                'text/plain',
              ),
            'Download',
          )
        : note('Добавь продукты в меню на эту неделю.')),
  )
  $$('dialog input').forEach(
    (el, i) =>
      (el.onchange = () => {
        let [n, g] = [...totals][i]
        S.bought[days[0] + n + g] = el.checked
        save(false)
      }),
  )
}
const categories = [
  'Мясо и птица',
  'Рыба и морепродукты',
  'Молочные и яйца',
  'Крупы и макароны',
  'Овощи и фрукты',
  'Сладости',
  'Напитки',
  'Фастфуд',
  'Спортивное питание',
  'Готовые блюда',
  'Бобовые и орехи',
  'Хлеб и выпечка',
  'Прочее',
]
function initFood() {
  if (sourceFood.length) return
  let dict =
    'банан banana|яблок apple|груш pear|сыр cheese|творог cottage|яйц egg|рис rice|куриц chicken|курин chicken|грудк breast|бедр thigh|греч buckwheat|овся oat|молок milk|клубник strawberr|томат tomato|помидор tomato|лосос salmon|говядин beef|свинин pork|тунец tuna|индейк turkey|карто potato|йогурт yogurt|апельсин orange|апельсин orange|орех nuts|огур cucumber|сахар sugar|морков carrot|капуст cabbage|миндал almond|макарон macaroni|паст pasta|хлеб bread|масло oil|масло butter|кофе coffee|авокадо avocado|шоколад chocolate|протеин protein|пицц pizza|бургер burger|мёд honey|арбуз watermelon|сок juice|сливк cream|бекон bacon|ветчин ham|рыба fish|брокколи broccoli|отварн boiled|варен boiled|жарен fried|сырой raw|сырая raw|суп soup|перец pepper|салат salad|фасоль beans|чечевиц lentil|кукуруз corn|пшен wheat|лимон lemon|виноград grape|кревет shrimp|шпинат spinach'
      .split('|')
      .map((s) => s.split(' '))
  sourceFood = FDC.map(([id, name, cat, kcal, protein, fat, carbs, ...extras]) => ({
    name,
    cat,
    kcal,
    protein,
    fat,
    carbs,
    extras,
    source: 'USDA FoodData Central · ' + id,
    fdc: id,
  }))
  foodSearch = sourceFood.map((p) => {
    let n = tidy(p.name)
    return (
      n +
      ' ' +
      dict
        .filter(([, v]) => n.includes(v))
        .map(([k]) => k)
        .join(' ')
    )
  })
}
function fuzzy(q, s) {
  if (q.length < 4 || q.length > 24) return false
  return s.split(/[\s,.-]+/).some((w) => {
    if (Math.abs(w.length - q.length) > 1) return false
    let i = 0,
      j = 0,
      n = 0
    while (i < q.length && j < w.length) {
      if (q[i] === w[j]) {
        i++
        j++
        continue
      }
      if (++n > 1) return false
      if (q[i] === w[j + 1] && w[j] === q[i + 1]) {
        i += 2
        j += 2
      } else if (w.length > q.length) j++
      else if (q.length > w.length) i++
      else {
        i++
        j++
      }
    }
    return n + q.length - i + w.length - j <= 1
  })
}
function findFood(m = 'Завтрак', menu = false, ingredient = false) {
  let ctx = { m, menu, ingredient },
    db = S.products,
    remote = [],
    limit = 30,
    token = 0,
    stream,
    stopped = false
  if (day > today() && !menu) day = today()
  modal(
    ingredient ? 'Ингредиент' : 'Добавить еду',
    `<input type="search" id="fq" placeholder="Продукт, бренд или штрихкод" aria-label="Найти продукт">
 ${flex(
   btn('Свой продукт', () => portion({ source: 'Личная база' }, ctx), 'Plus'),
   btn('Сканер', scan, 'ScanBarcode'),
   btn('Онлайн', online, 'Search'),
   ingredient
     ? btn('К рецепту', () => recipeForm(recipe), 'ArrowLeft')
     : btn('Фото еды', () => photoMeal(ctx), 'Camera'),
 )}
 <video hidden id="scan" playsinline muted></video>${grid(sel('source', 'База', { all: 'Все', fav: 'Избранное', recent: 'Недавние', mine: 'Мои', fdc: 'USDA', off: 'Open Food Facts' }), sel('cat', 'Категория', ['Все', ...categories]), sel('macro', 'Фильтр', ['Любой', 'Белки ≥ 15 г', 'До 100 ккал', 'Жиры ≤ 3 г', 'Углеводы ≤ 5 г']), sel('sort', 'Порядок', ['По совпадению', 'По калориям', 'По белку', 'По названию']), sel('prep', 'Приготовление', { '': 'Любое', 'dry|сух': 'Сухое', 'raw|сырой|сырая|сырое|сырые|свеж': 'Сырое', 'boiled|варен|отвар': 'Варёное', 'fried|жарен': 'Жареное', 'baked|запеч': 'Запечённое', 'frozen|заморож': 'Замороженное' }))}<small id="response"></small><div id="found">${loading()}</div>`,
    true,
  )
  let field = $('#fq'),
    res = $('#response'),
    found = $('#found'),
    video = $('#scan')
  function stop() {
    stream?.getTracks().forEach((t) => t.stop())
    video.hidden = true
  }
  disposePanel = () => {
    stopped = true
    token++
    stop()
  }
  async function scan() {
    if (!window.BarcodeDetector || !navigator.mediaDevices)
      return (res.textContent = 'Сканер недоступен. Введи цифры и нажми «Онлайн».')
    try {
      stop()
      let det = new BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a'] })
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } } })
      if (stopped) return stop()
      video.hidden = false
      video.srcObject = stream
      await video.play()
      while (!stopped && !video.hidden && !document.hidden) {
        let [r] = await det.detect(video)
        if (r) {
          field.value = r.rawValue
          stop()
          return online()
        }
        await new Promise((r) => setTimeout(r, 300))
      }
      stop()
    } catch {
      stop()
      res.textContent = 'Нет доступа к камере. Введи штрихкод вручную.'
    }
  }
  async function online() {
    let q = field.value.trim(),
      code = /^\d{8,14}$/.test(q),
      id = ++token
    if (q.length < 2) return (res.textContent = 'Введи название или 8–14 цифр')
    res.textContent = 'Запрос в Open Food Facts…'
    try {
      let fields =
        'product_name,product_name_ru,brands,nutriments,code,image_front_small_url,serving_size,categories_tags'
      let r = await fetch(
        'https://world.openfoodfacts.org/' +
          (code
            ? 'api/v2/product/' + q + '.json?fields='
            : 'cgi/search.pl?search_simple=1&action=process&json=1&page_size=30&search_terms=' +
              encodeURIComponent(q) +
              '&fields=') +
          fields,
        { signal: AbortSignal.timeout(14000) },
      )
      let d = await r.json()
      if (id !== token) return
      remote = (code ? [d.product] : d.products || []).filter(Boolean).map(offFood).filter(Boolean)
      res.textContent = remote.length
        ? 'Open Food Facts · ODbL · сверь с упаковкой'
        : 'Нет совпадений с полным КБЖУ'
      if (remote.length) {
        if (code) return portion(remote[0], ctx)
        $('[name=source]').value = 'off'
        draw()
      }
    } catch {
      if (id === token) res.textContent = 'Внешняя база недоступна. Локальный поиск работает.'
    }
  }
  function draw() {
    if (stopped) return
    let get = (k) => sheet.querySelector('[name=' + k + ']').value,
      f = get('source'),
      c = get('cat'),
      mac = get('macro'),
      sort = get('sort'),
      q = tidy(field.value),
      words = q.split(/\s+/),
      prep = get('prep') ? new RegExp(get('prep'), 'i') : null
    let a = f === 'all' ? [...db.mine, ...BASIC, ...sourceFood] : { off: remote, fdc: sourceFood }[f] || db[f]
    let extra = a.length - sourceFood.length
    let matches = [],
      near = []
    for (let i = 0; i < a.length; i++) {
      let p = a[i],
        n =
          ['all', 'fdc'].includes(f) && i >= extra
            ? foodSearch[i - extra]
            : tidy(p.name + ' ' + (p.brand || ''))
      if (prep && !prep.test(n)) continue
      if (
        (c !== 'Все' && (p.cat || classify(p.name)) !== c) ||
        (mac !== 'Любой' &&
          !{
            'Белки ≥ 15 г': p.protein >= 15,
            'До 100 ккал': p.kcal <= 100,
            'Жиры ≤ 3 г': p.fat <= 3,
            'Углеводы ≤ 5 г': p.carbs <= 5,
          }[mac])
      )
        continue
      if (
        !q ||
        f === 'off' ||
        words.every((w) => n.includes(w) || (w.length > 4 && /[а-я]/.test(w) && n.includes(w.slice(0, -1))))
      )
        matches.push(p)
      else if (!matches.length && near.length < 40 && fuzzy(q, n)) near.push(p)
    }
    let list = matches.length ? matches : near
    if (sort !== 'По совпадению')
      list.sort((a, b) =>
        sort === 'По калориям'
          ? a.kcal - b.kcal
          : sort === 'По белку'
            ? b.protein - a.protein
            : a.name.localeCompare(b.name, 'ru'),
      )
    found.innerHTML =
      `<small>${matches.length ? 'Найдено · ' + list.length : near.length ? 'Похожие продукты' : 'Ничего не найдено. Попробуй онлайн-поиск.'}</small>` +
      list
        .slice(0, limit)
        .map(
          (p) =>
            `<div class="between">${row(p.name, macroText(p) + ' · 100 г', () => portion(p, ctx))}${ib(
              'Star',
              'В избранное',
              () => {
                let saved = db.fav.some((z) => fid(z) === fid(p))
                db.fav = saved ? db.fav.filter((z) => fid(z) !== fid(p)) : [p, ...db.fav]
                save(false)
                draw()
              },
              db.fav.some((z) => fid(z) === fid(p)) ? 'lime ghost' : 'ghost',
            )}</div>`,
        )
        .join('') +
      (list.length > limit
        ? btn('Показать ещё', () => {
            limit += 30
            draw()
          })
        : '')
    gc()
  }
  field.oninput = () => {
    token++
    limit = 30
    res.textContent = ''
    if ($('[name=source]').value === 'off') $('[name=source]').value = 'all'
    draw()
  }
  field.onkeydown = (e) => {
    if (e.key === 'Enter' && /^\d{8,14}$/.test(field.value)) online()
  }
  $$('dialog select').forEach((x) => (x.onchange = draw))
  draw()
  pack('fdc')
    .then(() => {
      initFood()
      draw()
    })
    .catch((e) => {
      res.textContent = e.message
    })
}
function classify(n) {
  let i = [
    /кури|индей|говя|свин|мяс/,
    /лосос|рыб|тунец|семг|треск/,
    /яйц|молок|творог|йогурт|сыр |кефир/,
    /рис|макарон|греч|овся|круп|булгур/,
    /морко|капуст|ябло|банан|огур|карто|апельс|ягод|тома|авокад|киви|груш|клубник/,
    /шоколад/,
    /кофе|чай|сок/,
    /бургер/,
    /протеин|protein|спортив/,
    /суп|плов|салат/,
    /орех|нут|чечев|семена|миндал|арахис/,
    /хлеб/,
  ].findIndex((x) => x.test(tidy(n)))
  return categories[i] || 'Прочее'
}
function offFood(p) {
  let n = p.nutriments || {},
    name = p.product_name_ru || p.product_name,
    vals = ['energy-kcal', 'proteins', 'fat', 'carbohydrates'].map((k) => n[k + '_100g'])
  if (
    !name ||
    vals.some((v, i) => v == null || v === '' || !Number.isFinite(+v) || +v < 0 || +v > (i ? 100 : 1000))
  )
    return null
  return {
    name: name + ' ' + (p.brands || ''),
    brand: p.brands,
    photo: p.image_front_small_url,
    portion: p.serving_size,
    source: 'Open Food Facts · ODbL · ' + p.code,
    ...Object.fromEntries(macros.map((k, i) => [k, +vals[i]])),
    extras: [
      'fiber',
      'sugars',
      'saturated-fat',
      'sodium',
      'cholesterol',
      'calcium',
      'iron',
      'potassium',
      'vitamin-c',
      null,
      'salt',
    ].map((k, i) => (n[k + '_100g'] == null ? null : +n[k + '_100g'] * (i >= 3 && i <= 8 ? 1000 : 1))),
  }
}

function portion(p, ctx) {
  let { ingredient, m, menu, editing } = ctx
  let extra =
    p.extras
      ?.map((v, i) => (v == null ? '' : foodNames[i] + ' · ' + num(v, 2)))
      .filter(Boolean)
      .join(' / ') || ''
  modal(
    ingredient ? 'Порция ингредиента' : editing ? 'Изменить запись' : 'Порция',
    note(esc(p.source || 'Из дневника') + (p.portion ? ' · ' + esc(p.portion) : '')) +
      (/^https:\/\/images\.openfoodfacts\.org\//.test(p.photo)
        ? `<img class="product" src="${esc(p.photo)}" alt="Упаковка" referrerpolicy="no-referrer">`
        : '') +
      (extra ? `<details><summary>Состав на 100 г</summary>${note(extra)}</details>` : '') +
      form(
        textField('name', 'Продукт', p.name, 'text', 'required maxlength="320"') +
          grid(
            nf('grams', 'Порция, г', p.grams || 100, 0.1, 10000),
            ingredient ? '' : sel('meal', 'Приём пищи', meals, m),
          ) +
          '<b>На 100 г</b>' +
          grid(...macros.map((k, i) => nf(k, labels[i], p[k], 0, i ? 100 : 1000))) +
          '<b id="portionTotal" class="lime"></b>' +
          (ingredient
            ? ''
            : grid(
                dateField(day, true),
                sel('mode', 'Добавить в', ['Дневник', 'План'], menu ? 'План' : 'Дневник'),
              )) +
          check('keep', 'Сохранить в «Мои»', !p.name),
        (a) => {
          let plan = a.mode === 'План'
          if (!ingredient && !plan && a.day > today()) return toast('Выбери «План» для будущей даты')
          let item = {
            ...p,
            name: a.name,
            grams: +a.grams,
            ...Object.fromEntries(macros.map((k) => [k, +a[k]])),
          }
          if (item.protein + item.fat + item.carbs > 102) return toast('Проверь сумму БЖУ на 100 г')
          if (p.name && fid(p) !== fid(item)) {
            item.source = 'Свои значения'
            delete item.fdc
            delete item.extras
          }
          if (a.keep) S.products.mine = [item, ...S.products.mine.filter((z) => fid(z) !== fid(item))]
          if (ingredient) {
            recipe.ingredients.push(item)
            save(false)
            return recipeForm(recipe)
          }
          if (editing) {
            let arr = menu ? S.menu : S.food.entries
            let pos = arr.findIndex((x) => x.id === editing)
            if (pos === -1) throw Error('Запись уже изменена')
            arr.splice(pos, 1)
          }
          ;(plan ? S.menu : S.food.entries).push({ ...item, id: editing || uid(), day: a.day, meal: a.meal })
          S.products.recent = [item, ...S.products.recent.filter((x) => fid(x) !== fid(item))].slice(0, 60)
          day = a.day
          foodTab = plan ? 'menu' : 'diary'
          save()
          if (screenId !== 'nutrition' && (plan || day > today())) go('nutrition', false)
          toast('Сохранено · ' + num((item.kcal * item.grams) / 100) + ' ккал')
        },
        ingredient ? 'Добавить ингредиент' : editing ? 'Сохранить' : 'Добавить',
      ) +
      flex(
        btn('В каталог', () => findFood(m, menu, ingredient), 'ArrowLeft'),
        editing
          ? btn(
              'Удалить',
              () =>
                askConfirm('Удалить запись?', esc(p.name), () => {
                  if (menu) S.menu = S.menu.filter((x) => x.id !== editing)
                  else S.food.entries = S.food.entries.filter((x) => x.id !== editing)
                  save()
                }),
              'Trash2',
              'danger ghost',
            )
          : '',
      ),
  )
  let f = sheet.querySelector('form')
  f.oninput = () => {
    let a = Object.fromEntries(new FormData(f))
    $('#portionTotal').textContent = macros.every((k) => a[k] !== '' && a.grams)
      ? macroText(totalFood([a]))
      : 'Укажи порцию и КБЖУ'
  }
  f.oninput()
}
function recipeForm(p = { name: '', ingredients: [] }) {
  recipe = p
  let t = totalFood(p.ingredients),
    grams = sum(p.ingredients, (x) => x.grams)
  function keep() {
    p.name = $('dialog [name=name]').value
    p.yield = +$('dialog [name=yield]').value
  }
  modal(
    'Рецепт',
    form(
      textField('name', 'Название блюда', p.name) +
        p.ingredients
          .map((z, i) =>
            row(
              z.name,
              num(z.grams) + ' г',
              () => {
                keep()
                p.ingredients.splice(i, 1)
                recipeForm(p)
              },
              'Trash2',
            ),
          )
          .join('') +
        btn(
          'Ингредиент',
          () => {
            keep()
            findFood('Завтрак', false, true)
          },
          'Plus',
        ) +
        nf('yield', 'Вес готового блюда, г', p.yield || grams || '', 1, 50000) +
        note('Всего · ' + macroText(t)) +
        '<b id="yieldTotal" class="lime"></b>',
      (a) => {
        keep()
        if (!grams) return toast('Добавь ингредиенты')
        let r = {
          ...p,
          recipeId: p.recipeId || uid(),
          source: 'Сохранённое блюдо',
          cat: 'Готовые блюда',
          grams: p.yield,
          ...Object.fromEntries(macros.map((k) => [k, (t[k] * 100) / p.yield])),
        }
        if (r.kcal > 1000 || r.protein + r.fat + r.carbs > 102) return toast('Проверь выход блюда')
        S.products.mine = [r, ...S.products.mine.filter((z) => z.recipeId !== r.recipeId)]
        save()
        portion(r, { m: 'Обед' })
      },
      'Сохранить блюдо',
    ),
  )
  let el = $('dialog [name=yield]')
  el.oninput = () =>
    ($('#yieldTotal').textContent = +el.value
      ? '100 г · ' + macroText(Object.fromEntries(macros.map((k) => [k, (t[k] * 100) / el.value])))
      : '')
  el.oninput()
}
function supplements() {
  return box(
    'Спортивное питание',
    note('Добавки не заменяют обычное питание и сон.') +
      '<details><summary>Справочник</summary><p>Протеин — источник белка, его можно учитывать в белковом балансе. Для креатина и витаминных комплексов записывай точное название с этикетки. В дневнике кофеина можно отмечать время употребления относительно сна. Индивидуальные рекомендации по применению обсуди с врачом.</p></details>' +
      form(
        dateField() +
          textField('name', 'Название') +
          textField('note', 'Заметка', '', 'text', 'maxlength="300"'),
        (a) => {
          S.supp.push({ ...a, id: uid() })
          save()
        },
      ) +
      S.supp
        .slice()
        .reverse()
        .map((x) =>
          row(
            x.name,
            short(x.day) + ' · ' + x.note,
            () =>
              askConfirm('Удалить запись?', esc(x.name), () => {
                S.supp = S.supp.filter((z) => z.id !== x.id)
                save()
              }),
            'Trash2',
          ),
        )
        .join(''),
    'NotebookPen',
  )
}
