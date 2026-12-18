//получение текущей даты в формате yyyy-mm-dd
export function getToday() {
    const date = new Date();

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

//форматирование даты для отображения
export function formatDate(value) {
    if (!value) {
        return "Без срока";
    }

    return new Date(`${value}T00:00:00`)
        .toLocaleDateString("ru-RU", {
            day: "numeric",
            month: "long",
            year: "numeric"
        });
}

//проверка просроченной задачи
export function isOverdue(task) {
    return Boolean(
        !task.completed &&
        task.deadline &&
        task.deadline < getToday()
    );
}

//создание уникального идентификатора
export function generateId() {
    return crypto.randomUUID();
}

//задержка выполнения функции
export function debounce(callback, delay = 300) {
    let timer;

    return (...args) => {
        clearTimeout(timer);

        timer = setTimeout(() => {
            callback(...args);
        }, delay);
    };
}