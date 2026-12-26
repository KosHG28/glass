const english = {
 'Подбор защитного стекла': 'Screen protector finder',
 'Включить анимацию': 'Enable animation',
 'Выключить анимацию': 'Disable animation',
 'Тёмная тема': 'Dark theme',
 'Язык интерфейса': 'Interface language',
 'Поиск по модели или номеру устройства': 'Search by model name or device number',
 'Поиск по модели или номеру': 'Search by model or number',
 'Очистить поиск': 'Clear search',
 'Версии устройства': 'Device variants',
 'Быстрый поиск': 'Quick search',
 'Загружаем справочник…': 'Loading the catalog…',
 'Для поиска разрешите JavaScript в браузере.': 'Enable JavaScript to use search.',
 'Не удалось загрузить базу. Обновите страницу, чтобы повторить.': 'Could not load the catalog. Refresh to try again.',
 'Совместимые защитные стёкла': 'Compatible screen protectors',
 'От какой модели взять': 'Compatible models',
 'Источники': 'Sources',
 'Нашли ошибку?': 'Found an issue?',
 'Добавить совместимость': 'Add a match',
 'Закрыть окно': 'Close dialog',
 'Какое стекло не подошло?': 'Which protector did not fit?',
 'Не подходит': 'Does not fit',
 'Подходит': 'Fits',
 'Подходит с оговоркой': 'Fits with a caveat',
 'Модель не найдена': 'Model not found',
 'Проверьте написание или введите более короткое название.': 'Check the spelling or try a shorter model name.',
 'Поделитесь результатом примерки с коллегами.': 'Share a fit you tested with your team.',
 'На какое устройство примерили': 'Device you tried it on',
 'Например, Oukitel WP35': 'For example, Oukitel WP35',
 'От какой модели стекло или код F': 'Protector model or F code',
 'Например, Samsung Galaxy M14 5G или F24': 'For example, Samsung Galaxy M14 5G or F24',
 'Результат примерки': 'Fit result',
 'Выберите результат': 'Select a result',
 'Комментарий': 'Comment',
 '(по желанию)': '(optional)',
 'Например, чёрная рамка перекрывает край экрана': 'For example, the black border covers the edge of the screen',
 'Заявка будет публичной.': 'Your submission will be public.',
 'Отправить': 'Send',
 'Недавние поиски': 'Recent searches',
 'Последние добавления': 'Recently added',
 'База обновлена {value}': 'Catalog updated {value}',
 'Новогодний снег': 'Holiday snowfall',
 'Весеннее яйцо': 'Spring egg',
 'Летние светлячки': 'Summer fireflies',
 'Осенние листья': 'Autumn leaves',
 'Пингвин везёт стёкла': 'The penguin is delivering screen protectors',
 'Собрано вручную': 'Built by hand',
 'С Новым годом!': 'Happy New Year!',
 'Демо · Samsung A22': 'Demo · Samsung A22',
 'Скопировано: {value}': 'Copied: {value}',
 'Не удалось скопировать: {value}': 'Could not copy: {value}',
 'Сообщено пользователем': 'User reported',
 'Через {value}': 'Via {value}',
 '4G/5G не указано': '4G/5G unspecified',
 'У поставщика под вопросом': 'Unconfirmed by supplier',
 'Защитное стекло': 'Screen protector',
 'Плёнка': 'Protective film',
 'Съёмный фильтр': 'Removable filter',
 'Ещё {value}': '{value} more',
 'Автоматическая отправка пока не подключена.': 'Online submission is unavailable.',
 'Для отправки подключитесь к интернету.': 'Connect to the internet to send feedback.',
 'Открыть сайт для отправки': 'Open the website to send feedback',
 'Заявка уже отправлена.': 'Submission already sent.',
 'Отправляем…': 'Sending…',
 'Слишком много сообщений. Попробуйте через минуту.': 'Too many submissions. Try again in a minute.',
 'Не удалось подтвердить отправку. Повторите через две минуты.': 'Submission is awaiting confirmation. Try again in two minutes.',
 'Не удалось отправить. Попробуйте ещё раз.': 'Could not send. Try again.',
 'Заявка отправлена.': 'Submission sent.',
 'Не удалось подтвердить отправку. Попробуйте ещё раз.': 'Could not confirm submission. Try again.',
 'Укажите две разные модели или модель и код стекла, затем выберите результат.': 'Enter two different models or a model and a protector code, then select a fit result.',
 'Возможно, вы имели в виду:': 'Did you mean:',
 'Совместимо со стеклом от {value}': 'Fits a protector for {value}',
 'Скопировать {value}': 'Copy {value}',
 'Подтверждено в нескольких источниках': 'Confirmed by multiple sources',
 'Выберите модель или код стекла': 'Select a model or protector code',
 'Подтверждённых замен от других моделей пока нет.': 'No confirmed matches from other models yet.',
 'Первые 18 из {value}': 'First 18 of {value}',
 'Уточните модель.': 'Select a device variant.'
};

const root = document.documentElement;
const liveBindings = new WeakMap();
const languageButtons = [...document.querySelectorAll('[data-language]')];
const themeSwitch = document.getElementById('theme-switch');
const themeColor = document.querySelector('meta[name="theme-color"]');

export function tr(message, value) {
 const text = root.lang === 'en' ? (english[message] ?? message) : message;
 return value === undefined ? text : text.replace('{value}', () => String(value));
}

function writeBinding(node, binding) {
 const value = binding.render();
 if (binding.attributes.length) {
  for (const attribute of binding.attributes) node.setAttribute(attribute, value);
 } else {
  node.textContent = value;
 }
}

export function localize(node, message, value, ...attributes) {
 const binding = {render: typeof message === 'function' ? message : () => tr(message, value), attributes};
 liveBindings.set(node, binding);
 node.dataset.liveLocale = '';
 writeBinding(node, binding);
}

export function countLabel(value, ru, en) {
 if (root.lang === 'en') return value.toLocaleString('en-US') + ' ' + en[value === 1 ? 0 : 1];
 const last = value % 10, tens = value % 100;
 return value.toLocaleString('ru-RU') + ' ' + ru[last === 1 && tens !== 11 ? 0 : last >= 2 && last <= 4 && (tens < 12 || tens > 14) ? 1 : 2];
}

function remember(key, value) {
 try { localStorage.setItem('glass-catalog:' + key, value); } catch {}
}

function applyLanguage() {
 const attributes = [['i18nPlaceholder', 'placeholder'], ['i18nLabel', 'aria-label'], ['i18nTitle', 'title']];
 for (const node of document.querySelectorAll('[data-i18n], [data-i18n-placeholder], [data-i18n-label], [data-i18n-title]')) {
  if ('i18n' in node.dataset) node.textContent = tr(node.dataset.i18n);
  for (const [key, attribute] of attributes) {
   if (key in node.dataset) node.setAttribute(attribute, tr(node.dataset[key]));
  }
 }
 for (const node of document.querySelectorAll('[data-live-locale]')) {
  writeBinding(node, liveBindings.get(node));
 }
 for (const button of languageButtons) {
  button.setAttribute('aria-pressed', String(button.dataset.language === root.lang));
 }
}

function applyTheme() {
 const dark = root.dataset.theme === 'dark';
 themeSwitch.setAttribute('aria-checked', String(dark));
 themeColor.content = dark ? '#151519' : '#f7f7f5';
}

themeSwitch.addEventListener('click', () => {
 root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
 remember('theme', root.dataset.theme);
 applyTheme();
});
for (const button of languageButtons) {
 button.addEventListener('click', () => {
  root.lang = button.dataset.language;
  remember('language', root.lang);
  applyLanguage();
 });
}
applyTheme();
applyLanguage();
