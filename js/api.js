const API_URL =
    "https://jsonplaceholder.typicode.com/todos?userId=1";

//русскоязычные названия демонстрационных задач
const taskTitles = {
    1: "Составить план на неделю",
    2: "Подготовить презентацию",
    3: "Выполнить домашнее задание",
    4: "Подготовиться к экзамену",
    5: "Изучить новый учебный материал",
    6: "Подготовить рабочий отчёт",
    7: "Проверить электронную почту",
    8: "Подготовиться к рабочей встрече",
    9: "Составить список покупок",
    10: "Запланировать личный бюджет",
    11: "Оплатить коммунальные услуги",
    12: "Записаться на приём к врачу",
    13: "Посетить тренировку",
    14: "Прочитать главу книги",
    15: "Изучить иностранный язык",
    16: "Навести порядок на рабочем месте",
    17: "Провести уборку дома",
    18: "Запланировать меню на неделю",
    19: "Разобрать накопившиеся дела",
    20: "Подвести итоги недели"
};

let cachedTasks = null;
let pendingRequest = null;

//загрузка задач из внешнего api
export async function fetchTasks(force = false) {

    //предотвращение одновременных одинаковых запросов
    if (pendingRequest) {
        return pendingRequest;
    }

    //использование ранее загруженных данных
    if (cachedTasks !== null && !force) {
        return cachedTasks;
    }

    const controller = new AbortController();

    //ограничение времени ожидания ответа
    const timeout = setTimeout(() => {
        controller.abort();
    }, 10000);

    pendingRequest = (async () => {
        try {
            const response = await fetch(API_URL, {
                method: "GET",
                signal: controller.signal,
                headers: {
                    Accept: "application/json"
                }
            });

            //проверка статуса http-ответа
            if (!response.ok) {
                throw new Error(
                    `Ошибка сервера: ${response.status}`
                );
            }

            //преобразование json в массив объектов
            const data = await response.json();

            if (!Array.isArray(data)) {
                throw new Error(
                    "Сервер вернул некорректные данные"
                );
            }

            //проверка и преобразование полученных данных
            cachedTasks = data
                .filter(item =>
                    item &&
                    Number.isInteger(item.id) &&
                    typeof item.title === "string" &&
                    item.title.trim().length >= 3 &&
                    typeof item.completed === "boolean"
                )
                .slice(0, 20)
                .map(item => ({
                    id: item.id,
                    title: taskTitles[item.id] ||
                        item.title.trim().slice(0, 100),
                    completed: item.completed
                }));

            return cachedTasks;

        } catch (error) {
            if (error.name === "AbortError") {
                throw new Error(
                    "Превышено время ожидания ответа сервера"
                );
            }

            if (error instanceof TypeError) {
                throw new Error(
                    "Не удалось подключиться к серверу. Проверьте интернет"
                );
            }

            throw error;

        } finally {
            clearTimeout(timeout);
            pendingRequest = null;
        }
    })();

    return pendingRequest;
}