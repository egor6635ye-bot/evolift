const legacyKeys = {
  plans: 'evolift_custom_workouts',
  calendar: 'evolift_calendar',
  food: 'evolift_food_v1',
  products: 'evolift_product_db',
  well: 'evolift_wellness_v1',
  history: 'evolift_workout_history',
  supp: 'evolift_supplements_v1',
  intro: 'evolift_intro_v1',
}
const legacySnapshot = () =>
  Object.fromEntries(
    [...Object.values(legacyKeys), 'evolift_water']
      .map((k) => [k, localStorage.getItem(k)])
      .filter((x) => x[1] !== null),
  )
const blank = () => ({
  schema: 2,
  plans: [],
  history: [],
  calendar: {},
  products: { mine: [], recent: [], fav: [] },
  food: { entries: [], goals: {} },
  well: {
    profile: {
      name: '',
      water: 2500,
      sleep: 8,
      target: 'Не выбрана',
      experience: 'Не указан',
      gear: 'body only',
    },
    sleep: {},
    weight: {},
  },
  supp: [],
  intro: 1,
  water: {},
  measure: {},
  menu: [],
  bought: {},
  widgets: [],
  hidden: [],
  photos: [],
  messageLog: [],
  awards: {},
  quests: [],
  steps: {},
  active: null,
  lightMotion: false,
  theme: 'dark',
})
let S = blank(),
  session = null,
  revision = 0,
  dirty = false,
  auto = false,
  cloudMessage = '',
  syncLock = false,
  saveChain = Promise.resolve(),
  timerSync,
  photoData = [],
  writeNo = 0,
  guestKey = 'ev2.guest',
  conflict = false
const P = () => S.well.profile,
  accountKey = () => (session ? 'ev2.' + session.uid : guestKey),
  fileMode = location.protocol === 'file:',
  apiURL =
    location.hostname === 'egor6635ye-bot.github.io'
      ? 'https://evolift-bot-egor22.msk1.amvera.tech/v1/'
      : '/v1/'
function verifyState(s) {
  if (
    s?.schema !== 2 ||
    !s.well?.profile ||
    !s.well.sleep ||
    !s.well.weight ||
    !s.food?.goals ||
    !s.calendar ||
    ![
      s.plans,
      s.history,
      s.food.entries,
      s.products?.mine,
      s.products?.recent,
      s.products?.fav,
      s.supp,
      s.menu,
      s.widgets,
      s.hidden,
      s.quests,
      s.messageLog,
    ].every(Array.isArray)
  )
    throw Error('Формат резервной копии не поддерживается')
  if (
    s.history.some(
      (x) =>
        !Array.isArray(x?.results) ||
        isNaN(Date.parse(x.date)) ||
        x.results.some(
          (y) =>
            !Array.isArray(y.sets) ||
            y.sets.some((t) => !Number.isFinite(t.reps) || !Number.isFinite(t.weight)),
        ),
    ) ||
    s.plans.some((x) => !Array.isArray(x.exercises)) ||
    [...s.food.entries, ...s.menu].some(
      (x) => !['grams', 'kcal', 'fat', 'carbs', 'protein'].every((k) => Number.isFinite(x[k]) && x[k] >= 0),
    )
  )
    throw Error('В дневнике есть повреждённые записи')
  const validDay = (k) => /^\d{4}-\d{2}-\d{2}$/.test(k) && localDay(dt(k)) === k
  const number = (v, limit = 1e7) => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= limit
  const okPlan = (p) =>
    typeof p?.title === 'string' &&
    Array.isArray(p.exercises) &&
    p.exercises.length > 0 &&
    p.exercises.length <= 30 &&
    p.exercises.every((e) => typeof e?.name === 'string' && (!e.setCount || number(e.setCount, 20)))
  if (
    [...s.products.mine, ...s.products.recent, ...s.products.fav].some(
      (p) =>
        !p || typeof p.name !== 'string' || !['kcal', 'fat', 'carbs', 'protein'].every((k) => number(p[k])),
    ) ||
    !s.bought ||
    typeof s.bought !== 'object'
  )
    throw Error('Повреждён справочник продуктов')
  if (
    ![s.calendar, s.steps, s.well.weight, s.well.sleep, s.water, s.measure].every(
      (map) => map && typeof map === 'object' && Object.keys(map).every(validDay),
    ) ||
    s.quests.some(
      (q) => !validDay(q.end) || !number(q.goal, 7) || !['active', 'sleep', 'food'].includes(q.metric),
    ) ||
    !s.plans.every(okPlan) ||
    !Object.values(s.calendar).every((p) => p?.key === 'rest' || okPlan(p)) ||
    !Object.values(s.well.sleep).every((x) => number(x.minutes, 1440)) ||
    ![s.steps, s.water, s.well.weight].every((m) => Object.values(m).every((x) => number(x))) ||
    !Object.values(s.measure).every(
      (x) => x && Object.keys(x).every((k) => ['waist', 'hips', 'chest', 'arm'].includes(k) && number(x[k])),
    ) ||
    s.history.some(
      (w) =>
        !number(w.sets) ||
        !number(w.volume, 1e12) ||
        (w.day && !validDay(w.day)) ||
        (w.duration != null && !number(w.duration, 1e10)),
    ) ||
    [...s.food.entries, ...s.menu].some((x) => !validDay(x.day) || typeof x.name !== 'string') ||
    typeof s.well.profile.name !== 'string' ||
    s.supp.some((x) => !validDay(x.day)) ||
    (s.active &&
      (!okPlan(s.active) ||
        !Number.isInteger(s.active.index) ||
        !s.active.exercises[s.active.index] ||
        !number(s.active.start, 1e14) ||
        !s.active.exercises.every(
          (e) => Array.isArray(e.sets) && e.sets.length && e.sets.every((t) => typeof t?.done === 'boolean'),
        )))
  )
    throw Error('В копии обнаружены некорректные данные')
  return s
}
function unpack(data) {
  if (
    !data ||
    typeof data !== 'object' ||
    !['evolift_v2', 'evolift_water', ...Object.values(legacyKeys)].some((k) => typeof data[k] === 'string')
  )
    throw Error('Это не копия EVOLIFT')
  const s = blank()
  if (data.evolift_v2) {
    const extra = JSON.parse(data.evolift_v2)
    if (extra?.schema !== 2) throw Error('Неизвестная версия дневника')
    for (const k of Object.keys(s))
      if (owns(extra, k) && !owns(legacyKeys, k)) s[k] = extra[k]
  }
  for (let [k, id] of Object.entries(legacyKeys)) if (data[id] != null) s[k] = JSON.parse(data[id])
  if (data.evolift_water) {
    let w = JSON.parse(data.evolift_water)
    let d = w.date.split('.').reverse().join('-')
    if (/^\d{4}-\d\d-\d\d$/.test(d) && Number.isFinite(w.amount)) s.water[d] = w.amount
  }
  s.well.profile = { ...blank().well.profile, ...s.well.profile }
  s.photos = []
  return verifyState(s)
}
function snapshot(s = S) {
  const extra = { ...s },
    out = {}
  for (const [k, id] of Object.entries(legacyKeys)) {
    out[id] = JSON.stringify(s[k])
    delete extra[k]
  }
  delete extra.photos
  delete extra.messageLog
  out.evolift_v2 = JSON.stringify(extra)
  out.evolift_water = JSON.stringify({
    date: today().split('-').reverse().join('.'),
    amount: s.water[today()] || 0,
  })
  return out
}
function backup() {
  fileSave('EVOLIFT-' + today() + '.json', JSON.stringify(snapshot(), null, 2))
}
async function api(path, body, method = body ? 'POST' : 'GET', auth = session?.auth, timeout = 12000) {
  if (!navigator.onLine) throw Error('Нет сети. Повтори при подключении')
  if (fileMode) throw Error('Облако доступно в серверной версии EVOLIFT')
  let r
  try {
    r = await fetch(apiURL + path, {
      cache: 'no-store',
      method,
      signal: deadline(path === 'coach' ? 46000 : timeout),
      headers: {
        ...(auth ? { Authorization: auth } : {}),
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw Error('Нет связи с сервером. Проверь интернет')
  }
  let v = await r.json().catch(() => null)
  if (r.ok && r.status !== 204 && (!v || typeof v !== 'object')) throw Error('Сервер не вернул данные')
  if (!r.ok || r.status === 204) {
    let er = Error(
      typeof v?.detail === 'string' && /[а-яё]/i.test(v.detail)
        ? v.detail
        : {
            401: 'Требуется повторный вход',
            403: 'Доступ закрыт',
            409: 'Копии отличаются. Выбери версию в профиле',
            413: 'Слишком большой объём данных',
            422: 'Проверь поля формы',
            429: 'Повтори чуть позже',
          }[r.status] || 'Сервер EVOLIFT 2.0 недоступен',
    )
    er.status = r.status
    throw er
  }
  return v
}
async function crypt(value, key, decode = false) {
  if (!key) return value
  const k = await crypto.subtle.importKey(
    'raw',
    Uint8Array.from(atob(key), (c) => c.charCodeAt(0)),
    'AES-GCM',
    false,
    ['encrypt', 'decrypt'],
  )
  if (decode)
    return JSON.parse(
      new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: value.iv }, k, value.data)),
    )
  const iv = crypto.getRandomValues(new Uint8Array(12))
  return {
    iv,
    data: await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      k,
      new TextEncoder().encode(JSON.stringify(value)),
    ),
  }
}
async function openVault() {
  const key = accountKey()
  let v = session ? await disk('get', key) : JSON.parse(localStorage.getItem(key) || 'null')
  if (session && v) v = await crypt(v, session.key, true)
  S = v ? verifyState(v.s) : blank()
  revision = v?.revision || 0
  dirty = !!v?.dirty
  auto = !!v?.auto
  conflict = !!v?.conflict
  const a = await disk('get', key + '.photos').catch(() => null)
  photoData = a ? await crypt(a, session?.key, true) : []
  if (session && !P().name) P().name = session.login
}
function storeLocal() {
  if (blocked) throw Error('Хранилище недоступно. Экспортируй дневник')
  const v = { s: S, revision, dirty, auto, conflict },
    key = accountKey()
  if (!session) {
    localStorage.setItem(key, JSON.stringify(v))
    return Promise.resolve()
  }
  const clone = typeof structuredClone === 'function' ? structuredClone(v) : copy(v),
    secret = session.key
  saveChain = saveChain.catch(() => {}).then(async () => disk('put', key, await crypt(clone, secret)))
  return saveChain
}
let knownLevel = 0
function save(redraw = true) {
  let prior = knownLevel
  if (redraw) knownLevel = level()
  dirty = true
  writeNo++
  try {
    storeLocal().catch(() => {
      cloudMessage = 'Ошибка записи. Скачай резервную копию'
      toast(cloudMessage)
    })
  } catch {
    toast('Сохранить не удалось. Экспортируй данные.')
    return false
  }
  if (redraw) {
    dismiss()
    render()
    if (prior && knownLevel > prior) requestAnimationFrame(() => levelUp(knownLevel))
  }
  if (session && auto) {
    clearTimeout(timerSync)
    timerSync = setTimeout(() => synchronize(), 1200)
  }
  return true
}
function connection(msg) {
  cloudMessage = msg
  let el = $('#cloudMessage')
  if (el) el.textContent = msg
}
async function synchronize(mode = 'auto') {
  if (!navigator.onLine) {
    connection('Офлайн · изменения останутся на устройстве')
    return
  }
  if (!session || syncLock || (mode === 'auto' && (!auto || conflict))) return
  syncLock = true
  const owner = session,
    n = writeNo
  connection('Синхронизация…')
  try {
    await saveChain
    if (mode === 'auto' && !dirty && revision) {
      const meta = await api('revision')
      if (meta.revision === revision) {
        connection('Облако · версия ' + revision)
        return
      }
    }
    let remote = await api('state')
    if (session !== owner) return
    if (n !== writeNo) throw Error('Дневник изменился, повтори синхронизацию')
    let has = Object.keys(remote.data).length > 0
    if (mode === 'pull' && !has) throw Error('В облаке пока нет записей')
    if (mode === 'auto' && revision !== remote.revision && (dirty || !has)) {
      conflict = true
      await storeLocal()
      throw Error('Облако изменилось. Скачай копию и выбери версию')
    }
    if (mode === 'pull' || (mode === 'auto' && remote.revision !== revision && !dirty && has)) {
      if (
        mode === 'auto' &&
        (sheet.open || S.active || document.activeElement?.matches('input,textarea,select'))
      ) {
        connection('Есть обновление. Сначала закончи ввод')
        return
      }
      const restored = unpack(remote.data)
      if (mode === 'pull') {
        await disk('put', accountKey() + '.prior', await crypt(snapshot(), owner.key))
        if (n !== writeNo) throw Error('Дневник изменился, повтори загрузку')
      }
      restored.messageLog = S.messageLog
      S = restored
      knownLevel = level()
      revision = remote.revision
      dirty = false
      conflict = false
      writeNo++
      await storeLocal()
      dismiss()
      render()
    } else if (mode === 'push' || (mode === 'auto' && dirty)) {
      const data = snapshot()
      let r = await api('state', { revision: remote.revision, data }, 'PUT')
      if (session !== owner) return
      revision = r.revision
      dirty = n !== writeNo
      conflict = false
      await storeLocal()
    }
    connection(`Облако · версия ${revision}${dirty ? ' · есть изменения' : ''}`)
  } catch (e) {
    if (e.status === 409) conflict = true
    connection(e.message)
    if (mode !== 'auto') toast(e.message)
  } finally {
    syncLock = false
  }
}
async function login(account) {
  let before = { S, session, revision, dirty, conflict, auto, photoData, blocked }
  blocked = false
  try {
    session = account
    await openVault()
    if (!revision && !dirty) {
      let r = await api('state')
      if (Object.keys(r.data).length) S = unpack(r.data)
      revision = r.revision
      auto = true
      await storeLocal()
    }
    if (!P().name) P().name = account.login
    sessionStorage.setItem('ev2.session', JSON.stringify(account))
  } catch (err) {
    ;({ S, session, revision, dirty, conflict, auto, photoData, blocked } = before)
    throw err
  }
  knownLevel = level()
  dismiss()
  go('profile', false)
  await synchronize()
}
async function logout(remove = false) {
  if (syncLock) return toast('Дождись завершения синхронизации')
  await saveChain
  let k = accountKey()
  if (session) {
    try {
      await api(remove ? 'account' : 'logout', null, remove ? 'DELETE' : 'POST')
    } catch (e) {
      if (remove || e.status !== 401) throw e
    }
  }
  if (remove) {
    localStorage.removeItem(k)
    for (let a of ['', '.prior', '.photos']) await disk('delete', k + a)
  }
  sessionStorage.removeItem('ev2.session')
  sessionStorage.setItem('ev2.skip', '1')
  location.reload()
}
