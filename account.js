let adminQ = '',
  adminOffset = 0
function signIn(signup = false) {
  if (fileMode)
    return modal(
      'Вход в EVOLIFT',
      note(
        'Открыт автономный HTML. Для входа и синхронизации запусти серверную версию из комплекта EVOLIFT 2.0. Локальный дневник можно перенести через экспорт JSON.',
      ) + btn('Скачать дневник', backup, 'Download'),
    )
  modal(
    signup ? 'Регистрация' : 'Вход',
    form(
      textField(
        'login',
        'Логин',
        '',
        'text',
        'required minlength="3" maxlength="48" autocomplete="username" pattern="[A-Za-z0-9._\\-]+"',
      ) +
        textField(
          'password',
          'Пароль',
          '',
          'password',
          `required minlength="12" maxlength="128" autocomplete="${signup ? 'new' : 'current'}-password"`,
        ) +
        note(
          'Логин — латиница, цифры, точка, дефис или подчёркивание. Пароль от 12 символов. Веб-аккаунт отделён от Telegram. После входа новые записи синхронизируются с сервером. Локальный дневник остаётся отдельно.',
        ) +
        (signup
          ? check('allow', 'Разрешаю хранение дневника на сервере EVOLIFT').replace(
              '<input',
              '<input required',
            )
          : ''),
      async (a) => {
        let r = await api('auth/' + (signup ? 'register' : 'login'), { login: a.login, password: a.password })
        let token = r.token
        delete r.token
        await login({ ...r, auth: 'Bearer ' + token })
      },
      signup ? 'Создать аккаунт' : 'Войти',
    ) + btn(signup ? 'Уже есть аккаунт' : 'Регистрация', () => signIn(!signup), 'UserRound', 'ghost'),
  )
}
function authCard() {
  if (onPages && releaseState !== 'ready') {
    const message = {
      legacy: 'Сервер обновляется. Твой дневник 2.0 сохраняется в этом браузере. Вход и синхронизация появятся после обновления.',
      offline: 'Нет связи с сервером. Записи остаются на устройстве.'
    }
    const refresh = async () => {
      const box = document.getElementById('accessStatus')
      if (!box || session) return
      box.textContent = 'Проверяем подключение…'
      await checkRelease()
      if (box.isConnected && !session) box.outerHTML = authCard()
    }
    if (!releaseState) Promise.resolve().then(refresh)
    return '<div id="accessStatus">' + box('Аккаунт',
      note(message[releaseState] || 'Проверяем подключение…') +
      (releaseState ? flex(btn('Проверить подключение', refresh, 'RefreshCw'), btn('Скачать дневник', backup, 'Download')) : ''),
      'Lock') + '</div>'
  }
  return box(
    'Аккаунт',
    note(
      fileMode
        ? 'Автономная версия. Дневник хранится в браузере. Вход и синхронизация доступны при запуске серверной сборки.'
        : 'Сейчас записи остаются в этом браузере. Войди для синхронизации и совместных испытаний.',
    ) +
      (fileMode
        ? btn('Как подключить облако', () => signIn(), 'Cloud')
        : flex(
            primary('Войти', () => signIn(), 'LogIn'),
            btn('Регистрация', () => signIn(true), 'Plus'),
          )),
    'Lock',
  )
}
function cloudControls() {
  return box(
    esc(session.login),
    `<p id="cloudMessage" class="muted">${esc(cloudMessage || 'Версия ' + revision)}</p>` +
      flex(
        btn(
          auto ? 'Выключить синхронизацию' : 'Включить синхронизацию',
          async () => {
            auto = !auto
            await storeLocal()
            render()
            if (auto) synchronize()
          },
          'RefreshCw',
        ),
        btn(
          'Выйти',
          async () => {
            if (dirty && !confirm('Есть несинхронизированные записи. Выйти?')) return
            await logout()
          },
          'LogOut',
        ),
      ) +
      flex(
        btn(
          'Взять из облака',
          () =>
            askConfirm(
              'Загрузить из облака?',
              'Изменения на этом устройстве будут заменены. Сначала скачай локальную копию.',
              async () => {
                dismiss()
                await synchronize('pull')
              },
            ),
          'Download',
        ),
        btn(
          'Записать в облако',
          () =>
            askConfirm(
              'Заменить облачную копию?',
              'Текущая версия на сервере будет заменена дневником с этого устройства.',
              async () => {
                dismiss()
                await synchronize('push')
              },
            ),
          'Cloud',
        ),
      ) +
      (session.uid > 0
        ? btn(
            session.analytics ? 'Отключить и удалить статистику' : 'Разрешить аналитику',
            () =>
              askConfirm(
                'Статистика посещений',
                session.analytics
                  ? 'Имя, даты и разделы будут удалены из аналитики.'
                  : 'Владелец увидит имя, username Telegram, даты и посещённые разделы. Дневник в панель не передаётся.',
                async () => {
                  let r = await api('analytics', { action: session.analytics ? 'disable' : 'enable' })
                  session.analytics = r.enabled
                  sessionStorage.setItem('ev2.session', JSON.stringify(session))
                  dismiss()
                  render()
                },
              ),
            'Activity',
          )
        : '') +
      (session.admin ? goto('admin', 'Панель владельца', 'Settings') : '') +
      btn(
        'Удалить облачную копию',
        () =>
          askConfirm(
            'Удалить облачный дневник?',
            'Записи на этом устройстве останутся, синхронизация отключится.',
            async () => {
              if (syncLock) return toast('Дождись синхронизации')
              auto = false
              await api('state', null, 'DELETE')
              revision = 0
              dirty = true
              await storeLocal()
              dismiss()
              render()
            },
          ),
        'Trash2',
        'danger ghost',
      ),
    'ShieldCheck',
  )
}
function adopt(s) {
  askConfirm(
    'Перенести дневник?',
    `В копии тренировок · ${s.history.length}, записей еды · ${s.food.entries.length}. Активный дневник будет заменён. Перед переносом текущая версия сохранится на устройстве.`,
    async () => {
      await disk('put', accountKey() + '.prior', await crypt(snapshot(), session?.key))
      S = s
      save()
      toast('Дневник перенесён')
    },
  )
}
function profile() {
  let p = P()
  return `<div class="split"><div class="stack">${box(
    'Мои данные',
    form(
      textField('name', 'Имя', p.name, 'text', 'required maxlength="40"') +
        grid(
          nf('age', 'Возраст', p.age, 1, 120, 1, false),
          nf('height', 'Рост, см', p.height, 50, 250, 0.1, false),
        ) +
        sel(
          'target',
          'Цель',
          ['Не выбрана', 'Набор мышечной массы', 'Поддержание веса', 'Снижение веса', 'Сила', 'Мобильность'],
          p.target,
        ) +
        sel('experience', 'Опыт', ['Не указан', 'Новичок', 'Средний', 'Продвинутый'], p.experience) +
        sel(
          'gear',
          'Где занимаешься',
          {
            'body only': 'Дома без инвентаря',
            gym: 'В зале',
            dumbbell: 'С гантелями',
            barbell: 'Со штангой',
          },
          p.gear,
        ),
      (a) => {
        Object.assign(p, a)
        save()
        toast('Профиль обновлён')
      },
    ) + btn('Цели питания и активности', editGoals, 'Target'),
    'UserRound',
  )}
 ${box(
   'Интерфейс',
   flex(
     btn(
       S.theme === 'light' ? 'Тёмная тема' : 'Светлая тема',
       () => {
         S.theme = S.theme === 'light' ? 'dark' : 'light'
         save()
       },
       'Sun',
     ),
     btn(
       S.lightMotion ? 'Полная анимация' : 'Лёгкий режим',
       () => {
         S.lightMotion = !S.lightMotion
         save()
       },
       'Wind',
     ),
     btn('Виджеты', customize, 'Settings2'),
     installPrompt
       ? btn(
           'Установить',
           async () => {
             await installPrompt.prompt()
             installPrompt = null
             render()
           },
           'Download',
         )
       : '',
   ) +
     note(
       'Облегчённый режим отключает эффекты и переключает карту на 2D. Если в системе включено уменьшение движения, оно имеет приоритет.',
     ),
   'Settings',
 )}</div>
 <div class="stack">${session ? cloudControls() : authCard()}
 ${box(
   'Управление данными',
   note('Копия JSON включает записи, планы и цели. Снимки формы и переписка остаются на устройстве.') +
     flex(
       btn('Экспорт JSON', backup, 'Download'),
       btn(
         'Загрузить JSON',
         () =>
           modal(
             'Восстановление',
             form(
               '<input name="file" type="file" accept=".json" required>',
               async (a) => {
                 if (a.file.size > 8000000) throw Error('Файл слишком большой')
                 adopt(unpack(JSON.parse(await a.file.text())))
               },
               'Проверить копию',
             ),
           ),
         'FileText',
       ),
       btn(
         'До последней замены',
         async () => {
           let prev = await disk('get', accountKey() + '.prior')
           if (!prev) throw Error('Предыдущей копии нет')
           adopt(unpack(await crypt(prev, session?.key, true)))
         },
         'History',
       ),
       session && localStorage.getItem(guestKey)
         ? btn(
             'Перенести гостевой дневник',
             () => adopt(verifyState(JSON.parse(localStorage.getItem(guestKey)).s)),
             'Copy',
           )
         : '',
       Object.keys(legacySnapshot()).length
         ? btn('Перенести данные 1.x', () => adopt(unpack(legacySnapshot())), 'Download')
         : '',
     ) +
     btn(
       session ? 'Удалить аккаунт и записи' : 'Очистить локальный профиль',
       () =>
         askConfirm(
           'Удалить данные 2.0?',
           session
             ? 'Удалятся профиль, облачная копия, связи и локальные данные этого аккаунта на текущем устройстве. Telegram-аккаунт не затрагивается.'
             : 'Дневник и фото 2.0 будут удалены из этого браузера. Данные 1.x останутся.',
           () => logout(true),
           'Удалить',
         ),
       'Trash2',
       'danger ghost',
     ),
   'Lock',
 )}
 ${box('EVOLIFT ' + appVersion, (fileMode ? '' : btn('Проверить обновления', () => checkClient(true), 'RefreshCw')) + note('Локальные ориентиры из EVOLIFT 1.8 · USDA FoodData Central через Priyan A · Open Food Facts (ODbL) · Free Exercise DB · Lucide · Three.js · Z-Anatomy. Значения и оценки ориентировочные.') + btn('Как начать', () => modal('Первые шаги', row('Настрой личные цели', 'Сон, вода и питание', editGoals) + row('Выбери программу', 'Зал или дом', () => go('workouts')) + row('Отметь сон', 'Получи оценку готовности', wellForm)), 'Info'), 'Info')}</div></div>`
}
const reminderTypes = {
  water: 'Вода',
  workout: 'Тренировка',
  nutrition: 'Питание',
  sleep: 'Сон',
  supplements: 'Добавки',
  report: 'Отчёт',
}
function social() {
  return session
    ? '<div id="community">' + loading() + '</div>'
    : authCard() +
        box(
          'Совместные испытания',
          note(
            'Добавь друга по коду после входа. Прогресс виден после взаимного подтверждения. Можно начать с личного испытания.',
          ) + btn('Мои испытания', () => go('evolution'), 'Trophy'),
          'Users',
        )
}
async function gameAct(action, body = {}) {
  await api('game', { action, ...body })
  dismiss()
  loadSocial()
}
async function challengeAction(data) {
  await api('challenges', data)
  dismiss()
  loadSocial()
}
async function loadSocial() {
  let el = $('#community')
  if (!el) return
  try {
    let [s, q] = await Promise.all([api('game'), api('challenges')])
    if (!el.isConnected) return
    let friends = s.friends
      .map(
        (x) =>
          `<div class="between"><b>${esc(x.name)}</b>${flex(
            x.status === 'incoming'
              ? btn('Принять', () => gameAct('accept', { code: x.code }), 'Check')
              : x.status === 'accepted'
                ? btn('Вызов', () => newQuest(x.code), 'Trophy')
                : 'Отправлено',
            ib('X', 'Удалить связь', () =>
              askConfirm('Удалить связь?', esc(x.name), () => gameAct('unfriend', { code: x.code })),
            ),
          )}</div>`,
      )
      .join('')
    let clan = s.clan
      ? note(esc(s.clan.name) + ' · ' + s.clan.members + ' чел. · ' + esc(s.clan.code)) +
        btn(s.clan.owner ? 'Удалить клан' : 'Покинуть клан', () =>
          askConfirm('Подтвердить?', esc(s.clan.name), () => gameAct('leave_clan')),
        )
      : flex(
          ...[
            ['create_clan', 'Создать', 'name'],
            ['join_clan', 'Вступить', 'code'],
          ].map(([a, l, k]) =>
            btn(l, () =>
              modal(
                l,
                form(textField(k, k === 'name' ? 'Название' : 'Код'), (d) => gameAct(a, d)),
              ),
            ),
          ),
        )
    let reminders =
      session.uid > 0
        ? box(
            'Напоминания Telegram',
            note('Часовой пояс UTC ' + s.offset / 60 + ' · изменение в публичном профиле') +
              s.reminders
                .map((x) =>
                  row(
                    reminderTypes[x.kind] + ' · ' + x.time,
                    x.days.map((i) => ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'][i]).join(', '),
                    () => gameAct('reminder', { kind: x.kind, enabled: false }),
                    'Trash2',
                  ),
                )
                .join('') +
              btn('Настроить', remind, 'Bell'),
            'Bell',
          )
        : ''
    el.innerHTML = `<div class="split"><div class="stack">${box('Друзья', '<b>Мой код · ' + esc(s.code) + '</b>' + friends + form(textField('code', 'Код друга'), (a) => gameAct('friend', a), 'Отправить запрос'), 'Users')}
 ${box('Вызовы', q.map((v) => `<div class="inset"><b>${esc(v.friend)} · ${challengeNames[v.metric]}</b>${note('До ' + short(v.end) + ' · цель ' + v.goal + ' дн.')}${v.accepted ? 'Ты · ' + v.mine + ' / Друг · ' + v.theirs : v.incoming ? btn('Принять и показать счёт', () => challengeAction({ action: 'accept', id: v.id })) : 'Ожидаем ответа'}${btn('Убрать', () => challengeAction({ action: 'remove', id: v.id }), 'X', 'ghost')}</div>`).join('') || note('Нажми «Вызов» у подтверждённого друга. Учитываются данные из облака.'), 'Trophy')}${box('Клан', clan, 'Users')}</div>
 <div class="stack">${box('Публичный профиль', form(textField('nickname', 'Псевдоним', s.nickname, 'text', 'maxlength="32"') + check('public', 'Участвовать в рейтинге XP и рекордов', s.public) + check('timezone', 'Часовой пояс устройства UTC ' + -new Date().getTimezoneOffset() / 60, true), (a) => gameAct('profile', { nickname: a.nickname, public: !!a.public, offset: a.timezone ? -new Date().getTimezoneOffset() : s.offset })) + btn('Рейтинг', ranking, 'Trophy'), 'UserRound')}${reminders}${box(
   'Обратная связь',
   form(
     '<textarea name="text" maxlength="1000" required aria-label="Отзыв"></textarea>',
     async (a) => {
       await gameAct('feedback', a)
       toast('Отзыв отправлен')
     },
     'Отправить',
   ),
   'MessageCircle',
 )}</div></div>`
    gc()
    if (
      new URLSearchParams(location.search).get('screen') === 'reminders' &&
      !window.shownReminder &&
      session.uid > 0
    ) {
      window.shownReminder = true
      remind()
    }
  } catch (e) {
    if (el.isConnected)
      el.innerHTML = box('Сообщество', note(esc(e.message)) + btn('Повторить', loadSocial, 'RefreshCw'))
  }
}
function remind() {
  modal(
    'Напоминание',
    form(
      sel('kind', 'Тип', reminderTypes) +
        textField('time', 'Время', '10:00', 'time', 'required') +
        grid(...['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map((l, i) => check('day' + i, l, true))),
      (a) => {
        let days = Array.from({ length: 7 }, (_, i) => i).filter((i) => a['day' + i])
        if (!days.length) return toast('Выбери дни недели')
        return gameAct('reminder', { kind: a.kind, time: a.time, days, enabled: true })
      },
    ),
  )
}
async function ranking(exercise = '') {
  let users = await api('rating?exercise=' + encodeURIComponent(exercise))
  modal(
    'Рейтинг',
    form(
      textField('exercise', 'Упражнение или оставь пустым для XP', exercise, 'text', 'maxlength="100"'),
      (a) => ranking(a.exercise),
      'Показать',
    ) +
      note(
        users
          .map((u, i) => i + 1 + '. ' + esc(u.name) + ' · ' + u.score + (exercise ? ' кг' : ' XP'))
          .join('<br>') || 'Пока нет участников',
      ),
  )
}
function admin() {
  return session?.admin
    ? '<div id="adminData">' + loading() + '</div>'
    : note('Панель открывается владельцу через Telegram.')
}
async function loadAdmin() {
  let el = $('#adminData')
  if (!el) return
  try {
    let [a, r] = await Promise.all([
      api('admin/summary'),
      api('admin/users?q=' + encodeURIComponent(adminQ) + '&offset=' + adminOffset),
    ])
    el.innerHTML = `<div class="split">${box('Сводка', note(`Аккаунты · ${a.total}<br>Активны · ${a.today} за день, ${a.week} за неделю, ${a.month} за месяц<br>Аналитика · ${a.tracked}<br>Копии · ${a.copies}<br>Тренировки · ${a.workouts}`) + a.daily.map((x) => `<small>${x.day} · ${x.active} активных · ${x.new} новых</small>${bar((100 * x.active) / Math.max(...a.daily.map((x) => x.active), 1))}`).join('') + note(a.sections.map((x) => esc(x.name) + ' · ' + x.users).join('<br>')) + note('В боте доступны /admin_export и /admin_feedback.'))}${box(
      'Пользователи · ' + r.total,
      form(
        textField('q', 'Имя или код', adminQ, 'text', 'maxlength="100"'),
        (a) => {
          adminQ = a.q
          adminOffset = 0
          loadAdmin()
        },
        'Найти',
      ) +
        r.users
          .map((x) =>
            note(
              esc(x.name) + ' · ' + esc(x.username || x.ref) + '<br>' + esc(x.last_seen || 'Нет согласия'),
            ),
          )
          .join('') +
        flex(
          adminOffset
            ? btn('Назад', () => {
                adminOffset -= 25
                loadAdmin()
              })
            : '',
          adminOffset + 25 < r.total
            ? btn('Дальше', () => {
                adminOffset += 25
                loadAdmin()
              })
            : '',
        ),
    )}</div>`
    gc()
  } catch (e) {
    el.textContent = e.message
  }
}

function coach() {
  return `<div class="split">${box(
    'AI-тренер',
    session?.ai
      ? `<div id="chat">${S.messageLog.map((x) => `<p class="bubble ${x.role === 'user' ? 'ask' : ''}">${esc(x.text)}</p>`).join('')}</div>${form(textField('question', 'Спроси о плане или прогрессе', '', 'text', 'maxlength="1800" required') + note('При отправке модель получит цель, опыт, инвентарь, историю за неделю и последние сообщения. Фото формы не передаются. Проверяй советы. Чат не заменяет врача.'), sendQuestion, 'Отправить')}${btn(
          'Очистить чат',
          () => {
            S.messageLog = []
            save()
          },
          'Trash2',
          'ghost',
        )}`
      : note(
          session
            ? 'Модель не подключена. Администратор может добавить ключ и название модели на сервере.'
            : 'Для чата нужен аккаунт и подключённая серверная модель. Дневник и подбор тренировки работают без неё.',
        ) +
          (!session ? btn('Аккаунт', () => go('profile'), 'UserRound') : '') +
          row('Подобрать тренировку', 'По времени, оборудованию и нагрузке', generator, 'Shuffle') +
          row(
            'Итоги недели',
            'Отчёт по дневнику',
            () => {
              period = 7
              labTab = 'stats'
              go('progress')
            },
            'ChartColumn',
          ),
    'Sparkles',
  )}
 <div class="stack">${box(
   'По записям дневника',
   note(advice(today())) +
     row('Готовность к нагрузке', 'Посмотреть факторы', () => go('wellness'), 'HeartPulse') +
     row(
       'Замены упражнений',
       'Фильтры по мышцам и инвентарю',
       () => {
         trainingTab = 'library'
         libraryFilter = {}
         go('workouts')
       },
       'Dumbbell',
     ),
   'Activity',
 )}
 ${box(
   'Словарь',
   btn('Таблица RPE / RIR', effortGuide, 'BookOpen', 'effortLink') + Object.entries({
     RPE: 'Ощущаемая трудность подхода по шкале от 1 до 10.',
     RIR: 'Оценка числа повторений, которые можно было бы сделать с той же техникой.',
     '1ПМ': 'Оценка веса на одно повторение. Это не рекомендация пробовать максимум.',
     Суперсет: 'Два упражнения подряд с общей паузой после пары.',
     'Дроп-сет': 'Продолжение упражнения с меньшим весом.',
   })
     .map(([k, v]) => `<details><summary>${k}</summary>${note(v)}</details>`)
     .join(''),
   'BookOpen',
 )}</div></div>`
}
function hookCoach() {
  if ($('#chat')) $('#chat').scrollTop = $('#chat').scrollHeight
}
async function sendQuestion(a, f) {
  let c = P(),
    context = {
      goal: c.target,
      experience: c.experience,
      gear: c.gear,
      days: dates(7).map((d) => ({
        d,
        weight: S.well.weight[d],
        sleep: S.well.sleep[d],
        steps: S.steps[d],
        food: foodsOn(d).length ? totalFood(foodsOn(d)) : null,
        plan: S.calendar[d]?.title,
        training: historyDay(d).map((w) => ({
          name: w.name,
          volume: w.volume,
          sets: w.sets,
          movements: w.results.map((x) => x.name),
        })),
      })),
    }
  let q = { role: 'user', text: a.question },
    owner = session
  f.querySelector('button').textContent = 'Тренер отвечает…'
  try {
    const r = await api('coach', { ...a, context, history: S.messageLog.slice(-4) })
    if (session !== owner) return
    S.messageLog = [...S.messageLog, q, { role: 'assistant', text: r.text }].slice(-30)
    save(false)
    if (screenId === 'coach') render()
  } finally {
    f.querySelector('button').textContent = 'Отправить'
  }
}
function photoMeal(ctx) {
  if (!session?.vision)
    return modal(
      'Оценка еды по фото',
      note(
        'Модель распознавания не подключена. Для оценки нужны авторизация и VISION_MODEL на сервере. Выбери продукт в каталоге или запиши КБЖУ с упаковки.',
      ) + btn('Вернуться к поиску', () => findFood(ctx.m, ctx.menu), 'Search'),
    )
  modal(
    'Оценить блюдо',
    form(
      filePick +
        note('Фото отправится модели на сервере. Оценка примерная. Исправь состав и вес до сохранения.'),
      async (a, f) => {
        let image = await resizeImage(a.pic, 900)
        f.querySelector('button').textContent = 'Анализ фото…'
        try {
          let p = await api('coach', { image })
          if (f.isConnected) portion({ ...p, source: 'Примерная оценка ИИ · проверь состав и порцию' }, ctx)
        } finally {
          f.querySelector('button').textContent = 'Отправить фото'
        }
      },
      'Отправить фото',
    ),
  )
}
