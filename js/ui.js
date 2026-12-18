import {
    formatDate,
    isOverdue
} from "./utils.js";

import {
    getStatistics,
    getUpcomingTasks
} from "./tasks.js";

const priorityNames = {
    low: "Низкий",
    medium: "Средний",
    high: "Высокий"
};

//получение элемента по идентификатору
export function $(id) {
    return document.getElementById(id);
}

//создание html-элемента
function createElement(tag, className = "", text = "") {
    const element = document.createElement(tag);

    if (className) {
        element.className = className;
    }

    element.textContent = text;

    return element;
}

//создание кнопки действия
function createActionButton(action, text, title, className) {
    const button = createElement(
        "button",
        className,
        text
    );

    button.type = "button";
    button.dataset.action = action;
    button.title = title;
    button.setAttribute("aria-label", title);

    return button;
}

//создание карточки задачи
function createTaskCard(task) {
    const card = createElement(
        "li",
        task.completed ? "task done" : "task"
    );

    card.dataset.id = task.id;

    //кнопка изменения статуса
    const toggleButton = createActionButton(
        "toggle",
        "✓",
        task.completed
            ? "Вернуть в активные"
            : "Отметить выполненной",
        task.completed ? "check checked" : "check"
    );

    toggleButton.setAttribute(
        "aria-pressed",
        String(task.completed)
    );

    //основная информация о задаче
    const main = createElement("div", "task-main");

    const title = createElement(
        "div",
        "task-title",
        task.title
    );

    main.append(title);

    //добавление описания при его наличии
    if (task.description) {
        const description = createElement(
            "p",
            "task-desc",
            task.description
        );

        main.append(description);
    }

    //дополнительные параметры задачи
    const meta = createElement("div", "task-meta");

    const priority = createElement(
        "span",
        `chip prio-${task.priority}`,
        priorityNames[task.priority]
    );

    const date = createElement(
        "span",
        isOverdue(task)
            ? "chip date overdue"
            : "chip date",
        formatDate(task.deadline)
    );

    meta.append(priority, date);

    //отображение статуса задачи
    if (task.completed) {
        meta.append(
            createElement(
                "span",
                "chip ok",
                "Выполнено"
            )
        );

    } else if (isOverdue(task)) {
        meta.append(
            createElement(
                "span",
                "chip prio-high",
                "Просрочено"
            )
        );
    }

    main.append(meta);

    //кнопки управления задачей
    const actions = createElement(
        "div",
        "task-actions"
    );

    const editButton = createActionButton(
        "edit",
        "✎",
        "Редактировать задачу",
        "icon-btn"
    );

    const deleteButton = createActionButton(
        "delete",
        "×",
        "Удалить задачу",
        "icon-btn danger"
    );

    actions.append(editButton, deleteButton);

    card.append(toggleButton, main, actions);

    return card;
}

//отображение списка задач
export function renderTasks(tasks, total) {
    const list = $("taskList");
    const emptyState = $("emptyState");

    $("resultsCount").textContent =
        `Показано задач: ${tasks.length} из ${total}`;

    //отображение состояния пустого списка
    if (tasks.length === 0) {
        list.replaceChildren();

        emptyState.hidden = false;

        if (total === 0) {
            $("emptyTitle").textContent = "Пока нет задач";

            $("emptyText").textContent =
                "Создайте первую задачу или импортируйте данные";

        } else {
            $("emptyTitle").textContent = "Ничего не найдено";

            $("emptyText").textContent =
                "Попробуйте изменить поиск или фильтр";
        }

        return;
    }

    emptyState.hidden = true;

    //формирование списка в памяти
    const fragment = document.createDocumentFragment();

    tasks.forEach(task => {
        fragment.append(createTaskCard(task));
    });

    //обновление списка одной операцией
    list.replaceChildren(fragment);
}

//обновление статистики и прогресса
export function renderStatistics(tasks) {
    const stats = getStatistics(tasks);

    $("totalCount").textContent = stats.total;
    $("activeCount").textContent = stats.active;
    $("completedCount").textContent = stats.completed;
    $("overdueCount").textContent = stats.overdue;

    $("progressPercent").textContent =
        `${stats.progress}%`;

    $("progressText").textContent =
        `Выполнено ${stats.completed} из ${stats.total} задач`;

    //изменение ширины индикатора прогресса
    $("progressBar").style.width = `${stats.progress}%`;

    $("progressTrack").setAttribute(
        "aria-valuenow",
        String(stats.progress)
    );

    $("clearCompletedBtn").disabled =
        stats.completed === 0;
}

//отображение ближайших сроков
export function renderUpcoming(tasks) {
    const list = $("upcomingTasks");
    const upcoming = getUpcomingTasks(tasks);

    list.replaceChildren();

    if (upcoming.length === 0) {
        const empty = createElement(
            "p",
            "muted",
            "Нет активных задач со сроком выполнения"
        );

        const item = createElement("li");

        item.className = "timeline-empty";
        item.append(empty);

        list.append(item);

        return;
    }

    const fragment = document.createDocumentFragment();

    upcoming.forEach(task => {
        const item = createElement("li");

        const when = createElement(
            "div",
            isOverdue(task) ? "when overdue" : "when"
        );

        const date = new Date(
            `${task.deadline}T00:00:00`
        );

        const day = createElement(
            "b",
            "",
            String(date.getDate())
        );

        const month = createElement(
            "span",
            "",
            date.toLocaleDateString("ru-RU", {
                month: "short"
            })
        );

        when.append(day, month);

        const content = createElement(
            "div",
            "item",
            task.title
        );

        const priority = createElement(
            "small",
            "",
            `Приоритет: ${priorityNames[task.priority]}`
        );

        content.append(priority);

        item.append(when, content);

        fragment.append(item);
    });

    list.append(fragment);
}

//отображение уведомления
let notificationTimer;

export function showNotification(message, isError = false) {
    const notification = $("notification");

    clearTimeout(notificationTimer);

    notification.className =
        isError ? "alert error" : "alert ok";

    notification.textContent = message;
    notification.hidden = false;

    notificationTimer = setTimeout(() => {
        notification.hidden = true;
    }, isError ? 7000 : 3500);
}

//отображение ошибки заполнения формы
export function showFormError(message) {
    const error = $("formError");

    error.textContent = message;
    error.hidden = !message;
}

//применение цветовой темы
export function applyTheme(theme) {
    document.body.dataset.theme = theme;

    document.querySelectorAll(".theme-switch .swatch")
        .forEach(button => {
            const selected = button.dataset.theme === theme;

            button.classList.toggle("active", selected);

            button.setAttribute(
                "aria-pressed",
                String(selected)
            );
        });
}

//отображение списка задач из api
export function renderExternalTasks(externalTasks, tasks) {
    const container = $("apiTaskList");

    const importedIds = new Set(
        tasks.map(task => task.sourceId)
    );

    const fragment = document.createDocumentFragment();

    externalTasks.forEach(task => {
        const alreadyImported = importedIds.has(task.id);

        const label = createElement(
            "label",
            alreadyImported
                ? "api-item disabled"
                : "api-item"
        );

        const checkbox = document.createElement("input");

        checkbox.type = "checkbox";
        checkbox.value = String(task.id);
        checkbox.disabled = alreadyImported;

        const content = createElement("div");

        const title = createElement(
            "div",
            "task-title",
            task.title
        );

        const status = createElement(
            "small",
            "muted",
            alreadyImported
                ? "Уже добавлено"
                : task.completed
                    ? "Выполнено"
                    : "Активная задача"
        );

        content.append(title, status);

        label.append(checkbox, content);

        fragment.append(label);
    });

    container.replaceChildren(fragment);
}