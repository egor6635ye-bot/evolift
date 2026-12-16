let initialDay = today(),
  installPrompt
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault()
  installPrompt = e
})
// The health probe is only for web sign-in. Telegram verifies the actual account directly.
const onPages = location.hostname === 'egor6635ye-bot.github.io'
let releaseCheck = null, releaseState = ''
function checkRelease() {
  if (!onPages) return Promise.resolve('ready')
  if (releaseCheck) return releaseCheck
  releaseCheck = (async () => {
    try {
      const r = await fetch(new URL('../health', apiURL), {
        cache: 'no-store', credentials: 'omit', signal: deadline(6500)
      })
      const data = await r.json()
      if (r.ok && data.status === 'ok') {
        if (/^2[.]/.test(data.version)) return 'ready'
        if (/^1[.]/.test(data.version)) return 'legacy'
      }
    } catch {}
    return 'offline'
  })().then(status => {
    releaseState = status
    releaseCheck = null
    return status
  })
  return releaseCheck
}
async function start() {
  connectWorker()
  const launch = new URLSearchParams(location.hash.slice(1))
  const telegram = launch.get('tgWebAppData') || window.Telegram?.WebApp?.initData
  const params = new URLSearchParams(location.search)
  const requested = params.get('screen') || launch.get('tgWebAppStartParam')
  const wantsGuide = requested === 'rpe' || requested === 'rir'
  // Keep the splash informative during authentication, including slow connections.
  root.innerHTML = '<div class="launchStatus" role="status">' + (telegram ? 'Открываем дневник…' : 'Загружаем EVOLIFT…') + '</div>'
  if (telegram) {
    let sdk = document.createElement('script')
    sdk.src = 'https://telegram.org/js/telegram-web-app.js'
    sdk.onload = () => {
      let t = window.Telegram?.WebApp
      t?.ready()
      t?.expand()
    }
    if (!window.Telegram?.WebApp) document.head.append(sdk)
    else sdk.onload()
  }
  if (!window.EX) await pack('exercises')
  initExercises()
  let old
  try {
    try { session = JSON.parse(sessionStorage.getItem('ev2.session') || 'null') } catch { session = null }
    if (telegram && session?.auth !== 'tma ' + telegram) session = null
    if (telegram && !sessionStorage.getItem('ev2.skip')) {
      let auth = 'tma ' + telegram
      try {
        let me = await api('me', null, 'GET', auth, 5500)
        if (!/^[1-9]\d*$/.test(me.uid) || !me.key) throw Error('Нет данных аккаунта')
        releaseState = 'ready'
        session = { ...me, auth }
        sessionStorage.setItem('ev2.session', JSON.stringify(session))
      } catch (e) {
        if (e.status === 401 || e.status === 403 || session?.auth !== auth) session = null
        if (!session) {
          sessionStorage.removeItem('ev2.session')
          telegramWarning = e.status === 401
            ? 'Сессия истекла. Открой бота заново. Пока записи сохраняются отдельно на устройстве.'
            : 'Облако недоступно. Записи в гостевом дневнике останутся на этом устройстве.'
        } else toast('Нет связи. Открыта локальная копия дневника')
      }
    }
    await openVault()
    if (session && !dirty && !revision) {
      if (session.uid < 0) auto = true
      else if (navigator.onLine) {
        let remote = await api('state', null, 'GET', session.auth, 7000).catch(() => {
          toast('Облачная копия не загружена. Проверь подключение в профиле')
          return null
        })
        if (remote && Object.keys(remote.data).length) S = unpack(remote.data)
        if (remote) {
          revision = remote.revision
          auto = localStorage.getItem('evolift_auto_enabled_' + session.uid) === '1'
          await storeLocal()
        }
      }
    }
    if (
      !session &&
      !localStorage.getItem(guestKey) &&
      !telegram &&
      !sessionStorage.getItem('ev2.skip') &&
      Object.keys(legacySnapshot()).length
    )
      old = true
  } catch (e) {
    blocked = true
    toast('Дневник не загружен. Сохранение отключено для защиты данных')
  }
  let target = wantsGuide ? (S.active ? 'gym' : 'workouts') : requested
  if (target === 'workout') target = S.active ? 'gym' : 'workouts'
  if (target === 'reminders') target = 'social'
  if (target === 'supplements') {
    target = 'nutrition'
    foodTab = 'supp'
  }
  knownLevel = level()
  day = today()
  go(target || (S.active ? 'gym' : 'home'), false)
  setTimeout(() => $('#boot')?.remove(), lite() ? 0 : 960)
  if (wantsGuide) effortGuide()
  else if (old)
    modal(
      'Найдены данные EVOLIFT 1.x',
      note(
        'Если это твой дневник на этом устройстве, перенеси его в локальный профиль. Исходные записи останутся на месте.',
      ) +
        primary(
          'Перенести дневник',
          () => {
            S = unpack(legacySnapshot())
            save()
          },
          'Download',
        ) +
        btn('Позже', dismiss),
    )
  if (session && !blocked) {
    if (document.querySelector('meta[name="evolift-cached"]')) connection('Локальная копия · синхронизация при подключении')
    else synchronize()
  }
  setInterval(tick, 400)
  setInterval(() => {
    if (!document.hidden) {
      if (initialDay !== today()) {
        if (day === initialDay) day = today()
        initialDay = today()
        if (screenId === 'home' && !sheet.open) render()
      }
      synchronize()
    }
  }, 30000)
}
window.addEventListener('online', () => { synchronize(); checkClient() })
window.addEventListener('offline', () => connection('Офлайн · изменения останутся на устройстве'))
addEventListener('storage', (e) => {
  if (!session && e.key === guestKey) {
    blocked = true
    toast('Открыта другая вкладка. Обнови страницу перед вводом')
  }
})
let pointerTarget, frame
document.addEventListener(
  'pointermove',
  (e) => {
    if (e.pointerType !== 'mouse' || lite()) return
    let el = e.target.closest('.primary,[data-tilt]')
    if (el !== pointerTarget) {
      if (pointerTarget) pointerTarget.style.transform = ''
      pointerTarget = el
    }
    if (!el) return
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(() => {
      let r = el.getBoundingClientRect(),
        x = (e.clientX - r.left) / r.width - 0.5,
        y = (e.clientY - r.top) / r.height - 0.5
      el.style.transform = el.matches('.primary')
        ? `translate(${x * 5}px,${y * 5}px)`
        : `perspective(1000px) rotateY(${x * 3}deg) rotateX(${-y * 3}deg)`
      el.style.setProperty('--x', (x + 0.5) * 100 + '%')
      el.style.setProperty('--y', (y + 0.5) * 100 + '%')
    })
  },
  { passive: true },
)
start().catch((e) => {
  $('#boot')?.remove()
  root.innerHTML = box(
    'EVOLIFT',
    note(esc(e.message)) + btn('Повторить', () => location.reload(), 'RotateCw'),
  )
})
