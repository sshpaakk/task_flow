import {
    generateId,
    isOverdue
} from "./utils.js";

const priorities = {
    low: 1,
    medium: 2,
    high: 3
};

//проверка данных формы
export function validateTask(data) {
    const title = data.title.trim();
    const description = data.description.trim();

    if (title.length === 0) {
        return "Введите название задачи";
    }

    if (title.length < 3) {
        return "Название должно содержать не менее 3 символов";
    }

    if (title.length > 100) {
        return "Название не должно превышать 100 символов";
    }

    if (description.length > 500) {
        return "Описание не должно превышать 500 символов";
    }

    if (!["low", "medium", "high"].includes(data.priority)) {
        return "Выберите корректный приоритет";
    }

    if (data.deadline) {
        const date = new Date(`${data.deadline}T00:00:00`);

        if (
            !/^\d{4}-\d{2}-\d{2}$/.test(data.deadline) ||
            Number.isNaN(date.getTime())
        ) {
            return "Укажите корректную дату";
        }
    }

    return null;
}

//создание объекта задачи
export function createTask(data) {
    return {
        id: generateId(),
        title: data.title.trim(),
        description: data.description.trim(),
        deadline: data.deadline || "",
        priority: data.priority,
        completed: false,
        createdAt: new Date().toISOString(),
        sourceId: null
    };
}

//добавление новой задачи
export function addTask(tasks, data) {
    const task = createTask(data);

    return [...tasks, task];
}

//редактирование задачи
export function updateTask(tasks, id, data) {
    return tasks.map(task => {
        if (task.id === id) {
            return {
                ...task,
                title: data.title.trim(),
                description: data.description.trim(),
                deadline: data.deadline || "",
                priority: data.priority
            };
        }

        return task;
    });
}

//удаление задачи
export function deleteTask(tasks, id) {
    return tasks.filter(task => task.id !== id);
}

//изменение статуса выполнения
export function toggleTask(tasks, id) {
    return tasks.map(task => {
        if (task.id === id) {
            return {
                ...task,
                completed: !task.completed
            };
        }

        return task;
    });
}

//удаление всех выполненных задач
export function clearCompleted(tasks) {
    return tasks.filter(task => !task.completed);
}

//получение задачи по идентификатору
export function findTask(tasks, id) {
    return tasks.find(task => task.id === id);
}

//фильтрация задач по статусу
export function filterTasks(tasks, filter) {
    switch (filter) {
        case "active":
            return tasks.filter(task => !task.completed);

        case "completed":
            return tasks.filter(task => task.completed);

        case "overdue":
            return tasks.filter(task => isOverdue(task));

        default:
            return [...tasks];
    }
}

//поиск задач по названию и описанию
export function searchTasks(tasks, query) {
    const value = query.trim().toLowerCase();

    if (!value) {
        return tasks;
    }

    return tasks.filter(task =>
        task.title.toLowerCase().includes(value) ||
        task.description.toLowerCase().includes(value)
    );
}

//сортировка задач
export function sortTasks(tasks, sortType) {
    const result = [...tasks];

    switch (sortType) {
        case "oldest":
            return result.sort((a, b) =>
                a.createdAt.localeCompare(b.createdAt)
            );

        case "deadline":
            return result.sort((a, b) => {
                const first = a.deadline || "9999-12-31";
                const second = b.deadline || "9999-12-31";

                return first.localeCompare(second);
            });

        case "priority":
            return result.sort((a, b) =>
                priorities[b.priority] - priorities[a.priority]
            );

        case "title":
            return result.sort((a, b) =>
                a.title.localeCompare(b.title, "ru")
            );

        default:
            return result.sort((a, b) =>
                b.createdAt.localeCompare(a.createdAt)
            );
    }
}

//расчёт статистики
export function getStatistics(tasks) {
    const total = tasks.length;

    const completed = tasks.filter(task =>
        task.completed
    ).length;

    const active = total - completed;

    const overdue = tasks.filter(task =>
        isOverdue(task)
    ).length;

    const progress = total === 0
        ? 0
        : Math.round(completed / total * 100);

    return {
        total,
        completed,
        active,
        overdue,
        progress
    };
}

//получение ближайших сроков выполнения
export function getUpcomingTasks(tasks, limit = 5) {
    return tasks
        .filter(task => !task.completed && task.deadline)
        .sort((a, b) =>
            a.deadline.localeCompare(b.deadline)
        )
        .slice(0, limit);
}

//импорт выбранных задач без дублирования
export function importTasks(tasks, externalTasks) {
    const result = [...tasks];

    const existingIds = new Set(
        tasks.map(task => task.sourceId)
    );

    for (const item of externalTasks) {
        if (existingIds.has(item.id)) {
            continue;
        }

        const task = createTask({
            title: item.title,
            description: "Импортировано из JSONPlaceholder",
            deadline: "",
            priority: "medium"
        });

        task.sourceId = item.id;
        task.completed = item.completed;

        result.push(task);

        existingIds.add(item.id);
    }

    return result;
}