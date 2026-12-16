// Email без спаму: у HTML немає готової адреси, лише data-user і data-domain.
// Тут ми збираємо адресу і робимо з неї звичайне посилання mailto:.
document.querySelectorAll('.js-email').forEach((link) => {
  const email = `${link.dataset.user}@${link.dataset.domain}`;
  link.href = `mailto:${email}`;
  if (!link.hasAttribute('data-keep-text')) link.textContent = email;
  link.classList.add('is-ready');
});

// Форма зворотного зв'язку: відправка у Formspree без переходу на іншу сторінку.
// Перевірку полів робить сам браузер (атрибути required, type="email", minlength),
// а тут ми лише перекладаємо підказки українською і надсилаємо дані у фоні.

const form = document.getElementById('contact-form');

if (form) {
  const status = form.querySelector('.form-status');
  const submit = form.querySelector('.form-submit');
  const honeypot = form.querySelector('[name="_gotcha"]');

  // Підказки браузера українською, незалежно від мови браузера
  const messages = {
    name: {
      valueMissing: 'Вкажіть, будь ласка, ваше ім\'я.',
      tooShort: 'Ім\'я має містити щонайменше 2 символи.',
    },
    email: {
      valueMissing: 'Вкажіть email, щоб отримати відповідь.',
      typeMismatch: 'Перевірте email: схоже, в адресі помилка.',
    },
    message: {
      valueMissing: 'Напишіть кілька слів про ваш проєкт.',
      tooShort: 'Повідомлення має містити щонайменше 10 символів.',
    },
  };

  // Перевіряє одне поле. Окрім вбудованої перевірки браузера, рахує довжину
  // без пробілів по краях: так поле з самих пробілів не пройде як заповнене.
  const checkField = (field) => {
    const texts = messages[field.name];
    if (!texts) return;

    field.setCustomValidity('');
    const length = field.value.trim().length;

    if (field.required && length === 0) {
      field.setCustomValidity(texts.valueMissing);
    } else if (field.minLength > 0 && length < field.minLength) {
      field.setCustomValidity(texts.tooShort);
    } else {
      const problem = Object.keys(texts).find((key) => field.validity[key]);
      if (problem) field.setCustomValidity(texts[problem]);
    }
  };

  const fields = form.querySelectorAll('.field input, .field textarea');

  fields.forEach((field) => {
    field.addEventListener('input', () => checkField(field));
    field.addEventListener('invalid', () => checkField(field));
  });

  const showStatus = (text, type) => {
    status.textContent = text;
    status.dataset.type = type;
  };

  const showSuccess = () => {
    form.classList.add('is-sent');
    showStatus('Дякую, я відповім найближчим часом', 'success');
    status.setAttribute('tabindex', '-1');
    status.focus();
  };

  // Подія submit настає лише тоді, коли всі поля пройшли перевірку браузера
  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    // Ще раз перевіряємо всі поля (наприклад, якщо їх заповнило автозаповнення)
    fields.forEach(checkField);
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    // Бот заповнив приховане поле: робимо вигляд, що все добре, і нічого не надсилаємо
    if (honeypot && honeypot.value) {
      showSuccess();
      return;
    }

    submit.disabled = true;
    submit.textContent = 'Надсилаю…';
    showStatus('', '');

    try {
      const response = await fetch(form.action, {
        method: 'POST',
        body: new FormData(form),
        headers: { Accept: 'application/json' },
      });

      if (!response.ok) throw new Error(`Formspree: ${response.status}`);

      form.reset();
      showSuccess();
    } catch (error) {
      showStatus('Не вдалося надіслати повідомлення. Спробуйте ще раз або напишіть мені в Telegram.', 'error');
    } finally {
      submit.disabled = false;
      submit.textContent = 'Надіслати';
    }
  });
}
