// Repetitions-in-reserve scale (Zourdos et al.). Ranges require a user choice.
const effortLevels = [
  [10, [0], 'Больше ни одного с той же техникой.'],
  [9.5, [0], 'Ещё один не вышел бы, но вес мог быть чуть больше.'],
  [9, [1], 'Остался ровно один повтор.'],
  [8.5, [1, 2], 'Один точно, второй под вопросом.'],
  [8, [2], 'Ещё два уверенных повтора.'],
  [7.5, [2, 3], 'Два точно, третий под вопросом.'],
  [7, [3], 'Ещё три с той же техникой.'],
  ['5–6', [4, 5, 6], 'Легко, есть большой запас.'],
]
function effortGuide() {
  const x = screenId === 'gym' && S.active ? S.active.exercises[S.active.index] : null
  const pending = x && !x.timed ? x.sets.map((t, i) => t.done ? -1 : i).filter(i => i >= 0) : []
  const active = pending.length > 0
  let selected = pending.find(i => !x.sets[i].rpe && x.sets[i].rir === '')
  if (selected == null) selected = pending[0]
  function choose([score, reserves, description]) {
    const index = Number($('#effortSet').value)
    const t = x.sets[index]
    if (t.done || !pending.includes(index)) return
    const values = typeof score === 'number' ? [score] : [5, 5.5, 6]
    const submit = (data) => {
      if (!S.active || S.active.exercises[S.active.index] !== x || x.sets[index] !== t || t.done) return dismiss()
      const previous = [t.rpe, t.rir]
      t.rpe = String(data.rpe)
      t.rir = String(data.rir)
      if (!save()) {
        ;[t.rpe, t.rir] = previous
        return
      }
      haptic()
      toast('Подход ' + (index + 1) + ' · RPE ' + num(+t.rpe) + ' · RIR ' + t.rir)
    }
    const current = t.rpe !== '' || t.rir !== ''
    if (!current && reserves.length === 1) return submit({rpe: score, rir: reserves[0]})
    const options = arr => Object.fromEntries(arr.map(v => [String(v), num(v)]))
    modal('Подход ' + (index + 1), note(description) +
      (current ? note('Сейчас в подходе · RPE ' + esc(t.rpe || '—') + ' · RIR ' + esc(t.rir === '' ? '—' : t.rir)) : '') +
      form(grid(sel('rpe', 'Трудность · RPE', options(values), values[0]),
                sel('rir', 'Запас · RIR', options(reserves), reserves[0])), submit,
           current ? 'Заменить оценку' : 'Записать в подход') +
      btn('К таблице', effortGuide, 'ChevronLeft', 'ghost'))
  }
  const lines = effortLevels.map((level, i) => {
    const [score, reserves, text] = level
    const label = typeof score === 'string' ? score : num(score)
    const reserve = reserves.length > 1 ? reserves[0] + '–' + reserves[reserves.length - 1] : reserves[0]
    const content = '<b class="effortScore">' + label + '</b><strong>' + reserve + '</strong><span>' + text + '</span>'
    const cls = 'effortLine effortTier' + Math.floor(i / 2)
    return active ? btn(content + ic('ChevronRight', 16), () => choose(level), '', cls,
        'aria-label="RPE ' + label + ', RIR ' + reserve + '. ' + text + '"') :
      '<div class="' + cls + '">' + content + '</div>'
  }).join('')
  modal('Таблица RPE / RIR',
    '<p class="effortIntro">Сколько ещё повторов получилось бы сделать с той же техникой?</p>' +
    note('<b>RPE</b> — насколько тяжёлым был подход. <b>RIR</b> — сколько повторов осталось в запасе.') +
    (active ? '<div class="effortTarget"><label>Записать в подход<select id="effortSet">' +
       pending.map(i => '<option value="' + i + '"' + (i === selected ? ' selected' : '') + '>№ ' + (i + 1) + '</option>').join('') +
       '</select></label><small>Выбери строку ниже</small></div>' : '') +
    '<div class="effortScale' + (active ? ' picker' : '') + '"><div class="effortLine effortLegend"><span>RPE</span><span>RIR</span><span>Как это ощущается</span></div>' +
    lines + '</div>' +
    note('RPE 1–4 · Очень легко. Точный запас оценить сложно.') +
    (x?.timed ? note('В упражнениях на время записывай секунды. Таблица рассчитана на повторы.') :
      note('Пример · Сделал 8 повторов и мог ещё 2. Запиши RPE 8 и RIR 2. Оба поля необязательны.')) +
    (x ? '<details><summary>Типы подходов</summary>' + note('Разминка попадает в журнал, но не в рекорды. Дроп — подход со снижением веса.') + '</details>' : ''))
}
