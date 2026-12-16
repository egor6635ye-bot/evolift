const mapGroups = {
  abs: 'abdominals',
  obliques: 'abdominals',
  deltoids: 'shoulders',
  forearm: 'forearms',
  lower_back: 'lower back',
  quads: 'quadriceps',
}
const mapKey = (k) => mapGroups[k] || k
let muscle = 'chest',
  flat = false,
  atlasDays = 3,
  pose = { angle: 0, zoom: 1, y: 0 },
  atlasPaint = null
const zones = ['#63de93', '#efd444', '#ff903e', '#ff565e'],
  zone = (n) => (n < 3 ? 0 : n < 6 ? 1 : n < 10 ? 2 : 3)
function loads(days = 3, end = today()) {
  const out = {}
  for (let w of S.history) {
    let d = w.day || localDay(new Date(w.date))
    if (d < shift(end, 1 - days) || d > end) continue
    for (let e of w.results) {
      let m = exerciseFor(e).m
      if (!m) continue
      let a = (out[m] ??= { sets: 0, kg: 0, items: [] })
      a.sets += e.sets.length
      a.kg += sum(e.sets, (t) => t.weight * t.reps)
      a.items.push([d, e])
    }
  }
  return out
}
function silhouettes(data, select = false) {
  return `<div class="figures ${select ? 'large' : ''}">${Object.values(BODY_SVG)
    .map((s) =>
      s.replace(/data-muscle="(\w+)"/g, (_, k) => {
        let id = mapKey(k),
          v = data[id]
        return `data-muscle="${id}" fill="${select && muscle === id ? '#d2ff43' : v ? zones[zone(v.sets)] : '#687079'}"`
      }),
    )
    .join('')}</div>`
}
function muscleCard() {
  let l = loads(3, day),
    n = Object.keys(l).length
  return box(
    'Карта мышц',
    btn(silhouettes(l), () => go('map'), '', 'anatomyLink', 'aria-label="Открыть карту мышц"') +
      `<div class="between small"><span>${n ? n + ' групп · 3 дня' : 'Нагрузка за 3 дня'}</span><b class="lime">3D</b></div>`,
    'PersonStanding',
    ib('ArrowUpRight', 'Карта нагрузки', () => go('map')),
    'bodyCard',
  )
}
function mapView() {
  let data = loads(atlasDays),
    view = flat || lite()
  return `<div class="atlas"><section class="panel stage"><div class="between">${tabs(
    atlasDays,
    { 3: '3 дня', 7: '7 дней', 30: '30 дней' },
    (v) => {
      atlasDays = +v
      render()
    },
  )}${
    lite()
      ? '<b>2D</b>'
      : btn(
          view ? '3D' : '2D',
          () => {
            flat = !flat
            render()
          },
          view ? 'Box' : 'Grid2X2',
        )
  }</div>
 <div id="canvasArea">${view ? silhouettes(data, true) : loading()}</div>
 <div id="controls">${
   view
     ? ''
     : flex(
         ib('RotateCcw', 'Повернуть влево', () => turn(-Math.PI / 4)),
         ib('ZoomOut', 'Отдалить', () => turn(0, -0.4)),
         ib('RotateCw', 'Вид сзади', () => turn(Math.PI)),
         ib('ZoomIn', 'Приблизить', () => turn(0, 0.4)),
         ib('RefreshCw', 'Сбросить вид', () => {
           pose = { angle: 0, zoom: 1, y: 0 }
           turn(0)
         }),
       )
 }</div>
 <div class="legend">${zones.map((c, i) => `<span><em style="background:${c}"></em>${['1–2', '3–5', '6–9', '10+'][i]}</span>`).join('')}</div><small>Рабочие и разминочные подходы на основную группу. Серый — нет записей. Лайм — выбор.</small></section>
 <div class="stack">${box('Нагрузка', sel('focus', 'Выбери мышцу', muscles, muscle) + '<div id="muscleDetail"></div>', 'Activity') + box('О модели', note('Поверни фигуру пальцем. Для увеличения используй колесо или кнопки. При увеличении перемещай модель по вертикали. Уровни нагрузки условны. Дневник не измеряет восстановление тканей.') + `<small>Модели © Lluís Vinent, Z-Anatomy, BodyParts3D © DBCLS, адаптация sesgigikimo · <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a>. SVG © ELABBASSI Hicham.</small>`, 'Info')}</div></div>`
}
function turn(a, z = 0) {
  pose.angle += a
  pose.zoom = clamp(pose.zoom + z, 3.8, 0.72)
  atlasPaint?.()
}
function selectMuscle(k) {
  if (!Object.hasOwn(muscles, k)) return
  muscle = k
  let info = $('#muscleDetail')
  if (!info) return
  $('[name=focus]').value = k
  let data = loads(atlasDays),
    m = data[k],
    choices = EX.filter((x) => x.m === k)
  info.innerHTML = `<div class="big"><strong>${m?.sets || 0}</strong> подх. · ${num(m?.kg || 0)} кг</div>${note(m ? ['Низкая', 'Умеренная', 'Высокая', 'Очень высокая'][zone(m.sets)] + ' нагрузка' : 'Нет записей за этот период')}${(
    m?.items || []
  )
    .slice(-8)
    .reverse()
    .map(([d, e]) => `<p>${short(d)} · ${esc(e.name)} × ${e.sets.length}</p>`)
    .join('')}<h3>Упражнения · ${choices.length}</h3>${choices
    .slice(0, 4)
    .map((x) => row(x.name, gear[x.gear], () => exerciseCard(x)))
    .join('')}${btn(
    'Все упражнения группы',
    () => {
      trainingTab = 'library'
      libraryFilter = { m: k }
      go('workouts')
    },
    'ArrowRight',
  )}`
  if ($('.figures.large')) $('#canvasArea').innerHTML = silhouettes(data, true)
  gc()
  atlasPaint?.()
}
async function hookAtlas() {
  const el = $('#canvasArea')
  let data = loads(atlasDays),
    dead = false,
    renderer,
    decoder,
    scene,
    ro,
    raf
  $('[name=focus]').onchange = (e) => selectMuscle(e.target.value)
  el.onclick = (e) => {
    let k = e.target.dataset.muscle
    if (k) selectMuscle(k)
  }
  selectMuscle(muscle)
  if (flat || lite()) return
  disposeScreen = () => {
    dead = true
    cancelAnimationFrame(raf)
    ro?.disconnect()
    scene?.traverse((x) => {
      x.geometry?.dispose()
      x.material?.dispose()
    })
    renderer?.dispose()
    decoder?.dispose()
    atlasPaint = null
  }
  try {
    const [T, { GLTFLoader }, { DRACOLoader }, { mergeGeometries }] = await Promise.all(
      ['three.module.js', 'GLTFLoader.js', 'DRACOLoader.js', 'BufferGeometryUtils.js'].map((x) => import(asset(x))),
    )
    if (dead) return
    let canvas = document.createElement('canvas'),
      gl = canvas.getContext('webgl2', { antialias: true, alpha: true })
    if (!gl) throw Error('WebGL')
    renderer = new T.WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true })
    renderer.setPixelRatio(Math.min(1.7, devicePixelRatio))
    decoder = new DRACOLoader().setDecoderPath('assets/').setWorkerLimit(2)
    if (window.inlineFiles)
      decoder._loadLibrary = async (file, type) => {
        const r = await fetch(asset(file))
        return type === 'text' ? r.text() : r.arrayBuffer()
      }
    const loader = new GLTFLoader().setDRACOLoader(decoder)
    const models = await Promise.all(['fullbody.glb', 'skeleton.glb'].map((n) => loader.loadAsync(asset(n))))
    if (dead) return
    scene = new T.Scene()
    let cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 80)
    cam.position.set(0, 0, 9)
    let group = new T.Group(),
      model = new T.Group(),
      meshes = [],
      mats = new Map(),
      bones = new T.MeshStandardMaterial({ color: 0x787c88, roughness: 0.7, metalness: 0.27 })
    scene.add(group)
    group.add(model)
    for (let [i, m] of models.entries()) {
      model.add(m.scene)
      m.scene.traverse((x) => {
        if (!x.isMesh) return
        let v = x
        while (v && !v.userData.muscle) v = v.parent
        if (i || !v) {
          x.material = bones
          return
        }
        let key = mapKey(v.userData.muscle)
        x.userData.region = key
        meshes.push(x)
        if (!mats.has(key))
          mats.set(
            key,
            new T.MeshStandardMaterial({
              color: 0x555962,
              roughness: 0.52,
              metalness: 0.16,
              side: T.DoubleSide,
            }),
          )
        x.material = mats.get(key)
      })
    }

    // Batch the individual bone and muscle meshes by material, preserving hit-test groups.
    model.updateMatrixWorld(true)
    const batches = new Map(),
      original = new Set()
    model.traverse((o) => {
      if (!o.isMesh) return
      if (!batches.has(o.material)) batches.set(o.material, { key: o.userData.region, parts: [] })
      const g = o.geometry.clone().applyMatrix4(o.matrixWorld)
      for (let k of Object.keys(g.attributes)) if (!['position', 'normal'].includes(k)) g.deleteAttribute(k)
      if (!g.attributes.normal) g.computeVertexNormals()
      batches.get(o.material).parts.push(g)
      original.add(o.geometry)
    })
    model.clear()
    meshes.length = 0
    for (let [material, { key, parts }] of batches) {
      const g = mergeGeometries(parts)
      const obj = new T.Mesh(g, material)
      if (key) {
        obj.userData.region = key
        meshes.push(obj)
      }
      model.add(obj)
      parts.forEach((p) => p.dispose())
    }
    for (let geo of original) geo.dispose()
    decoder.dispose()
    let bb = new T.Box3().setFromObject(model),
      s = bb.getSize(new T.Vector3()),
      center = bb.getCenter(new T.Vector3())
    model.position.sub(center)
    group.scale.setScalar(1.88 / Math.max(s.y, s.z, s.x))
    if (s.z > s.y) model.parent.rotation.x = -Math.PI / 2
    scene.add(new T.HemisphereLight(0xefefff, 0x444450, 1.3))
    for (let [x, y, z, c, f] of [
      [2, 4, 4, 0xffffff, 2],
      [-3, 1, -2, 0xbcfe4a, 3],
      [2, 1, -2, 0xccdeff, 3],
    ]) {
      let light = new T.DirectionalLight(c, f)
      light.position.set(x, y, z)
      scene.add(light)
    }
    el.replaceChildren(canvas)
    let drag = null,
      ray = new T.Raycaster(),
      ang = pose.angle,
      zoom = pose.zoom
    function draw() {
      cancelAnimationFrame(raf)
      if (dead) return
      let w = el.clientWidth,
        h = el.clientHeight
      if (!w || !h) return
      cam.left = -w / h
      cam.right = w / h
      zoom += (pose.zoom - zoom) * 0.24
      ang += (pose.angle - ang) * 0.24
      cam.zoom = zoom
      cam.updateProjectionMatrix()
      group.rotation.y = ang
      group.position.y = clamp(pose.y, 1 - 1 / Math.max(1, zoom), -1 + 1 / Math.max(1, zoom))
      let again = Math.abs(ang - pose.angle) + Math.abs(zoom - pose.zoom) > 0.002
      for (let [k, m] of mats) {
        let l = data[k],
          to = new T.Color(k === muscle ? '#c2ff39' : l ? zones[zone(l.sets)] : '#707681')
        if (!canvas.dataset.frame) m.color.copy(to)
        else m.color.lerp(to, 0.23)
        if (Math.abs(m.color.g - to.g) + Math.abs(m.color.r - to.r) > 0.01) again = true
      }
      renderer.render(scene, cam)
      canvas.dataset.frame = renderer.info.render.calls
      if (again) raf = requestAnimationFrame(draw)
    }
    atlasPaint = draw
    ro = new ResizeObserver(() => {
      renderer.setSize(el.clientWidth, el.clientHeight, false)
      draw()
    })
    ro.observe(el)
    draw()
    canvas.onpointerdown = (e) => {
      drag = [e.clientX, e.clientY, pose.angle, pose.y]
      canvas.setPointerCapture(e.pointerId)
    }
    canvas.onpointermove = (e) => {
      if (!drag) return
      pose.angle = drag[2] + (e.clientX - drag[0]) * 0.015
      pose.y = clamp(drag[3] - ((e.clientY - drag[1]) * 2) / el.clientHeight / pose.zoom, 1, -1)
      draw()
    }
    canvas.onpointercancel = () => (drag = null)
    canvas.onpointerup = (e) => {
      if (!drag) return
      let click = Math.hypot(e.clientX - drag[0], e.clientY - drag[1]) < 7
      drag = null
      if (!click) return
      let r = canvas.getBoundingClientRect()
      ray.setFromCamera(
        { x: (2 * (e.clientX - r.left)) / r.width - 1, y: 1 - (2 * (e.clientY - r.top)) / r.height },
        cam,
      )
      let hit = ray.intersectObjects(meshes, false)[0]
      if (hit) selectMuscle(hit.object.userData.region)
    }
    canvas.onwheel = (e) => {
      e.preventDefault()
      turn(0, -Math.sign(e.deltaY) * 0.18)
    }
  } catch (e) {
    if (!dead) {
      flat = true
      render()
      toast(e.message === 'WebGL' ? 'WebGL 2 недоступен. Открыта 2D-карта' : 'Модель не загрузилась. Открыта 2D-карта')
    }
  }
}
