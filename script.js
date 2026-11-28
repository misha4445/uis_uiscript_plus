    (() => {
      'use strict';

      let fatalBox = null;
      let fatalTimer = null;

      function showFatal(message) {
        if (fatalBox) fatalBox.remove();
        clearTimeout(fatalTimer);
        const box = document.createElement('div');
        fatalBox = box;
        box.style.cssText = 'position:fixed;top:60px;left:50%;transform:translateX(-50%);background:#7f1d1d;color:#fff;padding:12px 16px;border-radius:8px;font:13px/1.5 monospace;z-index:99999;max-width:92vw;white-space:pre-wrap;box-shadow:0 8px 24px rgba(0,0,0,.4);';
        box.textContent = message;
        document.body.appendChild(box);
        fatalTimer = setTimeout(() => {
          box.remove();
          if (fatalBox === box) fatalBox = null;
        }, 10000);
      }

      window.addEventListener('error', (e) => {
        if (/ResizeObserver loop/i.test(e.message || '')) return;
        showFatal('Ошибка JS: ' + e.message + ' (строка ' + e.lineno + ')');
      });

      window.addEventListener('unhandledrejection', (e) => {
        showFatal('Ошибка JS: ' + ((e.reason && e.reason.message) || e.reason));
      });

      const $ = (selector, root = document) => root.querySelector(selector);

      const editor = $('#editor');
      const lineNumbers = $('#lineNumbers');
      const runBtn = $('#runBtn');
      const downloadBtn = $('#downloadBtn');
      const viewHtmlBtn = $('#viewHtmlBtn');
      const htmlModal = $('#htmlModal');
      const htmlCode = $('#htmlCode');
      const htmlInfo = $('#htmlInfo');
      const htmlCopyBtn = $('#htmlCopyBtn');
      const htmlDownloadBtn = $('#htmlDownloadBtn');
      const examplesBtn = $('#examplesBtn');
      const helpBtn = $('#helpBtn');
      const clearBtn = $('#clearBtn');
      const desktopBtn = $('#desktopBtn');
      const mobileBtn = $('#mobileBtn');
      const previewScroll = $('#previewScroll');
      const preview = $('#preview');
      const previewEmpty = $('#previewEmpty');
      const consoleBody = $('#consoleBody');
      const consoleCount = $('#consoleCount');
      const consoleClearBtn = $('#consoleClearBtn');
      const examplesModal = $('#examplesModal');
      const welcomeModal = $('#welcomeModal');
      const welcomeStartBtn = $('#welcomeStartBtn');
      const helpModal = $('#helpModal');
      const examplesList = $('#examplesList');
      const toastHost = $('#toastHost');
      const appStatus = $('#appStatus');
      const statusLeft = $('#statusLeft');
      const statusCenter = $('#statusCenter');
      const statusRight = $('#statusRight');
      const main = $('#main');
      const splitter = $('#splitter');
      const editorPane = $('.editor-pane');
      const highlightEl = $('#highlight');
      const curBar = $('#curBar');
      const errBar = $('#errBar');
      const errorSummary = $('#errorSummary');
      const fontMinus = $('#fontMinus');
      const fontPlus = $('#fontPlus');
      const autoBtn = $('#autoBtn');
      const openFileBtn = $('#openFileBtn');
      const saveSourceBtn = $('#saveSourceBtn');
      const newTabBtn = $('#newTabBtn');
      const shareBtn = $('#shareBtn');
      const pasteCodeBtn = $('#pasteCodeBtn');
      const fileInput = $('#fileInput');
      const previewWindow = $('#previewWindow');
      const previewBtn = $('#previewBtn');
      const viewPreviewBtn = $('#viewPreviewBtn');
      const viewConsoleBtn = $('#viewConsoleBtn');
      const menuClearConsole = $('#menuClearConsole');
      const consoleToggleBtn = $('#consoleToggleBtn');
      const autoChip = $('#autoChip');
      const examplesSearch = $('#examplesSearch');
      const pwRerun = $('#pwRerun');
      const pwNewTab = $('#pwNewTab');
      const pwFullscreen = $('#pwFullscreen');
      const pwClose = $('#pwClose');
      let previewReturnFocus = null;
      const EMPTY_HTML = previewEmpty.innerHTML;

      const IMAGE_PLACEHOLDER =
        'data:image/svg+xml;charset=utf-8,' +
        encodeURIComponent(
          '<svg xmlns="http://www.w3.org/2000/svg" width="180" height="100">' +
          '<rect width="100%" height="100%" fill="#e5e7eb"></rect>' +
          '<text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-family="Arial" font-size="12" fill="#64748b">нет изображения</text>' +
          '</svg>'
        );

      const CODE_KEY = 'uis_code_v1';
      const storage = (action, key, value) => {
        try {
          return localStorage[action + 'Item'](key, value);
        } catch {
          return null;
        }
      };
      const safeStorage = {
        get: () => storage('get', CODE_KEY),
        set: (value) => storage('set', CODE_KEY, value)
      };

      const PREFS_KEY = 'uis_prefs_v1';

      function loadPrefs() {
        try {
          return JSON.parse(storage('get', PREFS_KEY)) || {};
        } catch {
          return {};
        }
      }

      function savePrefs() {
        storage('set', PREFS_KEY, JSON.stringify(prefs));
      }

      const prefs = Object.assign({ autorun: false, fontSize: 13, consoleH: 200, consoleOpen: true, device: 'desktop' }, loadPrefs());
      prefs.autorun = prefs.autorun === true;
      prefs.fontSize = Math.min(22, Math.max(10, Number(prefs.fontSize) || 13));
      prefs.consoleH = Math.min(600, Math.max(90, Number(prefs.consoleH) || 200));
      prefs.consoleOpen = prefs.consoleOpen !== false;
      prefs.device = prefs.device === 'mobile' ? 'mobile' : 'desktop';

      const DEFAULT_CODE = `// UIscript + 1.0 — стартовый пример
окно "Демо"
  заголовок "Привет, UIscript +!"
  текст "Введите имя и нажмите «Поздороваться»."
  поле имя
  строка
    кнопка "Поздороваться"
      нажми:
        если имя == ""
          сообщение "Сначала введите имя"
        иначе
          сообщение "Привет, {имя}!"
    кнопка "Очистить поле"
      нажми:
        очистить имя
        показать "Поле очищено"`;

      const EXAMPLES = [
        {
          title: 'Кнопка и сообщение',
          code: `// Первая программа: окно, текст и кнопка с событием
окно "Демо"
  заголовок "Кнопка"
  текст "Нажми кнопку"
  кнопка "Старт"
    нажми:
      сообщение "Кнопка работает!"
      показать "Нажатие зарегистрировано"`
        },
        {
          title: 'Счётчик (реактивный)',
          code: `// Надпись обновляется сама — без "установить"
пусть счётчик = 0

окно "Счётчик"
  заголовок "{счётчик}"
    центр
    размер 48
  строка
    кнопка "Минус"
      нажми:
        счётчик = счётчик - 1
    кнопка "Сброс"
      нажми:
        счётчик = 0
    кнопка "Плюс"
      нажми:
        счётчик = счётчик + 1`
        },
        {
          title: 'Форма и условия',
          code: `// Проверка ввода: обрезать() убирает пробелы по краям,
// так что имя из одних пробелов тоже считается пустым
окно "Анкета"
  заголовок "Анкета"
  текст "Введите имя, поставьте галочку и нажмите кнопку"
  поле имя "Ваше имя"
  галочка согласен "Согласен с условиями"
  кнопка "Проверить"
    нажми:
      если обрезать(имя) == ""
        сообщение "Введите имя"
        фокус имя
      иначе если не согласен
        сообщение "Нужно согласие"
      иначе
        сообщение "Привет, {обрезать(имя)}!"`
        },
        {
          title: 'Список покупок',
          code: `// Поле ввода, список и счётчик позиций (он обновляется сам)
окно "Покупки"
  заголовок "Список покупок"
  строка
    поле товар "Что купить?"
    кнопка "Добавить"
      нажми:
        если обрезать(товар) == ""
          сообщение "Введите название товара"
        иначе
          добавить покупки "{обрезать(товар)}"
          очистить товар
          фокус товар
  список покупки
  текст "Позиций: {длина(покупки)}"
    цвет "#64748b"
  строка
    кнопка "Удалить первый"
      нажми:
        удалить покупки 0
    кнопка "Удалить последний"
      нажми:
        удалить покупки -1
    кнопка "Очистить"
      нажми:
        очистить покупки`
        },
        {
          title: 'Ползунок',
          code: `// Значение ползунка доступно по его имени — надписи обновляются сами
окно "Ползунок"
  текст "Перетащи ползунок"
  ползунок громкость
    мин 0
    макс 100
    значение 50
  заголовок "Громкость: {громкость}%"
    центр
  текст "Слишком громко!"
    цвет "#dc2626"
    жирный
    невидимый если громкость < 80`
        },
        {
          title: 'Цикл: таблица умножения',
          code: `// Цикл «повторить»: внутри доступны i (с 1) и индекс (с 0)
окно "Таблица умножения"
  поле множитель "Число"
  кнопка "Показать таблицу"
    нажми:
      если не число_ли(множитель)
        сообщение "Введите число, например 7"
      иначе
        пусть m = число(множитель)
        очистить таблица
        повторить 10 раз:
          добавить таблица "{m} × {i} = {округлить(m * i, 6)}"
  список таблица`
        },
        {
          title: 'Стили и переключение',
          code: `// Свойства оформления и действия «скрыть», «открыть», «переключить»
окно "Стили"
  заголовок "Карточка"
  карточка инфо
    фон "#eff6ff"
    рамка "#3b82f6"
    скругление 12
    отступ 12
    текст "Содержимое карточки"
  строка
    кнопка "Переключить"
      нажми:
        переключить инфо
    кнопка "Скрыть"
      нажми:
        скрыть инфо
    кнопка "Показать"
      нажми:
        открыть инфо`
        },
        {
          title: 'Калькулятор (выбор и функции)',
          code: `// Выбор операции, проверка ввода и вывод результата.
// число_ли() не даёт посчитать «abc» или пустое поле
окно "Калькулятор"
  строка
    поле первое "Число A"
    выбор операция
      вариант "+"
      вариант "−"
      вариант "×"
      вариант "÷"
    поле второе "Число B"
  кнопка "Посчитать"
    нажми:
      если не число_ли(первое) или не число_ли(второе)
        установить итог "Введите оба числа"
      иначе
        пусть x = число(первое)
        пусть y = число(второе)
        если операция == "+"
          установить итог "Результат: {округлить(x + y, 6)}"
        иначе если операция == "−"
          установить итог "Результат: {округлить(x - y, 6)}"
        иначе если операция == "×"
          установить итог "Результат: {округлить(x * y, 6)}"
        иначе если y == 0
          установить итог "На ноль делить нельзя"
        иначе
          установить итог "Результат: {округлить(x / y, 6)}"
  текст итог "Введите числа и нажмите «Посчитать»"`
        },
        {
          title: 'Секундомер (таймеры и функции)',
          code: `// Таймер + реактивная надпись. Функция два() добавляет ведущий ноль: 5 → "05"
пусть секунды = 0
пусть идёт = ложь

функция два(n):
  если n < 10
    вернуть "0" + n
  вернуть n

окно "Секундомер"
  заголовок "{два(пол(секунды / 60))}:{два(секунды % 60)}"
    центр
    размер 48
  текст "Идёт…"
    центр
    цвет "#16a34a"
    невидимый если не идёт
  строка
    кнопка "Старт / Пауза"
      нажми:
        идёт = не идёт
    кнопка "Сброс"
      нажми:
        секунды = 0
        идёт = ложь

каждую секунду:
  если идёт
    секунды = секунды + 1`
        },
        {
          title: 'Часы',
          code: `// Таймер без тела просто обновляет реактивные надписи
окно "Часы"
  заголовок "{сейчас()}"
    центр
    размер 48
  текст "{дата()}"
    центр
    цвет "#64748b"

каждую секунду:`
        },
        {
          title: 'Угадай число',
          code: `// Игра: проверка ввода, подсказки «Больше / Меньше» и новая партия
пусть секрет = случайное(1, 100)
пусть попытки = 0
пусть победа = ложь

окно "Угадай число"
  текст "Я загадал целое число от 1 до 100"
  строка
    поле догадка "Ваше число"
    кнопка "Проверить"
      выключен если победа
      нажми:
        пусть г = число(догадка)
        если не число_ли(догадка)
          установить ответ "Введите число"
        иначе если г < 1 или г > 100 или г != пол(г)
          установить ответ "Нужно целое число от 1 до 100"
        иначе
          попытки = попытки + 1
          если г == секрет
            победа = истина
            установить ответ "Верно! Попыток: {попытки}"
          иначе если г < секрет
            установить ответ "Больше"
          иначе
            установить ответ "Меньше"
  текст ответ ""
    жирный
  кнопка "Новая игра"
    нажми:
      секрет = случайное(1, 100)
      попытки = 0
      победа = ложь
      очистить догадка
      установить ответ ""
      фокус догадка`
        },
        {
          title: 'Блокировка кнопки и ссылка',
          code: `// Кнопка включается и выключается действиями «включить» / «отключить»
окно "Согласие"
  галочка ок "Я принимаю условия"
    измени:
      если ок
        включить далее
      иначе
        отключить далее
  ссылка "Условия использования"
    адрес "https://example.com"
  кнопка далее "Продолжить"
    выключен
    нажми:
      сообщение "Спасибо!"`
        },
        {
          title: 'Свои функции',
          code: `// Функции с параметрами и возвратом значения
функция привет(кто):
  если обрезать(кто) == ""
    вернуть "Привет, незнакомец!"
  вернуть "Привет, " + обрезать(кто) + "!"

функция квадрат(x):
  вернуть x * x

окно "Функции"
  заголовок "Функции"
  поле имя "Имя"
  поле значение "Число"
  текст результат "Результат появится здесь"
    жирный
  кнопка "Поприветствовать"
    нажми:
      установить результат привет(имя)
  кнопка "Возвести в квадрат"
    нажми:
      если число_ли(значение)
        установить результат "Квадрат: {квадрат(число(значение))}"
      иначе
        установить результат "Введите число"`
        },
        {
          title: 'Живой пересчёт: температура',
          code: `// Реактивность работает и для полей ввода:
// результат пересчитывается при каждом нажатии клавиши
окно "Цельсий → Фаренгейт"
  поле градусы "Градусы Цельсия, например 36,6"
  заголовок "{округлить(число(градусы) * 9 / 5 + 32, 1)} °F"
    центр
    невидимый если не число_ли(градусы)
  текст "Введите число — результат появится сразу"
    цвет "#64748b"
    центр
    невидимый если число_ли(градусы)`
        },
        {
          title: 'Счётчик символов',
          code: `// Область ввода с живым счётчиком и предупреждением о лимите
пусть лимит = 100

окно "Заметка"
  область заметка "Напишите что-нибудь…"
  текст "Символов: {длина(заметка)} из {лимит}"
    цвет "#64748b"
  текст "Слишком длинно!"
    цвет "#dc2626"
    жирный
    невидимый если длина(заметка) <= лимит
  кнопка "Очистить"
    нажми:
      очистить заметка`
        },
        {
          title: 'Отложенное действие',
          code: `// «через» выполняет блок один раз после паузы
окно "Напоминание"
  кнопка "Напомнить через 3 секунды"
    нажми:
      показать "Таймер запущен…"
      через 3 сек:
        сообщение "Время вышло!"`
        },
        {
          title: 'Медиа',
          code: `// Картинка и видео по прямой ссылке (видео — .mp4, .webm, .ogg).
// Если картинка не загрузилась, покажется серая заглушка
окно "Медиа"
  заголовок "Картинка"
  картинка "https://mdn.github.io/shared-assets/images/examples/balloon.jpg"
    скругление 12

  заголовок "Видео"
  видео "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4"
    скругление 12`
        },
        {
          title: 'Мой IP',
          code: `// Пример реального запроса
пусть данные = "нет"

окно "Мой IP"
  кнопка "Узнать IP"
    нажми:
      данные = "загрузка"
      запрос "https://api.ipify.org?format=json" в данные
      
  текст "Загрузка..."
    невидимый если данные != "загрузка"
    
  заголовок "Ваш IP: {путь(данные, 'ip')}"
    центр
    невидимый если данные == "нет" или данные == "загрузка" или данные == null`
        },
        {
          title: 'Условные свойства',
          code: `// Свойства с условием пересчитываются автоматически
пусть счётчик = 0

окно "Лимит"
  заголовок "Не больше 5"
  текст "{счётчик} / 5"
    размер 28
    центр
    жирный если счётчик >= 5
  текст "Лимит достигнут!"
    центр
    цвет "#dc2626"
    невидимый если счётчик < 5
  строка
    кнопка "Добавить"
      выключен если счётчик >= 5
      нажми:
        счётчик = счётчик + 1
    кнопка "Сброс"
      выключен если счётчик == 0
      нажми:
        счётчик = 0`
        },
        {
          title: 'Кликер со звуком',
          code: `// Кликер с надписью и звуком
пусть а = память("а", 0)
окно "Кликер UIscript+"
  заголовок "Счётчик в памяти: {а}"
  кнопка "Увеличить + Бип + Сохранить"
    нажми:
      а += 1
      бип 520 150
      загрузить а в память
  кнопка "Скопировать результат"
    нажми:
      скопировать "Мой счёт: {а}"
      сообщение "Скопировано в буфер!"
  кнопка "Удалить прогрес"
    нажми:
      пусть а = память("a", 0)`
        }
      ];

      const TEMPLATES = [
        {
          title: 'Открытка с поздравлением',
          code: `окно "С днём рождения!"
  заголовок "С днём рождения, мама!"
    центр
    размер 32
    цвет "#e91e63"
  картинка "https://raw.githubusercontent.com/athameem/sample-images/main/nature/jpeg/3e12e195-2a45-4b2a-90d6-72dc0bb30bfe.jpg"
    скругление 16
  текст "Дорогая мама! Желаю счастья, здоровья и много радости."
    центр
  разделитель
  галочка приду "Я приду на праздник!"
  текст "Ждём тебя 15 июня в 18:00!"
    фон "#fef3c7"
    центр
    скругление 12
    отступ 12
    невидимый если не приду`
        },
        {
          title: 'Визитка',
          code: `окно "Иван Петров"
  строка
    картинка "https://mdn.github.io/shared-assets/images/examples/leopard.jpg"
      ширина 120
      высота 120
      скругление 60
    столбец
      заголовок "Иван Петров"
      подзаголовок "Веб-разработчик"
        цвет "#64748b"
  разделитель
  текст "Делаю сайты и приложения на заказ. Опыт — 5 лет."
  текст "Связаться:"
    жирный
  ссылка "Telegram: @ivan"
    адрес "https://t.me/ivan"
  ссылка "Почта: ivan@mail.ru"
    адрес "mailto:ivan@mail.ru"
  ссылка "Телефон: +7 (999) 123-45-67"
    адрес "tel:+79991234567"`
        },
        {
          title: 'Викторина',
          code: `// Викторина: у каждого вопроса — список ответов (выбрать можно только один)
пусть проверено = ложь
пусть баллы = 0

окно "Викторина: космос"
  заголовок "Проверь себя!"

  текст "1. Какая планета ближе всех к Солнцу?"
    жирный
  выбор о1 "Выберите ответ"
    вариант "Венера"
    вариант "Меркурий"
    вариант "Земля"

  текст "2. Сколько планет в Солнечной системе?"
    жирный
  выбор о2 "Выберите ответ"
    вариант "7"
    вариант "8"
    вариант "9"

  текст "3. Как называется наша галактика?"
    жирный
  выбор о3 "Выберите ответ"
    вариант "Андромеда"
    вариант "Млечный Путь"
    вариант "Туманность Ориона"

  кнопка "Проверить"
    нажми:
      если о1 == "" или о2 == "" или о3 == ""
        сообщение "Ответьте на все вопросы"
      иначе
        баллы = 0
        если о1 == "Меркурий"
          баллы += 1
        если о2 == "8"
          баллы += 1
        если о3 == "Млечный Путь"
          баллы += 1
        проверено = истина

  текст "Правильных ответов: {баллы} из 3"
    размер 22
    центр
    жирный
    невидимый если не проверено`
        },
        {
          title: 'Прайс-лист',
          code: `окно "Салон красоты «Ромашка»"
  заголовок "Наши услуги"
    центр
  подзаголовок "Работаем ежедневно с 9:00 до 21:00"
    центр
    цвет "#64748b"

  карточка
    заголовок "Маникюр"
    текст "Классический, покрытие гель-лак, дизайн."
      цвет "#475569"
    строка
      текст "1 500 ₽"
        жирный
        размер 20
      кнопка "Записаться"
        нажми:
          сообщение "Запись на маникюр принята! Мы позвоним в течение 15 минут."

  карточка
    заголовок "Педикюр"
    текст "Аппаратный, комбинированный, SPA-уход."
      цвет "#475569"
    строка
      текст "2 500 ₽"
        жирный
        размер 20
      кнопка "Записаться"
        нажми:
          сообщение "Запись на педикюр принята! Мы позвоним в течение 15 минут."

  разделитель
  текст "Адрес: ул. Ленина, 10"
    центр
  ссылка "Позвонить: +7 (999) 123-45-67"
    адрес "tel:+79991234567"
    центр`
        },
        {
          title: 'Обратный отсчёт',
          code: `// Отсчёт до события. Измените дату в строке «пусть дата_события» и подпись под таймером.
// Формат даты: "ГГГГ-ММ-ДД ЧЧ:ММ" или "ГГГГ-ММ-ДД".
пусть дата_события = "2027-02-09 18:00"

пусть дней = 0
пусть часов = 0
пусть минут = 0
пусть секунд = 0
пусть наступило = ложь

// Функция вызывается сразу и затем каждую секунду,
// поэтому нулей на экране при запуске не видно
функция обновить():
  пусть осталось = секунд_до(дата_события)
  наступило = число_ли(осталось) и осталось <= 0
  если число_ли(осталось) и осталось > 0
    дней = пол(осталось / 86400)
    часов = пол((осталось % 86400) / 3600)
    минут = пол((осталось % 3600) / 60)
    секунд = осталось % 60
  иначе
    дней = 0
    часов = 0
    минут = 0
    секунд = 0

окно "Свадьба!"
  заголовок "До нашей свадьбы"
    центр
    размер 28
  текст "{дней} д · {часов} ч · {минут} м · {секунд} с"
    центр
    размер 36
    жирный
    цвет "#e91e63"
  текст "Праздник уже наступил — спасибо, что были с нами!"
    центр
    жирный
    невидимый если не наступило
  текст "Не удалось разобрать дату — проверьте дату в строке «пусть дата_события»."
    центр
    цвет "#dc2626"
    невидимый если число_ли(секунд_до(дата_события))
  текст "9 февраля 2027, 18:00"
    центр
    цвет "#64748b"
  разделитель
  текст "Мы будем рады видеть вас!"
    центр

вызвать обновить()

каждую секунду:
  вызвать обновить()`
        },
        {
          title: 'Форма заявки',
          code: `// Форма с проверкой полей и подтверждением отправки
пусть отправлено = ложь

окно "Заявка"
  заголовок "Оставьте заявку"
  подзаголовок "Мы свяжемся с вами в течение дня"
    цвет "#64748b"
  поле имя "Ваше имя"
  поле телефон "Телефон"
  выбор тема "Тема обращения"
    вариант "Консультация"
    вариант "Заказ"
    вариант "Другое"
  область заметка "Расскажите подробнее"
  галочка согласие "Согласен на обработку данных"
  кнопка "Отправить"
    выключен если отправлено
    нажми:
      если длина(обрезать(имя)) < 2
        сообщение "Введите имя (не короче 2 символов)"
        фокус имя
      иначе если длина(обрезать(телефон)) < 6
        сообщение "Введите телефон"
        фокус телефон
      иначе если тема == ""
        сообщение "Выберите тему обращения"
      иначе если не согласие
        сообщение "Нужно согласие на обработку данных"
      иначе
        отправлено = истина
  текст "Спасибо, {обрезать(имя)}! Заявка принята — мы позвоним по номеру {обрезать(телефон)}."
    фон "#dcfce7"
    скругление 12
    отступ 12
    невидимый если не отправлено
  кнопка "Новая заявка"
    невидимый если не отправлено
    нажми:
      очистить имя
      очистить телефон
      очистить заметка
      установить тема ""
      установить согласие ложь
      отправлено = ложь`
        },
        {
          title: 'Калькулятор чаевых',
          code: `// Все суммы пересчитываются на лету — достаточно ввести счёт
окно "Чаевые"
  заголовок "Калькулятор чаевых"
  поле счёт "Сумма счёта, ₽"
  текст "Чаевые: {процент}%"
    жирный
  ползунок процент
    мин 0
    макс 30
    значение 10
  поле людей "Сколько человек"
    значение 1

  карточка
    фон "#f0fdf4"
    текст "Введите сумму счёта"
      цвет "#64748b"
      невидимый если число_ли(счёт)
    текст "Чаевые: {округлить(число(счёт) * процент / 100, 2)} ₽"
      невидимый если не число_ли(счёт)
    текст "Итого к оплате: {округлить(число(счёт) * (1 + процент / 100), 2)} ₽"
      жирный
      размер 20
      невидимый если не число_ли(счёт)
    текст "С каждого: {округлить(число(счёт) * (1 + процент / 100) / число(людей), 2)} ₽"
      невидимый если не число_ли(счёт) или не число_ли(людей) или число(людей) < 1`
        }
      ];

      const ELEMENT_WORDS = new Set([
        'окно', 'заголовок', 'подзаголовок', 'текст', 'кнопка', 'поле', 'галочка',
        'ползунок', 'область', 'картинка', 'видео', 'ссылка', 'разделитель', 'строка',
        'столбец', 'карточка', 'список', 'выбор', 'вариант'
      ]);

      const PROP_WORDS = new Set([
        'фон', 'цвет', 'размер', 'жирный', 'курсив', 'центр', 'подсказка',
        'ширина', 'высота', 'отступ', 'скругление', 'рамка', 'тень',
        'прозрачность', 'невидимый', 'мин', 'макс', 'значение', 'адрес', 'выключен'
      ]);

      const ACTION_WORDS = new Set([
        'показать', 'сообщение', 'установить', 'добавить', 'удалить',
        'очистить', 'скрыть', 'открыть', 'переключить', 'включить', 'отключить', 'фокус',
        'запрос', 'звук', 'бип', 'скопировать', 'загрузить', 'выгрузить'
      ]);


      const EVENT_WORDS = new Set(['нажми', 'измени', 'наведи', 'уход']);
      const CONTROL_WORDS = ['поле', 'галочка', 'ползунок', 'область', 'список', 'выбор'];
      const CONTAINER_WORDS = ['окно', 'строка', 'столбец', 'карточка'];
      const FLAG_STYLES = {
        'жирный': ['fontWeight', 'bold'],
        'курсив': ['fontStyle', 'italic'],
        'центр': ['textAlign', 'center'],
        'невидимый': ['display', 'none']
      };

      const EN_ALIASES = {
        sound: 'звук', audio: 'звук',bip: 'бип', beep: 'бип',copy: 'скопировать', clipboard: 'скопировать',
        save_mem: 'загрузить', load_mem: 'выгрузить',
        if: 'если', else: 'иначе', elif: 'иначе', repeat: 'повторить', let: 'пусть', var: 'пусть',
        every: 'каждые', after: 'через',
        function: 'функция', func: 'функция', call: 'вызвать', return: 'вернуть',
        window: 'окно', heading: 'заголовок', title: 'заголовок', subheading: 'подзаголовок', subtitle: 'подзаголовок',
        text: 'текст', button: 'кнопка', field: 'поле', input: 'поле', checkbox: 'галочка', slider: 'ползунок',
        textarea: 'область', area: 'область', image: 'картинка', img: 'картинка', video: 'видео', link: 'ссылка',
        divider: 'разделитель', row: 'строка', column: 'столбец', card: 'карточка', list: 'список',
        select: 'выбор', option: 'вариант',
        background: 'фон', bg: 'фон', color: 'цвет', size: 'размер', bold: 'жирный', italic: 'курсив', center: 'центр',
        hint: 'подсказка', placeholder: 'подсказка', width: 'ширина', height: 'высота', padding: 'отступ',
        radius: 'скругление', rounded: 'скругление', border: 'рамка', shadow: 'тень', opacity: 'прозрачность',
        hidden: 'невидимый', invisible: 'невидимый', min: 'мин', max: 'макс', value: 'значение',
        url: 'адрес', src: 'адрес', href: 'адрес', address: 'адрес', disabled: 'выключен',
        show: 'показать', print: 'показать', log: 'показать',
        fetch: 'запрос', request: 'запрос', http: 'запрос', get: 'запрос', post: 'запрос',
        message: 'сообщение', alert: 'сообщение', toast: 'сообщение',
        set: 'установить', add: 'добавить', append: 'добавить', remove: 'удалить', delete: 'удалить',
        clear: 'очистить', hide: 'скрыть', open: 'открыть', toggle: 'переключить',
        enable: 'включить', disable: 'отключить', focus: 'фокус',
        click: 'нажми', change: 'измени', hover: 'наведи', leave: 'уход'
      };

      let runtime = null;
      let dryRunDepth = 0;
      let saveTimer = null;
      let statusTimer = null;
      let splitterDragging = false;
      let errorLine = 0;
      let autoTimer = null;
      let lastFocus = null;

      function escapeHtml(value) {
        return String(value).replace(/[&<>"']/g, ch => ({
          '&': '&amp;',
          '<': '&lt;',
          '>': '&gt;',
          '"': '&quot;',
          "'": '&#39;'
        }[ch]));
      }

      function formatValue(value) {
        if (typeof value === 'string') return value;
        if (typeof value === 'number') return String(Number.isInteger(value) ? value : +value.toPrecision(12));
        if (value === undefined) return 'undefined';
        if (value === null) return 'null';
        if (typeof value === 'boolean') return value ? 'true' : 'false';
        if (Array.isArray(value)) return value.map(formatValue).join(', ');
        if (typeof value === 'object') {
          try {
            return JSON.stringify(value);
          } catch {
            return String(value);
          }
        }
        return String(value);
      }

      function plural(n, one, few, many) {
        const mod10 = n % 10;
        const mod100 = n % 100;
        if (mod10 === 1 && mod100 !== 11) return one;
        if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
        return many;
      }

      const logQueue = [];
      let logFlushTimer = null;

      function flushConsole() {
        logFlushTimer = null;
        if (!logQueue.length) return;
        const atBottom = consoleBody.scrollHeight - consoleBody.scrollTop - consoleBody.clientHeight < 30;
        const frag = document.createDocumentFragment();
        for (const entry of logQueue.splice(0)) {
          const line = document.createElement('div');
          line.className = `console-line ${entry.type}`;
          line.textContent = entry.text;
          if (entry.type === 'error') {
            const lineMatch = /^Строка (\d+)/.exec(entry.text);
            if (lineMatch) {
              line.dataset.line = lineMatch[1];
              line.title = 'Перейти к строке в редакторе';
            }
          }
          frag.appendChild(line);
        }
        consoleBody.appendChild(frag);
        for (let extra = consoleBody.childElementCount - 500; extra > 0; extra--) {
          consoleBody.firstElementChild.remove();
        }
        consoleCount.textContent = String(consoleBody.childElementCount);
        if (atBottom) consoleBody.scrollTop = consoleBody.scrollHeight;
      }

      function logConsole(type, message) {
        if (dryRunDepth > 0) return;
        if (logQueue.length >= 500) logQueue.shift();
        logQueue.push({ type, text: formatValue(message) });
        if (logFlushTimer === null) logFlushTimer = setTimeout(flushConsole, 16);
      }

      function clearConsole() {
        logQueue.length = 0;
        consoleBody.textContent = '';
        consoleCount.textContent = '0';
      }

      function showToast(message, type = 'info') {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.textContent = message;
        toastHost.appendChild(toast);
        while (toastHost.childElementCount > 5) {
          toastHost.firstElementChild.remove();
        }
        setTimeout(() => toast.remove(), 2800);
      }

      function openModal(modal) {
        if (!modal.classList.contains('hidden')) return;
        lastFocus = document.activeElement;
        const fromMenu = lastFocus && lastFocus.closest ? lastFocus.closest('.menu-list') : null;
        if (fromMenu) lastFocus = document.querySelector('[data-menu="' + fromMenu.id + '"]');
        closeMenu();
        modal.classList.remove('hidden');
        const closeButton = modal.querySelector('.modal-close');
        if (closeButton) closeButton.focus();
      }

      function closeModal(modal) {
        if (modal.classList.contains('hidden')) return;
        modal.classList.add('hidden');
        if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
        lastFocus = null;
      }

      function setStatus(text, type = 'ready') {
        if (statusTimer) {
          clearTimeout(statusTimer);
          statusTimer = null;
        }
        appStatus.textContent = text;
        appStatus.className = `status-pill ${type}`;
      }

      function setDevice(mode) {
        prefs.device = mode === 'mobile' ? 'mobile' : 'desktop';
        previewScroll.classList.toggle('mobile', prefs.device === 'mobile');
        desktopBtn.classList.toggle('active', prefs.device === 'desktop');
        mobileBtn.classList.toggle('active', prefs.device === 'mobile');
        statusRight.textContent = `Предпросмотр: ${prefs.device === 'mobile' ? 'Мобайл' : 'Десктоп'}`;
        savePrefs();
      }

      const FIRST_KW = new Set(['если', 'иначе', 'повторить', 'пусть', 'каждые', 'каждую', 'каждый', 'через', 'функция', 'вызвать', 'вернуть']);
      const LOGIC_WORDS = new Set([
        'и', 'или', 'не', 'если', 'раз', 'раза', 'true', 'false', 'истина', 'ложь', 'да', 'нет', 'null',
        'if', 'and', 'or', 'not', 'times'
      ]);
      const TOKEN_RE = /("(?:\\.|[^"\\])*"?|'(?:\\.|[^'\\])*'?)|(\d+(?:\.\d+)?|\.\d+)|([\p{L}_$][\p{L}\p{N}_$]*)|([=!<>+\-*\/%&|]+)/gu;

      function lineStartOf(value, pos) {
        return pos <= 0 ? 0 : value.lastIndexOf('\n', pos - 1) + 1;
      }

      function highlightString(raw) {
        const escaped = escapeHtml(raw).replace(/\{[^{}]*\}/g, (m) => `</span><span class="tk-i">${m}</span><span class="tk-s">`);
        return `<span class="tk-s">${escaped}</span>`;
      }

      function highlightLine(line) {
        const trimmed = line.trim();
        if (!trimmed) return escapeHtml(line);
        if (trimmed.startsWith('//')) return `<span class="tk-c">${escapeHtml(line)}</span>`;

        const commentAt = findCommentStart(line);
        if (commentAt > 0) {
          return highlightLine(line.slice(0, commentAt)) + `<span class="tk-c">${escapeHtml(line.slice(commentAt))}</span>`;
        }

        const isAssign = !!matchAssignment(trimmed);
        let firstDone = false;
        let out = '';
        let last = 0;
        let m;

        TOKEN_RE.lastIndex = 0;
        while ((m = TOKEN_RE.exec(line)) !== null) {
          out += escapeHtml(line.slice(last, m.index));
          last = TOKEN_RE.lastIndex;

          const isFirst = !firstDone;
          firstDone = true;
          const token = m[0];

          if (m[1]) {
            out += highlightString(token);
          } else if (m[2]) {
            out += `<span class="tk-n">${token}</span>`;
          } else if (m[3]) {
            const lower = token.toLowerCase();
            const w = isFirst && Object.prototype.hasOwnProperty.call(EN_ALIASES, lower) ? EN_ALIASES[lower] : lower;
            let cls = '';

            if (isFirst) {
              if (!isAssign) {
                if (FIRST_KW.has(w)) cls = 'tk-kw';
                else if (ELEMENT_WORDS.has(w)) cls = 'tk-el';
                else if (PROP_WORDS.has(w)) cls = 'tk-pr';
                else if (ACTION_WORDS.has(w)) cls = 'tk-ac';
                else if (EVENT_WORDS.has(w)) cls = 'tk-ev';
              }
            } else if (LOGIC_WORDS.has(w)) {
              cls = 'tk-kw';
            }

            out += cls ? `<span class="${cls}">${escapeHtml(token)}</span>` : escapeHtml(token);
          } else {
            out += `<span class="tk-op">${escapeHtml(token)}</span>`;
          }
        }

        return out + escapeHtml(line.slice(last));
      }

      const hlCache = new Map();
      let lastHighlighted = null;

      function highlightLineCached(line) {
        let html = hlCache.get(line);
        if (html === undefined) {
          html = highlightLine(line);
          if (hlCache.size > 4000) hlCache.clear();
          hlCache.set(line, html);
        }
        return html;
      }

      let hlLines = [];
      let hlNodes = [];

      function updateHighlight() {
        const value = editor.value;
        if (value === lastHighlighted) return;
        lastHighlighted = value;

        const lines = value.split('\n');
        const old = hlLines;
        const minLen = Math.min(lines.length, old.length);
        let start = 0;
        while (start < minLen && lines[start] === old[start]) start++;
        let endNew = lines.length;
        let endOld = old.length;
        while (endNew > start && endOld > start && lines[endNew - 1] === old[endOld - 1]) {
          endNew--;
          endOld--;
        }

        const frag = document.createDocumentFragment();
        const created = [];
        for (let i = start; i < endNew; i++) {
          const el = document.createElement('span');
          el.innerHTML = highlightLineCached(lines[i]) + '\n';
          frag.appendChild(el);
          created.push(el);
        }

        if (endOld - start > 2000 || created.length > 2000) {
          highlightEl.textContent = '';
          const all = document.createDocumentFragment();
          const nodes = [];
          for (let i = 0; i < lines.length; i++) {
            const el = i >= start && i < endNew ? created[i - start] : document.createElement('span');
            if (!(i >= start && i < endNew)) el.innerHTML = highlightLineCached(lines[i]) + '\n';
            all.appendChild(el);
            nodes.push(el);
          }
          highlightEl.appendChild(all);
          hlNodes = nodes;
        } else {
          const ref = hlNodes[endOld] || null;
          for (let i = start; i < endOld; i++) hlNodes[i].remove();
          highlightEl.insertBefore(frag, ref);
          hlNodes.splice(start, endOld - start, ...created);
        }
        hlLines = lines;
      }

      function countLines(value) {
        let count = 1;
        for (let i = value.indexOf('\n'); i !== -1; i = value.indexOf('\n', i + 1)) count++;
        return count;
      }

      let lnCount = -1;
      let lnErr = -1;

      function updateLineNumbers() {
        const count = countLines(editor.value);
        if (count === lnCount && errorLine === lnErr) return;
        lnCount = count;
        lnErr = errorLine;
        let html = '';
        for (let i = 1; i <= count; i++) {
          html += (i === errorLine ? `<span class="ln-err">${i}</span>` : String(i)) + (i < count ? '\n' : '');
        }
        lineNumbers.innerHTML = html;
      }

      let lineHeightCache = 0;

      function lineHeightPx() {
        if (!lineHeightCache) lineHeightCache = parseFloat(getComputedStyle(editor).lineHeight) || 20.8;
        return lineHeightCache;
      }

      function positionBar(bar, line) {
        bar.style.top = `${12 + (line - 1) * lineHeightPx() - editor.scrollTop}px`;
      }

      function lineAt(value, pos) {
        let line = 1;
        for (let i = value.indexOf('\n'); i !== -1 && i < pos; i = value.indexOf('\n', i + 1)) line++;
        return line;
      }

      function currentLine() {
        return lineAt(editor.value, editor.selectionEnd || 0);
      }

      let barLine = 1;

      function syncEditorLayers() {
        lineNumbers.scrollTop = editor.scrollTop;
        highlightEl.scrollTop = editor.scrollTop;
        highlightEl.scrollLeft = editor.scrollLeft;
        positionBar(curBar, barLine);
        if (errorLine) positionBar(errBar, errorLine);
      }

      function updateCursorStatus() {
        const value = editor.value;
        const position = editor.selectionStart || 0;
        const line = lineAt(value, position);
        const column = position - lineStartOf(value, position) + 1;
        barLine = editor.selectionEnd === editor.selectionStart ? line : currentLine();
        statusLeft.textContent = `Строка ${line}, Столбец ${column}`;
        statusCenter.textContent = `${value.length} ${plural(value.length, 'символ', 'символа', 'символов')}`;
        syncEditorLayers();
      }

      let cursorRaf = 0;

      function scheduleCursorUpdate() {
        if (cursorRaf) return;
        cursorRaf = requestAnimationFrame(() => {
          cursorRaf = 0;
          updateCursorStatus();
        });
      }

      function updateAll() {
        updateLineNumbers();
        updateHighlight();
        updateCursorStatus();
      }

      function setErrorLine(line, message) {
        errorLine = Number.isInteger(line) && line > 0 ? line : 0;
        errBar.classList.toggle('hidden', !errorLine);
        errorSummary.textContent = message ? '⚠ ' + message : '';
        errorSummary.title = message ? 'Нажмите, чтобы перейти к строке' : '';
        errorSummary.classList.toggle('has-error', !!message);
        updateLineNumbers();
        if (errorLine) positionBar(errBar, errorLine);
      }

      function clearErrorLine() {
        if (!errorLine && !errorSummary.textContent) return;
        setErrorLine(0, '');
      }

      function lineFromError(error) {
        if (error && Number.isInteger(error.line)) return error.line;
        const m = /^Строка (\d+)/.exec((error && error.message) || '');
        return m ? Number(m[1]) : 0;
      }

      function goToLine(n) {
        const lines = editor.value.split('\n');
        if (!(n >= 1 && n <= lines.length)) return;

        let start = 0;
        for (let i = 0; i < n - 1; i++) start += lines[i].length + 1;

        editor.focus();
        editor.setSelectionRange(start, start + lines[n - 1].length);

        const lh = lineHeightPx();
        editor.scrollTop = Math.max(0, (n - 1) * lh - editor.clientHeight / 2 + lh);
        updateCursorStatus();
      }

      function reportRuntimeError(error) {
        setErrorLine(lineFromError(error), describeError(error));
        setStatus('Ошибка в коде', 'error');
        showToast('Ошибка выполнения. Подробности в консоли.', 'error');
      }

      function getFirstWord(text) {
        const match = String(text).match(/^[\p{L}\p{N}_$]+/u);
        return match ? match[0].toLowerCase() : '';
      }

      function matchAssignment(text) {
        const match = String(text).match(/^([\p{L}\p{N}_$]+)\s*([+\-*/%])?=(?!=)\s*([\s\S]+)$/u);
        if (!match) return null;
        const name = match[1];
        const op = match[2];
        let expr = match[3].trim();
        if (op) expr = name + ' ' + op + ' (' + expr + ')';
        return { name, expr };
      }

      function findCommentStart(line) {
        let inStr = null;
        for (let i = 0; i < line.length - 1; i++) {
          const c = line[i];
          if (inStr) {
            if (c === '\\') { i++; continue; }
            if (c === inStr) inStr = null;
          } else if (c === '"' || c === "'") {
            inStr = c;
          } else if (c === '/' && line[i + 1] === '/' && !/[a-z][a-z0-9+.-]*:$/i.test(line.slice(0, i))) {
            return i;
          }
        }
        return -1;
      }

      function stripInlineComment(line) {
        const at = findCommentStart(line);
        return at === -1 ? line : line.slice(0, at);
      }

      function localizeLine(text) {
        const first = getFirstWord(text);
        if (!first || !Object.prototype.hasOwnProperty.call(EN_ALIASES, first)) return text;
        if (matchAssignment(text)) return text;

        let rest = text.slice(first.length);
        let word = EN_ALIASES[first];

        if (first === 'elif') {
          word = 'иначе если';
        } else if (first === 'else') {
          const m = rest.match(/^\s+if(?=\s|\()/i);
          if (m) {
            word = 'иначе если';
            rest = rest.slice(m[0].length);
          }
        } else if (PROP_WORDS.has(word)) {
          rest = rest.replace(/^(\s+)if(?=\s|\()/i, '$1если');
        } else if (first === 'post' && !/\s(?:метод|method)\s/i.test(rest)) {
          rest = rest.replace(/\s+(в|to|into)\s+([\p{L}\p{N}_$]+)\s*$/u, ' метод "POST" $1 $2');
        }

        return word + rest;
      }

      function preprocess(source) {
        const rawLines = String(source ?? '').split(/\r?\n/);
        const lines = [];

        for (let i = 0; i < rawLines.length; i++) {
          const raw = stripInlineComment(rawLines[i]);
          const trimmed = raw.trim();
          if (!trimmed || trimmed.startsWith('//')) continue;

          const expanded = raw.replace(/\t/g, '  ');
          const indent = (expanded.match(/^\s*/) || [''])[0].length;
          lines.push({ indent, text: localizeLine(trimmed), orig: trimmed, line: i + 1 });
        }

        return lines;
      }

      function parseProgram(lines) {
        if (!lines.length) return { type: 'program', body: [] };
        const baseIndent = lines[0].indent;
        const [body, next] = parseStatements(lines, 0, baseIndent);
        if (next < lines.length) {
          throw new Error(`Строка ${lines[next].line}: неожиданный отступ. Проверьте вложенность.`);
        }
        return { type: 'program', body };
      }

      function parseStatements(lines, index, baseIndent) {
        const nodes = [];

        while (index < lines.length) {
          const current = lines[index];

          if (current.indent < baseIndent) break;

          if (current.indent > baseIndent) {
            if (nodes.length === 0) {
              baseIndent = current.indent;
              continue;
            }
            throw new Error(`Строка ${current.line}: неожиданный отступ. Проверьте вложенность.`);
          }

          const parsed = parseStatement(lines, index);
          nodes.push(parsed.node);
          index = parsed.next;
        }

        return [nodes, index];
      }

      function parseStatement(lines, index) {
        const current = lines[index];
        const text = current.text;
        const first = getFirstWord(text);

        if (first === 'если') return parseIf(lines, index);
        if (first === 'повторить') return parseRepeat(lines, index);
        if (first === 'пусть') return parseLet(lines, index);
        if (first === 'функция' && /^функция\s+[\p{L}\p{N}_$]+\s*\(/u.test(text)) return parseFunction(lines, index);
        if (first === 'вызвать' && /^вызвать\s+[\p{L}\p{N}_$]+\s*\(/u.test(text)) return parseCall(lines, index);
        if (first === 'вернуть') return parseReturn(lines, index);

        if (EVENT_WORDS.has(first) && /^(нажми|измени|наведи|уход)\s*:?\s*$/i.test(text)) {
          return parseEvent(lines, index);
        }

        const assignment = matchAssignment(text);
        if (assignment) {
          return {
            node: {
              type: 'assign',
              name: assignment.name,
              expr: assignment.expr,
              line: current.line
            },
            next: index + 1
          };
        }

        if (first === 'каждые' || first === 'каждую' || first === 'каждый' || first === 'через') return parseTimer(lines, index);

        if (ELEMENT_WORDS.has(first)) return parseElement(lines, index);
        if (PROP_WORDS.has(first)) return parseProp(lines, index);
        if (ACTION_WORDS.has(first)) return parseAction(lines, index);

        if (first === 'иначе') {
          throw new Error(`Строка ${current.line}: «${current.orig || text}» не может быть без «если».`);
        }

        const bareCall = /^([\p{L}_$][\p{L}\p{N}_$]*)\s*\(/u.exec(text);
        if (bareCall) {
          throw new Error(`Строка ${current.line}: вызов функции пишется со словом «вызвать»: «вызвать ${bareCall[1]}(…)».`);
        }

        throw new Error(`Строка ${current.line}: непонятная конструкция «${current.orig || text}».`);
      }

      function parseBlockBody(lines, index, parentIndent) {
        if (index < lines.length && lines[index].indent > parentIndent) {
          const childIndent = lines[index].indent;
          return parseStatements(lines, index, childIndent);
        }
        return [[], index];
      }

      function parseIf(lines, index) {
        const current = lines[index];
        const match = current.text.match(/^если(?:\s+|(?=\())([\s\S]+?)\s*:?\s*$/i);
        if (!match) throw new Error(`Строка ${current.line}: неверный синтаксис «если».`);

        const node = { type: 'if', branches: [], line: current.line };
        let condition = match[1];
        let [body, next] = parseBlockBody(lines, index + 1, current.indent);
        node.branches.push({ condition, body });
        index = next;

        while (index < lines.length && lines[index].indent === current.indent) {
          const text = lines[index].text;
          const elseIfMatch = text.match(/^иначе\s+если(?:\s+|(?=\())([\s\S]+?)\s*:?\s*$/i);
          const elseMatch = text.match(/^иначе\s*:?\s*$/i);

          if (elseIfMatch) {
            condition = elseIfMatch[1];
            [body, next] = parseBlockBody(lines, index + 1, current.indent);
            node.branches.push({ condition, body });
            index = next;
            continue;
          }

          if (elseMatch) {
            [body, next] = parseBlockBody(lines, index + 1, current.indent);
            node.branches.push({ condition: null, body });
            index = next;
            break;
          }

          break;
        }

        return { node, next: index };
      }

      function parseRepeat(lines, index) {
        const current = lines[index];
        const match = current.text.match(/^повторить\s+([\s\S]+?)\s+(?:раз(?:а)?|times?)\s*:?\s*$/i);
        if (!match) throw new Error(`Строка ${current.line}: неверный синтаксис цикла «повторить».`);

        const [body, next] = parseBlockBody(lines, index + 1, current.indent);
        return {
          node: {
            type: 'repeat',
            times: match[1].trim(),
            body,
            line: current.line
          },
          next
        };
      }

      function parseTimer(lines, index) {
        const current = lines[index];
        const match = current.text.match(/^(каждые|каждую|каждый|через)\s+(?:([\s\S]+?)\s+)?(мс|миллисекунд\p{L}*|сек\p{L}*|ms|millisecond\p{L}*|sec\p{L}*|s)\s*:?\s*$/iu);
        if (!match) {
          throw new Error(`Строка ${current.line}: неверный синтаксис таймера. Примеры: «каждую секунду:», «каждые 5 сек:», «через 2 сек:».`);
        }

        const mode = match[1].toLowerCase() === 'через' ? 'once' : 'every';
        const unit = /^(м|ms|milli)/i.test(match[3]) ? 1 : 1000;
        let amount = match[2] ? match[2].trim() : null;

        if (amount === null) {
          if (mode === 'once') throw new Error(`Строка ${current.line}: укажите, через сколько, например «через 2 сек:».`);
          amount = '1';
        }

        const [body, next] = parseBlockBody(lines, index + 1, current.indent);
        return {
          node: { type: 'timer', mode, amount, unit, body, line: current.line },
          next
        };
      }

      function parseFunction(lines, index) {
        const current = lines[index];
        const m = current.text.match(/^функция\s+([\p{L}\p{N}_$]+)\s*\(([^)]*)\)\s*:?\s*$/u);
        if (!m) throw new Error(`Строка ${current.line}: неверный синтаксис функции. Пример: «функция привет(имя):».`);
        const name = m[1];
        const params = m[2].trim() ? m[2].split(',').map(s => s.trim()).filter(Boolean) : [];
        const [body, next] = parseBlockBody(lines, index + 1, current.indent);
        return { node: { type: 'function', name, params, body, line: current.line }, next };
      }

      function splitArgs(src) {
        const args = [];
        let depth = 0, cur = '', inStr = null;
        for (let i = 0; i < src.length; i++) {
          const c = src[i];
          if (inStr) {
            cur += c;
            if (c === '\\') { cur += src[++i] || ''; continue; }
            if (c === inStr) inStr = null;
          } else if (c === '"' || c === "'") {
            cur += c; inStr = c;
          } else if (c === '(' || c === '[') {
            depth++; cur += c;
          } else if (c === ')' || c === ']') {
            depth--; cur += c;
          } else if (c === ',' && depth === 0) {
            args.push(cur.trim()); cur = '';
          } else {
            cur += c;
          }
        }
        if (cur.trim()) args.push(cur.trim());
        return args;
      }

      function parseCall(lines, index) {
        const current = lines[index];
        const m = current.text.match(/^вызвать\s+([\p{L}\p{N}_$]+)\s*\(([\s\S]*)\)\s*$/u);
        if (!m) throw new Error(`Строка ${current.line}: неверный синтаксис вызова. Пример: «вызвать привет("Мир")».`);
        return {
          node: { type: 'call', name: m[1], args: splitArgs(m[2]), line: current.line },
          next: index + 1
        };
      }

      function parseReturn(lines, index) {
        const current = lines[index];
        const rest = current.text.replace(/^вернуть\s*/i, '').trim();
        return { node: { type: 'return', expr: rest || 'null', line: current.line }, next: index + 1 };
      }

      function parseLet(lines, index) {
        const current = lines[index];
        const rest = current.text.replace(/^пусть\s+/i, '').trim();
        const assignment = matchAssignment(rest);

        if (assignment) {
          return {
            node: {
              type: 'let',
              name: assignment.name,
              expr: assignment.expr,
              line: current.line
            },
            next: index + 1
          };
        }

        const name = getFirstWord(rest);
        if (!name) throw new Error(`Строка ${current.line}: после «пусть» нужно имя переменной.`);

        return {
          node: { type: 'let', name, expr: 'null', line: current.line },
          next: index + 1
        };
      }

      function parseEvent(lines, index) {
        const current = lines[index];
        const first = getFirstWord(current.text);
        const [body, next] = parseBlockBody(lines, index + 1, current.indent);

        return {
          node: {
            type: 'event',
            event: first,
            body,
            line: current.line
          },
          next
        };
      }

      function parseProp(lines, index) {
        const current = lines[index];
        const first = getFirstWord(current.text);
        const rest = current.text.slice(first.length).trim();

        const condMatch = rest.match(/^если(?:\s+|(?=\())([\s\S]+)$/i);
        if (condMatch) {
          const COND_PROPS = new Set(['выключен', 'невидимый', 'жирный', 'курсив', 'центр']);
          if (!COND_PROPS.has(first)) {
            throw new Error(`Строка ${current.line}: «${first}» нельзя использовать с «если». Доступны: выключен, невидимый, жирный, курсив, центр.`);
          }
          return {
            node: {
              type: 'prop',
              prop: first,
              rest: '',
              condition: condMatch[1].trim(),
              line: current.line
            },
            next: index + 1
          };
        }

        return {
          node: {
            type: 'prop',
            prop: first,
            rest,
            line: current.line
          },
          next: index + 1
        };
      }

      function parseAction(lines, index) {
        const current = lines[index];
        const first = getFirstWord(current.text);
        const rest = current.text.slice(first.length).trim();

        return {
          node: {
            type: 'action',
            action: first,
            rest,
            line: current.line
          },
          next: index + 1
        };
      }

      function parseElement(lines, index) {
        const current = lines[index];
        const kind = getFirstWord(current.text);
        const rest = current.text.slice(kind.length).trim();

        let tokens = [];
        try {
          tokens = tokenizeSimple(rest);
        } catch (error) {
          throw new Error(`Строка ${current.line}: ${error.message}`);
        }

        const args = parseElementArgs(kind, tokens);
        const [children, next] = parseBlockBody(lines, index + 1, current.indent);

        return {
          node: {
            type: 'element',
            kind,
            name: args.name,
            text: args.text,
            children,
            line: current.line
          },
          next
        };
      }

      function parseElementArgs(kind, tokens) {
        let name = null;
        let text = null;

        if (!tokens.length) return { name, text };

        if (tokens[0].type === 'string') {
          text = tokenToText(tokens[0]);
          if (tokens[1] && tokens[1].type === 'word') name = tokenToText(tokens[1]);
          return { name, text };
        }

        if (CONTROL_WORDS.includes(kind)) {
          name = tokenToText(tokens[0]);
          if (tokens[1]) text = tokenToText(tokens[1]);
          return { name, text };
        }

        if (tokens.length >= 2) {
          name = tokenToText(tokens[0]);
          text = tokenToText(tokens[1]);
          return { name, text };
        }

        if (CONTAINER_WORDS.includes(kind)) {
          name = tokenToText(tokens[0]);
        } else {
          text = tokenToText(tokens[0]);
        }

        return { name, text };
      }

      function tokenToText(token) {
        if (!token) return null;
        if (token.type === 'string' || token.type === 'number' || token.type === 'word') {
          return String(token.value);
        }
        return null;
      }

      function readString(input, start) {
        const quote = input[start];
        let value = '';
        let j = start + 1;

        while (j < input.length && input[j] !== quote) {
          if (input[j] === '\\' && j + 1 < input.length) {
            const next = input[++j];
            value += next === 'n' ? '\n' : next === 't' ? '\t' : next;
          } else {
            value += input[j];
          }
          j++;
        }

        return j >= input.length ? null : { value, end: j + 1 };
      }

      function tokenizeSimple(input) {
        const tokens = [];
        let i = 0;

        while (i < input.length) {
          const ch = input[i];

          if (/\s/.test(ch)) {
            i++;
            continue;
          }

          if (ch === '"' || ch === "'") {
            const str = readString(input, i);
            if (!str) throw new Error('Незакрытая строка.');
            tokens.push({ type: 'string', value: str.value });
            i = str.end;
            continue;
          }

          if (/[0-9]/.test(ch)) {
            let j = i + 1;
            while (j < input.length && /[0-9.]/.test(input[j])) j++;
            const raw = input.slice(i, j);
            const value = Number(raw);
            tokens.push({ type: Number.isNaN(value) ? 'word' : 'number', value: Number.isNaN(value) ? raw : value });
            i = j;
            continue;
          }

          if (/[\p{L}_$]/u.test(ch)) {
            let j = i + 1;
            while (j < input.length && /[\p{L}\p{N}_$]/u.test(input[j])) j++;
            tokens.push({ type: 'word', value: input.slice(i, j) });
            i = j;
            continue;
          }

          let j = i + 1;
          while (j < input.length && !/\s/.test(input[j])) j++;
          tokens.push({ type: 'word', value: input.slice(i, j) });
          i = j;
        }

        return tokens;
      }

      function tokenizeExpression(input) {
        const tokens = [];
        let i = 0;

        while (i < input.length) {
          const ch = input[i];

          if (/\s/.test(ch)) {
            i++;
            continue;
          }

          if (ch === '"' || ch === "'") {
            const str = readString(input, i);
            if (!str) throw new Error('Незакрытая строка в выражении.');
            tokens.push({ type: 'string', value: str.value });
            i = str.end;
            continue;
          }

          if (/[0-9]/.test(ch) || (ch === '.' && /[0-9]/.test(input[i + 1] || ''))) {
            let j = i;
            while (j < input.length && /[0-9.]/.test(input[j])) j++;
            const rawNum = input.slice(i, j);
            if (rawNum.split('.').length > 2) throw new Error(`Некорректное число «${rawNum}».`);
            tokens.push({ type: 'number', value: parseFloat(rawNum) });
            i = j;
            continue;
          }

          if (/[\p{L}_$]/u.test(ch)) {
            let j = i + 1;
            while (j < input.length && /[\p{L}\p{N}_$]/u.test(input[j])) j++;
            tokens.push({ type: 'word', value: input.slice(i, j) });
            i = j;
            continue;
          }

          const two = input.slice(i, i + 2);
          if (['==', '!=', '>=', '<=', '&&', '||'].includes(two)) {
            tokens.push({ type: 'op', value: two });
            i += 2;
            continue;
          }

          if ('+-*/%><!(),'.includes(ch)) {
            tokens.push({ type: 'op', value: ch });
            i++;
            continue;
          }

          if (ch === '=') {
            tokens.push({ type: 'op', value: '=' });
            i++;
            continue;
          }

          throw new Error(`Неизвестный символ в выражении: «${ch}».`);
        }

        return tokens;
      }

      const isOp = (token, ...values) => !!token && token.type === 'op' && values.includes(token.value);
      const isWord = (token, ...names) => !!token && token.type === 'word' && names.includes(token.value.toLowerCase());

      class ExprParser {
        constructor(tokens, context) {
          this.tokens = tokens;
          this.pos = 0;
          this.context = context;
          this.skip = false;
        }

        peek() {
          return this.tokens[this.pos];
        }

        consume() {
          return this.tokens[this.pos++];
        }

        parse() {
          const value = this.parseOr();
          if (this.pos < this.tokens.length) throw new Error('Лишние токены в выражении.');
          return value;
        }

        parseLogic(parseOperand, isOperator, stopOn) {
          let left = parseOperand.call(this);

          while (isOperator(this.peek())) {
            this.consume();
            const outer = this.skip;
            if (Boolean(left) === stopOn) this.skip = true;
            const right = parseOperand.call(this);
            this.skip = outer;
            left = stopOn ? Boolean(left) || Boolean(right) : Boolean(left) && Boolean(right);
          }

          return left;
        }

        parseOr() {
          return this.parseLogic(this.parseAnd, (t) => isOp(t, '||') || isWord(t, 'или', 'or'), true);
        }

        parseAnd() {
          return this.parseLogic(this.parseNot, (t) => isOp(t, '&&') || isWord(t, 'и', 'and'), false);
        }

        parseNot() {
          if (isWord(this.peek(), 'не', 'not')) {
            this.consume();
            return !this.parseNot();
          }
          return this.parseComparison();
        }

        parseComparison() {
          let left = this.parseAdditive();

          while (isOp(this.peek(), '==', '=', '!=', '>', '<', '>=', '<=')) {
            const op = this.consume().value;

            if (op === '=') {
              const rt = this.context && this.context.rt;
              if (rt && !rt.warnedEq) {
                rt.warnedEq = true;
                logConsole('warn', '«=» в условии — это сравнение. Для сравнения пишите «==», для присваивания — отдельной строкой.');
              }
            }

            left = compareValues(op, left, this.parseAdditive());
          }

          return left;
        }

        parseAdditive() {
          let left = this.parseMultiplicative();

          while (isOp(this.peek(), '+', '-')) {
            const op = this.consume().value;
            const right = this.parseMultiplicative();

            if (op === '-') left = toNum(left) - toNum(right);
            else if (typeof left === 'string' || typeof right === 'string') left = formatValue(left) + formatValue(right);
            else left = Number(left) + Number(right);
          }

          return left;
        }

        parseMultiplicative() {
          let left = this.parseUnary();

          while (isOp(this.peek(), '*', '/', '%')) {
            const op = this.consume().value;
            const a = toNum(left);
            const b = toNum(this.parseUnary());
            left = op === '*' ? a * b : op === '/' ? a / b : a % b;
          }

          return left;
        }

        parseUnary() {
          const token = this.peek();

          if (isOp(token, '!') || isWord(token, 'не', 'not')) {
            this.consume();
            return !this.parseUnary();
          }
          if (isOp(token, '-')) {
            this.consume();
            return -toNum(this.parseUnary());
          }
          if (isOp(token, '+')) {
            this.consume();
            return this.parseUnary();
          }

          return this.parsePrimary();
        }

        parseCallArgs() {
          const args = [];
          if (isOp(this.peek(), ')')) {
            this.consume();
            return args;
          }

          for (;;) {
            args.push(this.parseOr());
            const sep = this.consume();
            if (isOp(sep, ',')) continue;
            if (isOp(sep, ')')) return args;
            throw new Error('Ожидалась запятая или закрывающая скобка «)» в вызове функции.');
          }
        }

        parsePrimary() {
          const token = this.consume();
          if (!token) throw new Error('Неожиданный конец выражения.');

          if (token.type === 'number' || token.type === 'string') return token.value;

          if (isOp(token, '(')) {
            const value = this.parseOr();
            if (!isOp(this.consume(), ')')) throw new Error('Ожидалась закрывающая скобка «)».');
            return value;
          }

          if (token.type === 'word') {
            if (isOp(this.peek(), '(')) {
              this.consume();
              const args = this.parseCallArgs();
              return this.skip ? undefined : callFunctionOrBuiltin(token.value, args, this.context);
            }

            const lower = token.value.toLowerCase();
            if (['true', 'истина', 'да'].includes(lower)) return true;
            if (['false', 'ложь', 'нет'].includes(lower)) return false;
            if (lower === 'undefined') return undefined;
            if (lower === 'null') return null;
            return this.skip ? undefined : this.context.getValue(token.value);
          }

          throw new Error(`Неизвестный токен выражения: «${token.value}».`);
        }
      }

      function callFunctionOrBuiltin(name, args, context) {
        const rt = context && context.rt;
        if (rt && rt.functions && rt.functions.has(name)) {
          return callUserFunction(rt.functions.get(name), args, rt);
        }
        return callBuiltin(name, args);
      }

      function callBuiltin(name, args) {
        switch (String(name).toLowerCase()) {
          case 'число':
          case 'number':
          case 'num':
            return parseNumeric(args[0]);
          case 'округлить':
          case 'round': {
            const requested = args.length > 1 ? Math.trunc(Number(args[1])) : 0;
            const digits = Number.isFinite(requested) ? Math.max(0, Math.min(10, requested)) : 0;
            const num = Number(args[0]);
            if (!Number.isFinite(num)) return num;
            const abs = Math.abs(num);
            const scaled = Number(abs + 'e' + digits);
            let rounded;
            if (/e/i.test(String(abs)) || !Number.isFinite(scaled) || /e/i.test(String(Math.round(scaled)))) {
              const factor = Math.pow(10, digits);
              rounded = Math.round(abs * factor) / factor;
            } else {
              rounded = Number(Math.round(scaled) + 'e-' + digits);
            }
            return (num < 0 ? -1 : 1) * rounded;
          }
          case 'пол':
          case 'floor': return Math.floor(Number(args[0]));
          case 'потолок':
          case 'ceil': return Math.ceil(Number(args[0]));
          case 'абс':
          case 'abs': return Math.abs(Number(args[0]));
          case 'мин':
          case 'min': return Math.min.apply(null, args.map(Number));
          case 'макс':
          case 'max': return Math.max.apply(null, args.map(Number));
          case 'случайное':
          case 'random': {
            if (args.length === 0) return Math.random();
            let a = 0;
            let b = Number(args[0]);
            if (args.length > 1) {
              a = Number(args[0]);
              b = Number(args[1]);
            }
            if (a > b) {
              const t = a;
              a = b;
              b = t;
            }
            const lo = Math.ceil(a);
            const hi = Math.floor(b);
            return Math.floor(Math.random() * (hi - lo + 1)) + lo;
          }
          case 'длина':
          case 'length':
          case 'len': {
            const v = args[0];
            if (v === undefined || v === null) return 0;
            if (Array.isArray(v) || typeof v === 'string') return v.length;
            return String(v).length;
          }
          case 'верхний':
          case 'upper': return String(args[0] == null ? '' : args[0]).toUpperCase();
          case 'нижний':
          case 'lower': return String(args[0] == null ? '' : args[0]).toLowerCase();
          case 'сейчас':
          case 'now':
          case 'time':
            return new Date().toLocaleTimeString('ru-RU');
          case 'дата':
          case 'память':
          case 'memory': {
            const key = String(args[0] == null ? '' : args[0]).trim();
            const fallback = args.length > 1 ? args[1] : null;
            if (!key) return fallback;
            try {
              const raw = localStorage.getItem('uis_mem_' + key);
              return raw === null ? fallback : JSON.parse(raw);
            } catch (e) {
              return fallback;
            }
          }

          case 'date':
            return new Date().toLocaleDateString('ru-RU');
          case 'число_ли':
          case 'is_number':
          case 'isnumber': {
            if (typeof args[0] === 'boolean') return false;
            const n = parseNumeric(args[0]);
            return !Number.isNaN(n) && Number.isFinite(n);
          }
          case 'обрезать':
          case 'trim':
            return String(args[0] == null ? '' : args[0]).trim();
          case 'пусто':
          case 'empty': {
            const v = args[0];
            return v === undefined || v === null || v === '' ||
              v === false || (Array.isArray(v) && v.length === 0);
          }
          case 'путь':
          case 'path':
          case 'get_field': {
            const obj = args[0];
            const path = String(args[1] == null ? '' : args[1]);
            if (obj == null) return undefined;
            const parts = path.split('.').filter(Boolean);
            let cur = obj;
            for (const part of parts) {
              if (cur == null) return undefined;
              const idx = part.match(/^([^\[\]]*)(?:\[(\d+)\])?$/);
              if (!idx) return undefined;
              const own = (o, k) => (o != null && Object.prototype.hasOwnProperty.call(Object(o), k)) ? o[k] : undefined;
              if (idx[1]) cur = own(cur, idx[1]);
              if (idx[2] !== undefined && cur != null) cur = own(cur, Number(idx[2]));
            }
            return cur;
          }
          case 'секунд_до':
          case 'seconds_until':
          case 'until': {
            const raw = String(args[0] == null ? '' : args[0]).trim();
            if (!raw) return NaN;
            let iso = raw.includes('T') ? raw : raw.replace(' ', 'T');
            if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) iso += 'T00:00';
            const ts = Date.parse(iso);
            if (Number.isNaN(ts)) return NaN;
            return Math.round((ts - Date.now()) / 1000);
          }
          default:
            throw new Error(`Неизвестная функция «${name}».`);
        }
      }

      function compareValues(op, left, right) {
        switch (op) {
          case '==':
          case '=': return looseEquals(left, right);
          case '!=': return !looseEquals(left, right);
          case '>': return compareOrder(left, right) > 0;
          case '<': return compareOrder(left, right) < 0;
          case '>=': return compareOrder(left, right) >= 0;
          case '<=': return compareOrder(left, right) <= 0;
          default: return false;
        }
      }

      function toNum(v) {
        if (typeof v === 'string' && /^\s*[+-]?\d+,\d+\s*$/.test(v)) return Number(v.replace(',', '.'));
        return Number(v);
      }

      function isBlankString(v) {
        return typeof v === 'string' && v.trim() === '';
      }

      function parseNumeric(v) {
        if (typeof v === 'number') return v;
        if (typeof v === 'boolean') return v ? 1 : 0;
        if (typeof v !== 'string') return NaN;
        const s = v.trim().replace(',', '.');
        return /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(s) ? Number(s) : NaN;
      }

      function looseEquals(a, b) {
        if (a === b) return true;
        if (a == null || b == null) return a == b;
        if (typeof a === 'number' || typeof b === 'number') {
          if (isBlankString(a) || isBlankString(b)) return false;
          return parseNumeric(a) === parseNumeric(b);
        }
        return a == b;
      }

      function compareOrder(a, b) {
        if (typeof a === 'number' || typeof b === 'number' ||
            (typeof a === 'string' && typeof b === 'string' && !Number.isNaN(parseNumeric(a)) && !Number.isNaN(parseNumeric(b)))) {
          if (isBlankString(a) || isBlankString(b)) return NaN;
          const na = parseNumeric(a);
          const nb = parseNumeric(b);
          if (Number.isNaN(na) || Number.isNaN(nb)) return NaN;
          return na - nb;
        }
        return String(a).localeCompare(String(b), 'ru');
      }

      const exprCache = new Map();

      function compileExpression(source) {
        const tokens = tokenizeExpression(source);
        return function(context) {
          return new ExprParser(tokens, context).parse();
        };
      }

      function evalExpression(expression, context) {
        if (expression === undefined || expression === null || expression === '') return undefined;
        const key = String(expression);
        let fn = exprCache.get(key);
        if (!fn) {
          fn = compileExpression(key);
          if (exprCache.size > 500) exprCache.clear();
          exprCache.set(key, fn);
        }
        return fn(context);
      }

      function createRuntime() {
        return {
          vars: Object.create(null),
          elements: new Map(),
          functions: new Map(),
          reactiveMetas: [],
          preview,
          disposed: false,
          timers: [],
          pendingRequests: new Set(),
          steps: 0,
          onError: reportRuntimeError
        };
      }

      function disposeRuntime(rt) {
        if (!rt) return;
        rt.disposed = true;
        (rt.timers || []).forEach(id => {
          clearTimeout(id);
          clearInterval(id);
        });
        rt.timers = [];
        if (rt.pendingRequests) {
          rt.pendingRequests.forEach(controller => {
            try { controller.abort(); } catch {}
          });
          rt.pendingRequests.clear();
        }
      }

      function captureLocals(rt) {
        const out = {};
        let any = false;
        if (rt.loopDepth > 0) {
          out.i = rt.vars.i;
          out['индекс'] = rt.vars['индекс'];
          any = true;
        }
        if (rt.scope) {
          for (const name of rt.scope.keys()) {
            out[name] = rt.vars[name];
            any = true;
          }
        }
        return any ? out : null;
      }

      function runWithOverlay(rt, overlay, fn) {
        if (!overlay) return fn();
        const saved = [];
        for (const key of Object.keys(overlay)) {
          saved.push([key, Object.prototype.hasOwnProperty.call(rt.vars, key), rt.vars[key]]);
          rt.vars[key] = overlay[key];
        }
        try {
          return fn();
        } finally {
          for (const [key, had, value] of saved) {
            if (had) rt.vars[key] = value;
            else delete rt.vars[key];
          }
        }
      }

      function assignResult(rt, name, value) {
        if (!Object.prototype.hasOwnProperty.call(rt.vars, name) && rt.elements.has(name)) {
          setElementValue(rt.elements.get(name), value, rt);
        } else {
          rt.vars[name] = value;
        }
      }

      function makeContext(rt, strict, overlay) {
        return {
          rt,
          getValue: (name) => {
            if (overlay && Object.prototype.hasOwnProperty.call(overlay, name)) return overlay[name];
            const value = getValueByName(name, rt);
            if (strict && value === undefined) {
              if (!rt.warned) rt.warned = new Set();
              if (!rt.warned.has(name)) {
                rt.warned.add(name);
                logConsole('warn', `«${name}» не определено — проверьте имя переменной или элемента.`);
              }
            }
            return value;
          }
        };
      }

      function getValueByName(name, rt) {
        if (Object.prototype.hasOwnProperty.call(rt.vars, name)) {
          return rt.vars[name];
        }

        const meta = rt.elements.get(name);
        if (meta) return getElementValue(meta);

        return undefined;
      }

      function interpolate(text, rt, overlay) {
        if (text === undefined || text === null) return '';

        return String(text).replace(/\{([^{}]+)\}/g, (match, inner) => {
          try {
            if (!inner.trim()) return match;
            const value = evalExpression(inner.trim(), makeContext(rt, false, overlay));
            return value === undefined || value === null ? '' : formatValue(value);
          } catch {
            return match;
          }
        });
      }

      function applyConditionalProps(meta, rt, quiet) {
        if (!meta.conditionalProps || !meta.conditionalProps.length) return;
        for (const cp of meta.conditionalProps) {
          let value = false;
          try {
            value = !!evalExpression(cp.condition, makeContext(rt, !quiet, meta.overlay));
          } catch (error) {
            value = false;
            if (!quiet && !meta.condErrorLogged) {
              meta.condErrorLogged = true;
              logConsole('warn', `Условное свойство «${cp.prop}» не удалось вычислить: ${describeError(error)}`);
            }
          }
          applyConditionalProp(meta, cp.prop, value);
        }
      }

      function setFlag(root, prop, on) {
        const [style, value] = FLAG_STYLES[prop];
        root.style[style] = on ? value : '';
      }

      function applyConditionalProp(meta, prop, on) {
        if (prop === 'выключен') {
          const target = meta.control || meta.root;
          if ('disabled' in target) {
            target.disabled = on;
          } else if (on && !meta.disabledWarned) {
            meta.disabledWarned = true;
            logConsole('warn', `Свойство «выключен если …» не поддерживается для элемента «${meta.kind}».`);
          }
        } else if (prop === 'невидимый') {
          meta.autoHidden = on;
          refreshHidden(meta);
        } else {
          setFlag(meta.root, prop, on);
        }
      }

      function ensureContainerTitle(meta) {
        if (!meta || (meta.kind !== 'окно' && meta.kind !== 'карточка') || !meta.root) return null;

        if (meta.titleEl && meta.titleEl.isConnected && meta.titleEl.parentElement === meta.root) {
          return meta.titleEl;
        }

        let title = meta.root.querySelector(':scope > .uis-window-title, :scope > .uis-card-title');
        if (!title) {
          title = (meta.root.ownerDocument || document).createElement('div');
          title.className = meta.kind === 'карточка' ? 'uis-card-title' : 'uis-window-title';
          meta.root.insertBefore(title, meta.root.firstChild);
        }
        meta.titleEl = title;
        return title;
      }

      function refreshReactive(rt) {
        if (!rt || !rt.reactiveMetas || !rt.reactiveMetas.length) return;

        const live = [];
        for (const meta of rt.reactiveMetas) {
          if (!meta.root || !meta.root.isConnected) continue;
          live.push(meta);

          try {
            if (meta.reactiveText != null) {
              const text = interpolate(meta.reactiveText, rt, meta.overlay);
              let textNode = null;
              if (meta.kind === 'окно' || meta.kind === 'карточка') {
                const title = ensureContainerTitle(meta);
                if (title) {
                  meta.reactiveTarget = title;
                  textNode = title;
                }
              } else {
                textNode = meta.reactiveTarget || meta.root;
              }
              if (textNode && textNode.textContent !== text) textNode.textContent = text;
            }
            if (meta.conditionalProps && meta.conditionalProps.length) {
              applyConditionalProps(meta, rt);
            }
          } catch (error) {
            if (!meta.reactiveErrorLogged) {
              meta.reactiveErrorLogged = true;
              logConsole('warn', `Не удалось обновить реактивный элемент «${meta.kind}».`);
            }
          }
        }

        if (live.length !== rt.reactiveMetas.length) rt.reactiveMetas = live;
      }

      function scheduleReactiveRefresh(rt) {
        if (rt.refreshQueued || rt.disposed || !rt.reactiveMetas || !rt.reactiveMetas.length) return;
        rt.refreshQueued = true;
        requestAnimationFrame(() => {
          rt.refreshQueued = false;
          if (!rt.disposed) refreshReactive(rt);
        });
      }

      function registerConditionalProp(meta, node, rt) {
        if (!meta.conditionalProps) meta.conditionalProps = [];
        if (meta.conditionalProps.indexOf(node) === -1) meta.conditionalProps.push(node);
        if (rt.reactiveMetas.indexOf(meta) === -1) rt.reactiveMetas.push(meta);
      }

      function unescapeText(text) {
        return String(text).replace(/\\([\s\S])/g, (m, ch) => {
          if (ch === 'n') return '\n';
          if (ch === 't') return '\t';
          return ch;
        });
      }

      function parseQuoted(raw, rt) {
        const quoted = raw.match(/^"((?:\\.|[^"\\])*)"\s*$/s) || raw.match(/^'((?:\\.|[^'\\])*)'\s*$/s);
        return quoted ? interpolate(unescapeText(quoted[1]), rt) : null;
      }

      function parsePropValue(rest, rt) {
        rest = (rest ?? '').trim();
        if (!rest) return true;

        const quoted = parseQuoted(rest, rt);
        if (quoted !== null) return quoted;

        if (/^-?\d+(\.\d+)?$/.test(rest)) return parseFloat(rest);

        const lower = rest.toLowerCase();
        if (['true', 'истина', 'да'].includes(lower)) return true;
        if (['false', 'ложь', 'нет'].includes(lower)) return false;

        if (rest.includes('{')) return interpolate(rest, rt);

        return rest;
      }

      function parseActionValue(raw, rt) {
        raw = (raw ?? '').trim();
        if (!raw) return '';

        const quoted = parseQuoted(raw, rt);
        if (quoted !== null) return quoted;

        if (/^-?\d+(\.\d+)?$/.test(raw)) return parseFloat(raw);

        try {
          const value = evalExpression(raw, makeContext(rt));
          if (value !== undefined) return value;
          if (!/^[\p{L}\p{N}_$]+$/u.test(raw)) return undefined;
        } catch {
        }

        return interpolate(raw, rt);
      }

      function px(value) {
        if (value === true || value === undefined || value === null || value === '') return '';
        if (typeof value === 'number') return `${value}px`;
        const str = String(value);
        if (/^-?\d+(\.\d+)?$/.test(str)) return `${str}px`;
        return str;
      }

      function toCss(value) {
        if (value === true || value === undefined || value === null) return '';
        return String(value);
      }

      function toBoolean(value) {
        if (typeof value === 'boolean') return value;
        if (typeof value === 'number') return value !== 0;
        if (typeof value === 'string') {
          const v = value.toLowerCase().trim();
          if (['true', '1', 'да', 'истина', 'on', 'yes', 'вкл'].includes(v)) return true;
          if (['false', '0', 'нет', 'ложь', 'off', 'no', 'выкл'].includes(v)) return false;
          return v.length > 0;
        }
        return Boolean(value);
      }

      function getElementValue(meta) {
        const control = meta.control || meta.root;
        if (!control) return undefined;

        if (meta.kind === 'галочка') return control.checked;

        if (control.tagName === 'IMG' || control.tagName === 'VIDEO') return control.getAttribute('src');

        if (control.tagName === 'INPUT' || control.tagName === 'TEXTAREA' || control.tagName === 'SELECT') {
          if (control.type === 'range' || control.type === 'number') {
            const num = Number(control.value);
            return Number.isNaN(num) ? control.value : num;
          }
          return control.value;
        }

        if (meta.kind === 'список') {
          return Array.from(control.querySelectorAll('li')).map(li => li.textContent);
        }

        return control.textContent;
      }

      function setElementValue(meta, value, rt) {
        if (meta.reactiveText != null) {
          meta.reactiveText = null;
          if ((!meta.conditionalProps || meta.conditionalProps.length === 0) && rt && rt.reactiveMetas) {
            const i = rt.reactiveMetas.indexOf(meta);
            if (i >= 0) rt.reactiveMetas.splice(i, 1);
          }
        }
        const control = meta.control || meta.root;
        if (!control) return;

        if (meta.kind === 'галочка') {
          control.checked = toBoolean(value);
          return;
        }

        if (CONTAINER_WORDS.includes(meta.kind)) {
          const title = ensureContainerTitle(meta);
          if (title) title.textContent = value === undefined || value === null ? '' : formatValue(value);
          return;
        }

        if (meta.kind === 'список') {
          control.innerHTML = '';
          if (Array.isArray(value)) {
            value.forEach(item => addListItem(meta, item));
          } else if (value !== undefined && value !== null && value !== '') {
            addListItem(meta, value);
          }
          return;
        }

        if (control.tagName === 'INPUT' || control.tagName === 'TEXTAREA' || control.tagName === 'SELECT') {
          control.value = value === undefined || value === null ? '' : formatValue(value);
          return;
        }

        if (control.tagName === 'IMG' || control.tagName === 'VIDEO') {
          const url = value === undefined || value === null ? '' : formatValue(value);
          if (control.tagName === 'IMG') control.src = url || IMAGE_PLACEHOLDER;
          else if (url) control.src = url;
          else control.removeAttribute('src');
          return;
        }

        control.textContent = value === undefined || value === null ? '' : formatValue(value);
      }

      function addListItem(meta, value) {
        if (!meta || meta.kind !== 'список') return;

        if (Array.isArray(value)) {
          value.forEach(item => addListItem(meta, item));
          return;
        }

        const li = (meta.root.ownerDocument || document).createElement('li');
        li.textContent = formatValue(value);
        meta.root.appendChild(li);
      }

      function removeListItem(meta, indexValue) {
        const items = meta.root.querySelectorAll('li');
        if (!items.length) {
          logConsole('warn', 'Список пуст.');
          return;
        }

        let index = Math.trunc(Number(indexValue));
        if (Number.isNaN(index)) {
          logConsole('warn', `Индекс «${formatValue(indexValue)}» не является числом.`);
          return;
        }
        if (index < 0) index = items.length + index;

        if (index >= 0 && index < items.length) {
          items[index].remove();
        } else {
          logConsole('warn', `Индекс ${indexValue} вне диапазона списка.`);
        }
      }

      function refreshHidden(meta) {
        const display = (meta.manualHidden || meta.autoHidden) ? 'none' : '';
        if (meta.root.style.display !== display) meta.root.style.display = display;
      }

      function hideMeta(meta) {
        meta.manualHidden = true;
        refreshHidden(meta);
      }

      function showMeta(meta) {
        meta.manualHidden = false;
        refreshHidden(meta);
      }

      function toggleMeta(meta) {
        if (meta.manualHidden) showMeta(meta);
        else hideMeta(meta);
      }

      function extractName(rest) {
        const match = String(rest || '').trim().match(/^([\p{L}\p{N}_$]+)/u);
        return match ? match[1] : null;
      }

      function applyProp(meta, propNode, rt) {
        const prop = propNode.prop;
        const value = parsePropValue(propNode.rest, rt);
        const root = meta.root;

        switch (prop) {
          case 'фон':
            root.style.backgroundColor = toCss(value);
            break;
          case 'цвет':
            root.style.color = toCss(value);
            break;
          case 'размер':
            root.style.fontSize = px(value);
            break;
          case 'невидимый':
            meta.autoHidden = toBoolean(value);
            refreshHidden(meta);
            break;
          case 'жирный':
          case 'курсив':
          case 'центр':
            setFlag(root, prop, toBoolean(value));
            break;
          case 'подсказка':
            if (meta.control && (meta.kind === 'поле' || meta.kind === 'область')) {
              meta.control.placeholder = value === true ? '' : formatValue(value);
            } else {
              root.title = value === true ? '' : formatValue(value);
            }
            break;
          case 'ширина':
            root.style.width = px(value);
            break;
          case 'высота':
            root.style.height = px(value);
            break;
          case 'отступ':
            root.style.padding = px(value);
            if (meta.kind === 'строка' || meta.kind === 'столбец') {
              root.style.gap = px(value);
            }
            break;
          case 'скругление':
            root.style.borderRadius = px(value);
            break;
          case 'рамка':
            if (value === true) {
              root.style.border = '1px solid #ccc';
            } else if (typeof value === 'string' && value.includes(' ')) {
              root.style.border = value;
            } else {
              root.style.border = `1px solid ${toCss(value)}`;
            }
            break;
          case 'тень':
            root.style.boxShadow = toBoolean(value) ? '0 8px 22px rgba(15, 23, 42, .16)' : '';
            break;
          case 'прозрачность': {
            const opacity = Number(value);
            root.style.opacity = Number.isNaN(opacity) ? '1' : String(opacity);
            break;
          }
          case 'мин':
            if (meta.control && value !== true) meta.control.min = String(value);
            break;
          case 'макс':
            if (meta.control && value !== true) meta.control.max = String(value);
            break;
          case 'значение':
            if (value === true) break;
            if (meta.control) setControlInitial(meta, value);
            else if (['заголовок', 'подзаголовок', 'текст', 'кнопка', 'ссылка'].includes(meta.kind)) root.textContent = formatValue(value);
            else logConsole('warn', 'Свойство «значение» не поддерживается для этого элемента.');
            break;
          case 'адрес': {
            if (value === true) break;
            const url = String(value).trim();
            if (meta.kind === 'ссылка') {
              if (/^(https?:|mailto:|tel:|#|\/(?!\/)|\.\/)/i.test(url)) {
                root.setAttribute('href', url);
                if (/^https?:/i.test(url)) {
                  root.target = '_blank';
                  root.rel = 'noopener noreferrer';
                }
              } else {
                logConsole('warn', `Адрес «${url}» не разрешён: допустимы http(s), mailto, tel и относительные пути.`);
              }
            } else if (meta.kind === 'картинка' || meta.kind === 'видео') {
              root.src = url;
            } else {
              logConsole('warn', 'Свойство «адрес» работает только для ссылок, картинок и видео.');
            }
            break;
          }
          case 'выключен': {
            const target = meta.control || root;
            if ('disabled' in target) target.disabled = toBoolean(value);
            else logConsole('warn', 'Свойство «выключен» работает для кнопок и полей ввода.');
            break;
          }
          default:
            break;
        }
      }

      function setControlInitial(meta, value) {
        const control = meta.control;
        if (!control) return;

        if (meta.kind === 'галочка') {
          control.checked = toBoolean(value);
          return;
        }

        control.value = value === undefined || value === null ? '' : value;
      }

      function createElementMeta(node, rt) {
        const kind = node.kind;
        const doc = (rt && rt.doc) || document;
        let root = null;
        let control = null;
        let childTarget = null;
        let titleEl = null;
        let reactiveTarget = null;

        const hasText = node.text !== undefined && node.text !== null;
        const text = hasText ? interpolate(String(node.text), rt) : '';

        switch (kind) {
          case 'окно': {
            root = doc.createElement('section');
            root.className = 'uis-window';
            childTarget = doc.createElement('div');
            childTarget.className = 'uis-window-body';

            if (hasText) {
              titleEl = doc.createElement('div');
              titleEl.className = 'uis-window-title';
              titleEl.textContent = text;
              reactiveTarget = titleEl;
              root.appendChild(titleEl);
            }

            root.appendChild(childTarget);
            break;
          }

          case 'заголовок':
            root = doc.createElement('h2');
            root.className = 'uis-heading';
            root.textContent = text;
            reactiveTarget = root;
            break;

          case 'подзаголовок':
            root = doc.createElement('h3');
            root.className = 'uis-subheading';
            root.textContent = text;
            reactiveTarget = root;
            break;

          case 'текст':
            root = doc.createElement('p');
            root.className = 'uis-text';
            root.textContent = text;
            reactiveTarget = root;
            break;

          case 'кнопка':
            root = doc.createElement('button');
            root.type = 'button';
            root.className = 'uis-button';
            root.textContent = node.text === undefined || node.text === null ? 'Кнопка' : text;
            reactiveTarget = root;
            break;

          case 'поле':
            root = doc.createElement('input');
            root.type = 'text';
            root.className = 'uis-input';
            if (text) root.placeholder = text;
            control = root;
            break;

          case 'галочка': {
            root = doc.createElement('label');
            root.className = 'uis-checkbox';

            const input = doc.createElement('input');
            input.type = 'checkbox';

            const span = doc.createElement('span');
            span.textContent = text;

            root.appendChild(input);
            root.appendChild(span);
            control = input;
            reactiveTarget = span;
            break;
          }

          case 'ползунок':
            root = doc.createElement('input');
            root.type = 'range';
            root.className = 'uis-range';
            control = root;
            break;

          case 'область':
            root = doc.createElement('textarea');
            root.className = 'uis-textarea';
            if (text) root.placeholder = text;
            control = root;
            break;

          case 'картинка':
            root = doc.createElement('img');
            root.className = 'uis-img';
            root.alt = '';
            root.addEventListener('error', () => {
              if (root.getAttribute('src') !== IMAGE_PLACEHOLDER) root.src = IMAGE_PLACEHOLDER;
            });
            root.src = text || IMAGE_PLACEHOLDER;
            break;

          case 'видео':
            root = doc.createElement('video');
            root.className = 'uis-video';
            root.controls = true;
            root.preload = 'metadata';
            if (text) root.src = text;
            break;

          case 'ссылка':
            root = doc.createElement('a');
            root.className = 'uis-link';
            root.href = '#';
            root.textContent = node.text === undefined || node.text === null ? 'Ссылка' : text;
            reactiveTarget = root;
            root.addEventListener('click', (event) => {
              if (root.getAttribute('href') === '#') event.preventDefault();
            });
            break;

          case 'разделитель':
            root = doc.createElement('hr');
            root.className = 'uis-separator';
            break;

          case 'строка':
            root = doc.createElement('div');
            root.className = 'uis-row';
            break;

          case 'столбец':
            root = doc.createElement('div');
            root.className = 'uis-col';
            break;

          case 'карточка': {
            root = doc.createElement('div');
            root.className = 'uis-card';

            if (hasText) {
              titleEl = doc.createElement('div');
              titleEl.className = 'uis-card-title';
              titleEl.textContent = text;
              reactiveTarget = titleEl;
              root.appendChild(titleEl);

              childTarget = doc.createElement('div');
              root.appendChild(childTarget);
            }
            break;
          }

          case 'список':
            root = doc.createElement('ul');
            root.className = 'uis-list';
            break;

          case 'выбор': {
            root = doc.createElement('select');
            root.className = 'uis-select';
            control = root;

            if (text) {
              const placeholder = doc.createElement('option');
              placeholder.value = '';
              placeholder.textContent = text;
              root.appendChild(placeholder);
            }
            break;
          }

          case 'вариант':
            root = doc.createElement('option');
            root.textContent = text;
            root.value = text;
            break;

          default:
            throw new Error(`Неизвестный элемент: «${kind}».`);
        }

        return {
          kind,
          root,
          control,
          titleEl,
          reactiveTarget: reactiveTarget || titleEl || root,
          childTarget: childTarget || root,
          node
        };
      }

      function renderElement(node, rt, container) {
        if (node.kind === 'вариант' && (!container || container.tagName !== 'SELECT')) {
          throw new Error('«вариант» можно писать только внутри «выбор».');
        }

        const meta = createElementMeta(node, rt);
        meta.overlay = captureLocals(rt);

        if (node.name) {
          if (rt.elements.has(node.name)) {
            if (!rt.dupWarned) rt.dupWarned = new Set();
            if (!rt.dupWarned.has(node.name)) {
              rt.dupWarned.add(node.name);
              logConsole('warn', `Элемент с именем «${node.name}» уже существует и будет перезаписан.`);
            }
          }
          rt.elements.set(node.name, meta);
        }

        const target = meta.childTarget || meta.root;
        const deferred = [];

        for (const child of node.children || []) {
          if (child.type === 'prop') {
            if (child.condition !== undefined) {
              if (!meta.conditionalProps) meta.conditionalProps = [];
              meta.conditionalProps.push(child);
            } else if (child.prop === 'значение') {
              deferred.push(child);
            } else {
              applyProp(meta, child, rt);
            }
          } else if (child.type === 'event') {
            bindEvent(meta, child, rt);
          } else if (child.type === 'element') {
            renderElement(child, rt, target);
          } else {
            executeNode(child, rt, target, meta);
          }
        }

        const hasExplicitValue = deferred.length > 0;

        for (const child of deferred) {
          applyProp(meta, child, rt);
        }

        const REACTIVE_KINDS = ['заголовок', 'подзаголовок', 'текст', 'кнопка', 'ссылка', 'окно', 'карточка', 'галочка'];
        if (!hasExplicitValue && node.text != null && String(node.text).indexOf('{') !== -1 && REACTIVE_KINDS.indexOf(node.kind) !== -1) {
          meta.reactiveText = String(node.text);
          rt.reactiveMetas.push(meta);
        }

        if (meta.conditionalProps && meta.conditionalProps.length && rt.reactiveMetas.indexOf(meta) === -1) {
          rt.reactiveMetas.push(meta);
        }

        if (meta.conditionalProps) {
          applyConditionalProps(meta, rt, true);
        }

        if (meta.control && !rt.dryRun) {
          const onUserInput = () => scheduleReactiveRefresh(rt);
          meta.control.addEventListener('input', onUserInput);
          meta.control.addEventListener('change', onUserInput);
        }

        container.appendChild(meta.root);
        return meta;
      }

      function describeError(error) {
        if (error && error.__uis_return) {
          const where = error.line ? `Строка ${error.line}: ` : '';
          return `${where}«вернуть» можно использовать только внутри функции.`;
        }
        if (error && error.message) return error.message;
        return String(error);
      }

      function runBody(body, rt, overlay) {
        rt.steps = 0;
        try {
          runWithOverlay(rt, overlay, () => executeStatements(body, rt));
        } catch (error) {
          if (!(error && error.__uis_return)) throw error;
          if (!rt.depth) throw error;
        } finally {
          refreshReactive(rt);
        }
      }

      function bindEvent(meta, eventNode, rt) {
        const eventName = eventNode.event;
        const target = (eventName === 'измени' || (eventName === 'нажми' && meta.kind === 'галочка'))
          ? (meta.control || meta.root)
          : meta.root;

        const overlay = captureLocals(rt);
        const handler = () => {
          if (rt.disposed) return;
          try {
            runBody(eventNode.body, rt, overlay);
          } catch (error) {
            logConsole('error', describeError(error));
            if (rt.onError) rt.onError(error);
          }
        };

        if (eventName === 'нажми') {
          target.addEventListener('click', handler);
        } else if (eventName === 'измени') {
          let pending = false;
          const throttled = () => {
            if (pending) return;
            pending = true;
            requestAnimationFrame(() => {
              pending = false;
              handler();
            });
          };
          target.addEventListener('input', throttled);
          target.addEventListener('change', throttled);
        } else if (eventName === 'наведи') {
          target.addEventListener('mouseenter', handler);
        } else if (eventName === 'уход') {
          target.addEventListener('mouseleave', handler);
        }
      }

      function executeStatements(nodes, rt, container, owner) {
        for (const node of nodes) {
          executeNode(node, rt, container, owner);
        }
      }

      function executeNode(node, rt, container, owner) {
        try {
          rt.steps = (rt.steps || 0) + 1;
          if (rt.steps > 1000000) {
            throw new Error('Слишком много операций за один запуск — похоже на бесконечный цикл.');
          }
          executeNodeInner(node, rt, container, owner);
        } catch (error) {
          if (error && error.__uis_return) throw error;
          if (error && error.lineAdded) throw error;
          const message = error && error.message ? error.message : String(error);
          const wrapped = new Error(`Строка ${node.line ?? '?'}: ${message}`);
          wrapped.lineAdded = true;
          wrapped.line = node.line;
          throw wrapped;
        }
      }

      function executeNodeInner(node, rt, container, owner) {
        container = container || rt.preview;
        switch (node.type) {
          case 'function':
            rt.functions.set(node.name, node);
            break;

          case 'call':
            executeCall(node, rt, container, owner);
            break;

          case 'return':
            throw { __uis_return: true, value: evalExpression(node.expr, makeContext(rt, true)), line: node.line };

          case 'let': {
            const value = evalExpression(node.expr, makeContext(rt, true));
            if (rt.elements.has(node.name)) {
              if (!rt.letCollisionWarned) rt.letCollisionWarned = new Set();
              if (!rt.letCollisionWarned.has(node.name)) {
                rt.letCollisionWarned.add(node.name);
                logConsole('warn', `Переменная «${node.name}» перекрывает элемент с тем же именем — обращения к элементу станут невозможны.`);
              }
            }
            declareLocal(rt, node.name);
            rt.vars[node.name] = value;
            break;
          }

          case 'assign': {
            const value = evalExpression(node.expr, makeContext(rt, true)); 
            if (!Object.prototype.hasOwnProperty.call(rt.vars, node.name) && rt.elements.has(node.name)) {
              setElementValue(rt.elements.get(node.name), value, rt);
            } else {
              rt.vars[node.name] = value;
            }
            break;
          }

          case 'if':
            executeIf(node, rt, container, owner);
            break;

          case 'repeat':
            executeRepeat(node, rt, container, owner);
            break;

          case 'timer':
            executeTimer(node, rt);
            break;

          case 'action':
            executeAction(node, rt);
            break;

          case 'element':
            renderElement(node, rt, container);
            break;

          case 'prop':
            if (owner && node.condition !== undefined) registerConditionalProp(owner, node, rt);
            else if (owner) applyProp(owner, node, rt);
            else logConsole('warn', `Свойство «${node.prop}» вне элемента пропущено.`);
            break;

          case 'event':
            if (owner) bindEvent(owner, node, rt);
            else logConsole('warn', `Событие «${node.event}» вне элемента пропущено.`);
            break;

          default:
            break;
        }
      }

      function executeCall(node, rt, container, owner) {
        const fn = rt.functions.get(node.name);
        if (!fn) throw new Error(`Функция «${node.name}» не найдена.`);

        const ctx = makeContext(rt, true);
        const args = node.args.map(a => evalExpression(a, ctx));
        callUserFunction(fn, args, rt, container, owner);
      }

      function declareLocal(rt, name) {
        if (rt.scope && !rt.scope.has(name)) {
          rt.scope.set(name, { has: Object.prototype.hasOwnProperty.call(rt.vars, name), value: rt.vars[name] });
        }
      }

      function callUserFunction(fn, args, rt, container, owner) {
        const depth = rt.depth || 0;
        if (depth >= 100) {
          throw new Error('Слишком глубокая рекурсия функций (максимум 100 вложенных вызовов).');
        }

        const outerScope = rt.scope;
        const scope = new Map();
        rt.depth = depth + 1;
        rt.scope = scope;

        try {
          fn.params.forEach((p, i) => {
            declareLocal(rt, p);
            rt.vars[p] = args[i];
          });
          executeStatements(fn.body, rt, container, owner);
          return undefined;
        } catch (e) {
          if (e && e.__uis_return) return e.value;
          throw e;
        } finally {
          rt.depth = depth;
          rt.scope = outerScope;
          for (const [name, prev] of scope) {
            if (prev.has) rt.vars[name] = prev.value;
            else delete rt.vars[name];
          }
        }
      }

      function executeIf(node, rt, container, owner) {
        for (const branch of node.branches) {
          if (branch.condition === null) {
            executeStatements(branch.body, rt, container, owner);
            return;
          }

          const value = evalExpression(branch.condition, makeContext(rt, true));
          if (value) {
            executeStatements(branch.body, rt, container, owner);
            return;
          }
        }
      }

      function executeRepeat(node, rt, container, owner) {
        const times = Math.floor(Number(parseActionValue(node.times, rt)));

        if (Number.isNaN(times)) {
          throw new Error('Количество повторений должно быть числом.');
        }

        if (times > 10000) {
          throw new Error('Слишком много повторений (максимум 10000).');
        }

        const names = ['i', 'индекс'];
        const saved = {};
        rt.loopDepth = (rt.loopDepth || 0) + 1;
        for (const name of names) {
          saved[name] = {
            has: Object.prototype.hasOwnProperty.call(rt.vars, name),
            value: rt.vars[name]
          };
        }

        try {
          for (let i = 1; i <= times; i++) {
            rt.vars.i = i;
            rt.vars['индекс'] = i - 1;
            executeStatements(node.body, rt, container, owner);
          }
        } finally {
          rt.loopDepth = Math.max(0, (rt.loopDepth || 1) - 1);
          for (const name of names) {
            if (saved[name].has) rt.vars[name] = saved[name].value;
            else delete rt.vars[name];
          }
        }
      }

      function executeTimer(node, rt) {
        const amount = Number(evalExpression(node.amount, makeContext(rt, true)));
        if (!Number.isFinite(amount) || amount <= 0) {
          throw new Error('Время таймера должно быть положительным числом.');
        }

        if (rt.dryRun) return;
        if (!rt.timers) rt.timers = [];
        if (rt.timers.length >= 50) {
          throw new Error('Слишком много таймеров (максимум 50).');
        }

        const ms = Math.min(2147483647, Math.max(node.mode === 'every' ? 50 : 0, amount * node.unit));

        const forget = (id) => {
          const at = rt.timers.indexOf(id);
          if (at !== -1) rt.timers.splice(at, 1);
        };

        const overlay = captureLocals(rt) || {};

        const run = () => {
          if (rt.disposed) return false;

          const saved = [];
          for (const key of Object.keys(overlay)) {
            saved.push([key, Object.prototype.hasOwnProperty.call(rt.vars, key), rt.vars[key]]);
            rt.vars[key] = overlay[key];
          }

          let ok = true;
          rt.steps = 0;
          try {
            executeStatements(node.body, rt);
          } catch (error) {
            if (!(error && error.__uis_return && rt.depth)) {
              ok = false;
              logConsole('error', describeError(error));
              if (rt.onError) rt.onError(error);
            }
          } finally {
            refreshReactive(rt);
            for (const key of Object.keys(overlay)) overlay[key] = rt.vars[key];
            for (const [key, had, value] of saved) {
              if (had) rt.vars[key] = value;
              else delete rt.vars[key];
            }
          }
          return ok;
        };

        if (node.mode === 'once') {
          const id = setTimeout(() => {
            forget(id);
            run();
          }, ms);
          rt.timers.push(id);
        } else {
          const id = setInterval(() => {
            if (!run()) {
              clearInterval(id);
              forget(id);
            }
          }, ms);
          rt.timers.push(id);
        }
      }

      const REQUEST_TIMEOUT_MS = 15000;
      const MAX_PENDING_REQUESTS = 10;

      function parseRequestClause(rest) {
        const m = rest.match(/^([\s\S]*)\s+(?:в|to|into)\s+([\p{L}\p{N}_$]+)\s*$/u);
        if (!m) return null;

        let head = m[1].trim();
        const varName = m[2];
        let method = null;
        let bodyExpr = null;

        const methodMatch = head.match(/^(.*?)\s+(?:метод|method)\s+("(?:\\.|[^"\\])*"|'[^']*'|[\p{L}\p{N}_$]+)([\s\S]*)$/u);
        if (methodMatch) {
          method = methodMatch[2].replace(/^["']|["']$/g, '');
          head = (methodMatch[1] + methodMatch[3]).trim();
        }

        const bodyMatch = head.match(/^(.*?)\s+(?:тело|body)\s+([\s\S]+)$/u);
        if (bodyMatch) {
          bodyExpr = bodyMatch[2].trim();
          head = bodyMatch[1].trim();
        }

        return { urlExpr: head, varName, method, bodyExpr };
      }

      function executeRequest(node, rt) {
        const rest = (node.rest || '').trim();
        const parsed = parseRequestClause(rest);
        if (!parsed) {
          throw new Error('Синтаксис: запрос "URL" в переменная (с методом и телом: запрос "URL" метод "POST" тело "{...}" в переменная)');
        }

        const urlRaw = parseActionValue(parsed.urlExpr, rt);
        const url = String(urlRaw == null ? '' : urlRaw).trim();
        if (!url) throw new Error('URL для «запрос» не может быть пустым.');

        let target;
        try {
          target = new URL(url, location.href);
        } catch {
          throw new Error(`Некорректный URL: «${url}».`);
        }
        if (!/^https?:$/.test(target.protocol)) {
          throw new Error('Разрешены только http(s)-адреса.');
        }
        if (rt.dryRun) return;

        if (!rt.pendingRequests) rt.pendingRequests = new Set();
        if (rt.pendingRequests.size >= MAX_PENDING_REQUESTS) {
          throw new Error(`Слишком много одновременных запросов (максимум ${MAX_PENDING_REQUESTS}).`);
        }

        const method = String(parsed.method || 'GET').toUpperCase();
        const bodyValue = parsed.bodyExpr ? parseActionValue(parsed.bodyExpr, rt) : null;
        const varName = parsed.varName;

        const controller = new AbortController();
        rt.pendingRequests.add(controller);

        const options = {
          method,
          signal: controller.signal,
          credentials: 'omit',
          referrerPolicy: 'no-referrer',
          headers: { 'Accept': 'application/json, text/plain, */*' }
        };

        if (bodyValue !== null && method !== 'GET' && method !== 'HEAD') {
          if (typeof bodyValue === 'object') {
            options.headers['Content-Type'] = 'application/json';
            options.body = JSON.stringify(bodyValue);
          } else {
            options.body = String(bodyValue);
          }
        }

        const timeoutId = setTimeout(() => {
          try { controller.abort(); } catch {}
        }, REQUEST_TIMEOUT_MS);

        logConsole('info', `→ ${method} ${target.href}`);

        fetch(target.href, options)
          .then(async (response) => {
            const contentType = response.headers.get('content-type') || '';
            let data;
            if (contentType.includes('application/json')) {
              data = await response.json().catch(() => null);
            } else {
              data = await response.text();
            }
            return { ok: response.ok, status: response.status, data };
          })
          .then((result) => {
            clearTimeout(timeoutId);
            rt.pendingRequests.delete(controller);
            if (rt.disposed) return;

            if (!result.ok) {
              logConsole('error', `Запрос ${target.href}: HTTP ${result.status}`);
              assignResult(rt, varName, null);
            } else {
              logConsole('log', `← ${result.status} ${target.href}`);
              assignResult(rt, varName, result.data);
            }
            refreshReactive(rt);
          })
          .catch((error) => {
            clearTimeout(timeoutId);
            rt.pendingRequests.delete(controller);
            if (rt.disposed) return;

            assignResult(rt, varName, null);
            if (error && error.name === 'AbortError') {
              logConsole('warn', `Запрос ${target.href}: отменён или истёк таймаут (${REQUEST_TIMEOUT_MS / 1000} с).`);
            } else {
              logConsole('error', `Запрос ${target.href}: ${describeError(error)}`);
              logConsole('info', 'Если это CORS — сервер не разрешает запросы из браузера. Нужен API с заголовком Access-Control-Allow-Origin.');
            }
            refreshReactive(rt);
          });
      }

      function executeAction(node, rt) {
        const action = node.action;
        const rest = (node.rest || '').trim();

        if (action === 'запрос') {
          executeRequest(node, rt);
          return;
        }

        switch (action) {
          case 'показать': {
            const value = parseActionValue(rest, rt);
            if (rt.dryRun) break;
            logConsole('log', formatValue(value));
            break;
          }
          case 'звук': {
            const url = String(parseActionValue(rest, rt) || '').trim();
            if (rt.dryRun) break;
            if (!url) throw new Error('Для «звук» укажите путь (./файл.mp3) или ссылку.');
            const audio = new Audio(url);
            audio.play().catch(err => logConsole('warn', 'Ошибка воспроизведения звука: ' + err.message));
            break;
          }

          case 'бип': {
            if (rt.dryRun) break;
            const parts = rest.split(/\s+/).filter(Boolean);
            const freq = parts[0] ? Number(parseActionValue(parts[0], rt)) : 440;
            const duration = parts[1] ? Number(parseActionValue(parts[1], rt)) : 200;
            try {
              const AudioCtx = window.AudioContext || window.webkitAudioContext;
              const ctx = new AudioCtx();
              const osc = ctx.createOscillator();
              const gain = ctx.createGain();
              osc.type = 'sine';
              osc.frequency.value = Number.isFinite(freq) ? freq : 440;
              gain.gain.setValueAtTime(0.15, ctx.currentTime);
              gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + (duration / 1000));
              osc.connect(gain);
              gain.connect(ctx.destination);
              osc.start();
              osc.stop(ctx.currentTime + (duration / 1000));
            } catch (e) {
              logConsole('warn', 'Аудио недоступно: ' + e.message);
            }
            break;
          }

          case 'скопировать': {
            const value = parseActionValue(rest, rt);
            const text = formatValue(value);
            if (rt.dryRun) break;
            if (navigator.clipboard && navigator.clipboard.writeText) {
              navigator.clipboard.writeText(text).catch(() => {});
            } else {
              const ta = document.createElement('textarea');
              ta.value = text;
              document.body.appendChild(ta);
              ta.select();
              document.execCommand('copy');
              document.body.removeChild(ta);
            }
            break;
          }

          case 'загрузить': {
            // Синтаксис: загрузить а в память (или загрузить значение в "ключ")
            const match = rest.match(/^(.+?)\s+(?:в|into)\s+память$/i);
            if (!match) throw new Error('Используйте формат: загрузить переменная в память');
            const varName = match[1].trim();
            const val = Object.prototype.hasOwnProperty.call(rt.vars, varName)
              ? rt.vars[varName]
              : parseActionValue(varName, rt);
            if (rt.dryRun) break;
            try {
              localStorage.setItem('uis_mem_' + varName, JSON.stringify(val));
            } catch (e) {
              logConsole('warn', 'Ошибка сохранения в память: ' + e.message);
            }
            break;
          }

          case 'выгрузить': {
            // Синтаксис: выгрузить память в а
            const match = rest.match(/^память\s+(?:в|into)\s+([\p{L}\p{N}_$]+)$/iu);
            if (!match) throw new Error('Используйте формат: выгрузить память в переменная');
            const varName = match[1].trim();
            if (rt.dryRun) break;
            try {
              const raw = localStorage.getItem('uis_mem_' + varName);
              if (raw !== null) {
                rt.vars[varName] = JSON.parse(raw);
              }
            } catch (e) {
              logConsole('warn', 'Ошибка чтения из памяти: ' + e.message);
            }
            break;
          }


          case 'сообщение': {
            const value = parseActionValue(rest, rt);
            const text = formatValue(value);
            if (rt.dryRun) break;
            logConsole('info', text);
            showToast(text, 'info');
            break;
          }

          case 'установить': {
            const match = rest.match(/^([\p{L}\p{N}_$]+)\s*([\s\S]*)$/u);
            if (!match) throw new Error('Для «установить» нужно имя и значение.');

            const name = match[1];
            const value = parseActionValue((match[2] || '').replace(/^=(?!=)\s*/, ''), rt);
            const meta = rt.elements.get(name);

            if (meta) {
              setElementValue(meta, value, rt);
            } else {
              rt.vars[name] = value;
            }
            break;
          }

          case 'добавить': {
            const match = rest.match(/^([\p{L}\p{N}_$]+)\s*([\s\S]*)$/u);
            if (!match) throw new Error('Для «добавить» нужно имя списка и значение.');

            const name = match[1];
            const meta = rt.elements.get(name);

            if (!meta || meta.kind !== 'список') {
              throw new Error(`Список «${name}» не найден.`);
            }

            const value = parseActionValue(match[2] || '', rt);
            addListItem(meta, value);
            break;
          }

          case 'удалить': {
            const match = rest.match(/^([\p{L}\p{N}_$]+)\s*([\s\S]*)$/u);
            if (!match) throw new Error('Для «удалить» нужно имя списка и индекс.');

            const name = match[1];
            const meta = rt.elements.get(name);

            if (!meta || meta.kind !== 'список') {
              throw new Error(`Список «${name}» не найден.`);
            }

            const rawIndex = (match[2] || '').trim();
            const index = rawIndex === '' ? 0 : parseActionValue(rawIndex, rt);
            removeListItem(meta, index);
            break;
          }

          case 'очистить': {
            const name = extractName(rest);
            if (!name) throw new Error('Для «очистить» нужно имя элемента.');

            const meta = rt.elements.get(name);

            if (meta) {
              if (meta.kind === 'список') {
                meta.root.innerHTML = '';
              } else {
                setElementValue(meta, '', rt);
              }
            } else if (Object.prototype.hasOwnProperty.call(rt.vars, name)) {
              rt.vars[name] = null;
            } else {
              logConsole('warn', `Элемент «${name}» не найден для очистки.`);
            }
            break;
          }

          case 'скрыть':
          case 'открыть':
          case 'переключить': {
            const [apply, noun] = {
              'скрыть': [hideMeta, 'скрытия'],
              'открыть': [showMeta, 'открытия'],
              'переключить': [toggleMeta, 'переключения']
            }[action];
            const name = extractName(rest);
            const meta = name && rt.elements.get(name);
            if (meta) apply(meta);
            else logConsole('warn', name ? `Элемент «${name}» не найден для ${noun}.` : `Не указано имя элемента для ${noun}.`);
            break;
          }

          case 'включить':
          case 'отключить': {
            const name = extractName(rest);
            if (!name) throw new Error(`Для «${action}» нужно имя элемента.`);

            const meta = rt.elements.get(name);
            if (!meta) {
              logConsole('warn', `Элемент «${name}» не найден.`);
              break;
            }

            const target = meta.control || meta.root;
            if ('disabled' in target) target.disabled = action === 'отключить';
            else logConsole('warn', `Элемент «${name}» нельзя ${action === 'отключить' ? 'отключить' : 'включить'}.`);
            break;
          }

          case 'фокус': {
            const name = extractName(rest);
            if (!name) throw new Error('Для «фокус» нужно имя элемента.');

            const meta = rt.elements.get(name);
            const target = meta && (meta.control || meta.root);
            if (target && typeof target.focus === 'function') target.focus();
            else logConsole('warn', `Элемент «${name}» не найден или не может получить фокус.`);
            break;
          }

          default:
            throw new Error(`Неизвестное действие: «${action}».`);
        }
      }

      function runCode(source, options) {
        const silent = !!(options && options.silent);
        const keepConsole = !!(options && options.keepConsole);

        disposeRuntime(runtime);
        if (!keepConsole) clearConsole();
        clearErrorLine();
        preview.innerHTML = '';
        previewEmpty.innerHTML = EMPTY_HTML;
        previewEmpty.classList.remove('error');

        const code = String(source ?? '');
        if (!code.trim()) {
          runtime = null;
          preview.classList.add('hidden');
          previewEmpty.classList.remove('hidden');
          return true;
        }

        previewEmpty.classList.add('hidden');
        preview.classList.remove('hidden');
        runtime = createRuntime();

        try {
          const program = parseProgram(preprocess(code));
          for (const node of program.body) {
            if (node.type === 'function') runtime.functions.set(node.name, node);
          }
          executeStatements(program.body, runtime);
          refreshReactive(runtime);
          return true;
        } catch (error) {
          disposeRuntime(runtime);
          const message = describeError(error);
          logConsole('error', message);
          setErrorLine(lineFromError(error), message);

          if (!preview.hasChildNodes()) {
            preview.classList.add('hidden');
            previewEmpty.textContent = 'В коде есть ошибка. Исправьте её — подробности в консоли.';
            previewEmpty.classList.add('error');
            previewEmpty.classList.remove('hidden');
          }

          if (!silent) showToast('Ошибка в коде. Подробности в консоли.', 'error');
          return false;
        }
      }

      function runFromUI(openAfter) {
        clearTimeout(autoTimer);
        safeStorage.set(editor.value);
        setStatus('Выполняю…', 'running');

        setTimeout(() => {
          const ok = runCode(editor.value);
          if (ok) {
            if (editor.value.trim()) {
              setStatus('Готово', 'success');
              statusTimer = setTimeout(() => setStatus('Готов к работе', 'ready'), 1800);
              if (openAfter === true) openPreview(true);
            } else {
              setStatus('Готов к работе', 'ready');
              if (openAfter === true) showToast('Редактор пуст.', 'warn');
            }
          } else {
            setStatus('Ошибка в коде', 'error');
            if (!prefs.consoleOpen) setConsoleOpen(true, false);
          }
        }, 0);
      }

      function scheduleAutoRun() {
        if (!prefs.autorun) return;
        clearTimeout(autoTimer);
        autoTimer = setTimeout(() => {
          if (runCode(editor.value, { silent: true, keepConsole: true })) {
            if (appStatus.classList.contains('error')) setStatus('Готов к работе', 'ready');
          } else {
            setStatus('Ошибка в коде', 'error');
          }
        }, 700);
      }

      const UIS_RUNTIME = {
        captureLocals,
        runWithOverlay,
        assignResult,
        formatValue,
        describeError,
        getFirstWord,
        matchAssignment,
        findCommentStart,
        stripInlineComment,
        preprocess,
        localizeLine,
        parseProgram,
        parseStatements,
        parseStatement,
        parseBlockBody,
        parseIf,
        parseRepeat,
        parseTimer,
        parseFunction,
        parseCall,
        parseReturn,
        splitArgs,
        parseLet,
        parseEvent,
        parseProp,
        parseAction,
        parseElement,
        parseElementArgs,
        tokenToText,
        readString,
        tokenizeSimple,
        tokenizeExpression,
        isOp,
        isWord,
        callBuiltin,
        compareValues,
        isBlankString,
        parseNumeric,
        toNum,
        looseEquals,
        compareOrder,
        compileExpression,
        evalExpression,
        makeContext,
        getValueByName,
        interpolate,
        ensureContainerTitle,
        refreshReactive,
        scheduleReactiveRefresh,
        registerConditionalProp,
        applyConditionalProps,
        setFlag,
        applyConditionalProp,
        unescapeText,
        parseQuoted,
        parsePropValue,
        parseActionValue,
        px,
        toCss,
        toBoolean,
        getElementValue,
        setElementValue,
        addListItem,
        removeListItem,
        refreshHidden,
        hideMeta,
        showMeta,
        toggleMeta,
        extractName,
        applyProp,
        setControlInitial,
        createElementMeta,
        renderElement,
        runBody,
        bindEvent,
        executeStatements,
        executeNode,
        executeNodeInner,
        executeCall,
        declareLocal,
        callUserFunction,
        callFunctionOrBuiltin,
        executeIf,
        executeRepeat,
        executeTimer,
        executeAction,
        executeRequest,
        parseRequestClause,
        ExprParser
      };

      function serializeRuntime() {
        const lines = [];
        lines.push('var ELEMENT_WORDS = new Set(' + JSON.stringify(Array.from(ELEMENT_WORDS)) + ');');
        lines.push('var PROP_WORDS = new Set(' + JSON.stringify(Array.from(PROP_WORDS)) + ');');
        lines.push('var ACTION_WORDS = new Set(' + JSON.stringify(Array.from(ACTION_WORDS)) + ');');
        lines.push('var EVENT_WORDS = new Set(' + JSON.stringify(Array.from(EVENT_WORDS)) + ');');
        lines.push('var CONTROL_WORDS = ' + JSON.stringify(CONTROL_WORDS) + ';');
        lines.push('var CONTAINER_WORDS = ' + JSON.stringify(CONTAINER_WORDS) + ';');
        lines.push('var EN_ALIASES = ' + JSON.stringify(EN_ALIASES) + ';');
        lines.push('var FLAG_STYLES = ' + JSON.stringify(FLAG_STYLES) + ';');
        lines.push('var IMAGE_PLACEHOLDER = ' + JSON.stringify(IMAGE_PLACEHOLDER) + ';');
        lines.push('var REQUEST_TIMEOUT_MS = ' + REQUEST_TIMEOUT_MS + ';');
        lines.push('var MAX_PENDING_REQUESTS = ' + MAX_PENDING_REQUESTS + ';');
        lines.push('var exprCache = new Map();');
        lines.push('');
        for (const name of Object.keys(UIS_RUNTIME)) {
          const fn = UIS_RUNTIME[name];
          if (typeof fn !== 'function') continue;
          lines.push('var ' + name + ' = ' + fn.toString() + ';');
        }
        return lines.join('\n');
      }

      function sanitizeHtmlScriptText(text) {
        return String(text).replace(/<\/script/gi, '<\\/script').replace(/<\!--/g, '<\\!--');
      }

      function sanitizeHtmlStyleText(text) {
        return String(text).replace(/<\/style/gi, '<\\/style');
      }

      let previewCssCache = null;

      function collectPreviewCss() {
        if (previewCssCache === null) previewCssCache = collectPreviewCssUncached();
        return previewCssCache;
      }

      function collectPreviewCssUncached() {
        let css = '';

        const collectRule = (rule) => {
          if (rule.selectorText) {
            if (!/^#preview\s/.test(rule.selectorText)) return;
            const cleaned = rule.selectorText.replace(/#preview\s+/g, '');
            css += cleaned + '{' + rule.style.cssText + '}\n';
            return;
          }
          if (!rule.cssRules) return;
          let inner = '';
          const before = css;
          for (const sub of rule.cssRules) collectRule(sub);
          inner = css.slice(before.length);
          css = before;
          if (!inner) return;
          const head = rule.cssText.slice(0, rule.cssText.indexOf('{')).trim();
          if (head) css += head + ' {\n' + inner + '}\n';
        };

        for (const sheet of document.styleSheets) {
          let rules;
          try { rules = sheet.cssRules; } catch { continue; }
          if (!rules) continue;
          for (const rule of rules) collectRule(rule);
        }
        if (css) return css;

        const styleText = Array.from(document.querySelectorAll('style')).map(el => el.textContent).join('\n');
        const re = /(#preview\s[^{}]*)\{([^{}]*)\}/g;
        let m;
        while ((m = re.exec(styleText)) !== null) {
          css += m[1].replace(/#preview\s+/g, '').trim() + '{' + m[2].trim() + '}\n';
        }
        return css;
      }

      function guessTitle(source) {
        const m = /^[ \t]*(?:окно|window)[ \t]+(["'])((?:\\.|(?!\1).)*)\1/mi.exec(String(source || ''));
        const raw = m ? m[2].replace(/\{[^{}]*\}/g, '').replace(/\\(.)/g, '$1').trim() : '';
        return raw || 'UIscript + — приложение';
      }

      function buildStandaloneHtml(source = editor.value) {
        source = String(source ?? '');
        const css = sanitizeHtmlStyleText(collectPreviewCss());
        const runtimeCode = sanitizeHtmlScriptText(serializeRuntime());

        const baseCss = [
          '*,*::before,*::after{box-sizing:border-box}',
          'html,body{margin:0;padding:0}',
          'body{padding:20px;background:#f5f5f7;',
          '  font:15px/1.55 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;',
          '  color:#111827;min-height:100vh}',
          '#app{max-width:980px;margin:0 auto}',
          '.uis-toast{position:fixed;bottom:20px;right:20px;padding:12px 16px;',
          '  background:#111827;color:#fff;border-radius:12px;font:14px system-ui;',
          '  box-shadow:0 8px 24px rgba(0,0,0,.25);z-index:9999}',
          '.uis-error{padding:16px;margin:20px auto;max-width:640px;',
          '  background:#fee2e2;color:#b91c1c;border-radius:12px;',
          '  font:13px/1.5 ui-monospace,Consolas,monospace;white-space:pre-wrap}'
        ].join('\n');

        const runtimeHelpers = [
          'function logConsole(type, msg) {',
          '  var tag = "[UIscript + " + type + "]";',
          '  if (type === "error") console.error(tag, msg);',
          '  else if (type === "warn") console.warn(tag, msg);',
          '  else console.log(tag, msg);',
          '}',
          '',
          'function showToast(msg) {',
          '  var old = document.querySelectorAll(".uis-toast");',
          '  for (var k = 0; k < old.length; k++) old[k].parentNode.removeChild(old[k]);',
          '  var t = document.createElement("div");',
          '  t.className = "uis-toast";',
          '  t.textContent = String(msg == null ? "" : msg);',
          '  document.body.appendChild(t);',
          '  setTimeout(function(){ if (t.parentNode) t.parentNode.removeChild(t); }, 2800);',
          '}',
          '',
          'function createRuntime() {',
          '  return {',
          '    vars: Object.create(null),',
          '    elements: new Map(),',
          '    functions: new Map(),',
          '    reactiveMetas: [],',
          '    preview: document.getElementById("app"),',
          '    disposed: false,',
          '    timers: [],',
          '    pendingRequests: new Set(),',
          '    steps: 0,',
          '    depth: 0,',
          '    onError: function (error) { showToast(describeError(error)); }',
          '  };',
          '}',
          '',
          'function standaloneRun(source) {',
          '  var rt = createRuntime();',
          '  var program = parseProgram(preprocess(String(source || "")));',
          '  for (var i = 0; i < program.body.length; i++) {',
          '    if (program.body[i].type === "function") rt.functions.set(program.body[i].name, program.body[i]);',
          '  }',
          '  executeStatements(program.body, rt);',
          '  refreshReactive(rt);',
          '}'
        ].join('\n');

        return [
          '<!DOCTYPE html>',
          '<html lang="ru">',
          '<head>',
          '<meta charset="utf-8">',
          '<meta name="viewport" content="width=device-width,initial-scale=1">',
          '<title>' + escapeHtml(guessTitle(source)) + '</title>',
          '<style>',
          sanitizeHtmlStyleText(baseCss + '\n' + css),
          '</style>',
          '</head>',
          '<body>',
          '<div id="app"></div>',
          '<script>',
          "'use strict';",
          'var UIS_SOURCE = ' + JSON.stringify(source).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029') + ';',
          runtimeCode,
          runtimeHelpers,
          'try {',
          '  standaloneRun(UIS_SOURCE);',
          '} catch (e) {',
          '  var box = document.createElement("div");',
          '  box.className = "uis-error";',
          '  box.textContent = "Ошибка: " + describeError(e);',
          '  document.body.appendChild(box);',
          '  console.error(e);',
          '}',
          '<\/script>',
          '</body>',
          '</html>'
        ].join('\n');
      }

      function triggerDownload(blob, filename) {
        if (!(blob instanceof Blob)) throw new TypeError('Для скачивания нужен Blob.');

        const safeName = String(filename || 'download').replace(/[\\/:*?"<>|]+/g, '_');

        if (!URL || typeof URL.createObjectURL !== 'function') {
          throw new Error('Браузер не поддерживает скачивание Blob.');
        }

        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = safeName;
        link.rel = 'noopener';
        link.style.position = 'fixed';
        link.style.left = '-9999px';
        link.style.top = '-9999px';
        document.body.appendChild(link);

        try {
          link.click();
        } finally {
          link.remove();
          setTimeout(() => {
            try { URL.revokeObjectURL(url); } catch {}
          }, 60000);
        }
        return true;
      }

      function dryRunSource(source) {
        const rt = createRuntime();
        rt.dryRun = true;
        rt.doc = document.implementation.createHTMLDocument('');
        rt.preview = rt.doc.createElement('div');
        rt.onError = () => {};

        dryRunDepth++;
        try {
          const program = parseProgram(preprocess(source));
          for (const node of program.body) {
            if (node.type === 'function') rt.functions.set(node.name, node);
          }
          executeStatements(program.body, rt);
          refreshReactive(rt);
        } finally {
          dryRunDepth--;
          disposeRuntime(rt);
        }
      }

      function verifyExportedScript(html) {
        const m = /<script>([\s\S]*)<\/script>/.exec(html);
        const fail = (detail) => {
          const error = new Error('Не удалось собрать HTML-файл: ' + detail);
          error.exportInternal = true;
          return error;
        };
        if (!m) throw fail('не найден блок скрипта.');
        try {
          new Function(m[1]);
        } catch (error) {
          if (error instanceof SyntaxError) throw fail(error.message);
        }
      }

      const EXPORT_HELPERS = ['logConsole', 'showToast', 'createRuntime', 'standaloneRun'];

      function verifyRuntimeCoverage(html) {
        const m = /<script>([\s\S]*)<\/script>/.exec(html);
        if (!m) return;
        const body = m[1];
        const missing = [];
        for (const helper of EXPORT_HELPERS) {
          if (body.indexOf('function ' + helper + '(') === -1) missing.push(helper);
        }
        for (const name of Object.keys(UIS_RUNTIME)) {
          const fn = UIS_RUNTIME[name];
          if (typeof fn !== 'function') continue;
          const src = fn.toString();
          const calls = src.match(/\b([A-Za-z_$][\w$]*)\s*\(/g) || [];
          for (const call of calls) {
            const callee = call.replace(/\s*\($/, '');
            if (callee === name) continue;
            if (!Object.prototype.hasOwnProperty.call(UIS_RUNTIME, callee)) continue;
            if (body.indexOf('var ' + callee + ' = ') === -1) {
              if (missing.indexOf(callee) === -1) missing.push(callee);
            }
          }
        }
        if (missing.length) {
          const error = new Error(
            'Не удалось собрать HTML: в рантайме не хватает ' + missing.join(', ') +
            '. Добавьте их в UIS_RUNTIME.'
          );
          error.exportInternal = true;
          throw error;
        }
      }

      function prepareHtmlExport() {
        const source = String(editor.value ?? '');
        if (!source.trim()) {
          showToast('Редактор пуст.', 'warn');
          return null;
        }

        try {
          parseProgram(preprocess(source));
          dryRunSource(source);
          const html = buildStandaloneHtml(source);
          verifyExportedScript(html);
          verifyRuntimeCoverage(html);
          currentHtml = html;
          return currentHtml;
        } catch (error) {
          const message = describeError(error);
          logConsole('error', message);
          if (error && error.exportInternal) {
            showToast('Не удалось собрать HTML. Подробности в консоли.', 'error');
          } else {
            setErrorLine(lineFromError(error), message);
            showToast('Сначала исправьте ошибки в коде.', 'error');
          }
          return null;
        }
      }

      function saveHtmlFile(html) {
        try {
          triggerDownload(new Blob([html], { type: 'text/html;charset=utf-8' }), 'uiscript-app.html');
        } catch (error) {
          logConsole('error', describeError(error));
          updateHtmlPreview(html);
          openModal(htmlModal);
          showToast('Не удалось скачать файл. Скопируйте HTML из открывшегося окна.', 'warn');
          return false;
        }

        updateHtmlPreview(html);
        let inFrame = false;
        try { inFrame = window.self !== window.top; } catch { inFrame = true; }
        if (inFrame) {
          showToast('Скачивание запущено. Если файл не появился, откройте «Показать HTML» и скопируйте код.', 'info');
        } else {
          showToast('Файл uiscript-app.html скачан.', 'success');
        }
        return true;
      }

      function downloadCode() {
        closeMenu();
        const html = prepareHtmlExport();
        if (!html) return;
        saveHtmlFile(html);
      }

      function formatBytes(n) {
        return n < 1024 ? n + ' Б' : (n / 1024).toFixed(1).replace('.', ',') + ' КБ';
      }

      let currentHtml = '';

      function updateHtmlPreview(html) {
        currentHtml = String(html || '');
        htmlCode.value = currentHtml;
        const bytes = new Blob([currentHtml]).size;
        htmlInfo.textContent = currentHtml
          ? currentHtml.split('\n').length + ' строк · ' + formatBytes(bytes)
          : '';
        return currentHtml;
      }

      function viewHtml() {
        closeMenu();
        const html = prepareHtmlExport();
        if (!html) return;
        updateHtmlPreview(html);
        openModal(htmlModal);
        htmlCode.scrollTop = 0;
      }

      async function copyHtml() {
        const html = prepareHtmlExport();
        if (!html) return;
        updateHtmlPreview(html);
        const ok = await copyText(html);
        showToast(ok ? 'HTML скопирован.' : 'Не удалось скопировать HTML.', ok ? 'success' : 'error');
      }

      function downloadCurrentHtml() {
        const html = prepareHtmlExport();
        if (!html) return;
        saveHtmlFile(html);
      }

      function saveSource() {
        closeMenu();
        if (!editor.value.trim()) {
          showToast('Нечего сохранять: редактор пуст.', 'warn');
          return;
        }
        const BOM = '\uFEFF';
        try {
          triggerDownload(new Blob([BOM + editor.value], { type: 'text/plain;charset=utf-8' }), 'uiscript-project.uis');
          showToast('Код сохранён: uiscript-project.uis', 'success');
        } catch (error) {
          logConsole('error', describeError(error));
          showToast('Не удалось сохранить файл.', 'error');
        }
      }

      const openedBlobUrls = [];

      function openInNewTab() {
        closeMenu();
        const html = prepareHtmlExport();
        if (!html) return;

        let url = '';
        try {
          url = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }));
          const win = window.open(url, '_blank');

          if (!win) {
            URL.revokeObjectURL(url);
            showToast('Браузер заблокировал новую вкладку. Разрешите всплывающие окна.', 'warn');
            return;
          }

          try { win.opener = null; } catch {}
          openedBlobUrls.push(url);
          while (openedBlobUrls.length > 10) {
            try { URL.revokeObjectURL(openedBlobUrls.shift()); } catch {}
          }
        } catch (error) {
          if (url) {
            try { URL.revokeObjectURL(url); } catch {}
          }
          logConsole('error', describeError(error));
          showToast('Не удалось открыть приложение в новой вкладке.', 'error');
        }
      }


      const MAX_SHARED_CODE_BYTES = 2 * 1024 * 1024;

      function assertCompressionSupported() {
        if (typeof CompressionStream !== 'function' || typeof DecompressionStream !== 'function') {
          throw new Error('Браузер не поддерживает CompressionStream / DecompressionStream.');
        }
      }

      async function gzipText(text) {
        assertCompressionSupported();
        const stream = new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'));
        return new Uint8Array(await new Response(stream).arrayBuffer());
      }

      async function gunzipToText(bytes) {
        assertCompressionSupported();
        const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
        const reader = stream.getReader();
        const chunks = [];
        let total = 0;

        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          total += value.byteLength;
          if (total > MAX_SHARED_CODE_BYTES) {
            await reader.cancel();
            throw new RangeError('Код слишком большой.');
          }
          chunks.push(value);
        }

        return new Blob(chunks).text();
      }

      function bytesToBase64Url(bytes) {
        let binary = '';
        const CHUNK = 0x8000;
        for (let i = 0; i < bytes.length; i += CHUNK) {
          binary += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
        }
        return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
      }

      function base64UrlToBytes(value) {
        const base64 = value.replace(/-/g, '+').replace(/_/g, '/').replace(/=+$/, '');
        if (!/^[A-Za-z0-9+/]+$/.test(base64) || base64.length % 4 === 1) {
          throw new Error('Строка повреждена или скопирована не полностью.');
        }
        const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
        const binary = atob(padded);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
        return bytes;
      }

      async function encodeCodeToString(code) {
        return bytesToBase64Url(await gzipText(code));
      }

      async function decodeStringToCode(packed) {
        return gunzipToText(base64UrlToBytes(packed));
      }

      async function copyText(text) {
        try {
          if (navigator.clipboard && window.isSecureContext) {
            await navigator.clipboard.writeText(text);
            return true;
          }
        } catch {
        }

        const previous = document.activeElement;
        const area = document.createElement('textarea');
        area.value = text;
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.select();

        let ok = false;
        try {
          ok = document.execCommand('copy');
        } catch {
          ok = false;
        }
        area.remove();
        if (previous && typeof previous.focus === 'function') previous.focus();
        return ok;
      }

      async function shareLink() {
        closeMenu();
        const code = editor.value;
        if (!code.trim()) {
          showToast('Нечем делиться: редактор пуст.', 'warn');
          return;
        }

        let packed;
        try {
          packed = await encodeCodeToString(code);
        } catch (error) {
          console.error('Не удалось сжать код:', error);
          showToast('Не удалось подготовить код для копирования.', 'error');
          return;
        }

        const ok = await copyText(packed);
        showToast(
          ok ? 'Код скопирован! Перешлите эту строчку друзьям' : 'Не удалось скопировать код.',
          ok ? 'success' : 'error'
        );
      }

      function openCopiedCode() {
        closeMenu();
        const input = window.prompt('Вставьте скопированный код интерфейса:');
        if (input === null) return;
        importCopiedCode(input);
      }

      async function importCopiedCode(raw) {
        const packed = String(raw).replace(/\s+/g, '');
        if (!packed) {
          showToast('Строка пустая. Вставьте код целиком.', 'warn');
          return;
        }

        let code;
        try {
          code = await decodeStringToCode(packed);
        } catch (error) {
          console.error('Не удалось распаковать код:', error);
          showToast('Не удалось открыть код. Проверьте, что строка скопирована полностью.', 'error');
          return;
        }

        loadSource(code, 'Код вставлен в редактор и запущен.');
      }

      function loadSource(text, message) {
        if (typeof text === 'string' && text.charCodeAt(0) === 0xFEFF) {
          text = text.slice(1);
        }
        if (editor.value !== '' && editor.value !== text) {
          replaceEditorRange(0, editor.value.length, text);
        }
        if (editor.value !== text) editor.value = text;
        safeStorage.set(text);
        editor.scrollTop = 0;
        editor.scrollLeft = 0;
        updateAll();
        runFromUI();
        if (message) showToast(message, 'success');
      }

      function extractExportedSource(html) {
        const source = String(html || '');
        const match = /(?:var|let|const)\s+UIS_SOURCE\s*=\s*("(?:\\.|[^"\\])*")\s*;?/m.exec(source);
        if (!match) return null;
        try {
          const decoded = JSON.parse(match[1]);
          return typeof decoded === 'string' ? decoded : null;
        } catch {
          return null;
        }
      }

      async function readFileText(file) {
        const buffer = await file.arrayBuffer();
        const bytes = new Uint8Array(buffer);

        if (bytes.length >= 2 && bytes[0] === 0xFF && bytes[1] === 0xFE) {
          return new TextDecoder('utf-16le').decode(buffer);
        }
        if (bytes.length >= 2 && bytes[0] === 0xFE && bytes[1] === 0xFF) {
          return new TextDecoder('utf-16be').decode(buffer);
        }

        try {
          return new TextDecoder('utf-8', { fatal: true }).decode(buffer);
        } catch {
          return new TextDecoder('windows-1251').decode(buffer);
        }
      }

      async function openFileObject(file) {
        if (!file) return;

        if (/\.[^.\\/]+$/.test(file.name) && !/\.(uis|txt|html?|json|md|xml|svg|htm|css|js)$/i.test(file.name)) {
          showToast('Поддерживаются текстовые файлы: .uis, .txt, .html, .json и другие.', 'error');
          return;
        }

        if (file.size > 2 * 1024 * 1024) {
          showToast('Файл слишком большой (максимум 2 МБ).', 'error');
          return;
        }

        try {
          let text = await readFileText(file);

          if (text.includes('\u0000')) {
            showToast('Это не текстовый файл.', 'error');
            return;
          }

          if (/\.html?$/i.test(file.name)) {
            const extracted = extractExportedSource(text);
            if (extracted === null) {
              showToast('В этом HTML-файле не найден код UIscript +.', 'error');
              return;
            }
            text = extracted;
          }

          loadSource(text, `Файл «${file.name}» импортирован.`);
        } catch {
          showToast('Не удалось прочитать файл.', 'error');
        }
      }

      function clearAll() {
        disposeRuntime(runtime);
        runtime = null;
        clearTimeout(autoTimer);

        editor.focus();
        editor.select();
        let done = false;
        try {
          done = editor.value === '' || document.execCommand('delete');
        } catch {
          done = false;
        }
        if (!done || editor.value !== '') {
          editor.value = '';
        }

        safeStorage.set('');
        preview.innerHTML = '';
        preview.classList.add('hidden');
        previewEmpty.innerHTML = EMPTY_HTML;
        previewEmpty.classList.remove('error', 'hidden');
        clearConsole();
        clearErrorLine();
        updateAll();
        setStatus('Готов к работе', 'ready');
        showToast(done ? 'Очищено. Ctrl+Z в редакторе вернёт код.' : 'Очищено.', 'success');
      }

      let activeTab = 'learn';

      function renderExamples(query = '') {
        const source = activeTab === 'make' ? TEMPLATES : EXAMPLES;
        examplesList.innerHTML = '';
        const q = String(query).trim().toLowerCase();
        const items = source.filter(e => !q || (e.title + '\n' + e.code).toLowerCase().includes(q));

        if (!items.length) {
          const empty = document.createElement('div');
          empty.className = 'examples-empty';
          empty.textContent = 'Ничего не найдено.';
          examplesList.appendChild(empty);
        }

        for (const example of items) {
          const button = document.createElement('button');
          button.type = 'button';
          button.className = 'example-item';
          button.innerHTML = `
            <strong>${escapeHtml(example.title)}</strong>
            <code>${escapeHtml(example.code.split('\n').slice(0, 3).join('\n'))}</code>
          `;

          button.addEventListener('click', () => {
            closeModal(examplesModal);
            loadSource(example.code, `Пример «${example.title}» загружен.`);
          });

          examplesList.appendChild(button);
        }
      }

      function switchTab(name) {
        activeTab = name;
        document.querySelectorAll('.modal-tab').forEach(t => {
          const on = t.dataset.tab === name;
          t.classList.toggle('is-active', on);
          t.setAttribute('aria-selected', String(on));
        });
        examplesSearch.value = '';
        renderExamples();
      }

      document.querySelectorAll('.modal-tab').forEach(t => {
        t.addEventListener('click', () => switchTab(t.dataset.tab));
      });

      const menuTriggers = Array.from(document.querySelectorAll('[data-menu]'));
      const menuOf = (btn) => document.getElementById(btn.dataset.menu);
      const anyMenuOpen = () => menuTriggers.some(b => b.getAttribute('aria-expanded') === 'true');

      function closeMenu() {
        menuTriggers.forEach(btn => {
          btn.setAttribute('aria-expanded', 'false');
          const menu = menuOf(btn);
          if (menu) menu.classList.add('hidden');
        });
      }

      function openMenu(btn) {
        closeMenu();
        const menu = menuOf(btn);
        if (!menu) return;

        btn.setAttribute('aria-expanded', 'true');
        menu.classList.remove('hidden');

        const rect = btn.getBoundingClientRect();
        const left = Math.max(8, Math.min(rect.left, window.innerWidth - menu.offsetWidth - 8));
        const top = Math.max(8, Math.min(rect.bottom + 6, window.innerHeight - menu.offsetHeight - 8));
        menu.style.left = `${left}px`;
        menu.style.top = `${top}px`;
      }

      menuTriggers.forEach(btn => {
        btn.addEventListener('click', (event) => {
          event.stopPropagation();
          if (btn.getAttribute('aria-expanded') === 'true') closeMenu();
          else openMenu(btn);
        });
        btn.addEventListener('mouseenter', () => {
          if (anyMenuOpen()) openMenu(btn);
        });
        btn.addEventListener('keydown', (event) => {
          if (event.key !== 'ArrowDown') return;
          event.preventDefault();
          openMenu(btn);
          const first = menuOf(btn).querySelector('.menu-item');
          if (first) first.focus();
        });
      });

      document.querySelectorAll('.menu-list').forEach(menu => {
        menu.addEventListener('click', () => closeMenu());
        menu.addEventListener('keydown', (event) => {
          if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
          event.preventDefault();
          const items = Array.from(menu.querySelectorAll('.menu-item'));
          const at = items.indexOf(document.activeElement);
          const next = event.key === 'ArrowDown' ? (at + 1) % items.length : (at - 1 + items.length) % items.length;
          items[next].focus();
        });
      });

      document.addEventListener('click', (event) => {
        if (!event.target.closest('.menu-wrap')) closeMenu();
      });

      const inertTargets = [document.querySelector('.app-header'), main, document.querySelector('.statusbar')];

      function isPreviewOpen() {
        return !previewWindow.classList.contains('hidden');
      }

      function openPreview(skipRun) {
        closeMenu();
        if (isPreviewOpen()) return;
        if (skipRun !== true) {
          const ok = runCode(editor.value);
          setStatus(ok ? 'Готов к работе' : 'Ошибка в коде', ok ? 'ready' : 'error');
        }
        previewReturnFocus = document.activeElement;
        previewWindow.classList.remove('hidden');
        inertTargets.forEach(el => { if (el) el.inert = true; });
        pwClose.focus();
      }

      function closePreview() {
        if (!isPreviewOpen()) return;
        if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
        previewWindow.classList.add('hidden');
        inertTargets.forEach(el => { if (el) el.inert = false; });
        if (previewReturnFocus && typeof previewReturnFocus.focus === 'function') previewReturnFocus.focus();
        previewReturnFocus = null;
      }

      function togglePreviewFullscreen() {
        const fail = () => showToast('Не удалось переключить полноэкранный режим.', 'warn');
        try {
          if (document.fullscreenElement) {
            document.exitFullscreen().catch(fail);
          } else if (previewWindow.requestFullscreen) {
            previewWindow.requestFullscreen().catch(fail);
          } else {
            showToast('Браузер не поддерживает полноэкранный режим.', 'warn');
          }
        } catch {
          fail();
        }
      }

      document.addEventListener('fullscreenchange', () => {
        pwFullscreen.setAttribute('aria-pressed', String(!!document.fullscreenElement));
      });

      previewBtn.addEventListener('click', () => openPreview());
      viewPreviewBtn.addEventListener('click', () => openPreview());
      pwClose.addEventListener('click', closePreview);
      pwRerun.addEventListener('click', () => runFromUI());
      pwNewTab.addEventListener('click', openInNewTab);
      pwFullscreen.addEventListener('click', togglePreviewFullscreen);
      menuClearConsole.addEventListener('click', clearConsole);

      function maxConsoleHeight() {
        return Math.max(120, main.clientHeight - 220);
      }

      function applyConsoleHeight() {
        main.style.setProperty('--console-h', `${Math.min(maxConsoleHeight(), prefs.consoleH)}px`);
      }

      function setConsoleHeight(height, persist) {
        const value = Number(height);
        if (!Number.isFinite(value)) return;
        prefs.consoleH = Math.min(maxConsoleHeight(), Math.max(90, Math.round(value)));
        applyConsoleHeight();
        if (persist) savePrefs();
      }

      function setConsoleOpen(open, persist = true) {
        prefs.consoleOpen = !!open;
        main.classList.toggle('console-collapsed', !prefs.consoleOpen);
        consoleToggleBtn.setAttribute('aria-expanded', String(prefs.consoleOpen));
        viewConsoleBtn.setAttribute('aria-pressed', String(prefs.consoleOpen));
        if (persist) savePrefs();
      }

      consoleToggleBtn.addEventListener('click', () => setConsoleOpen(!prefs.consoleOpen));
      viewConsoleBtn.addEventListener('click', () => setConsoleOpen(!prefs.consoleOpen));

      runBtn.addEventListener('click', () => runFromUI(true));
      downloadBtn.addEventListener('click', downloadCode);
      viewHtmlBtn.addEventListener('click', viewHtml);
      htmlCopyBtn.addEventListener('click', copyHtml);
      htmlDownloadBtn.addEventListener('click', downloadCurrentHtml);
      saveSourceBtn.addEventListener('click', saveSource);
      newTabBtn.addEventListener('click', openInNewTab);
      shareBtn.addEventListener('click', shareLink);
      pasteCodeBtn.addEventListener('click', openCopiedCode);
      openFileBtn.addEventListener('click', () => {
        closeMenu();
        fileInput.click();
      });
      fileInput.addEventListener('change', () => {
        const file = fileInput.files && fileInput.files[0];
        fileInput.value = '';
        openFileObject(file);
      });

      examplesSearch.addEventListener('input', () => renderExamples(examplesSearch.value));
      examplesBtn.addEventListener('click', () => {
        switchTab('learn');
        openModal(examplesModal);
        examplesSearch.focus();
      });
      helpBtn.addEventListener('click', () => openModal(helpModal));

      const WELCOME_KEY = 'uis_welcome_seen_v1';

      welcomeStartBtn.addEventListener('click', () => {
        closeModal(welcomeModal);
        editor.focus();
      });

      function showWelcomeOnce() {
        if (storage('get', WELCOME_KEY) === '1') return;
        storage('set', WELCOME_KEY, '1');
        openModal(welcomeModal);
        welcomeStartBtn.focus();
      }
      clearBtn.addEventListener('click', clearAll);
      consoleClearBtn.addEventListener('click', clearConsole);
      desktopBtn.addEventListener('click', () => setDevice('desktop'));
      mobileBtn.addEventListener('click', () => setDevice('mobile'));

      consoleBody.addEventListener('click', (event) => {
        const item = event.target.closest('[data-line]');
        if (item) goToLine(Number(item.dataset.line));
      });
      errorSummary.addEventListener('click', () => {
        if (errorLine) goToLine(errorLine);
      });

      function applyFontSize() {
        editorPane.style.setProperty('--editor-fs', `${prefs.fontSize}px`);
        lineHeightCache = 0;
        updateCursorStatus();
      }

      function applyAutorun() {
        autoBtn.setAttribute('aria-pressed', String(prefs.autorun));
        autoChip.classList.toggle('hidden', !prefs.autorun);
      }

      fontMinus.addEventListener('click', () => {
        prefs.fontSize = Math.max(10, prefs.fontSize - 1);
        savePrefs();
        applyFontSize();
      });

      fontPlus.addEventListener('click', () => {
        prefs.fontSize = Math.min(22, prefs.fontSize + 1);
        savePrefs();
        applyFontSize();
      });

      autoBtn.addEventListener('click', () => {
        prefs.autorun = !prefs.autorun;
        savePrefs();
        applyAutorun();
        showToast(
          prefs.autorun ? 'Автозапуск включён: код выполняется при вводе.' : 'Автозапуск выключен.',
          'info'
        );
        if (prefs.autorun) runFromUI();
      });

      document.querySelectorAll('[data-close]').forEach(button => {
        button.addEventListener('click', () => {
          const modal = document.getElementById(button.dataset.close);
          if (modal) closeModal(modal);
        });
      });

      const MODALS = [welcomeModal, examplesModal, helpModal, htmlModal];

      MODALS.forEach(modal => {
        modal.addEventListener('click', (event) => {
          if (event.target === modal) closeModal(modal);
        });
      });

      const FOCUSABLE = 'button, a[href], input, textarea, select, [tabindex]:not([tabindex="-1"])';

      function trapFocus(container, event) {
        const items = Array.from(container.querySelectorAll(FOCUSABLE))
          .filter(el => el instanceof HTMLElement && !el.disabled && el.offsetParent !== null);
        if (!items.length) {
          event.preventDefault();
          return;
        }
        const at = items.indexOf(document.activeElement);
        const step = event.shiftKey ? -1 : 1;
        const next = at === -1
          ? (event.shiftKey ? items[items.length - 1] : items[0])
          : items[(at + step + items.length) % items.length];
        event.preventDefault();
        next.focus();
      }

      document.addEventListener('keydown', (event) => {
        const activeModal = MODALS.find(modal => !modal.classList.contains('hidden')) || null;
        const activeDialog = activeModal || (isPreviewOpen() ? previewWindow : null);

        if (event.key === 'Escape') {
          if (activeModal) closeModal(activeModal);
          else if (anyMenuOpen()) closeMenu();
          else closePreview();
          return;
        }

        if (event.key === 'Tab' && activeDialog) {
          trapFocus(activeDialog, event);
          return;
        }

        const mod = event.ctrlKey || event.metaKey;

        if (mod && event.code === 'KeyS') {
          event.preventDefault();
          saveSource();
          return;
        }

        if (mod && event.key === 'Enter' && !event.defaultPrevented && !activeModal) {
          event.preventDefault();
          runFromUI(true);
        }
      });

      let dragDepth = 0;

      function hasFiles(event) {
        return !!event.dataTransfer && Array.from(event.dataTransfer.types || []).includes('Files');
      }

      document.addEventListener('dragenter', (event) => {
        if (!hasFiles(event)) return;
        dragDepth++;
        document.body.classList.add('file-drop');
      });

      document.addEventListener('dragover', (event) => {
        if (hasFiles(event)) event.preventDefault();
      });

      document.addEventListener('dragleave', (event) => {
        if (!hasFiles(event)) return;
        dragDepth = Math.max(0, dragDepth - 1);
        if (!dragDepth) document.body.classList.remove('file-drop');
      });

      document.addEventListener('drop', (event) => {
        if (!hasFiles(event)) return;
        event.preventDefault();
        dragDepth = 0;
        document.body.classList.remove('file-drop');
        openFileObject(event.dataTransfer.files[0]);
      });

      function replaceEditorRange(start, end, text) {
        editor.focus();
        editor.setSelectionRange(start, end);

        let done = false;
        try {
          done = text !== '' && document.execCommand('insertText', false, text);
        } catch {
          done = false;
        }

        if (!done) {
          editor.setRangeText(text, start, end, 'end');
          onEditorChanged();
        }
      }

      let editorUpdateScheduled = false;

      function scheduleEditorUpdate() {
        if (editorUpdateScheduled) return;
        editorUpdateScheduled = true;
        requestAnimationFrame(() => {
          editorUpdateScheduled = false;
          updateAll();
        });
      }

      function onEditorChanged() {
        clearErrorLine();
        scheduleEditorUpdate();
        clearTimeout(saveTimer);
        saveTimer = setTimeout(() => { saveTimer = null; safeStorage.set(editor.value); }, 300);
        scheduleAutoRun();
      }

      function flushSave() {
        if (!saveTimer) return;
        clearTimeout(saveTimer);
        saveTimer = null;
        safeStorage.set(editor.value);
      }

      window.addEventListener('pagehide', flushSave);
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') flushSave();
      });

      function autoIndentEnter() {
        const start = editor.selectionStart;
        const end = editor.selectionEnd;
        const value = editor.value;

        const before = value.slice(lineStartOf(value, start), start);
        const indent = before.match(/^[ \t]*/)[0];
        const trimmed = before.trim();

        let lineEnd = value.indexOf('\n', end);
        if (lineEnd === -1) lineEnd = value.length;
        const restIsBlank = value.slice(end, lineEnd).trim() === '';

        let extra = '';
        if (
          restIsBlank && trimmed && !trimmed.startsWith('//') &&
          (/:$/.test(trimmed) ||
            /^(если|иначе|повторить|каждые|каждую|каждый|через|окно|строка|столбец|карточка|выбор|функция|нажми|измени|наведи|уход|if|else|elif|repeat|every|after|window|row|column|card|select|function|func|click|change|hover|leave)(\s|$)/i.test(trimmed))
        ) {
          extra = '  ';
        }

        if (!indent && !extra) return false;
        replaceEditorRange(start, end, `\n${indent}${extra}`);
        return true;
      }

      function toggleComment() {
        const value = editor.value;
        const selStart = editor.selectionStart;
        let selEnd = editor.selectionEnd;
        const hadSelection = selEnd > selStart;

        const blockStart = lineStartOf(value, selStart);
        if (selEnd > selStart && value[selEnd - 1] === '\n') selEnd--;

        let blockEnd = value.indexOf('\n', selEnd);
        if (blockEnd === -1) blockEnd = value.length;

        const block = value.slice(blockStart, blockEnd);
        const lines = block.split('\n');
        const allCommented = lines.filter(l => l.trim()).every(l => l.trim().startsWith('//'));

        const result = lines.map(l => {
          if (!l.trim()) return l;
          return allCommented ? l.replace(/^(\s*)\/\/ ?/, '$1') : l.replace(/^(\s*)/, '$1// ');
        }).join('\n');

        replaceEditorRange(blockStart, blockEnd, result);

        if (!hadSelection) {
          const caret = Math.max(blockStart, selStart + (result.length - block.length));
          editor.setSelectionRange(caret, caret);
        } else {
          editor.setSelectionRange(blockStart, blockStart + result.length);
        }
        updateCursorStatus();
      }

      editor.addEventListener('input', onEditorChanged);

      ['keyup', 'click', 'select', 'focus', 'mouseup'].forEach(eventName => {
        editor.addEventListener(eventName, scheduleCursorUpdate);
      });

      editor.addEventListener('scroll', syncEditorLayers, { passive: true });

      editor.addEventListener('keydown', (event) => {
        const mod = event.ctrlKey || event.metaKey;

        if (mod && event.key === 'Enter') {
          event.preventDefault();
          runFromUI(true);
          return;
        }

        if (mod && event.code === 'Slash') {
          event.preventDefault();
          toggleComment();
          return;
        }

        scheduleCursorUpdate();

        if (event.key === 'Enter' && !mod && !event.shiftKey && !event.altKey && !event.isComposing) {
          if (autoIndentEnter()) event.preventDefault();
          return;
        }

        if (event.key === 'Tab') {
          event.preventDefault();

          const start = editor.selectionStart;
          const end = editor.selectionEnd;
          const value = editor.value;

          if (start === end && !event.shiftKey) {
            replaceEditorRange(start, end, '  ');
            return;
          }

          const lineStart = lineStartOf(value, start);
          const selected = value.slice(lineStart, end);
          let updated;

          if (event.shiftKey) {
            updated = selected.replace(/^ {1,2}/gm, '');
          } else {
            updated = selected.replace(/^(?=.)/gm, '  ');
          }

          replaceEditorRange(lineStart, end, updated);

          if (start === end) {
            editor.setSelectionRange(lineStart + updated.length, lineStart + updated.length);
          } else {
            editor.setSelectionRange(lineStart, lineStart + updated.length);
          }
          updateCursorStatus();
        }
      });

      splitter.addEventListener('pointerdown', (event) => {
        if (event.button > 0) return;
        splitterDragging = true;
        try {
          splitter.setPointerCapture(event.pointerId);
        } catch {
        }
        document.body.classList.add('dragging');
      });

      window.addEventListener('pointermove', (event) => {
        if (!splitterDragging) return;
        if (!prefs.consoleOpen) setConsoleOpen(true, false);
        const rect = main.getBoundingClientRect();
        setConsoleHeight(rect.bottom - event.clientY - 8, false);
      });

      function stopSplitterDrag() {
        if (!splitterDragging) return;
        splitterDragging = false;
        document.body.classList.remove('dragging');
        savePrefs();
      }

      window.addEventListener('pointerup', stopSplitterDrag);
      window.addEventListener('pointercancel', stopSplitterDrag);

      window.addEventListener('resize', () => {
        closeMenu();
        applyConsoleHeight();
      });

      window.addEventListener('scroll', (event) => {
        if (!anyMenuOpen()) return;
        const t = event.target;
        if (t instanceof Element && t.closest('.menu-list')) return;
        closeMenu();
      }, true);

      splitter.addEventListener('dblclick', () => setConsoleHeight(200, true));
      splitter.addEventListener('keydown', (event) => {
        if (event.key === 'ArrowUp') {
          event.preventDefault();
          setConsoleHeight(prefs.consoleH + 16, true);
        } else if (event.key === 'ArrowDown') {
          event.preventDefault();
          setConsoleHeight(prefs.consoleH - 16, true);
        } else if (event.key === 'Home') {
          event.preventDefault();
          setConsoleHeight(200, true);
        }
      });

      function init() {
        renderExamples();
        applyFontSize();
        applyAutorun();
        applyConsoleHeight();
        setConsoleOpen(prefs.consoleOpen, false);

        const saved = safeStorage.get();
        editor.value = saved !== null ? saved : DEFAULT_CODE;
        updateAll();
        setDevice(prefs.device);

        const ok = runCode(editor.value);
        setStatus(ok ? 'Готов к работе' : 'Ошибка в коде', ok ? 'ready' : 'error');

        showWelcomeOnce();
      }

      init();
    })();
