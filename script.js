// Глобальные переменные
let sleepData = JSON.parse(localStorage.getItem('sleepData')) || [];
let habits = JSON.parse(localStorage.getItem('habits')) || [];
let sleepChart = null;
let monthlyChart = null;

// Инициализация приложения
document.addEventListener('DOMContentLoaded', function() {
    updateCurrentDate();
    loadSleepData();
    loadHabits();
    updateSleepChart();
    updateSleepStats();
});

// Функции для отображения даты
function updateCurrentDate() {
    const now = new Date();
    const options = { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
    };
    document.getElementById('current-date').textContent = now.toLocaleDateString('ru-RU', options);
}

// Функции для отслеживания сна
function addSleepRecord() {
    const date = document.getElementById('sleep-date').value;
    const sleepTime = document.getElementById('sleep-time').value;
    const wakeTime = document.getElementById('wake-time').value;
    const quality = parseInt(document.getElementById('sleep-quality').value);

    if (!date || !sleepTime || !wakeTime) {
        alert('Пожалуйста, заполните все поля');
        return;
    }

    const sleepDuration = calculateSleepDuration(sleepTime, wakeTime);
    
    const record = {
        id: Date.now(),
        date: date,
        sleepTime: sleepTime,
        wakeTime: wakeTime,
        duration: sleepDuration,
        quality: quality
    };

    sleepData.push(record);
    localStorage.setItem('sleepData', JSON.stringify(sleepData));
    
    // Очистка формы
    document.getElementById('sleep-date').value = '';
    document.getElementById('sleep-time').value = '';
    document.getElementById('wake-time').value = '';
    
    updateSleepChart();
    updateSleepStats();
}

function calculateSleepDuration(sleepTime, wakeTime) {
    const sleep = new Date(`2000-01-01T${sleepTime}`);
    let wake = new Date(`2000-01-01T${wakeTime}`);
    
    if (wake < sleep) {
        wake = new Date(`2000-01-02T${wakeTime}`);
    }
    
    const diff = wake - sleep;
    return Math.round(diff / (1000 * 60 * 60) * 10) / 10; // часов с одним знаком после запятой
}

function loadSleepData() {
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('sleep-date').value = today;
}

function updateSleepChart() {
    const ctx = document.getElementById('sleepChart').getContext('2d');
    
    // Получить данные за последние 7 дней
    const last7Days = getLast7Days();
    const chartData = last7Days.map(day => {
        const record = sleepData.find(s => s.date === day);
        return record ? record.duration : 0;
    });

    if (sleepChart) {
        sleepChart.destroy();
    }

    sleepChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: last7Days.map(day => {
                const date = new Date(day);
                return date.toLocaleDateString('ru-RU', { weekday: 'short', day: 'numeric' });
            }),
            datasets: [{
                label: 'Часы сна',
                data: chartData,
                borderColor: '#667eea',
                backgroundColor: 'rgba(102, 126, 234, 0.1)',
                tension: 0.4,
                fill: true
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    max: 12
                }
            }
        }
    });
}

function getLast7Days() {
    const days = [];
    for (let i = 6; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        days.push(date.toISOString().split('T')[0]);
    }
    return days;
}

function updateSleepStats() {
    if (sleepData.length === 0) return;

    const durations = sleepData.map(s => s.duration);
    const avgSleep = (durations.reduce((a, b) => a + b, 0) / durations.length).toFixed(1);
    const bestSleep = Math.max(...durations).toFixed(1);

    document.getElementById('avg-sleep').textContent = `${avgSleep} ч`;
    document.getElementById('best-sleep').textContent = `${bestSleep} ч`;
}

// Функции для привычек
function addHabit() {
    const habitName = document.getElementById('habit-name').value.trim();
    
    if (!habitName) {
        alert('Пожалуйста, введите название привычки');
        return;
    }

    const habit = {
        id: Date.now(),
        name: habitName,
        weekDays: Array(7).fill(false),
        startDate: new Date().toISOString().split('T')[0]
    };

    habits.push(habit);
    localStorage.setItem('habits', JSON.stringify(habits));
    
    document.getElementById('habit-name').value = '';
    loadHabits();
}

function loadHabits() {
    const container = document.getElementById('habits-list');
    container.innerHTML = '';

    habits.forEach((habit, index) => {
        const habitDiv = createHabitElement(habit, index);
        container.appendChild(habitDiv);
    });

    // Проверить и обновить недельные циклы
    checkAndResetHabits();
}

function createHabitElement(habit, index) {
    const habitDiv = document.createElement('div');
    habitDiv.className = 'habit-item';
    
    const weekDays = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
    
    habitDiv.innerHTML = `
        <div class="habit-header">
            <span class="habit-name">${habit.name}</span>
            <button class="delete-habit" onclick="deleteHabit(${index})">Удалить</button>
        </div>
        <div class="habit-week">
            ${weekDays.map((day, dayIndex) => `
                <div>
                    <div class="day-label">${day}</div>
                    <div class="day-cell ${habit.weekDays[dayIndex] ? 'completed' : ''}" 
                         onclick="toggleHabitDay(${index}, ${dayIndex})">
                    </div>
                </div>
            `).join('')}
        </div>
    `;
    
    return habitDiv;
}

function toggleHabitDay(habitIndex, dayIndex) {
    habits[habitIndex].weekDays[dayIndex] = !habits[habitIndex].weekDays[dayIndex];
    localStorage.setItem('habits', JSON.stringify(habits));
    loadHabits();
}

function deleteHabit(index) {
    if (confirm('Вы уверены, что хотите удалить эту привычку?')) {
        habits.splice(index, 1);
        localStorage.setItem('habits', JSON.stringify(habits));
        loadHabits();
    }
}

function checkAndResetHabits() {
    const today = new Date();
    const currentWeek = getWeekNumber(today);
    
    habits.forEach(habit => {
        const habitStart = new Date(habit.startDate);
        const habitWeek = getWeekNumber(habitStart);
        
        if (currentWeek !== habitWeek) {
            // Сбросить все крестики
            habit.weekDays = Array(7).fill(false);
            habit.startDate = today.toISOString().split('T')[0];
        }
    });
    
    localStorage.setItem('habits', JSON.stringify(habits));
}

function getWeekNumber(date) {
    const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    const dayNum = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    return Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
}

// Функции для месячной статистики
function showMonthlyResults() {
    const modal = document.getElementById('monthly-modal');
    const detailsDiv = document.getElementById('monthly-details');
    
    // Собрать статистику за месяц
    const monthlyStats = calculateMonthlyStats();
    
    detailsDiv.innerHTML = `
        <h3>Общая статистика за месяц</h3>
        <p><strong>Количество привычек:</strong> ${habits.length}</p>
        <p><strong>Средняя успешность:</strong> ${monthlyStats.averageSuccess}%</p>
        <p><strong>Лучшая привычка:</strong> ${monthlyStats.bestHabit}</p>
        <p><strong>Всего выполнено:</strong> ${monthlyStats.totalCompleted} дней</p>
    `;
    
    createDetailedMonthlyChart(monthlyStats);
    modal.style.display = 'block';
}

function calculateMonthlyStats() {
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();
    
    let totalCompleted = 0;
    let totalPossible = 0;
    let bestHabit = '';
    let bestRate = 0;
    
    habits.forEach(habit => {
        const completed = habit.weekDays.filter(day => day).length;
        totalCompleted += completed;
        totalPossible += 7;
        
        const rate = (completed / 7) * 100;
        if (rate > bestRate) {
            bestRate = rate;
            bestHabit = habit.name;
        }
    });
    
    return {
        averageSuccess: totalPossible > 0 ? Math.round((totalCompleted / totalPossible) * 100) : 0,
        bestHabit: bestHabit || 'Нет данных',
        totalCompleted: totalCompleted,
        habitsData: habits.map(habit => ({
            name: habit.name,
            completed: habit.weekDays.filter(day => day).length,
            rate: Math.round((habit.weekDays.filter(day => day).length / 7) * 100)
        }))
    };
}

function createDetailedMonthlyChart(stats) {
    const ctx = document.getElementById('detailedMonthlyChart').getContext('2d');
    
    if (monthlyChart) {
        monthlyChart.destroy();
    }
    
    monthlyChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: stats.habitsData.map(h => h.name),
            datasets: [{
                label: 'Успешность (%)',
                data: stats.habitsData.map(h => h.rate),
                backgroundColor: 'rgba(102, 126, 234, 0.8)',
                borderColor: '#667eea',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: true,
                    max: 100
                }
            }
        }
    });
}

function closeModal() {
    document.getElementById('monthly-modal').style.display = 'none';
}

// Закрытие модального окна при клике вне его
window.onclick = function(event) {
    const modal = document.getElementById('monthly-modal');
    if (event.target === modal) {
        modal.style.display = 'none';
    }
}

// Автоматическое обновление каждый день
setInterval(() => {
    checkAndResetHabits();
    loadHabits();
}, 24 * 60 * 60 * 1000); // 24 часа
