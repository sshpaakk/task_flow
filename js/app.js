import {
    loadTasks,
    saveTasks,
    loadTheme,
    saveTheme
} from "./storage.js";

import {
    validateTask,
    addTask,
    updateTask,
    deleteTask,
    toggleTask,
    clearCompleted,
    findTask,
    filterTasks,
    searchTasks,
    sortTasks,
    importTasks
} from "./tasks.js";

import {
    fetchTasks
} from "./api.js";

import {
    $,
    renderTasks,
    renderStatistics,
    renderUpcoming,
    showNotification,
    showFormError,
    applyTheme,
    renderExternalTasks
} from "./ui.js";

import {
    debounce
} from "./utils.js";

//текущее состояние приложения
const state = {
    tasks: [],
    filter: "all",
    search: "",
    sort: "newest",
    theme: "pink",
    externalTasks: []
};

//идентификатор текущей загрузки
let loadVersion = 0;

//получение элементов интерфейса
const taskModal = $("taskModal");
const importModal = $("importModal");
const taskForm = $("taskForm");
const taskList = $("taskList");

//обновление списка с учётом поиска и фильтров
function renderTaskList() {
    let tasks = filterTasks(
        state.tasks,
        state.filter
    );

    tasks = searchTasks(
        tasks,
        state.search
    );

    tasks = sortTasks(
        tasks,
        state.sort
    );

    renderTasks(tasks, state.tasks.length);
}

//обновление основного интерфейса
function render() {
    renderTaskList();

    renderStatistics(state.tasks);

    renderUpcoming(state.tasks);
}

//сохранение изменений и обновление интерфейса
function commitTasks(tasks) {
    try {
        saveTasks(tasks);

        state.tasks = tasks;

        render();

        return true;

    } catch (error) {
        showNotification(
            "Не удалось сохранить данные в браузере",
            true
        );

        console.error(error);

        return false;
    }
}

//открытие формы создания задачи
function openCreateModal() {
    taskForm.reset();

    $("taskId").value = "";
    $("taskPriority").value = "medium";
    $("modalTitle").textContent = "Новая задача";

    showFormError("");

    if (!taskModal.open) {
        taskModal.showModal();
    }

    $("taskTitle").focus();
}

//открытие формы редактирования задачи
function openEditModal(id) {
    const task = findTask(state.tasks, id);

    if (!task) {
        showNotification("Задача не найдена", true);
        return;
    }

    $("modalTitle").textContent =
        "Редактирование задачи";

    $("taskId").value = task.id;
    $("taskTitle").value = task.title;

    $("taskDescription").value =
        task.description;

    $("taskDeadline").value = task.deadline;
    $("taskPriority").value = task.priority;

    showFormError("");

    if (!taskModal.open) {
        taskModal.showModal();
    }

    $("taskTitle").focus();
}

//закрытие формы задачи
function closeTaskModal() {
    taskModal.close();

    taskForm.reset();

    showFormError("");
}

//обработка отправки формы
taskForm.addEventListener("submit", event => {
    event.preventDefault();

    const id = $("taskId").value;

    const data = {
        title: $("taskTitle").value,
        description: $("taskDescription").value,
        deadline: $("taskDeadline").value,
        priority: $("taskPriority").value
    };

    //проверка корректности ввода даты
    if ($("taskDeadline").validity.badInput) {
        showFormError("Укажите корректный срок выполнения");
        return;
    }

    //валидация пользовательских данных
    const validationError = validateTask(data);

    if (validationError) {
        showFormError(validationError);
        return;
    }

    let updatedTasks;

    if (id) {
        if (!findTask(state.tasks, id)) {
            showFormError("Задача не найдена");
            return;
        }

        updatedTasks = updateTask(
            state.tasks,
            id,
            data
        );

    } else {
        updatedTasks = addTask(
            state.tasks,
            data
        );
    }

    if (!commitTasks(updatedTasks)) {
        showFormError("Не удалось сохранить задачу");
        return;
    }

    //сброс фильтров при создании новой задачи
    if (!id) {
        state.filter = "all";
        state.search = "";

        $("searchInput").value = "";

        updateFilterButtons();

        renderTaskList();
    }

    closeTaskModal();

    showNotification(
        id
            ? "Задача успешно обновлена"
            : "Задача успешно создана"
    );
});

//открытие формы создания
$("addTaskBtn").addEventListener(
    "click",
    openCreateModal
);

$("navAdd").addEventListener(
    "click",
    openCreateModal
);

//закрытие формы
$("closeTaskModal").addEventListener(
    "click",
    closeTaskModal
);

$("cancelTaskBtn").addEventListener(
    "click",
    closeTaskModal
);

//обработка действий с карточками задач
taskList.addEventListener("click", event => {
    const button = event.target.closest("[data-action]");

    if (!button) {
        return;
    }

    const card = button.closest(".task");

    if (!card) {
        return;
    }

    const id = card.dataset.id;
    const action = button.dataset.action;

    const task = findTask(state.tasks, id);

    if (!task) {
        return;
    }

    //изменение статуса задачи
    if (action === "toggle") {
        const updatedTasks = toggleTask(
            state.tasks,
            id
        );

        if (commitTasks(updatedTasks)) {
            showNotification(
                task.completed
                    ? "Задача возвращена в активные"
                    : "Задача выполнена"
            );
        }
    }

    //редактирование задачи
    if (action === "edit") {
        openEditModal(id);
    }

    //удаление задачи
    if (action === "delete") {
        const confirmed = confirm(
            `Удалить задачу «${task.title}»?`
        );

        if (!confirmed) {
            return;
        }

        const updatedTasks = deleteTask(
            state.tasks,
            id
        );

        if (commitTasks(updatedTasks)) {
            showNotification("Задача удалена");
        }
    }
});

//удаление выполненных задач
$("clearCompletedBtn").addEventListener("click", () => {
    const confirmed = confirm(
        "Удалить все выполненные задачи?"
    );

    if (!confirmed) {
        return;
    }

    const updatedTasks = clearCompleted(
        state.tasks
    );

    if (commitTasks(updatedTasks)) {
        showNotification(
            "Выполненные задачи удалены"
        );
    }
});

//обновление состояния кнопок фильтрации
function updateFilterButtons() {
    document.querySelectorAll("[data-filter]")
        .forEach(button => {
            const selected =
                button.dataset.filter === state.filter;

            button.classList.toggle(
                "active",
                selected
            );

            button.setAttribute(
                "aria-pressed",
                String(selected)
            );
        });
}

//фильтрация задач по статусу
document.querySelectorAll("[data-filter]")
    .forEach(button => {
        button.addEventListener("click", () => {
            state.filter = button.dataset.filter;

            updateFilterButtons();

            renderTaskList();
        });
    });

//поиск задач с задержкой
const delayedSearch = debounce(() => {
    renderTaskList();
}, 300);

$("searchInput").addEventListener("input", event => {
    state.search = event.target.value;

    delayedSearch();
});

//сортировка задач
$("sortSelect").addEventListener("change", event => {
    state.sort = event.target.value;

    renderTaskList();
});

//переключение цветовой темы
document.querySelectorAll(".theme-switch .swatch")
    .forEach(button => {
        button.addEventListener("click", () => {
            const theme = button.dataset.theme;

            try {
                saveTheme(theme);

                state.theme = theme;

                applyTheme(theme);

            } catch (error) {
                showNotification(
                    "Не удалось сохранить цветовую тему",
                    true
                );

                console.error(error);
            }
        });
    });

//получение выбранных внешних задач
function getSelectedExternalTasks() {
    const selectedIds = Array.from(
        $("apiTaskList").querySelectorAll(
            "input[type='checkbox']:checked:not(:disabled)"
        )
    ).map(checkbox => Number(checkbox.value));

    const selected = new Set(selectedIds);

    return state.externalTasks.filter(task =>
        selected.has(task.id)
    );
}

//обновление кнопки импорта
function updateImportButton() {
    const count = getSelectedExternalTasks().length;

    $("importSelectedBtn").disabled = count === 0;

    $("importSelectedBtn").textContent =
        count === 0
            ? "Добавить выбранные"
            : `Добавить выбранные (${count})`;
}

//загрузка задач из api
async function loadExternalTasks(force = false) {
    const currentVersion = ++loadVersion;

    state.externalTasks = [];

    $("apiStatus").textContent =
        "Загрузка данных...";

    $("apiStatus").className = "muted";

    $("apiTaskList").replaceChildren();

    $("retryApiBtn").hidden = true;

    updateImportButton();

    try {
        const tasks = await fetchTasks(force);

        //игнорирование неактуального результата
        if (
            currentVersion !== loadVersion ||
            !importModal.open
        ) {
            return;
        }

        state.externalTasks = tasks;

        //обработка отсутствия результатов
        if (tasks.length === 0) {
            $("apiStatus").textContent =
                "Внешний источник не содержит задач";

            $("retryApiBtn").hidden = false;

            return;
        }

        $("apiStatus").textContent =
            `Загружено задач: ${tasks.length}`;

        renderExternalTasks(
            tasks,
            state.tasks
        );

        updateImportButton();

    } catch (error) {
        if (
            currentVersion !== loadVersion ||
            !importModal.open
        ) {
            return;
        }

        $("apiStatus").textContent = error.message;

        $("apiStatus").className = "alert error";

        $("retryApiBtn").hidden = false;

        console.error(error);
    }
}

//открытие окна импорта
function openImportModal() {
    if (importModal.open) {
        return;
    }

    importModal.showModal();

    loadExternalTasks();
}

//закрытие окна импорта
$("closeImportModal").addEventListener("click", () => {
    importModal.close();
});

//сброс состояния при закрытии окна
importModal.addEventListener("close", () => {
    if (!importModal.open) {
        loadVersion++;

        state.externalTasks = [];

        $("apiTaskList").replaceChildren();

        updateImportButton();
    }
});

//открытие окна импорта через кнопки
$("importBtn").addEventListener(
    "click",
    openImportModal
);

$("navImport").addEventListener(
    "click",
    openImportModal
);

//повторная загрузка при ошибке api
$("retryApiBtn").addEventListener("click", () => {
    loadExternalTasks(true);
});

//обработка выбора внешних задач
$("apiTaskList").addEventListener(
    "change",
    updateImportButton
);

//импорт отмеченных задач
$("importSelectedBtn").addEventListener("click", () => {
    const selectedTasks = getSelectedExternalTasks();

    if (selectedTasks.length === 0) {
        return;
    }

    const updatedTasks = importTasks(
        state.tasks,
        selectedTasks
    );

    const addedCount =
        updatedTasks.length - state.tasks.length;

    if (addedCount === 0) {
        $("apiStatus").textContent =
            "Выбранные задачи уже добавлены";

        return;
    }

    if (!commitTasks(updatedTasks)) {
        $("apiStatus").textContent =
            "Не удалось сохранить импортированные задачи";

        $("apiStatus").className = "alert error";

        return;
    }

    //сброс фильтров после импорта
    state.filter = "all";
    state.search = "";

    $("searchInput").value = "";

    updateFilterButtons();

    renderTaskList();

    importModal.close();

    showNotification(
        `Добавлено задач: ${addedCount}`
    );
});

//восстановление данных и первый запуск
function init() {
    let loadingError = false;

    try {
        state.tasks = loadTasks();

        state.theme = loadTheme();

    } catch (error) {
        loadingError = true;

        console.error(error);
    }

    //отображение текущей даты
    $("currentDate").textContent =
        new Date().toLocaleDateString("ru-RU", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric"
        });

    $("currentDate").style.textTransform =
        "capitalize";

    applyTheme(state.theme);

    updateFilterButtons();

    render();

    if (loadingError) {
        showNotification(
            "Не удалось восстановить сохранённые данные",
            true
        );
    }
}

//запуск приложения
init();