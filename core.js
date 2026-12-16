'use strict'
const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)],
  root = $('#shell'),
  sheet = $('#sheet')
supportSheet(sheet)
const esc = (x) =>
  String(x ?? '').replace(
    /[<>"'&]/g,
    (c) => ({ '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '&': '&amp;' })[c],
  )
const pad = (v) => String(v).padStart(2, '0'),
  localDay = (t = new Date()) => `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`,
  today = () => localDay(),
  dt = (d) => new Date(d + 'T12:00:00'),
  shift = (d, i) => {
    const a = dt(d)
    a.setDate(a.getDate() + i)
    return localDay(a)
  },
  dates = (n, to = today()) => Array.from({ length: n }, (_, i) => shift(to, i + 1 - n)),
  short = (d) => dt(d).toLocaleDateString('ru', { day: 'numeric', month: 'short' }),
  long = (d) => dt(d).toLocaleDateString('ru', { weekday: 'long', day: 'numeric', month: 'long' }),
  cap = (x) => x[0].toUpperCase() + x.slice(1)
const num = (n, k = 1) => Number(n).toLocaleString('ru', { maximumFractionDigits: k }),
  sum = (arr, fn = (x) => x) => arr.reduce((s, x) => s + Number(fn(x) || 0), 0),
  clamp = (n, max = 100, min = 0) => Math.max(min, Math.min(max, n)),
  uid = () => crypto.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2),
  copy = (v) => JSON.parse(JSON.stringify(v)),
  fmtTime = (s) => pad(Math.floor(s / 60)) + ':' + pad(s % 60),
  dur = (n) => Math.floor(n / 60) + ' ч ' + (n % 60 ? (n % 60) + ' мин' : ''),
  tidy = (s) =>
    String(s || '')
      .toLowerCase()
      .replace(/ё/g, 'е')
      .trim()
const brand = $('#boot').innerHTML,
  motionMedia = matchMedia('(prefers-reduced-motion: reduce)'),
  lite = () => motionMedia.matches || S?.lightMotion,
  asset = (n) => window.inlineFiles?.[n] || './assets/' + n
let screenId = 'home',
  day = today(),
  seq = 0,
  callbacks = new Map(),
  toastTimer,
  disposePanel = null,
  disposeScreen = null,
  uiEpoch = 0,
  blocked = false
function on(fn) {
  let i = ++seq
  callbacks.set(String(i), fn)
  return i
}
function gc() {
  const live = new Set($$('[data-action],[data-form]').map((e) => e.dataset.action || e.dataset.form))
  for (let k of callbacks.keys()) if (!live.has(k)) callbacks.delete(k)
}
const ic = (name, size = 20) =>
  name
    ? `<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name] || icons.CircleDot}</svg>`
    : ''
function btn(label, fn, icon = '', cls = 'soft', attrs = '') {
  return `<button type="button" class="${cls}" data-action="${on(fn)}" ${attrs}>${ic(icon)}${label}</button>`
}
const ib = (name, label, fn, cls = 'ghost') =>
  btn('', fn, name, 'iconbtn ' + cls, `aria-label="${esc(label)}" title="${esc(label)}"`)
const primary = (label, fn, icon = 'Plus') => btn(label, fn, icon, 'primary')
const goto = (p, l, i, cls) => btn(l, () => go(p), i, cls)
const row = (title, desc, fn, icon = 'ChevronRight', prefix = '') =>
  btn(
    `${prefix}<span class="grow"><b>${esc(title)}</b>${desc ? `<small>${esc(desc)}</small>` : ''}</span>${ic(icon, 18)}`,
    fn,
    '',
    'row',
  )
const tabs = (v, options, fn) =>
  `<div class="tabs">${Object.entries(options)
    .map(([k, l]) => btn(esc(l), () => fn(k), '', String(v) === k ? 'active' : ''))
    .join('')}</div>`
const head = (t, i, action = '') => `<div class="between"><h2>${ic(i)}${t}</h2>${action}</div>`
const box = (t, body, i, action = '', cl = '') =>
  `<section class="panel ${cl}">${t ? head(t, i, action) : ''}${body}</section>`
const note = (s) => `<p class="muted">${s}</p>`
const bar = (n, color = 'var(--accent)') =>
  `<div class="track"><i style="--pct:${clamp(n)}%;--fill:${color}"></i></div>`
const textField = (k, l, v = '', type = 'text', extra = 'required maxlength="100"') =>
  `<label>${esc(l)}<input type="${type}" name="${esc(k)}" value="${esc(v)}" ${extra}></label>`
const nf = (k, l, v = '', lo = 0, hi = 10000, step = 'any', req = true) =>
  textField(
    k,
    l,
    v,
    'number',
    `min="${lo}" max="${hi}" step="${step}" inputmode="${step === 1 ? 'numeric' : 'decimal'}" ${req ? 'required' : ''}`,
  )
const dateField = (d = day, future = false, k = 'day') =>
  textField(k, 'Дата', d, 'date', `required min="2000-01-01" max="${future ? '2100-12-31' : today()}"`)
const opts = (o, v) =>
  Object.entries(Array.isArray(o) ? Object.fromEntries(o.map((x) => [x, x])) : o)
    .map(([k, l]) => `<option value="${esc(k)}" ${String(v) === k ? 'selected' : ''}>${esc(l)}</option>`)
    .join('')
const sel = (k, l, o, v, ex = '') =>
  `<label>${esc(l)}<select name="${k}" ${ex}>${opts(o, v)}</select></label>`
const check = (k, l, v = false) =>
  `<label class="check"><input type="checkbox" name="${k}" ${v ? 'checked' : ''}>${esc(l)}</label>`
const grid = (...s) => `<div class="fields">${s.join('')}</div>`
const flex = (...s) => `<div class="flex">${s.join('')}</div>`
function form(body, fn, label = 'Сохранить', extra = '') {
  return `<form data-form="${on(fn)}" ${extra}>${body}${label ? `<button type="submit" class="primary">${label}</button>` : ''}</form>`
}
function toast(msg) {
  let t = $('#toast')
  ;(sheet.open ? sheet : document.body).append(t)
  t.textContent = msg
  t.classList.add('show')
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => t.classList.remove('show'), 3500)
}
function haptic(strong = false) {
  try {
    if (window.Telegram?.WebApp?.isVersionAtLeast?.('6.1'))
      Telegram.WebApp.HapticFeedback.impactOccurred(strong ? 'medium' : 'light')
    else if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(strong ? [30, 45, 20] : 9)
  } catch {}
}
function dismiss() {
  disposePanel?.()
  disposePanel = null
  document.body.append($('#toast'))
  if (sheet.open) sheet.close()
  replaceContents(sheet)
  gc()
}
function modal(title, contents, wide = false) {
  disposePanel?.()
  disposePanel = null
  document.body.append($('#toast'))
  sheet.className = wide ? 'wide' : ''
  sheet.innerHTML = `<div class="handle"></div><div class="modalHead between"><h2 id="modalHeading">${esc(title)}</h2>${ib('X', 'Закрыть', dismiss)}</div><div class="modalContent">${contents}</div>`
  if (!sheet.open) sheet.showModal()
  sheet.scrollTop = 0
  gc()
}
function askConfirm(title, detail, fn, label = 'Подтвердить') {
  modal(title, note(detail) + grid(btn('Отмена', dismiss), btn(label, fn, '', 'primary')))
}
sheet.oncancel = (e) => {
  e.preventDefault()
  dismiss()
}
sheet.onclick = (e) => {
  if (e.target === sheet) {
    let r = sheet.getBoundingClientRect()
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dismiss()
  }
}
let swipe
sheet.addEventListener(
  'touchstart',
  (e) => {
    swipe = sheet.scrollTop <= 0 && e.target.closest('.handle,.modalHead') ? e.touches[0].clientY : null
  },
  { passive: true },
)
sheet.addEventListener('touchend', (e) => {
  if (swipe != null && e.changedTouches[0].clientY - swipe > 70) dismiss()
  swipe = null
})
async function run(el, fn, ...args) {
  if (el.dataset.busy || !fn) return
  try {
    el.dataset.busy = 1
    let r = fn(...args)
    if (r?.then) {
      el.setAttribute('aria-busy', 'true')
      await r
    }
  } catch (er) {
    toast(er.message || 'Ошибка. Попробуй ещё раз')
  } finally {
    delete el.dataset.busy
    el.removeAttribute('aria-busy')
  }
}
document.addEventListener('click', (e) => {
  let b = e.target.closest('[data-action]')
  if (!b) return
  run(b, callbacks.get(b.dataset.action), b, e)
})
document.addEventListener('submit', (e) => {
  e.preventDefault()
  let f = e.target
  let data = Object.fromEntries(new FormData(f))
  for (const k in data) if (typeof data[k] === 'string' && k !== 'password') data[k] = data[k].trim()
  for (let x of f.querySelectorAll('input[required]'))
    if (!x.value.trim()) {
      x.focus()
      return toast('Заполни обязательные поля')
    }
  run(f, callbacks.get(f.dataset.form), data, f)
})
function fileSave(name, data, type = 'application/json') {
  let a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([data], { type }))
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 3000)
}
const loading = () => '<div class="skeleton"></div><div class="skeleton"></div>'
const packs = {}
function pack(file) {
  if (!packs[file])
    packs[file] = new Promise((resolve, reject) => {
      let script = document.createElement('script')
      script.src = asset(file + '.js')
      script.onload = resolve
      script.onerror = () => {
        delete packs[file]
        reject(Error('Не удалось открыть каталог. Проверь подключение.'))
      }
      document.head.append(script)
    })
  return packs[file]
}
function celebrate(title) {
  haptic(true)
  toast(title)
  if (lite()) return
  for (let i = 0; i < 42; i++) {
    let p = document.createElement('i')
    p.className = 'particle'
    ;(sheet.open ? sheet : document.body).append(p)
    p.animate(
      [
        { transform: 'scale(1)' },
        {
          transform: `translate(${Math.random() * 600 - 300}px,${Math.random() * 450 - 300}px) rotate(600deg)`,
          opacity: 0,
        },
      ],
      { duration: 700 + Math.random() * 850, easing: 'cubic-bezier(.15,.55,.3,1)' },
    ).onfinish = () => p.remove()
  }
}
function animateValues() {
  if (lite()) return
  for (const e of $$('[data-count]')) {
    let t = +e.dataset.count
    if (!t) continue
    let start = performance.now()
    function tick(now) {
      let x = clamp((now - start) / 650, 1)
      e.textContent = num(t * (1 - (1 - x) ** 3), 1)
      if (x < 1 && e.isConnected) requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  }
}
function changeDay(delta) {
  day = shift(day, delta)
  render()
}
function dayControl(future = false) {
  return `<div class="datebar">${ib('ChevronLeft', 'Предыдущий день', () => changeDay(-1))}${btn(
    cap(long(day)),
    () =>
      modal(
        'Выбрать дату',
        form(
          dateField(day, future),
          (a) => {
            day = a.day
            dismiss()
            render()
          },
          'Показать',
        ) +
          btn('Сегодня', () => {
            day = today()
            dismiss()
            render()
          }),
      ),
    'CalendarDays',
    'ghost',
  )}${!future && day >= today() ? '<span class="endDate"></span>' : ib('ChevronRight', 'Следующий день', () => changeDay(1))}</div>`
}
const idb = () =>
  new Promise((res, rej) => {
    const q = indexedDB.open('evolift-2', 1)
    q.onupgradeneeded = () => q.result.createObjectStore('records')
    q.onsuccess = () => res(q.result)
    q.onerror = () => rej(q.error)
  })
async function disk(op, key, data) {
  const db = await idb()
  return new Promise((res, rej) => {
    const tx = db.transaction('records', op === 'get' ? 'readonly' : 'readwrite'),
      st = tx.objectStore('records'),
      q = op === 'get' ? st.get(key) : op === 'put' ? st.put(data, key) : st.delete(key)
    tx.oncomplete = () => {
      db.close()
      res(q.result)
    }
    tx.onabort = () => rej(Error('Не удалось сохранить. Проверь свободное место'))
  })
}

function levelUp(n) {
  if (lite()) return toast('Уровень ' + n)
  let popup = document.createElement('div')
  popup.className = 'levelUp'
  popup.innerHTML = '<div class="rank">' + ic('Trophy', 60) + '</div><h2>Уровень ' + n + '</h2>'
  ;(sheet.open ? sheet : document.body).append(popup)
  setTimeout(() => popup.remove(), 2200)
  celebrate('Новый уровень · ' + n)
}
