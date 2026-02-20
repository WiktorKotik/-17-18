// Массив жанров (subjects), которые поддерживает Open Library API
const SUBJECTS = [
  'horror',
  'fantasy',
  'science_fiction',
  'mystery',
  'romance',
  'thriller',
  'adventure',
  'history',
  'biography',
  'classics'
];

// Функция для выбора случайного элемента из массива
// Принимает массив arr и возвращает случайный элемент
function randomItem(arr) {
  // Math.random() даёт число от 0 до 1, умножаем на длину массива,
  // Math.floor округляет вниз до целого — получаем случайный индекс
  return arr[Math.floor(Math.random() * arr.length)];
}

// Асинхронная функция для генерации списка книг из Open Library API
// count — сколько книг нужно получить, по умолчанию 10
// Экспортируем, чтобы использовать в app.js
export async function generateBooks(count = 10) {
  // Делаем до 5 попыток, если запрос не удался или данные некорректные
  for (let attempt = 0; attempt < 5; attempt++) {
    // Выбираем случайный жанр из массива SUBJECTS
    const subject = randomItem(SUBJECTS);

    // Формируем URL запроса к Open Library по выбранному жанру
    // limit=50 — берём до 50 книг, чтобы было из чего выбрать
    const url = `https://openlibrary.org/subjects/${subject}.json?limit=50`;

    // Выполняем HTTP-запрос и ждём ответа
    const response = await fetch(url);

    // Если сервер вернул ошибку — переходим к следующей попытке
    if (!response.ok) continue;

    // Преобразуем ответ из JSON-текста в JavaScript-объект
    const data = await response.json();

    // Проверяем, что в ответе есть массив works (список книг)
    // Если нет — переходим к следующей попытке
    if (!data.works || !Array.isArray(data.works)) continue;

    // Формируем массив книг из полученных данных
    const books = data.works
      // Оставляем только книги, у которых есть название и хотя бы один автор
      .filter(b => b.title && b.authors?.length)
      // Берём только нужное количество книг
      .slice(0, count)
      // Преобразуем каждый объект книги в нужный нам формат
      .map(book => ({
        // Генерируем уникальный идентификатор для каждой книги
        id: crypto.randomUUID(),
        // Название книги
        title: book.title,
        // Авторы через запятую (может быть несколько)
        author: book.authors.map(a => a.name).join(', '),
        // Жанр — тот, который мы выбрали случайно
        genre: subject,
        // Год первого издания, если есть, иначе null
        year: book.first_publish_year ?? null,
        // Случайный рейтинг от 3.0 до 5.0, округлённый до 1 знака
        rating: +(Math.random() * 2 + 3).toFixed(1)
      }));

    // Если книги успешно получены — возвращаем массив
    if (books.length > 0) {
      return books;
    }
  }

  // Если за 5 попыток не удалось получить книги — выбрасываем ошибку
  throw new Error('Не удалось сгенерировать книги');
}
