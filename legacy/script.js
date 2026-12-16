
// EVOLIFT — версия 0.1
// Навигация между экранами приложения

const screens = document.querySelectorAll(".screen");
const navButtons = document.querySelectorAll(".nav-button");
const screenButtons = document.querySelectorAll("[data-screen]");

function openScreen(screenId) {

    const targetScreen = document.getElementById(screenId);

    if (!targetScreen) {
        return;
    }

    // Скрываем все экраны
    screens.forEach(screen => {
        screen.classList.remove("active");
    });

    // Показываем выбранный экран
    targetScreen.classList.add("active");

    // Обновляем нижнее меню
    navButtons.forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.screen === screenId
        );
    });

    // Возвращаем страницу наверх
    const resetScroll = () => { if (targetScreen.classList.contains("active")) window.scrollTo({top:0,left:0,behavior:"instant"}); };
    resetScroll();
    requestAnimationFrame(resetScroll);
    if (screenId === "calendar") renderCalendar();
    window.dispatchEvent(new CustomEvent("evolift-screen", {detail:screenId}));
}

// Добавляем обработчики нажатий
screenButtons.forEach(button => {
    button.addEventListener("click", () => {
        openScreen(button.dataset.screen);
    });
});

console.log("EVOLIFT успешно запущен!");

// EVOLIFT — трекер воды

let waterGoal = 2500;
const waterStorageKey = "evolift_water";

let waterAmount = 0;

// Получаем текущую дату
function getToday() {
    return new Date().toLocaleDateString("ru-RU");
}

let waterDate = getToday();

// Загружаем сохранённые данные
function loadWater() {
    try {
        const saved = JSON.parse(
            localStorage.getItem(waterStorageKey)
        );

        if (
            saved &&
            saved.date === getToday() &&
            Number.isFinite(saved.amount) &&
            saved.amount >= 0
        ) {
            waterAmount = saved.amount;
        }
    } catch (error) {
        console.warn("Не удалось загрузить воду", error);
    }
}

// Сохраняем данные
function saveWater() {
    try {
        localStorage.setItem(
            waterStorageKey,
            JSON.stringify({
                date: waterDate,
                amount: waterAmount
            })
        );
    } catch (error) {
        console.warn("Не удалось сохранить воду", error);
    }
}

// Проверяем наступление нового дня
function checkWaterDate() {
    if (waterDate !== getToday()) {
        waterDate = getToday();
        waterAmount = 0;
        saveWater();
    }
}

// Обновляем интерфейс
function updateWater() {
    checkWaterDate();

    const percent = Math.round(
        waterAmount / waterGoal * 100
    );

    const ringPercent = Math.min(percent, 100);

    document.getElementById("water-value").textContent =
        waterAmount + " мл";

    document.getElementById("water-percent").textContent =
        "Выполнено " + percent + "%";

    document.getElementById("home-water").textContent =
        (waterAmount / 1000).toLocaleString("ru-RU") + " л";

    document.getElementById("water-ring").style.background =
        `conic-gradient(
            #C4FF00 ${ringPercent}%,
            #30363B ${ringPercent}%
        )`;
}

// Добавляем воду при нажатии кнопок
document.querySelectorAll(".water-button").forEach(button => {

    button.addEventListener("click", () => {

        checkWaterDate();

        waterAmount += Number(button.dataset.water);

        saveWater();
        updateWater();

    });

});

// Сброс данных
document.getElementById("water-reset").addEventListener("click", () => {

    if (confirm("Сбросить количество воды за сегодня?")) {
        checkWaterDate();
        waterAmount = 0;
        saveWater();
        updateWater();
    }

});

// Запуск трекера
loadWater();
updateWater();

// Проверяем смену дня каждую минуту
setInterval(updateWater, 60000);

console.log("Трекер воды EVOLIFT запущен!");

// EVOLIFT — активная тренировка

document.getElementById("start-workout")
    .addEventListener("click", () => {

        if (!selectSession("default", "Грудь и трицепс", originalExercises)) return;
        openScreen("active-workout");

        navButtons.forEach(button => {
            button.classList.toggle(
                "active",
                button.dataset.screen === "workouts"
            );
        });

    });

document.getElementById("back-to-workouts")
    .addEventListener("click", () => {
        openScreen("workouts");
    });

// EVOLIFT — автоматический таймер отдыха

const defaultRestTime = 120;

let restSeconds = defaultRestTime;
let restDuration = defaultRestTime;
let restInterval = null;
let restDeadline = 0;

function updateRestTimer() {

    const minutes = Math.floor(restSeconds / 60);
    const seconds = restSeconds % 60;

    document.getElementById("rest-timer").textContent =
        String(minutes).padStart(2, "0") + ":" +
        String(seconds).padStart(2, "0");

    const percent = restSeconds / restDuration * 100;

    document.getElementById("timer-ring").style.background =
        `conic-gradient(
            #C4FF00 ${percent}%,
            #30363B ${percent}%
        )`;
}

function finishRestTimer() {

    clearInterval(restInterval);
    restInterval = null;
    restSeconds = 0;

    document.getElementById("timer-status").textContent =
        "Отдых завершён!";

    updateRestTimer();
}

function tickRestTimer() {

    restSeconds = Math.max(
        0,
        Math.ceil((restDeadline - Date.now()) / 1000)
    );

    updateRestTimer();

    if (restSeconds === 0) {
        finishRestTimer();
    }
}

function startRestTimer(duration = defaultRestTime) {

    clearInterval(restInterval);

    restSeconds = duration;
    restDuration = duration;
    restDeadline = Date.now() + duration * 1000;

    document.getElementById("timer-status").textContent =
        "Восстановление";

    updateRestTimer();

    restInterval = setInterval(tickRestTimer, 250);
}

// Добавление 30 секунд

document.getElementById("timer-add")
    .addEventListener("click", () => {

        if (restInterval !== null) {
            tickRestTimer();
        }

        startRestTimer(restSeconds + 30);

    });

// Пропуск отдыха

document.getElementById("timer-skip")
    .addEventListener("click", finishRestTimer);

// Повторный запуск

document.getElementById("timer-restart")
    .addEventListener("click", () => {
        startRestTimer();
    });

updateRestTimer();

console.log("Таймер отдыха EVOLIFT подключён!");

// EVOLIFT — библиотека упражнений

let exerciseLibrary = [
    {
        name: "Жим штанги лёжа",
        muscles: "Грудные мышцы · Трицепс"
    },
    {
        name: "Жим гантелей на наклонной скамье",
        muscles: "Верх грудных мышц"
    },
    {
        name: "Сведение рук в кроссовере",
        muscles: "Грудные мышцы"
    },
    {
        name: "Разгибание рук на блоке",
        muscles: "Трицепс"
    },
    {
        name: "Французский жим",
        muscles: "Трицепс"
    },
    {
        name: "Разгибание рук из-за головы",
        muscles: "Трицепс"
    }
];

const originalExercises = exerciseLibrary.slice();
let activeTitle = "Грудь и трицепс";
let activePlan = "default";
let currentExercise = 0;

// Хранилище подходов текущей тренировки

let workoutResults = exerciseLibrary.map(() =>
    Array.from({ length: 3 }, () => ({
        weight: "",
        reps: "",
        done: false
    }))
);

// Сохраняем введённые подходы

function saveCurrentExercise() {

    const rows = document.querySelectorAll(
        "#exercise-sets .set-row"
    );

    workoutResults[currentExercise] =
        Array.from(rows).map(row => {

            const inputs = row.querySelectorAll(
                'input[type="number"]'
            );

            const checkbox = row.querySelector(".set-check");

            const valid =
                inputs[0].value !== "" &&
                inputs[1].value !== "" &&
                inputs[0].checkValidity() &&
                inputs[1].checkValidity();

            return {
                weight: inputs[0].value,
                reps: inputs[1].value,
                done: checkbox.checked && valid
            };

        });
}

// Отображение подходов

function renderSets() {

    const container = document.getElementById("exercise-sets");
    const sets = workoutResults[currentExercise];

    container.innerHTML = "";

    sets.forEach((set, index) => {

        const row = document.createElement("div");

        row.className = "set-row";

        row.innerHTML = `
            <span>${index + 1}</span>

            <input type="number" min="0" step="any"
                placeholder="кг" aria-label="Вес подхода">

            <input type="number" min="1" step="1"
                placeholder="Раз" aria-label="Повторения">

            <input type="checkbox" class="set-check"
                aria-label="Подход выполнен">

            <button class="delete-set"
                aria-label="Удалить подход">×</button>
        `;

        const inputs = row.querySelectorAll(
            'input[type="number"]'
        );

        const checkbox = row.querySelector(".set-check");
        const deleteButton = row.querySelector(".delete-set");

        inputs[0].value = set.weight;
        inputs[1].value = set.reps;

        checkbox.checked = set.done;

        row.classList.toggle("completed", set.done);

        deleteButton.disabled = sets.length <= 1;

        // Проверяем выполнение подхода

        checkbox.addEventListener("change", () => {

            const valid =
                inputs[0].value !== "" &&
                inputs[1].value !== "" &&
                inputs[0].checkValidity() &&
                inputs[1].checkValidity();

            if (checkbox.checked && !valid) {

                checkbox.checked = false;

                alert("Укажи корректный вес и повторения");

                return;
            }

            row.classList.toggle(
                "completed",
                checkbox.checked
            );

            if (checkbox.checked) {
                startRestTimer();
            }

            saveCurrentExercise();
            updateSetsSummary();

        });

        // Снимаем отметку при редактировании

        inputs.forEach(input => {

            input.addEventListener("input", () => {

                checkbox.checked = false;
                row.classList.remove("completed");

                saveCurrentExercise();
                updateSetsSummary();

            });

        });

        // Удаляем подход

        deleteButton.addEventListener("click", () => {

            saveCurrentExercise();

            const currentSets =
                workoutResults[currentExercise];

            if (currentSets.length <= 1) {
                return;
            }

            const selectedSet = currentSets[index];

            if (
                selectedSet.weight !== "" ||
                selectedSet.reps !== "" ||
                selectedSet.done
            ) {
                if (!confirm("Удалить этот подход?")) {
                    return;
                }
            }

            currentSets.splice(index, 1);

            renderSets();

        });

        container.appendChild(row);

    });

    updateSetsSummary();

}

// Счётчик выполненных подходов

function updateSetsSummary() {

    const sets = workoutResults[currentExercise];

    const completed = sets.filter(set => set.done).length;

    document.getElementById("sets-summary").textContent =
        `Выполнено: ${completed} из ${sets.length} подходов`;

    document.getElementById("add-set").disabled =
        sets.length >= 20;
}

// Отображаем выбранное упражнение

function showExercise() {

    const exercise = exerciseLibrary[currentExercise];

    document.getElementById("exercise-name").textContent =
        exercise.name;

    document.getElementById("exercise-muscles").textContent =
        exercise.muscles;

    document.getElementById("exercise-counter").textContent =
        `Упражнение ${currentExercise + 1} из ${exerciseLibrary.length}`;

    document.getElementById("exercise-number").textContent =
        "УПРАЖНЕНИЕ " +
        String(currentExercise + 1).padStart(2, "0");

    renderSets();

    document.getElementById("prev-exercise").disabled =
        currentExercise === 0;

    document.getElementById("next-exercise").disabled =
        currentExercise === exerciseLibrary.length - 1;

    window.scrollTo(0, 0);
}

// Следующее упражнение

document.getElementById("next-exercise")
    .addEventListener("click", () => {

        if (currentExercise < exerciseLibrary.length - 1) {

            saveCurrentExercise();
            currentExercise++;
            showExercise();

        }

    });

// Предыдущее упражнение

document.getElementById("prev-exercise")
    .addEventListener("click", () => {

        if (currentExercise > 0) {

            saveCurrentExercise();
            currentExercise--;
            showExercise();

        }

    });

showExercise();

console.log("Библиотека упражнений EVOLIFT подключена!");

// Добавление нового подхода

document.getElementById("add-set")
    .addEventListener("click", () => {

        saveCurrentExercise();

        const sets = workoutResults[currentExercise];

        if (sets.length >= 20) {
            return;
        }

        sets.push({
            weight: "",
            reps: "",
            done: false
        });

        renderSets();

    });

console.log("Управление подходами EVOLIFT подключено!");

// EVOLIFT 0.2 — история и XP
const historyKey = 'evolift_workout_history';
let workoutHistory = [];
try {
    const stored = JSON.parse(localStorage.getItem(historyKey));
    if (Array.isArray(stored)) workoutHistory = stored;
} catch (error) { console.warn('История недоступна', error); }
const formatNumber = n => n.toLocaleString('ru-RU', {maximumFractionDigits: 2});
function resultText(record) {
    return `${record.exercises} упражнений · ${record.sets} подходов · ${formatNumber(record.volume)} кг · +${record.xp} XP`;
}
function updateHistory() {
    updateProgress();
    const totalXP = workoutHistory.reduce((sum, record) => sum + record.xp, 0);
    const level = Math.floor(totalXP / 100) + 1;
    document.querySelector('.level-card h3').textContent = `⚡ Тренировочный уровень ${level}`;
    document.querySelector('.progress-fill').style.width = `${totalXP % 100}%`;
    document.querySelector('.level-card .subtitle').textContent = `${totalXP % 100} / 100 XP`;
    const container = document.getElementById('workout-history');
    container.replaceChildren();
    if (!workoutHistory.length) container.textContent = 'Пока нет завершённых тренировок';
    workoutHistory.slice().reverse().forEach(record => {
        const item = document.createElement('details');
        const heading = document.createElement('summary');
        heading.textContent = `${record.name} · ${new Date(record.date).toLocaleString('ru-RU')}`;
        const stats = document.createElement('p');
        stats.className = 'subtitle'; stats.textContent = resultText(record);
        item.append(heading, stats);
        record.results.forEach(exercise => {
            const p = document.createElement('p'); p.className = 'subtitle';
            p.textContent = exercise.name + ': ' + exercise.sets.map(set => `${set.weight} кг × ${set.reps}`).join(', ');
            item.append(p);
        });
        container.append(item);
    });
}
document.getElementById('finish-workout').addEventListener('click', () => {
    saveCurrentExercise();
    const results = workoutResults.map((sets, index) => ({name: exerciseLibrary[index].name, sets: sets.filter(set => set.done).map(set => ({weight: Number(set.weight), reps: Number(set.reps)}))})).filter(exercise => exercise.sets.length);
    const sets = results.flatMap(exercise => exercise.sets);
    if (!sets.length) { alert('Отметь хотя бы один выполненный подход.'); return; }
    if (!confirm('Завершить тренировку? Сохранятся только отмеченные подходы.')) return;
    const today = new Date().toDateString();
    const xp = workoutHistory.some(record => new Date(record.date).toDateString() === today) ? 0 : 50;
    const record = {planKey: activePlan, name: activeTitle, date: new Date().toISOString(), exercises: results.length, sets: sets.length, volume: sets.reduce((sum, set) => sum + set.weight * set.reps, 0), xp, results};
    try { localStorage.setItem(historyKey, JSON.stringify([...workoutHistory, record])); }
    catch (error) { alert('Не удалось сохранить тренировку. Данные не сброшены.'); return; }
    workoutHistory.push(record);
    clearInterval(restInterval); restInterval = null; restSeconds = defaultRestTime; restDuration = defaultRestTime;
    document.getElementById('timer-status').textContent = 'Ожидание подхода'; updateRestTimer();
    workoutResults.forEach((_, index) => { workoutResults[index] = Array.from({length: exerciseLibrary[index].setCount || 3}, () => ({weight: '', reps: '', done: false})); });
    currentExercise = 0; showExercise(); updateHistory();
    document.getElementById('summary-results').textContent = resultText(record);
    openScreen('workout-summary');
});
updateHistory();

function updateProgress() {
    const totals = document.getElementById('progress-totals');
    totals.replaceChildren();
    const sum = key => workoutHistory.reduce((n,r) => n + r[key],0);
    for (const [label,value] of [['Тренировки',workoutHistory.length],['Подходы',sum('sets')],['Объём, кг',sum('volume')],['XP тренировок',sum('xp')]]) {
        const card = document.createElement('div'); card.className='card';
        const h = document.createElement('h2'); h.textContent=formatNumber(value);
        const p = document.createElement('p'); p.className='subtitle'; p.textContent=label;
        card.append(h,p); totals.append(card);
    }
    const records = new Map();
    for (const r of workoutHistory) for (const e of r.results) for (const set of e.sets) {
        const best=records.get(e.name);
        if (!best || set.weight>best.weight || (set.weight===best.weight && set.reps>best.reps)) records.set(e.name,set);
    }
    const list=document.getElementById('personal-records'); list.replaceChildren();
    const select=document.getElementById('progress-exercise'); const previous=select.value; select.replaceChildren();
    for (const [name,best] of records) {
        const p=document.createElement('p'); p.className='record-line'; p.textContent=`${name}: ${formatNumber(best.weight)} кг × ${best.reps}`; list.append(p);
        const option=document.createElement('option'); option.value=name; option.textContent=name; select.append(option);
    }
    if (!records.size) list.textContent='Рекорды появятся после первой тренировки.';
    if(records.has(previous)) select.value=previous;
    select.disabled=!records.size;
    drawWeightChart();
}
function drawWeightChart() {
    const name=document.getElementById('progress-exercise').value;
    const chart=document.getElementById('weight-chart'); chart.replaceChildren();
    const points=workoutHistory.slice().sort((a,b)=>new Date(a.date)-new Date(b.date)).flatMap(r=>r.results.filter(e=>e.name===name && e.sets.length).map(e=>({date:r.date,weight:Math.max(...e.sets.map(s=>s.weight))}))).slice(-12);
    if(!points.length){chart.textContent='Пока нет данных.';return;}
    const max=Math.max(1,...points.map(p=>p.weight));
    for(const point of points){
        const row=document.createElement('div'); row.className='weight-chart-row';
        const label=document.createElement('span'); label.textContent=new Date(point.date).toLocaleDateString('ru-RU',{day:'2-digit',month:'2-digit'}); label.title=new Date(point.date).toLocaleString('ru-RU');
        const track=document.createElement('div'); track.className='weight-track';
        const bar=document.createElement('div'); bar.style.width=`${point.weight/max*100}%`; track.append(bar);
        const value=document.createElement('span'); value.textContent=formatNumber(point.weight)+' кг'; row.append(label,track,value); chart.append(row);
    }
}
document.getElementById('progress-exercise').addEventListener('change',drawWeightChart);

// Готовые программы: выбор тренировочного дня
const ex = (name, muscles) => ({name, muscles});
const squat = ex('Приседания со штангой','Ноги');
const bench = originalExercises[0];
const rowExercise = ex('Тяга горизонтального блока','Спина');
const pull = ex('Тяга верхнего блока','Спина');
const press = ex('Жим гантелей сидя','Плечи');
const dead = ex('Становая тяга','Задняя цепь');
const leg = ex('Жим ногами','Ноги');
const curl = ex('Сгибание рук с гантелями','Бицепс');
const rdl = ex('Румынская тяга','Задняя поверхность бедра');
const programs = {
 fullbody:{title:'Всё тело',description:'3 дня в неделю · чередуй A и B, оставляя дни отдыха',days:[['Всё тело A',[squat,bench,rowExercise]],['Всё тело B',[leg,press,pull]]]},
 muscle:{title:'Набор мышечной массы',description:'4 дня в неделю · верх и низ тела',days:[['Верх A',[bench,rowExercise,press,curl]],['Низ A',[squat,rdl,leg]],['Верх B',[originalExercises[1],pull,originalExercises[3],curl]],['Низ B',[leg,rdl,ex('Сгибание ног в тренажёре','Ноги')]]]},
 power:{title:'Развитие силы',description:'3 дня в неделю · базовые движения, без максимальных попыток',days:[['Сила A',[squat,bench,rowExercise]],['Сила B',[dead,press,pull]],['Сила C',[squat,bench,rowExercise]]]}
};
function selectSession(key,title,exercises){
 saveCurrentExercise();
 if(activePlan===key) return true;
 if(workoutResults.some(sets=>sets.some(s=>s.weight!==''||s.reps!==''||s.done)) && !confirm('Начать другую тренировку? Незавершённые подходы будут сброшены.')) return false;
 activePlan=key; activeTitle=title; exerciseLibrary=exercises.slice();
 workoutResults=exerciseLibrary.map(e=>Array.from({length:e.setCount || 3},()=>({weight:'',reps:'',done:false})));
 currentExercise=0;
 clearInterval(restInterval); restInterval=null; restDeadline=0; restSeconds=defaultRestTime; restDuration=defaultRestTime;
 document.getElementById('timer-status').textContent='Ожидание подхода'; updateRestTimer();
 document.getElementById('active-title').textContent=title; showExercise(); return true;
}
document.querySelectorAll('[data-program]').forEach(button=>button.addEventListener('click',()=>{
 const key=button.dataset.program, program=programs[key];
 document.getElementById('program-title').textContent=program.title;
 document.getElementById('program-description').textContent=program.description;
 const container=document.getElementById('program-days'); container.replaceChildren();
 program.days.forEach(([title,exercises],i)=>{
 const card=document.createElement('div'); card.className='card'; card.style.marginBottom='16px';
 const h=document.createElement('h2'); h.textContent=title; card.append(h);
 const list=document.createElement('ul'); exercises.forEach(e=>{const li=document.createElement('li');li.textContent=e.name;list.append(li);});card.append(list);
 const start=document.createElement('button');start.className='primary-button';start.textContent='Начать тренировку';start.addEventListener('click',()=>{if(selectSession(key+i,title,exercises)){openScreen('active-workout');navButtons.forEach(b=>b.classList.toggle('active',b.dataset.screen==='workouts'));}});card.append(start);container.append(card);
 });openScreen('program-detail');navButtons.forEach(b=>b.classList.toggle('active',b.dataset.screen==='workouts'));
}));

// EVOLIFT 0.5 — собственные тренировки
const customKey='evolift_custom_workouts';
let customPlans=[];
try {const saved=JSON.parse(localStorage.getItem(customKey));if(Array.isArray(saved))customPlans=saved;} catch(e){console.warn(e);}
const catalog=[...new Map([...originalExercises,...Object.values(programs).flatMap(p=>p.days.flatMap(d=>d[1]))].map(e=>[e.name,e])).values()];
let editingId=null;
const customRows=document.getElementById('custom-rows');
function customButton(text,fn){const b=document.createElement('button');b.className='outline-button';b.textContent=text;b.addEventListener('click',fn);return b;}
function addCustomRow(exercise={name:'',setCount:3}){
 if(customRows.children.length>=30)return;
 const row=document.createElement('div');row.className='custom-row';
 const select=document.createElement('select');select.setAttribute('aria-label','Упражнение из библиотеки');
 for(const name of ['',...catalog.map(e=>e.name)]){const o=document.createElement('option');o.value=name;o.textContent=name||'Своё упражнение / выбрать';select.append(o);}
 const name=document.createElement('input');name.placeholder='Название упражнения';name.maxLength=100;name.value=exercise.name;name.setAttribute('aria-label','Название упражнения');
 if(catalog.some(e=>e.name===exercise.name))select.value=exercise.name;
 select.addEventListener('change',()=>{if(select.value)name.value=select.value;});name.addEventListener('input',()=>{select.value=catalog.some(e=>e.name===name.value)?name.value:'';});
 const label=document.createElement('label');label.textContent='Подходы';const count=document.createElement('input');count.type='number';count.min=1;count.max=20;count.step=1;count.value=exercise.setCount||3;label.append(count);
 row.append(select,name,label,customButton('Удалить упражнение',()=>row.remove()));customRows.append(row);
}
function openCustomEditor(plan){editingId=plan?.id||null;document.getElementById('custom-name').value=plan?.title||'';customRows.replaceChildren();(plan?.exercises||[{name:'',setCount:3}]).forEach(addCustomRow);openScreen('custom-editor');}
function persistCustom(next){try{localStorage.setItem(customKey,JSON.stringify(next));customPlans=next;return true;}catch(e){alert('Не удалось сохранить. Попробуй снова.');return false;}}
function renderCustomPlans(){const list=document.getElementById('custom-list');list.replaceChildren();if(!customPlans.length)list.textContent='Пока нет своих тренировок.';for(const plan of customPlans){const card=document.createElement('div');card.className='card custom-plan';const title=document.createElement('h3');title.textContent=plan.title;const desc=document.createElement('p');desc.className='subtitle';desc.textContent=plan.exercises.map(e=>`${e.name} · ${e.setCount} подх.`).join(' / ');const start=customButton('Начать тренировку',()=>{if(selectSession('custom-'+plan.id+'-'+plan.revision,plan.title,plan.exercises)){openScreen('active-workout');navButtons.forEach(b=>b.classList.toggle('active',b.dataset.screen==='workouts'));}});start.className='primary-button';card.append(title,desc,start,customButton('Редактировать',()=>openCustomEditor(plan)),customButton('Удалить',()=>{if(confirm('Удалить шаблон? История тренировок останется.')&&persistCustom(customPlans.filter(p=>p.id!==plan.id)))renderCustomPlans();}));list.append(card);}}
document.getElementById('custom-workout').addEventListener('click',()=>openCustomEditor(null));
document.getElementById('custom-add').addEventListener('click',()=>addCustomRow());
document.getElementById('custom-save').addEventListener('click',()=>{const title=document.getElementById('custom-name').value.trim();const exercises=[];for(const row of customRows.children){const [name,count]=row.querySelectorAll('input');const n=name.value.trim();if(!n||!count.value||!count.checkValidity()){alert('Заполни название и количество подходов от 1 до 20.');return;}const known=catalog.find(e=>e.name.toLowerCase()===n.toLowerCase());exercises.push({name:known?.name||n,muscles:known?.muscles||'Своё упражнение',setCount:Number(count.value)});}if(!title||!exercises.length){alert('Укажи название и добавь упражнение.');return;}if(new Set(exercises.map(e=>e.name.toLowerCase())).size!==exercises.length){alert('Не добавляй одно упражнение дважды: увеличь количество подходов.');return;}const old=customPlans.find(p=>p.id===editingId);const plan={id:old?.id||Date.now().toString(36)+Math.random().toString(36).slice(2),revision:(old?.revision||0)+1,title,exercises};const next=old?customPlans.map(p=>p.id===old.id?plan:p):[...customPlans,plan];if(persistCustom(next)){renderCustomPlans();openScreen('workouts');}});
renderCustomPlans();

// EVOLIFT 0.6 — календарь
const calendarKey='evolift_calendar';
let calendarPlans={};
try {const saved=JSON.parse(localStorage.getItem(calendarKey));if(saved && typeof saved==='object' && !Array.isArray(saved))calendarPlans=saved;}catch(e){console.warn(e);}
function dayKey(d){return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;}
let calendarMonth=new Date();calendarMonth.setDate(1);
let calendarDay=dayKey(new Date());
function calendarOptions(){return [{key:'rest',title:'День отдыха'},{key:'default',title:'Грудь и трицепс',exercises:originalExercises},...Object.entries(programs).flatMap(([key,p])=>p.days.map(([title,exercises],i)=>({key:key+i,title,exercises}))),...customPlans.map(p=>({key:'custom-'+p.id+'-'+p.revision,title:p.title,exercises:p.exercises}))];}
function saveCalendar(next){try{localStorage.setItem(calendarKey,JSON.stringify(next));calendarPlans=next;renderCalendar();}catch(e){alert('Не удалось сохранить расписание.');}}
function renderCalendar(){
 const year=calendarMonth.getFullYear(),month=calendarMonth.getMonth();
 document.getElementById('cal-month').textContent=calendarMonth.toLocaleDateString('ru-RU',{month:'long',year:'numeric'});
 const grid=document.getElementById('cal-grid');grid.replaceChildren();
 const history=workoutHistory.filter(r=>!isNaN(new Date(r.date))).map(r=>({...r,day:dayKey(new Date(r.date))}));
 for(const name of ['Пн','Вт','Ср','Чт','Пт','Сб','Вс']){const el=document.createElement('span');el.textContent=name;grid.append(el);}
 for(let i=0;i<(calendarMonth.getDay()+6)%7;i++)grid.append(document.createElement('span'));
 for(let i=1;i<=new Date(year,month+1,0).getDate();i++){
 const key=dayKey(new Date(year,month,i));const b=document.createElement('button');b.textContent=i;b.className='cal-day';const plan=calendarPlans[key];const done=history.some(r=>r.day===key);if(done)b.classList.add('cal-done');else if(plan)b.classList.add(plan.key==='rest'?'cal-rest':'cal-plan');if(key===calendarDay)b.classList.add('cal-selected');if(key===dayKey(new Date()))b.classList.add('cal-today');b.setAttribute('aria-label',key+(done?' выполнено':plan?' '+plan.title:''));b.setAttribute('aria-pressed',String(key===calendarDay));b.onclick=()=>{calendarDay=key;renderCalendar();};grid.append(b);
 }
 document.getElementById('cal-date').textContent=new Date(calendarDay+'T12:00:00').toLocaleDateString('ru-RU',{day:'numeric',month:'long',year:'numeric'});
 const details=document.getElementById('cal-details');details.replaceChildren();const plan=calendarPlans[calendarDay];
 function line(text){const p=document.createElement('p');p.textContent=text;details.append(p);}
 if(plan){line('План: '+plan.title);if(plan.exercises){const b=customButton('Начать тренировку',()=>{if(selectSession(plan.key,plan.title,plan.exercises)){openScreen('active-workout');navButtons.forEach(n=>n.classList.toggle('active',n.dataset.screen==='workouts'));}});details.append(b);}}
 for(const r of history.filter(r=>r.day===calendarDay))line('✓ '+r.name+' · '+resultText(r));
 if(!details.children.length)line('Нет тренировок и планов.');
 const select=document.getElementById('cal-choice');select.replaceChildren();const options=calendarOptions();if(plan&&!options.some(o=>o.key===plan.key))options.push(plan);for(const option of options){const o=document.createElement('option');o.value=option.key;o.textContent=option.title;select.append(o);}select.value=plan?.key||'rest';document.getElementById('cal-remove').disabled=!plan;
}
function shiftCalendar(delta){calendarMonth=new Date(calendarMonth.getFullYear(),calendarMonth.getMonth()+delta,1);calendarDay=dayKey(calendarMonth);renderCalendar();}
document.getElementById('cal-prev').onclick=()=>shiftCalendar(-1);document.getElementById('cal-next').onclick=()=>shiftCalendar(1);
document.getElementById('cal-save').onclick=()=>{const key=document.getElementById('cal-choice').value;const plan=calendarOptions().find(o=>o.key===key)||calendarPlans[calendarDay];if(plan)saveCalendar({...calendarPlans,[calendarDay]:JSON.parse(JSON.stringify(plan))});};
document.getElementById('cal-remove').onclick=()=>{const next={...calendarPlans};delete next[calendarDay];saveCalendar(next);};

// EVOLIFT 0.7 — дневник питания
(()=>{
const $=id=>document.getElementById(id);
const keys=['kcal','protein','fat','carbs'], labels=['Калории, ккал','Белки, г','Жиры, г','Углеводы, г'];
const meals=['Завтрак','Обед','Ужин','Перекус'];
const storage='evolift_food_v1';
let state={goals:{kcal:2800,protein:150,fat:80,carbs:370},entries:[]};
try{const v=JSON.parse(localStorage.getItem(storage));if(v&&Array.isArray(v.entries)&&keys.every(k=>Number.isFinite(v.goals?.[k])&&v.goals[k]>0))state=v;}catch(e){console.warn(e);}
let editing=null;
const date=$('food-date');date.value=dayKey(new Date());
function persist(next){try{localStorage.setItem(storage,JSON.stringify(next));state=next;return true;}catch(e){alert('Не удалось сохранить данные питания.');return false;}}
function fields(container,prefix,goal){keys.forEach((k,i)=>{const label=document.createElement('label');label.textContent=labels[i];const input=document.createElement('input');input.id=prefix+k;input.type='number';input.min=goal?'1':'0';input.max=goal?'20000':k==='kcal'?'1000':'100';input.step='any';input.required=true;if(goal)input.value=state.goals[k];label.append(input);$(container).append(label);});}
fields('food-fields','food-',false);fields('food-goal-fields','goal-',true);
const fmt=n=>Number(n.toFixed(1)).toLocaleString('ru-RU');
function portion(e,k){return e[k]*e.grams/100;}
function totals(day){return Object.fromEntries(keys.map(k=>[k,state.entries.filter(e=>e.day===day).reduce((a,e)=>a+portion(e,k),0)]));}
function home(){const t=totals(dayKey(new Date()));$('food-home-total').textContent=fmt(t.kcal)+' ккал';$('food-home-goal').textContent='из '+fmt(state.goals.kcal)+' ккал';}
function read(){return Object.fromEntries(keys.map(k=>[k,Number($('food-'+k).value)]));}
function preview(){const valid=$('food-grams').value!==''&&keys.every(k=>$('food-'+k).value!==''&&$('food-'+k).checkValidity())&&$('food-grams').checkValidity();const e={...read(),grams:Number($('food-grams').value)};$('food-preview').textContent=valid?keys.map((k,i)=>labels[i]+': '+fmt(portion(e,k))).join(' · '):'Укажи вес и все значения КБЖУ.';}
function reset(){editing=null;$('food-form').reset();$('food-form-title').textContent='Добавить продукт';$('food-submit').textContent='Добавить в дневник';$('food-cancel').hidden=true;preview();}
function render(){const t=totals(date.value),box=$('food-totals');box.replaceChildren();keys.forEach((k,i)=>{const p=document.createElement('p');p.textContent=labels[i]+': '+fmt(t[k])+' / '+fmt(state.goals[k]);const bar=document.createElement('progress');bar.max=state.goals[k];bar.value=Math.min(t[k],bar.max);bar.setAttribute('aria-label',labels[i]);box.append(p,bar);});const list=$('food-meals');list.replaceChildren();meals.forEach(meal=>{const card=document.createElement('div');card.className='card food-card';const title=document.createElement('h2');title.textContent=meal;card.append(title);const entries=state.entries.filter(e=>e.day===date.value&&e.meal===meal);if(!entries.length){const p=document.createElement('p');p.className='subtitle';p.textContent='Нет записей';card.append(p);}entries.forEach(e=>{const row=document.createElement('div');row.className='food-entry';const name=document.createElement('strong');name.textContent=e.name+' · '+fmt(e.grams)+' г';const info=document.createElement('p');info.className='subtitle';info.textContent=keys.map((k,i)=>labels[i]+': '+fmt(portion(e,k))).join(' · ');const edit=document.createElement('button');edit.className='outline-button';edit.textContent='Изменить';edit.onclick=()=>{editing=e.id;$('food-name').value=e.name;$('food-meal').value=e.meal;$('food-grams').value=e.grams;keys.forEach(k=>$('food-'+k).value=e[k]);$('food-form-title').textContent='Редактировать продукт';$('food-submit').textContent='Сохранить изменения';$('food-cancel').hidden=false;preview();$('food-form-title').scrollIntoView({block:'center'});};const del=document.createElement('button');del.className='outline-button';del.textContent='Удалить';del.onclick=()=>{if(confirm('Удалить запись?')&&persist({...state,entries:state.entries.filter(x=>x.id!==e.id)})){if(editing===e.id)reset();render();}};const actions=document.createElement('div');actions.className='food-grid';actions.append(edit,del);row.append(name,info,actions);card.append(row);});list.append(card);});home();}
$('food-form').addEventListener('input',preview);
$('food-form').onsubmit=ev=>{ev.preventDefault();const name=$('food-name').value.trim();if(!name||!date.value){alert('Укажи название и дату.');return;}const e={id:editing||Date.now().toString(36)+Math.random().toString(36).slice(2),day:date.value,meal:$('food-meal').value,name,grams:Number($('food-grams').value),...read()};if(persist({...state,entries:[...state.entries.filter(x=>x.id!==e.id),e]})){rememberFood(e);reset();render();}};
$('food-goals').onsubmit=ev=>{ev.preventDefault();const goals=Object.fromEntries(keys.map(k=>[k,Number($('goal-'+k).value)]));if(persist({...state,goals}))render();};
$('food-cancel').onclick=reset;date.onchange=()=>{reset();render();};$('food-today').onclick=()=>{date.value=dayKey(new Date());reset();render();};setInterval(home,60000);reset();render();
// EVOLIFT 0.8 — каталог продуктов
const dbKey='evolift_product_db';
let db={mine:[],recent:[],fav:[]};try{const x=JSON.parse(localStorage.getItem(dbKey));if(x&&['mine','recent','fav'].every(k=>Array.isArray(x[k])))db=x;}catch(e){}
const builtin=[['Куриная грудка сырая',113,23.6,1.9,0],['Рис варёный',130,2.7,.3,28],['Гречка варёная',110,4.2,1.1,21.3],['Творог 5%',121,17,5,2],['Яйцо куриное',157,12.7,11.5,.7],['Банан',89,1.1,.3,22.8],['Овсяные хлопья сухие',370,13,7,62],['Молоко 2,5%',52,3,2.5,4.7],['Макароны варёные',158,5.8,.9,30.9],['Картофель варёный',87,1.9,.1,20.1],['Яблоко',52,.3,.2,14],['Миндаль',579,21,50,22],['Тунец в собственном соку',116,26,1,0],['Йогурт натуральный',60,4,3,4],['Сывороточный протеин (пример)',400,75,7,9,true],['Протеиновый батончик (пример)',350,25,12,35,true]].map(([name,kcal,protein,fat,carbs,sport])=>({name,kcal,protein,fat,carbs,sport,source:'Ориентировочные значения'}));
builtin.push(...[["Рис белый сухой", 365.0, 7.1, 0.7, 80.0], ["Рис бурый сухой", 370.0, 7.9, 2.9, 77.0], ["Рис бурый варёный", 123.0, 2.7, 1.0, 25.6], ["Рис басмати сухой", 350.0, 8.0, 1.0, 77.0], ["Рис басмати варёный", 121.0, 3.5, 0.4, 25.0], ["Рис жасмин сухой", 360.0, 7.0, 0.7, 80.0], ["Рис жасмин варёный", 130.0, 2.7, 0.3, 28.0], ["Рис пропаренный сухой", 374.0, 7.5, 1.0, 81.0], ["Рис пропаренный варёный", 123.0, 2.9, 0.4, 26.0], ["Рис дикий сухой", 357.0, 14.7, 1.1, 75.0], ["Рис дикий варёный", 101.0, 4.0, 0.3, 21.0], ["Гречка сухая", 343.0, 13.3, 3.4, 71.5], ["Булгур сухой", 342.0, 12.3, 1.3, 76.0], ["Булгур варёный", 83.0, 3.1, 0.2, 18.6], ["Киноа сухая", 368.0, 14.1, 6.1, 64.0], ["Киноа варёная", 120.0, 4.4, 1.9, 21.3], ["Перловка сухая", 352.0, 9.9, 1.2, 78.0], ["Перловка варёная", 123.0, 2.3, 0.4, 28.0], ["Пшено сухое", 378.0, 11.0, 4.2, 73.0], ["Пшено варёное", 119.0, 3.5, 1.0, 24.0], ["Овсяная каша на воде", 71.0, 2.5, 1.5, 12.0], ["Макароны сухие", 371.0, 13.0, 1.5, 75.0], ["Макароны цельнозерновые сухие", 348.0, 14.0, 2.5, 72.0], ["Макароны цельнозерновые варёные", 149.0, 6.0, 1.7, 30.0], ["Куриная грудка приготовленная без масла", 165.0, 31.0, 3.6, 0.0], ["Индейка грудка сырая", 114.0, 24.0, 1.5, 0.0], ["Индейка грудка приготовленная", 147.0, 30.0, 2.0, 0.0], ["Говядина постная сырая", 137.0, 21.0, 5.0, 0.0], ["Свинина вырезка сырая", 120.0, 22.0, 3.5, 0.0], ["Лосось сырой", 208.0, 20.0, 13.0, 0.0], ["Треска сырая", 82.0, 18.0, 0.7, 0.0], ["Минтай сырой", 92.0, 19.0, 1.0, 0.0], ["Скумбрия сырая", 205.0, 19.0, 14.0, 0.0], ["Тунец сырой", 109.0, 24.0, 0.5, 0.0], ["Творог 0%", 72.0, 16.0, 0.2, 2.0], ["Творог 9%", 159.0, 16.0, 9.0, 3.0], ["Молоко 1.5%", 44.0, 3.0, 1.5, 4.7], ["Молоко 3.2%", 60.0, 3.0, 3.2, 4.7], ["Кефир 1%", 40.0, 3.0, 1.0, 4.0], ["Кефир 2.5%", 53.0, 3.0, 2.5, 4.0], ["Йогурт греческий 0%", 59.0, 10.0, 0.4, 3.6], ["Огурец свежий", 15.0, 0.7, 0.1, 3.6], ["Помидор свежий", 18.0, 0.9, 0.2, 3.9], ["Морковь сырая", 41.0, 0.9, 0.2, 9.6], ["Морковь варёная", 35.0, 0.8, 0.2, 8.2], ["Брокколи сырая", 34.0, 2.8, 0.4, 6.6], ["Брокколи варёная", 35.0, 2.4, 0.4, 7.2], ["Брокколи замороженная", 26.0, 2.8, 0.3, 4.8], ["Картофель сырой", 77.0, 2.0, 0.1, 17.0], ["Капуста белокочанная", 25.0, 1.3, 0.1, 5.8], ["Апельсин", 47.0, 0.9, 0.1, 12.0], ["Груша", 57.0, 0.4, 0.1, 15.0], ["Киви", 61.0, 1.1, 0.5, 15.0], ["Клубника", 32.0, 0.7, 0.3, 7.7], ["Черника", 57.0, 0.7, 0.3, 14.5], ["Арахис", 567.0, 26.0, 49.0, 16.0], ["Кешью", 553.0, 18.0, 44.0, 30.0], ["Грецкий орех", 654.0, 15.0, 65.0, 14.0], ["Семена чиа", 486.0, 17.0, 31.0, 42.0], ["Семена подсолнечника", 584.0, 21.0, 51.0, 20.0], ["Чечевица сухая", 352.0, 25.0, 1.0, 63.0], ["Чечевица варёная", 116.0, 9.0, 0.4, 20.0], ["Нут сухой", 378.0, 20.0, 6.0, 63.0], ["Нут варёный", 164.0, 9.0, 2.6, 27.0], ["Масло оливковое", 884.0, 0.0, 100.0, 0.0], ["Хлеб ржаной", 259.0, 8.5, 3.3, 48.0], ["Авокадо", 160.0, 2.0, 14.7, 8.5]].map(([name,kcal,protein,fat,carbs])=>({name,kcal,protein,fat,carbs,source:'Ориентировочные значения · проверь упаковку'})));
let remote=[],requestId=0;
const normalizeFood=s=>s.toLowerCase().replace(/ё/g,'е').replace(/[^а-яa-z0-9]+/g,' ').trim();
const foodMatches=(name,q)=>normalizeFood(q).split(' ').every(t=>normalizeFood(name).includes(t));
const identity=p=>JSON.stringify([p.name,...keys.map(k=>p[k])]);
function saveDb(){try{localStorage.setItem(dbKey,JSON.stringify(db));return true;}catch(e){alert('Не удалось сохранить личную базу.');return false;}}
function rememberFood(e){const p={name:e.name,...Object.fromEntries(keys.map(k=>[k,e[k]])),source:'Из дневника'};db.recent=[p,...db.recent.filter(x=>identity(x)!==identity(p))].slice(0,50);saveDb();renderDb();}
function pick(p){$('db-panel').open=false;reset();$('food-name').value=p.name;keys.forEach(k=>$('food-'+k).value=p[k]);$('food-grams').value=p.grams||100;preview();$('food-form-title').scrollIntoView({block:'center'});}
const extraIds=['category','state','macro','source','sort'];
function foodCategory(p){const n=normalizeFood(p.name);const patterns=[/рис|греч|булгур|киноа|перлов|пшен|овся|макарон|кускус|круп/,/курин|индей|говя|свинин|яйц|мясо/,/лосос|треск|минта|скумбр|тунец|рыба/,/творог|молоко|кефир|йогурт|сыр |сыр$|сметан/,/огур|помид|морков|брокк|картоф|капуст|чечев|нут |нут$|фасол|овощ/,/банан|яблок|апельс|груш|киви|клубник|черник|ягод|авокад/,/арахис|кешью|орех|миндал|семен/,/напит|сок |чай |кофе/,/protein|протеин|bombbar|exponenta|экспонента|chikalab|snaq|maxler|батончик/,/суп|салат|плов|блюдо/];if(p.source==='Сохранённое блюдо')return 10;if(p.sport||patterns[8].test(n))return 9;const i=patterns.findIndex(r=>r.test(n));return i<0?11:i+1;}
function foodState(p){const n=normalizeFood(p.name);if(/сух[оаи]|dry/.test(n))return 1;if(/сырой|сырая|сырое|сырые|свеж|raw/.test(n))return 2;if(/варен|отвар|каша на воде|boiled/.test(n))return 3;if(/жарен|fried/.test(n))return 4;if(/запеч|baked/.test(n))return 5;if(/приготовлен|cooked/.test(n))return 6;if(/заморож|frozen/.test(n))return 7;return 8;}
function filterFoods(list){const [c,t,m,src,sort]=extraIds.map(k=>Number($('db-'+k).value));let out=list.filter(p=>(!c||foodCategory(p)===c)&&(!t||foodState(p)===t)&&(!m||[true,p.protein>=15,p.kcal<=100,p.fat<=3,p.carbs<=5][m])&&(!src||(src===1?String(p.source).startsWith('Ориентировочные'):src===2?String(p.source).startsWith('Open Food Facts'):db.mine.some(x=>identity(x)===identity(p)))));const cmp=[null,(a,b)=>a.name.localeCompare(b.name,'ru'),(a,b)=>a.kcal-b.kcal,(a,b)=>b.kcal-a.kcal,(a,b)=>b.protein-a.protein,(a,b)=>a.fat-b.fat,(a,b)=>a.carbs-b.carbs][sort];if(cmp)out.sort(cmp);$('db-count').textContent=`Найдено: ${out.length}${out.length>100?' · показано 100':''}`;return out;}
extraIds.forEach(k=>$('db-'+k).addEventListener('change',renderDb));$('db-clear').onclick=()=>{extraIds.forEach(k=>$('db-'+k).value='0');$('db-filter').value='all';renderDb();};
function renderDb(){const q=$('db-query').value.trim().toLowerCase(),f=$('db-filter').value;let list=f==='fav'?db.fav:f==='recent'?db.recent:f==='mine'?db.mine:[...remote,...db.mine,...builtin];if(f==='sport')list=list.filter(p=>p.sport||/protein|протеин|bombbar|exponenta|chikalab|snaq|экспонента/i.test(p.name));list=[...new Map(list.map(p=>[identity(p),p])).values()].filter(p=>foodMatches(p.name,q)||remote.includes(p));list=filterFoods(list);const box=$('db-results');box.replaceChildren();if(!list.length)box.textContent='Нет продуктов. Попробуй внешний поиск или добавь свой.';list.slice(0,100).forEach(p=>{const row=document.createElement('div');row.className='food-entry';const title=document.createElement('strong');title.textContent=p.name;const info=document.createElement('p');info.className='subtitle';info.textContent=`${p.kcal} ккал · Б ${p.protein} · Ж ${p.fat} · У ${p.carbs} / 100 г · ${p.source||'Личная база'}`;const fav=customButton(db.fav.some(x=>identity(x)===identity(p))?'★ Избранное':'☆ В избранное',()=>{db.fav=db.fav.some(x=>identity(x)===identity(p))?db.fav.filter(x=>identity(x)!==identity(p)):[...db.fav,p];saveDb();renderDb();});row.append(title,info,customButton('Выбрать',()=>pick(p)),fav);if(f==='mine')row.append(customButton('Удалить из базы',()=>{db.mine=db.mine.filter(x=>identity(x)!==identity(p));saveDb();renderDb();}));box.append(row);});}
let searchDelay; $('db-query').oninput=()=>{clearTimeout(searchDelay);remote=[];requestId++;$('db-status').textContent='';renderDb();if($('db-query').value.trim().length>=2&&['all','sport'].includes($('db-filter').value))searchDelay=setTimeout(()=>lookup(),1000);};$('db-filter').onchange=renderDb;
function own(p){db.mine=[p,...db.mine.filter(x=>identity(x)!==identity(p))];if(saveDb()){$('db-filter').value='mine';$('db-query').value='';renderDb();}}
$('db-save').onclick=()=>{const name=$('food-name').value.trim();if(!name||!keys.every(k=>$('food-'+k).value!==''&&$('food-'+k).checkValidity())){alert('Укажи название и КБЖУ на 100 г.');return;}own({name,...read(),source:'Личная база'});};
$('db-recipe').onclick=()=>{const entries=state.entries.filter(e=>e.day===date.value&&e.meal===$('food-meal').value);const grams=entries.reduce((a,e)=>a+e.grams,0);if(!grams){alert('Сначала добавь продукты в выбранный приём пищи.');return;}const name=prompt('Название блюда (вес равен сумме записанных порций)');if(!name?.trim())return;own({name:name.trim().slice(0,100),grams,...Object.fromEntries(keys.map(k=>[k,Number((entries.reduce((a,e)=>a+portion(e,k),0)*100/grams).toFixed(3))])),source:'Сохранённое блюдо'});};
function convert(p){const n=p.nutriments||{},name=[p.product_name_ru||p.product_name,p.brands].filter(Boolean).join(' · ').slice(0,100);const vals=[n['energy-kcal_100g'],n.proteins_100g,n.fat_100g,n.carbohydrates_100g];if(!name||vals.some((v,i)=>v===null||v===undefined||v===''||!Number.isFinite(Number(v))||Number(v)<0||Number(v)>(i?100:1000)))return null;return {name,...Object.fromEntries(keys.map((k,i)=>[k,Number(vals[i])])),source:'Open Food Facts · проверь этикетку'};}
async function lookup(code){const id=++requestId;$('db-status').textContent='Загрузка…';try{const fields='product_name,product_name_ru,brands,nutriments,code';const url=code?`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=${fields}`:`https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent($('db-query').value.trim())}&search_simple=1&action=process&json=1&page_size=40&fields=${fields}`;const response=await fetch(url,{signal:AbortSignal.timeout(15000)});if(!response.ok)throw Error(response.status);const data=await response.json();if(id!==requestId)return;remote=(code?[data.product]:data.products||[]).filter(Boolean).map(convert).filter(Boolean);if(code){$('db-filter').value='all';extraIds.forEach(k=>$('db-'+k).value='0');}$('db-status').textContent=remote.length?'Найдено: '+remote.length+' · данные Open Food Facts':'Во внешней базе нет совпадений с полным КБЖУ. Встроенные результаты остаются доступны.';renderDb();if(code&&remote.length)pick(remote[0]);}catch(e){if(id===requestId)$('db-status').textContent='Внешняя база недоступна. Проверь интернет или введи данные вручную.';}}
$('db-search').onclick=()=>{clearTimeout(searchDelay);if($('db-query').value.trim().length<2){alert('Введи минимум два символа.');return;}lookup();};$('db-lookup').onclick=()=>{clearTimeout(searchDelay);const code=$('db-code').value.trim();if(!/^\d{8,14}$/.test(code)){alert('Введи 8–14 цифр штрихкода.');return;}lookup(code);};
let stream=null,scanToken=0;function stopScan(){scanToken++;if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;$('db-video').srcObject=null;$('db-video').hidden=true;$('db-stop').hidden=true;}
$('db-panel').addEventListener('toggle',()=>{if(!$('db-panel').open)stopScan();});$('db-stop').onclick=stopScan;document.addEventListener('visibilitychange',()=>{if(document.hidden)stopScan();});document.querySelectorAll('.nav-button').forEach(b=>b.addEventListener('click',()=>{if(b.dataset.screen!=='nutrition')stopScan();}));
$('db-camera').onclick=async()=>{stopScan();if(!window.BarcodeDetector||!navigator.mediaDevices?.getUserMedia){$('db-status').textContent='Сканер не поддерживается браузером. Введи цифры вручную.';return;}const token=scanToken;try{const formats=(await BarcodeDetector.getSupportedFormats()).filter(f=>['ean_13','ean_8','upc_a','upc_e','itf'].includes(f));if(!formats.length)throw Error('formats');const detector=new BarcodeDetector({formats});const camera=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});if(token!==scanToken){camera.getTracks().forEach(t=>t.stop());return;}stream=camera;const v=$('db-video');v.srcObject=stream;v.hidden=false;$('db-stop').hidden=false;await v.play();async function scan(){if(token!==scanToken)return;try{const found=await detector.detect(v);if(token!==scanToken)return;if(found.length){$('db-code').value=found[0].rawValue;stopScan();$('db-lookup').click();return;}}catch(e){}setTimeout(scan,250);}scan();}catch(e){if(token===scanToken){stopScan();$('db-status').textContent='Не удалось открыть камеру. Используй ручной ввод.';}}};
renderDb();
})();

// v0.9: personal profile and wellness
(()=>{
const el=id=>document.getElementById(id), today=()=>dayKey(new Date());
const key='evolift_wellness_v1';
let data={profile:{name:'',age:'',height:'',target:'Не выбрана',experience:'Не указан',water:2500,sleep:8},sleep:{},weight:{}};
try{const old=JSON.parse(localStorage.getItem(key));if(old?.profile&&old.sleep&&old.weight)data=old;}catch(e){}
function save(next){try{localStorage.setItem(key,JSON.stringify(next));data=next;return true;}catch(e){alert('Не удалось сохранить данные');return false;}}
if(!data.profile.name){data.profile.name=String(window.Telegram?.WebApp?.initDataUnsafe?.user?.first_name||'').trim().slice(0,40);}
const fields=['name','age','height','target','experience','water','sleep'];
function profile(){fields.forEach(k=>el('personal-'+k).value=data.profile[k]);el('personal-greeting').textContent=data.profile.name?'Привет, '+data.profile.name+'! 👋':'Привет! 👋';waterGoal=Number(data.profile.water)||2500;el('home-water-goal').textContent='из '+(waterGoal/1000).toLocaleString('ru-RU')+' л';el('water-goal-label').textContent='из '+waterGoal+' мл';updateWater();}
el('personal-form').onsubmit=e=>{e.preventDefault();const p=Object.fromEntries(fields.map(k=>[k,el('personal-'+k).value.trim()]));if(!p.name)return;p.water=Number(p.water);p.sleep=Number(p.sleep);if(save({...data,profile:p})){profile();renderWell();alert('Профиль сохранён');}};
const metrics=['quality','energy','fatigue','feeling'];metrics.forEach(k=>{for(let i=1;i<=5;i++){const o=document.createElement('option');o.value=i;o.textContent=i+' / 5'+(i===1?' — низкий':i===5?' — высокий':'');el('well-'+k).append(o);}});
function minutes(a,b){if(!a||!b)return 0;const m=t=>{const [h,n]=t.split(':').map(Number);return h*60+n;};return (m(b)-m(a)+1440)%1440;}
function duration(n){return Math.floor(n/60)+' ч '+n%60+' мин';}
function preview(){const n=minutes(el('well-bed').value,el('well-wake').value);el('well-duration').textContent=n?duration(n)+' · цель '+data.profile.sleep+' ч':'Укажи разные времена сна и пробуждения';}
function loadWell(){const r=data.sleep[el('well-date').value];el('well-bed').value=r?.bed||'';el('well-wake').value=r?.wake||'';metrics.forEach(k=>el('well-'+k).value=r?.[k]||3);preview();renderWell();}
function line(box,txt,action){const row=document.createElement('div');row.className='food-entry';const p=document.createElement('p');p.textContent=txt;row.append(p);if(action){const b=document.createElement('button');b.type='button';b.className='outline-button';b.textContent='Удалить';b.onclick=action;row.append(b);}box.append(row);}
function renderWell(){const r=data.sleep[el('well-date').value],t=data.sleep[today()];el('well-home').textContent=t?duration(t.minutes)+' сна · энергия '+t.energy+'/5':'Нет записи за сегодня';el('well-advice').textContent=!r?'Заполни дневник, чтобы увидеть подсказку.':r.energy<=2||r.fatigue>=4||r.feeling<=2||r.minutes<Number(data.profile.sleep)*60?'По твоей самооценке стоит рассмотреть отдых или более лёгкую нагрузку. При боли или плохом самочувствии не тренируйся через силу.':'По самооценке нет явных признаков высокой усталости. Ориентируйся на самочувствие и запланированный отдых.';const box=el('well-history');box.replaceChildren();Object.keys(data.sleep).sort().reverse().forEach(d=>{const x=data.sleep[d];line(box,d+' · '+duration(x.minutes)+' · качество '+x.quality+'/5 · энергия '+x.energy+'/5');});if(!box.children.length)box.textContent='Пока нет записей';preview();}
el('well-date').value=today();el('well-date').max=today();el('well-date').onchange=loadWell;['bed','wake'].forEach(k=>el('well-'+k).oninput=preview);
el('well-form').onsubmit=e=>{e.preventDefault();const bed=el('well-bed').value,wake=el('well-wake').value,n=minutes(bed,wake),d=el('well-date').value;if(!n){alert('Время сна и пробуждения должно отличаться');return;}const r={bed,wake,minutes:n,...Object.fromEntries(metrics.map(k=>[k,Number(el('well-'+k).value)]))};if(save({...data,sleep:{...data.sleep,[d]:r}}))renderWell();};
el('well-delete').onclick=()=>{const sleep={...data.sleep};if(!sleep[el('well-date').value]||!confirm('Удалить запись сна?'))return;delete sleep[el('well-date').value];if(save({...data,sleep}))loadWell();};
function renderWeight(){const box=el('body-history');box.replaceChildren();Object.keys(data.weight).sort().reverse().forEach(d=>line(box,d+' · '+data.weight[d]+' кг',()=>{if(!confirm('Удалить запись веса?'))return;const weight={...data.weight};delete weight[d];if(save({...data,weight}))renderWeight();}));if(!box.children.length)box.textContent='Пока нет записей';}
el('body-date').value=today();el('body-date').max=today();el('body-date').onchange=()=>el('body-weight').value=data.weight[el('body-date').value]||'';el('body-form').onsubmit=e=>{e.preventDefault();if(save({...data,weight:{...data.weight,[el('body-date').value]:Number(el('body-weight').value)}}))renderWeight();};
profile();loadWell();renderWeight();el('body-date').onchange();
})();

// v1.0: Telegram presentation and onboarding (not authentication)
(()=>{
 const tg=window.Telegram?.WebApp;
 if(tg){for(const [method,args] of [['setHeaderColor',['#0A0C0E']],['setBackgroundColor',['#0A0C0E']],['setBottomBarColor',['#0A0C0E']],['expand',[]],['ready',[]]]){try{tg[method]?.(...args);}catch(e){}}}
 const el=id=>document.getElementById(id), dialog=el('intro-dialog'), key='evolift_intro_v1';
 const slides=[['⚡','Добро пожаловать в EVOLIFT','Тренируйся, следи за питанием и становись сильнее в своём темпе.'],['🏋️','Тренировки','Выбери готовую программу или создай свою. Записывай подходы, используй таймер и планируй отдых.'],['🍎','Питание','Ищи продукты в базе, вводи штрихкод или добавляй продукты вручную. Указывай порцию для расчёта КБЖУ.'],['📈','Твой прогресс','Следи за рекордами, водой, сном и весом. Настрой личные цели в профиле. Пока данные хранятся на этом устройстве.']];
 let step=0;
 function render(){const [icon,title,desc]=slides[step];el('intro-icon').textContent=icon;el('intro-title').textContent=title;el('intro-text').textContent=desc;el('intro-step').textContent=`Знакомство · ${step+1} из ${slides.length}`;el('intro-next').textContent=step===slides.length-1?'Начать':'Далее';el('intro-back').hidden=step===0;el('intro-dots').replaceChildren(...slides.map((_,i)=>{const dot=document.createElement('span');dot.className=i===step?'current':'';return dot;}));}
 function start(){step=0;render();if(!dialog.open)dialog.showModal();}
 function finish(){try{localStorage.setItem(key,'1');}catch(e){}dialog.close();}
 el('intro-next').onclick=()=>{if(step===slides.length-1)finish();else{step++;render();}};
 el('intro-back').onclick=()=>{if(step>0){step--;render();}};
 el('intro-skip').onclick=finish;dialog.addEventListener('cancel',e=>{e.preventDefault();finish();});el('intro-reopen').onclick=start;
 try{if(localStorage.getItem(key)!=='1')start();}catch(e){start();}
})();

;(()=>{
const keys=['evolift_calendar','evolift_custom_workouts','evolift_food_v1','evolift_product_db','evolift_water','evolift_wellness_v1','evolift_workout_history','evolift_intro_v1','evolift_supplements_v1'];
const url='https://evolift-bot-egor22.msk1.amvera.tech/v1/state';
const el=id=>document.getElementById('cloud-'+id), status=t=>el('status').textContent=t;
const auth=window.Telegram?.WebApp?.initData;
const buttons=['save','load','delete'];
let busy=false;
const auto=el('auto');const uid=window.Telegram?.WebApp?.initDataUnsafe?.user?.id;const baselineKey='evolift_auto_baseline_'+uid;const autoKey='evolift_auto_enabled_'+uid;
const meta=el('meta');
function describe(remote){meta.textContent='Версия облачной копии: '+remote.revision;}
function receipt(revision){try{localStorage.setItem('evolift_cloud_receipt',JSON.stringify({revision,at:new Date().toISOString(),uid:window.Telegram?.WebApp?.initDataUnsafe?.user?.id}));}catch(e){}}
function showReceipt(remote){describe(remote);try{const r=JSON.parse(localStorage.getItem('evolift_cloud_receipt'));if(r&&r.revision===remote.revision&&r.uid===window.Telegram?.WebApp?.initDataUnsafe?.user?.id&&Object.keys(remote.data).length)meta.textContent+=' · Проверено на этом устройстве: '+new Date(r.at).toLocaleString('ru-RU');}catch(e){}}
function local(){return Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)]).filter(([k,v])=>v!==null));}
function canonical(data){return JSON.stringify(Object.entries(data).sort(([a],[b])=>a.localeCompare(b)));}
function baseline(remote){localStorage.setItem(baselineKey,JSON.stringify({revision:remote.revision,data:canonical(remote.data)}));}
function notifyGame(){window.dispatchEvent(new Event('evolift-cloud'));}
function exportCopy(){const a=document.createElement('a');const u=URL.createObjectURL(new Blob([JSON.stringify(local(),null,2)],{type:'application/json'}));a.href=u;a.download='EVOLIFT-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}
async function request(method='GET',body){
if (method !== 'GET') {
 const state = await fetch(new URL('/health', url), {cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(8000)}).then(r=>r.json()).catch(()=>null);
 if (!state || state.status!=='ok') throw Error('Нет связи с сервером. Записи остались на устройстве.');
 if (!/^1[.]/.test(state.version)) throw Error('Доступна новая версия EVOLIFT. Скачай локальную копию и заново открой приложение через бота.');
}
const r=await fetch(url,{method,cache:"no-store",headers:{Authorization:'tma '+auth,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});if(r.status===409){auto.checked=false;localStorage.removeItem(autoKey);}if(!r.ok)throw Error(({401:'Открой приложение заново через Telegram.',409:'Облачные данные изменились. Проверь их перед повторной записью.',413:'Слишком большой объём данных.'})[r.status]||'Ошибка сервера '+r.status);return r.json();}
async function run(fn){if(busy)return;busy=true;buttons.forEach(k=>el(k).disabled=true);try{await fn();}catch(e){status(e.message||'Ошибка соединения');}finally{busy=false;buttons.forEach(k=>el(k).disabled=!auth);}}
el('export').onclick=()=>{try{exportCopy();}catch(e){status('Не удалось скачать копию.');}};
el('save').onclick=()=>run(async()=>{const remote=await request();const data=local();if(!Object.keys(data).length)throw Error('Нет локальных данных для сохранения.');if(!confirm(Object.keys(remote.data).length?'Заменить существующую облачную копию данными этого устройства? Старые облачные данные будут перезаписаны.':'Сохранить личные данные из приложения на сервере EVOLIFT?'))return;status('Сохранение…');const saved=await request('PUT',{revision:remote.revision,data});status('Проверка записи на сервере…');const verified=await request();if(verified.revision!==saved.revision||Object.keys(data).length!==Object.keys(verified.data).length||Object.entries(data).some(([k,v])=>verified.data[k]!==v))throw Error('Не удалось подтвердить запись. Не восстанавливай данные до проверки.');receipt(verified.revision);baseline(verified);showReceipt(verified);status('Облачная копия сохранена и проверена.');notifyGame();});
el('load').onclick=()=>run(async()=>{const remote=await request();if(!Object.keys(remote.data).length)throw Error('Облачная копия пока отсутствует.');for(const [k,v] of Object.entries(remote.data)){if(!keys.includes(k)||typeof v!=='string')throw Error('Некорректная копия');JSON.parse(v);}if(!confirm('Заменить локальные данные облачной копией? Сначала скачай локальную копию, если она нужна.'))return;const old=local();try{localStorage.setItem('evolift_before_cloud_restore',JSON.stringify(old));for(const k of keys){if(Object.hasOwn(remote.data,k))localStorage.setItem(k,remote.data[k]);else localStorage.removeItem(k);}}catch(e){for(const k of keys){if(Object.hasOwn(old,k))localStorage.setItem(k,old[k]);else localStorage.removeItem(k);}throw Error('Не удалось восстановить данные.');}baseline(remote);location.reload();});
el('delete').onclick=()=>run(async()=>{if(!confirm('Удалить облачную копию? Локальные данные останутся.'))return;await request('DELETE');auto.checked=false;localStorage.removeItem(autoKey);localStorage.removeItem(baselineKey);meta.textContent='';status('Облачная копия удалена.');});
if(auth){run(async()=>{const remote=await request();if(canonical(remote.data)===canonical(local()))baseline(remote);showReceipt(remote);status(Object.keys(remote.data).length?'Облачная копия доступна.':'Telegram подтверждён. Облачной копии пока нет.');});}else status('Для облачного сохранения открой EVOLIFT через Telegram.');
auto.disabled=!auth;auto.checked=!!auth&&localStorage.getItem(autoKey)==='1';
auto.onchange=()=>{if(auto.checked){if(!localStorage.getItem(baselineKey)){auto.checked=false;status('Сначала сохрани или восстанови копию вручную.');return;}if(!confirm('Автоматически отправлять изменения личных данных в облако? При конфликте сохранение остановится.')){auto.checked=false;return;}}localStorage.setItem(autoKey,auto.checked?'1':'0');};
setInterval(()=>{if(!auth||!auto.checked||busy)return;run(async()=>{const base=JSON.parse(localStorage.getItem(baselineKey)||'null');if(!base){auto.checked=false;localStorage.removeItem(autoKey);throw Error('Сначала сохрани или восстанови копию вручную.');}const remote=await request();const data=local();if(remote.revision!==base.revision){auto.checked=false;localStorage.removeItem(autoKey);throw Error('Облако изменилось на другом устройстве или в боте. Скачай локальную копию и проверь данные перед восстановлением.');}if(canonical(data)===base.data)return;status('Автосохранение…');const saved=await request('PUT',{revision:base.revision,data});const verified=await request();if(saved.revision!==verified.revision||canonical(data)!==canonical(verified.data))throw Error('Не удалось подтвердить автосохранение.');baseline(verified);receipt(verified.revision);showReceipt(verified);status('Облачная копия сохранена и проверена.');notifyGame();});},20000);
})();

// Evolution update: cloud game + social + reminders + local supplements
;(()=>{
 const $=id=>document.getElementById(id),auth=window.Telegram?.WebApp?.initData,base='https://evolift-bot-egor22.msk1.amvera.tech/v1/';let state=null,busy=false;
 const kindNames={water:'Вода',workout:'Тренировка / отдых',nutrition:'Питание',sleep:'Сон',supplements:'Добавки',report:'Отчёт за неделю'},days=['Пн','Вт','Ср','Чт','Пт','Сб','Вс'];
 const tzText=n=>{const m=Math.abs(Number(n)||0);return 'UTC'+(n<0?'−':'+')+String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');};
 const customRating='__custom_rating__';
 function fillRatings(records={}){const select=$('evo-exercise'),previous=select.value;select.replaceChildren();const add=(value,text)=>{const o=document.createElement('option');o.value=value;o.textContent=text;select.append(o);};add('','Общий рейтинг · XP');[...new Set([...Object.keys(records),...catalog.map(x=>x.name)])].sort((a,b)=>a.localeCompare(b,'ru')).forEach(n=>add(n,n));add(customRating,'Другое упражнение…');select.value=[...select.options].some(o=>o.value===previous)?previous:'';$('evo-custom-rating-field').hidden=select.value!==customRating;}
 fillRatings();const ratingName=()=>$('evo-exercise').value===customRating?$('evo-exercise-custom').value.trim():$('evo-exercise').value;const clearRating=()=>$('evo-ranking').replaceChildren();$('evo-exercise').onchange=()=>{$('evo-custom-rating-field').hidden=$('evo-exercise').value!==customRating;clearRating();};$('evo-exercise-custom').oninput=clearRating;
 const status=t=>['evo-status','evo-social-status','evo-reminder-status'].forEach(id=>$(id).textContent=t);
 async function api(path,body){if(!auth)throw Error('Открой EVOLIFT через Telegram.');const r=await fetch(base+path,{cache:'no-store',headers:{Authorization:'tma '+auth,...(body?{'Content-Type':'application/json'}:{})},...(body?{method:'POST',body:JSON.stringify(body)}:{})});const j=await r.json();if(!r.ok)throw Error(r.status===401?'Открой приложение заново через Telegram.':typeof j.detail==='string'?j.detail:'Ошибка сервера '+r.status);return j;}
 function line(box,t){const p=document.createElement('div');p.className='evo-line';p.textContent=t;box.append(p);return p;}
 function button(box,t,fn){const b=document.createElement('button');b.type='button';b.className='outline-button';b.textContent=t;b.onclick=fn;box.append(b);}
 function render(s){state=s;$('evo-level').textContent=`Уровень ${s.level} · ${s.rank}`;$('evo-xp').value=s.xp%100;$('evo-xp-label').textContent=`${s.xp} XP · до следующего уровня ${100-s.xp%100} XP`;$('evo-home-status').textContent=`Уровень ${s.level} · ${s.tasks.filter(x=>x.done).length}/5 заданий · облачная копия`;
 const tasks=$('evo-tasks');tasks.replaceChildren();s.tasks.forEach(t=>line(tasks,`${t.done?'✓':'○'} ${t.name} · +${t.xp} XP`));const ach=$('evo-achievements');ach.replaceChildren();s.achievements.forEach(a=>{const el=document.createElement('div');el.className='evo-achievement'+(a.done?' done':'');el.textContent=(a.done?'🏆 ':'🔒 ')+a.name;ach.append(el);});
 $('evo-code').textContent=s.code;$('evo-nick').value=s.nickname;$('evo-public').checked=s.public;$('evo-offset').value=s.offset;$('evo-zone-preview').textContent=tzText(s.offset);$('evo-tz-label').textContent=tzText(s.offset)+' · время напоминаний. При смене часового пояса обнови настройку.';
 fillRatings(s.records);
 const friends=$('evo-friends');friends.replaceChildren();if(!s.friends.length)line(friends,'Пока нет друзей');s.friends.forEach(f=>{const p=line(friends,f.name+' · '+({incoming:'Входящий запрос',outgoing:'Ожидает принятия',accepted:'Друг'}[f.status]));if(f.status==='incoming')button(p,'Принять',()=>act('accept',{code:f.code}));button(p,'Удалить / отклонить',()=>act('unfriend',{code:f.code}));});
 const clan=$('evo-clan');clan.replaceChildren();$('evo-clan-create').hidden=!!s.clan;$('evo-clan-join').hidden=!!s.clan;if(s.clan){line(clan,`${s.clan.name} · участников ${s.clan.members} · код ${s.clan.code}`);button(clan,s.clan.owner?'Распустить клан':'Покинуть клан',()=>{if(confirm('Подтвердить?'))act('leave_clan');});}else line(clan,'Ты пока не в клане');
 const reminders=$('evo-reminder-list');reminders.replaceChildren();if(!s.reminders.length)line(reminders,'Напоминания выключены');s.reminders.forEach(r=>{const p=line(reminders,`${kindNames[r.kind]} · ${r.time} · ${r.days.map(d=>days[d]).join(', ')}`);button(p,'Отключить',()=>act('reminder',{kind:r.kind,enabled:false}));});}
 async function run(fn){if(busy)return;busy=true;try{await fn();}catch(e){status(e.message||'Нет соединения');}finally{busy=false;}}
 async function refresh(){return run(async()=>{render(await api('game'));status('Данные облачной копии обновлены.');});}
 async function act(action,body={}){return run(async()=>{const r=await api('game',{action,...body});if(action==='erase_game'){state=null;window.dispatchEvent(new Event('evolift-analytics-erased'));status('Социальные данные удалены. При следующем входе будет создан новый профиль.');$('evo-feedback-status').textContent='Социальные данные удалены.';return;}render(r);status('Сохранено.');if(action==='feedback')$('evo-feedback-status').textContent='Отзыв сохранён.';});}
 $('evo-refresh').onclick=refresh;window.addEventListener('evolift-cloud',refresh);
 document.querySelectorAll('[data-screen="evolution"],[data-screen="social"],[data-screen="reminders"]').forEach(b=>b.addEventListener('click',refresh));
 $('evo-use-tz').onclick=()=>{const offset=-new Date().getTimezoneOffset();$('evo-offset').value=offset;$('evo-zone-preview').textContent=tzText(offset)+' · сохрани настройки';};$('evo-reminder-tz').onclick=()=>{if(state)act('profile',{nickname:state.nickname,public:state.public,offset:-new Date().getTimezoneOffset()});else refresh();};
 $('evo-social-form').onsubmit=e=>{e.preventDefault();act('profile',{nickname:$('evo-nick').value,public:$('evo-public').checked,offset:Number($('evo-offset').value)});};
 $('evo-rating').onclick=()=>run(async()=>{const chosen=$('evo-exercise').value,name=ratingName();if(chosen===customRating&&!name){status('Введи название упражнения.');return;}const r=await api('rating?exercise='+encodeURIComponent(name)),box=$('evo-ranking');if(ratingName()!==name)return;box.replaceChildren();if(!r.length)line(box,'Пока нет участников');r.forEach((v,i)=>line(box,`${i+1}. ${v.name}${v.me?' (ты)':''} · ${v.score} ${name?'кг':'XP'}`));});
 $('evo-friend-form').onsubmit=e=>{e.preventDefault();act('friend',{code:$('evo-friend-code').value});};$('evo-share').onclick=()=>{if(!state)return;const text='EVOLIFT — мой код дружбы: '+state.code;const link='https://t.me/share/url?url='+encodeURIComponent('https://t.me/EVOLIFT_fit_bot')+'&text='+encodeURIComponent(text);window.Telegram?.WebApp?.openTelegramLink(link);};
 $('evo-clan-create').onsubmit=e=>{e.preventDefault();act('create_clan',{name:$('evo-clan-name').value});};$('evo-clan-join').onsubmit=e=>{e.preventDefault();act('join_clan',{code:$('evo-clan-code').value});};
 days.forEach((d,i)=>{const label=document.createElement('label'),input=document.createElement('input');input.type='checkbox';input.value=i;input.checked=true;const caption=document.createElement('span');caption.textContent=d;label.append(input,caption);$('evo-days').append(label);});$('evo-kind').onchange=()=>{const r=state?.reminders.find(x=>x.kind===$('evo-kind').value);if(r){$('evo-time').value=r.time;document.querySelectorAll('#evo-days input').forEach(x=>x.checked=r.days.includes(Number(x.value)));}else document.querySelectorAll('#evo-days input').forEach(x=>x.checked=$('evo-kind').value!=='report'||x.value==='6');};$('evo-reminder-form').onsubmit=e=>{e.preventDefault();const ds=[...document.querySelectorAll('#evo-days input:checked')].map(x=>Number(x.value));if(!ds.length){status('Выбери дни недели.');return;}if(!state){refresh();return;}act('reminder',{kind:$('evo-kind').value,time:$('evo-time').value,days:ds,enabled:true});};
 $('evo-feedback').onsubmit=e=>{e.preventDefault();act('feedback',{text:$('evo-feedback-text').value});};$('evo-erase').onclick=()=>{if(confirm('Удалить друзей, клан (если ты владелец), награды, настройки рейтинга, отзывы, напоминания и статистику посещений? Облачная копия тренировок останется.'))act('erase_game');};
 const sk='evolift_supplements_v1';let entries=[];try{const a=JSON.parse(localStorage.getItem(sk));if(Array.isArray(a))entries=a;}catch(e){}$('evo-supp-date').value=dayKey(new Date());$('evo-supp-date').max=dayKey(new Date());function save(next){try{localStorage.setItem(sk,JSON.stringify(next));entries=next;renderSupp();}catch(e){alert('Не удалось сохранить запись');}}function renderSupp(){const box=$('evo-supp-list');box.replaceChildren();if(!entries.length)line(box,'Нет записей');entries.slice().reverse().forEach(x=>{const p=line(box,`${x.day} · ${x.name}${x.note?' · '+x.note:''}`);button(p,'Удалить',()=>{if(confirm('Удалить запись?'))save(entries.filter(y=>y.id!==x.id));});});}renderSupp();$('evo-supp-form').onsubmit=e=>{e.preventDefault();if(entries.length>=1000){alert('Лимит записей');return;}save([...entries,{id:crypto.randomUUID(),day:$('evo-supp-date').value,name:$('evo-supp-name').value.trim(),note:$('evo-supp-note').value.trim()}]);$('evo-supp-name').value='';$('evo-supp-note').value='';};
 const target=new URLSearchParams(location.search).get('screen');if(['home','workouts','nutrition','progress','profile','calendar','wellness','evolution','social','reminders','supplements'].includes(target))openScreen(target);if(auth&&['evolution','social','reminders'].includes(target))refresh();if(!auth)status('Для серверных функций открой EVOLIFT через Telegram.');
})();

// v1.8: optional visit analytics and server-authorized owner console.
;(()=>{
 const $=id=>document.getElementById(id),auth=window.Telegram?.WebApp?.initData;
 const base='https://evolift-bot-egor22.msk1.amvera.tech/v1/';
 const sections=new Set(['home','workouts','nutrition','progress','profile','calendar','wellness','evolution','social','reminders','supplements']);
 const current=()=>document.querySelector('.screen.active')?.id||'home';
 const target=new URLSearchParams(location.search).get('screen') || (window.Telegram?.WebApp?.initDataUnsafe?.start_param==='admin'?'admin':null);
 const notice=$('analytics-notice'),toggle=$('analytics-toggle'),astatus=$('analytics-status');
 const dismissKey='evolift_analytics_dismissed_'+String(window.Telegram?.WebApp?.initDataUnsafe?.user?.id||'');
 let enabled=null,changing=false,dismissed=false,lastSection='',lastAt=0,prefRun=0;
 try{dismissed=localStorage.getItem(dismissKey)==='1';}catch(e){}
 async function request(path,body){
   if(!auth)throw Error('Открой EVOLIFT через Telegram.');
   const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),15000);
   try{const r=await fetch(base+path,{cache:'no-store',signal:controller.signal,headers:{Authorization:'tma '+auth,...(body?{'Content-Type':'application/json'}:{})},...(body?{method:'POST',body:JSON.stringify(body)}:{})});
     if(!r.ok){const e=Error(r.status===403?'Доступ только владельцу EVOLIFT.':r.status===401?'Открой приложение заново через Telegram.':'Ошибка сервера '+r.status);e.status=r.status;throw e;}return await r.json();
   }finally{clearTimeout(timeout);}
 }
 function message(e){return e?.name==='AbortError'?'Сервер не ответил. Попробуй ещё раз.':e?.message||'Ошибка соединения.';}
 function renderPref(){notice.hidden=enabled!==false||dismissed||!auth;toggle.disabled=!auth||changing||enabled===null;toggle.textContent=enabled?'Отключить и удалить статистику':'Разрешить статистику';astatus.textContent=!auth?'Доступно внутри Telegram.':enabled===null?'Не удалось проверить настройку. Открой приложение заново.':enabled?'Статистика включена.':'Статистика выключена.';}
 function visit(section){if(!enabled||changing||!sections.has(section))return;if(lastSection===section&&Date.now()-lastAt<60000)return;lastSection=section;lastAt=Date.now();request('analytics',{action:'visit',section}).then(r=>{if(!changing&&!r.enabled){enabled=false;renderPref();}}).catch(()=>{lastAt=0;});}
 async function change(on){if(changing||enabled===null)return;if(!on&&!confirm('Отключить аналитику и удалить имя Telegram и историю посещений из статистики? Игровой профиль и облачная копия останутся.'))return;
   changing=true;++prefRun;toggle.disabled=true;$('analytics-yes').disabled=true;$('analytics-no').disabled=true;astatus.textContent='Сохранение…';$('analytics-notice-status').textContent='Сохранение…';
   try{const section=sections.has(current())?current():'profile';const r=await request('analytics',{action:on?'enable':'disable',section});enabled=r.enabled;dismissed=true;try{localStorage.setItem(dismissKey,'1');}catch(e){}lastSection=section;lastAt=Date.now();$('analytics-notice-status').textContent='';}
   catch(e){const m=message(e);$('analytics-notice-status').textContent=m;changing=false;renderPref();astatus.textContent=m;return;}
   finally{changing=false;$('analytics-yes').disabled=false;$('analytics-no').disabled=false;}
   renderPref();
 }
 window.addEventListener('evolift-analytics-erased',()=>{++prefRun;enabled=false;dismissed=true;renderPref();});
 $('analytics-yes').onclick=()=>change(true);$('analytics-no').onclick=()=>{dismissed=true;try{localStorage.setItem(dismissKey,'1');}catch(e){}renderPref();};toggle.onclick=()=>change(!enabled);
 let ownerCheck=0;
 async function checkOwner(){
   const run=++ownerCheck,entry=$('owner-entry');entry.hidden=true;
   if(!auth)return;
   try{await request('admin/summary');if(run===ownerCheck)entry.hidden=false;}
   catch(e){if(run===ownerCheck)entry.hidden=true;}
 }
 window.addEventListener('evolift-screen',e=>{visit(e.detail);if(e.detail==='profile'){if(auth&&!changing)checkPref(false);checkOwner();}if(e.detail==='admin')loadAdmin();else{++adminRun;allowed=false;$('admin-content').hidden=true;$('admin-users').replaceChildren();}});
 async function checkPref(record){if(!auth){renderPref();return;}const run=++prefRun;try{const r=await request('analytics');if(changing||run!==prefRun)return;enabled=r.enabled;renderPref();if(record)visit(current());}catch(e){if(enabled===null){renderPref();astatus.textContent=message(e);}}}
 const make=(tag,txt,cls)=>{const e=document.createElement(tag);if(txt!==undefined)e.textContent=txt;if(cls)e.className=cls;return e;};
 const num=n=>Number(n||0).toLocaleString('ru-RU');const date=t=>t?new Date(t).toLocaleString('ru-RU',{dateStyle:'short',timeStyle:'short'}):'Не учтён';
 let offset=0,query='',pageSize=25,adminRun=0,allowed=false;
 function renderSummary(s){const metrics=$('admin-metrics');metrics.replaceChildren();for(const [label,value] of [['Серверных аккаунтов',s.total],['Активны сегодня',s.today],['Активны за 7 дней',s.week],['Активны за 30 дней',s.month],['Первые входы за 7 дней',s.new_week],['Включили аналитику',s.tracked],['Облачных копий',s.copies],['Тренировок в копиях',s.workouts]]){const card=make('div',undefined,'admin-metric');card.append(make('strong',num(value)),make('span',label));metrics.append(card);}
   const chart=$('admin-chart');chart.replaceChildren();const max=Math.max(1,...s.daily.map(d=>d.active));for(const d of s.daily){const col=make('div',undefined,'admin-chart-col'),track=make('div',undefined,'admin-chart-track'),bar=make('div',undefined,'admin-chart-bar');bar.style.height=(d.active?Math.max(4,d.active/max*100):0)+'%';track.append(bar);col.append(make('span',num(d.active),'admin-chart-value'),track,make('span',d.day.slice(8),'admin-chart-day'));col.title=d.day+': '+d.active+' активных, '+d.new+' новых';chart.append(col);}
   chart.setAttribute('aria-label',s.daily.map(d=>d.day+': '+d.active).join('; '));$('admin-chart-note').textContent='Первые учтённые входы за 14 дней: '+num(s.daily.reduce((a,d)=>a+d.new,0))+'. Активность до согласия не учитывается.';
   const list=$('admin-sections');list.replaceChildren();const sorted=[...s.sections].sort((a,b)=>b.users-a.users);const high=Math.max(1,...sorted.map(x=>x.users));for(const item of sorted){const row=make('div',undefined,'admin-section-row'),top=make('div',undefined,'admin-section-label'),track=make('div',undefined,'admin-section-track'),bar=make('div');top.append(make('span',item.name),make('strong',num(item.users)));bar.style.width=item.users/high*100+'%';track.append(bar);row.append(top,track);list.append(row);}
   $('admin-as-of').textContent='Обновлено: '+date(s.as_of)+' (время устройства). Даты расчёта UTC. Тренировки — записи пользователей, не проверенные результаты.'+(s.invalid_copies?' Не удалось прочитать копий: '+s.invalid_copies+'.':'');
 }
 async function loadUsers(run){const r=await request('admin/users?'+new URLSearchParams({q:query,offset:String(offset),limit:String(pageSize)}));if(run!==adminRun||current()!=='admin')return;
   const list=$('admin-users');list.replaceChildren();$('admin-list-count').textContent=r.total?'Показано '+(r.offset+1)+'–'+(r.offset+r.users.length)+' из '+r.total:'Ничего не найдено';
   for(const u of r.users){const row=make('article',undefined,'admin-user'),top=make('div',undefined,'admin-user-top'),avatar=make('div',(u.name==='Без имени'?'?':Array.from(u.name)[0]||'?').toUpperCase(),'admin-avatar'),info=make('div');info.append(make('strong',u.name),make('p',u.username?'@'+u.username:'Код: '+u.ref,'subtitle'));top.append(avatar,info);row.append(top,make('p','Первый вход: '+date(u.first_seen),'admin-user-meta'),make('p','Последняя активность: '+date(u.last_seen),'admin-user-meta'),make('p',(u.has_copy?'Есть облачная копия':'Нет облачной копии')+' · '+(u.has_profile?'Игровой профиль':'Без игрового профиля'),'admin-user-meta'));list.append(row);}
   $('admin-prev').disabled=r.offset===0;$('admin-next').disabled=r.offset+r.users.length>=r.total;
 }
 async function loadAdmin(){const run=++adminRun;allowed=false;$('admin-content').hidden=true;$('admin-users').replaceChildren();$('admin-status').textContent='Проверка доступа…';try{const s=await request('admin/summary');if(run!==adminRun||current()!=='admin')return;renderSummary(s);offset=0;await loadUsers(run);if(run!==adminRun||current()!=='admin')return;allowed=true;$('admin-content').hidden=false;$('admin-status').textContent='Доступ подтверждён сервером.';}catch(e){if(run===adminRun){$('admin-status').textContent=message(e);$('admin-content').hidden=true;}}}
 async function page(){if(!allowed)return;const run=++adminRun;$('admin-status').textContent='Загрузка списка…';$('admin-prev').disabled=true;$('admin-next').disabled=true;try{await loadUsers(run);if(run===adminRun)$('admin-status').textContent='Доступ подтверждён сервером.';}catch(e){if(run===adminRun){$('admin-status').textContent=message(e);$('admin-content').hidden=true;allowed=false;}}}
 $('admin-search').onsubmit=e=>{e.preventDefault();query=$('admin-query').value.trim();offset=0;page();};$('admin-prev').onclick=()=>{offset=Math.max(0,offset-pageSize);page();};$('admin-next').onclick=()=>{offset+=pageSize;page();};$('admin-refresh').onclick=loadAdmin;
 $('admin-bot').onclick=()=>{const url='https://t.me/EVOLIFT_fit_bot';if(window.Telegram?.WebApp?.openTelegramLink)window.Telegram.WebApp.openTelegramLink(url);else location.href=url;};
 if(target==='admin')openScreen('admin');else if(current()==='profile')checkOwner();checkPref(true);
})();
