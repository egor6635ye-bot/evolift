// Some Telegram WebViews support ES2019 but lack newer Web APIs.
const owns = (object, key) => Object.prototype.hasOwnProperty.call(object, key)
function deadline(ms) {
  if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function')
    return AbortSignal.timeout(ms)
  if (typeof AbortController === 'undefined') return undefined
  const controller = new AbortController()
  setTimeout(() => controller.abort(), ms)
  return controller.signal
}
function replaceContents(el, ...children) {
  el.textContent = ''
  el.append(...children)
}
function supportSheet(dialog) {
  if (typeof dialog.showModal === 'function') return
  dialog.setAttribute('role', 'dialog')
  dialog.setAttribute('aria-modal', 'true')
  dialog.showModal = () => {
    dialog.classList.add('polyfill')
    dialog.open = true
    dialog.setAttribute('open', '')
    document.documentElement.style.overflow = 'hidden'
    root.setAttribute('aria-hidden', 'true')
    root.style.pointerEvents = 'none'
    dialog.querySelector('button').focus()
  }
  dialog.close = () => {
    dialog.open = false
    dialog.removeAttribute('open')
    document.documentElement.style.overflow = ''
    root.removeAttribute('aria-hidden')
    root.style.pointerEvents = ''
  }
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && dialog.open) dismiss()
  })
}
