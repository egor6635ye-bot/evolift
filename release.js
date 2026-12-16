const appVersion = document.querySelector('meta[name="evolift-version"]').content
let telegramWarning = '', lastChecked = 0, updateAvailable = ''
function clientNotices() {
  let html = ''
  if (telegramWarning && !session)
    html += '<div role="status" class="telegramStatus between"><span>' + esc(telegramWarning) +
      '</span>' + btn('Повторить вход', () => location.reload(), 'RefreshCw') + '</div>'
  if (updateAvailable)
    html += '<div role="status" class="telegramStatus between"><span>Доступна версия ' + esc(updateAvailable) +
      '</span>' + btn('Обновить', upgrade, 'RefreshCw') + '</div>'
  return html
}
async function upgrade() {
  if (S.active) return toast('Обнови приложение после завершения тренировки')
  if (blocked || syncLock) return toast('Сначала проверь сохранение дневника')
  await saveChain
  const link = new URL('./app.html', location.href)
  link.search = location.search
  link.searchParams.set('v', updateAvailable || appVersion)
  link.hash = location.hash
  location.replace(link.href)
}
async function checkClient(manual = false) {
  if (!navigator.onLine) { if (manual) toast("Нет сети. Повтори при подключении"); return }
  if (fileMode || (!manual && Date.now() - lastChecked < 120000)) return
  lastChecked = Date.now()
  try {
    const response = await fetch('./version.json', {cache:'no-store', signal:deadline(4500)})
    const {version} = await response.json()
    if (!response.ok || !/^\d+\.\d+\.\d+$/.test(version)) throw Error()
    if (version.localeCompare(appVersion, 'en', {numeric:true}) > 0) {
      updateAvailable = version
      if (navigator.serviceWorker) navigator.serviceWorker.getRegistration().then(r => r?.update()).catch(() => {})
      const box = $('#clientNotices')
      if (box) { box.innerHTML = clientNotices(); gc() }
      if (manual) modal('EVOLIFT ' + version, note('После обновления дневник останется на устройстве.') + primary('Обновить приложение', upgrade, 'RefreshCw'))
    } else if (manual) toast('Установлена последняя версия · ' + appVersion)
  } catch {
    if (manual) toast('Не удалось проверить версию. Повтори при подключении')
  }
}
function connectWorker() {
  if (fileMode) return
  try {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
        .then(() => navigator.serviceWorker.ready)
        .then(r => r.active?.postMessage({type:'prepareOffline', version:appVersion}))
        .catch(() => {})
    }
  } catch {}
  document.addEventListener('visibilitychange', () => { if (!document.hidden) checkClient() })
  window.addEventListener('pageshow', e => { if (e.persisted) checkClient() })
  setTimeout(() => checkClient(), 2500)
}
