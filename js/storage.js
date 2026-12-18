const TASKS_KEY = "taskflow_tasks";
const THEME_KEY = "taskflow_theme";

//получение сохранённых задач
export function loadTasks() {
    const data = localStorage.getItem(TASKS_KEY);

    if (data === null) {
        return [];
    }

    const tasks = JSON.parse(data);

    if (!Array.isArray(tasks)) {
        throw new Error("Некорректный формат сохранённых задач");
    }

    return tasks;
}

//сохранение задач
export function saveTasks(tasks) {
    localStorage.setItem(
        TASKS_KEY,
        JSON.stringify(tasks)
    );
}

//получение сохранённой темы
export function loadTheme() {
    const theme = localStorage.getItem(THEME_KEY);

    const availableThemes = ["pink", "green", "blue"];

    return availableThemes.includes(theme)
        ? theme
        : "pink";
}

//сохранение выбранной темы
export function saveTheme(theme) {
    localStorage.setItem(THEME_KEY, theme);
}