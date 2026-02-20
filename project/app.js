// Импортируем функцию генерации книг из отдельного модуля
import { generateBooks } from './scripts/bookGenerator.js';

// Глобальный массив книг — главный источник данных приложения
let books = [];

// Переменная для отслеживания текущей колонки сортировки
let sortColumn = null;
// Направление сортировки: 'asc' — по возрастанию, 'desc' — по убыванию
let sortDirection = 'asc';

// Получаем ссылки на нужные элементы HTML по их id
// Тело таблицы, куда будем вставлять строки с книгами
const tableBody = document.getElementById('table-body');
// Элемент, показывающий количество книг
const countEl = document.getElementById('count');
// Поле поиска
const searchInput = document.getElementById('search');
// Форма добавления/редактирования книги
const form = document.getElementById('book-form');

// Асинхронная функция загрузки книг из Open Library
async function loadBooks() {
  try {
    // Ждём, пока generateBooks вернёт массив книг
    books = await generateBooks(10);
    // Отображаем полученные книги в таблице
    render();
  } catch (err) {
    // Если произошла ошибка — выводим её в консоль
    console.error('Ошибка загрузки книг:', err);
    // И показываем пользователю всплывающее сообщение
    alert('Не удалось загрузить книги. Попробуйте ещё раз.');
  }
}

// Обработчик кнопки "Загрузить JSON" — перезагружает книги из API
document.getElementById('reload').addEventListener('click', loadBooks);

// Функция нормализации данных книги из формы
// Убирает лишние пробелы и приводит числовые поля к нужному типу
function normalizeBook(data) {
  return {
    // Сохраняем id как есть (может быть пустым при добавлении новой книги)
    id: data.id,
    // Убираем пробелы в начале и конце строки названия
    title: data.title.trim(),
    // Убираем пробелы в начале и конце строки автора
    author: data.author.trim(),
    // Убираем пробелы у жанра
    genre: data.genre.trim(),
    // Преобразуем год в число, если введён, иначе null
    year: data.year ? parseInt(data.year) : null,
    // Преобразуем рейтинг в число с плавающей точкой, если введён, иначе null
    rating: data.rating ? parseFloat(data.rating) : null
  };
}

// Функция отображения таблицы книг на странице
function render() {
  // Очищаем тело таблицы перед перерисовкой
  tableBody.innerHTML = '';

  // Получаем текст поиска, приводим к нижнему регистру и убираем пробелы
  const query = searchInput.value.toLowerCase().trim();

  // Фильтруем книги по поисковому запросу (по названию или автору)
  let filtered = books.filter(book =>
    book.title.toLowerCase().includes(query) ||
    book.author.toLowerCase().includes(query)
  );

  // Если задана колонка сортировки — сортируем отфильтрованный массив
  if (sortColumn) {
    filtered = [...filtered].sort((a, b) => {
      // Получаем значения сравниваемой колонки у двух книг
      let valA = a[sortColumn];
      let valB = b[sortColumn];

      // Если значение отсутствует (null/undefined) — ставим в конец
      if (valA === null || valA === undefined) valA = '';
      if (valB === null || valB === undefined) valB = '';

      // Сравниваем числа как числа, строки как строки
      if (typeof valA === 'number' && typeof valB === 'number') {
        return sortDirection === 'asc' ? valA - valB : valB - valA;
      }

      // Строковое сравнение без учёта регистра
      const strA = String(valA).toLowerCase();
      const strB = String(valB).toLowerCase();
      if (strA < strB) return sortDirection === 'asc' ? -1 : 1;
      if (strA > strB) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });
  }

  // Обновляем счётчик книг
  countEl.textContent = filtered.length;

  // Для каждой книги из отфильтрованного массива создаём строку таблицы
  filtered.forEach(book => {
    // Создаём элемент строки таблицы
    const tr = document.createElement('tr');
    // Сохраняем id книги в data-атрибуте строки для последующего поиска
    tr.dataset.id = book.id;

    // Заполняем строку ячейками с данными книги
    tr.innerHTML = `
      <td>${book.title}</td>
      <td>${book.author}</td>
      <td>${book.genre || ''}</td>
      <td>${book.year || ''}</td>
      <td>${book.rating !== null ? book.rating : ''}</td>
      <td>
        <button class="edit btn-edit">Редактировать</button>
        <button class="delete btn-delete">Удалить</button>
      </td>
    `;

    // Добавляем строку в тело таблицы
    tableBody.appendChild(tr);
  });
}

// Делегирование событий: один обработчик на всё тело таблицы
// Это эффективнее, чем вешать обработчик на каждую кнопку отдельно
tableBody.addEventListener('click', e => {
  // Ищем ближайшую строку таблицы от элемента, на который кликнули
  const tr = e.target.closest('tr');
  // Если строка не найдена — выходим
  if (!tr) return;

  // Получаем id книги из data-атрибута строки
  const id = tr.dataset.id;

  // Если нажата кнопка удаления
  if (e.target.classList.contains('delete')) {
    // Показываем диалог подтверждения удаления
    if (confirm('Удалить эту книгу?')) {
      // Удаляем книгу из массива по id
      books = books.filter(b => b.id !== id);
      // Перерисовываем таблицу
      render();
    }
  }

  // Если нажата кнопка редактирования
  if (e.target.classList.contains('edit')) {
    // Находим книгу в массиве по id
    const book = books.find(b => b.id === id);
    // Заполняем форму данными этой книги
    fillForm(book);
  }
});

// Обработчик отправки формы (добавление или редактирование книги)
form.addEventListener('submit', e => {
  // Отменяем стандартное поведение формы (перезагрузку страницы)
  e.preventDefault();

  // Собираем данные из всех полей формы в объект
  const data = Object.fromEntries(new FormData(form));

  // Нормализуем данные (убираем пробелы, приводим типы)
  const bookData = normalizeBook(data);

  // Если в данных есть id — значит, редактируем существующую книгу
  if (data.id) {
    // Находим книгу в массиве по id
    const existing = books.find(b => b.id === data.id);
    // Обновляем данные книги новыми значениями
    Object.assign(existing, bookData);
  } else {
    // Иначе добавляем новую книгу с уникальным id
    books.push({
      id: crypto.randomUUID(),
      ...bookData
    });
  }

  // Сбрасываем форму после сохранения
  form.reset();
  // Очищаем скрытое поле id, чтобы следующее добавление не считалось редактированием
  form.querySelector('[name="id"]').value = '';

  // Перерисовываем таблицу с обновлёнными данными
  render();
});

// Функция заполнения формы данными выбранной книги для редактирования
function fillForm(book) {
  // Заполняем каждое поле формы соответствующим значением из объекта книги
  form.querySelector('[name="id"]').value = book.id;
  form.querySelector('[name="title"]').value = book.title || '';
  form.querySelector('[name="author"]').value = book.author || '';
  form.querySelector('[name="genre"]').value = book.genre || '';
  form.querySelector('[name="year"]').value = book.year || '';
  form.querySelector('[name="rating"]').value = book.rating || '';

  // Прокручиваем страницу к форме, чтобы пользователь её увидел
  form.scrollIntoView({ behavior: 'smooth' });
}

// Обработчик поля поиска: фильтрует таблицу в реальном времени при вводе
searchInput.addEventListener('input', () => render());

// Обработчик кнопки "Скачать JSON" — сохраняет текущий список книг в файл
document.getElementById('export').addEventListener('click', () => {
  // Преобразуем массив книг в JSON-строку с отступами для читаемости
  const json = JSON.stringify(books, null, 2);
  // Создаём объект Blob с JSON-данными и типом application/json
  const blob = new Blob([json], { type: 'application/json' });
  // Создаём временную ссылку на этот файл
  const url = URL.createObjectURL(blob);
  // Создаём невидимый элемент <a> для программного скачивания
  const a = document.createElement('a');
  // Устанавливаем адрес файла
  a.href = url;
  // Задаём имя скачиваемого файла
  a.download = 'books.json';
  // Программно кликаем по ссылке, инициируя скачивание
  a.click();
  // Освобождаем память, удаляя временную ссылку
  URL.revokeObjectURL(url);
});

// Обработчик кнопки "Очистить всё" — удаляет все книги после подтверждения
document.getElementById('clear-all').addEventListener('click', () => {
  // Показываем диалог подтверждения
  if (confirm('Удалить все книги? Это действие нельзя отменить.')) {
    // Очищаем массив книг
    books = [];
    // Перерисовываем пустую таблицу
    render();
  }
});

// Сортировка по клику на заголовок таблицы
// Получаем все заголовки с атрибутом data-col
document.querySelectorAll('th[data-col]').forEach(th => {
  th.addEventListener('click', () => {
    // Получаем название колонки из data-атрибута
    const col = th.dataset.col;

    // Если кликаем по той же колонке — меняем направление сортировки
    if (sortColumn === col) {
      sortDirection = sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      // Если кликаем по новой колонке — устанавливаем её и сортируем по возрастанию
      sortColumn = col;
      sortDirection = 'asc';
    }

    // Убираем классы сортировки у всех заголовков
    document.querySelectorAll('th[data-col]').forEach(h => {
      h.classList.remove('sort-asc', 'sort-desc');
    });
    // Добавляем класс текущей сортировки к нажатому заголовку
    th.classList.add(sortDirection === 'asc' ? 'sort-asc' : 'sort-desc');

    // Перерисовываем таблицу с новой сортировкой
    render();
  });
});

// Запускаем загрузку книг при открытии страницы
loadBooks();
