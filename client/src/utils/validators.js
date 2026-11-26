/**
 * Общие функции валидации
 * Используются в CreateUser, EditUser, ProfilePage
 */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\+7 \(\d{3}\) \d{3}-\d{2}-\d{2}$/;

export function validateEmail(email) {
  if (!email.trim()) return 'Поле обязательно для заполнения';
  if (!email.includes('@')) return 'Адрес должен содержать символ @';
  if (!email.includes('.') || email.split('.').pop().length < 2)
    return 'Адрес должен содержать домен (например, @mail.ru, @gmail.com)';
  if (!EMAIL_RE.test(email)) return 'Введите корректный адрес электронной почты';
  return null;
}

export function validatePhone(phone) {
  if (!phone.trim()) return 'Поле обязательно для заполнения';
  if (!PHONE_RE.test(phone)) return 'Введите телефон в формате +7 (___) ___-__-__';
  return null;
}

export function validatePassword(pwd) {
  if (!pwd) return 'Поле обязательно для заполнения';
  if (pwd.length < 8) return 'Пароль должен содержать не менее 8 символов';
  if (!/[A-Z]/.test(pwd)) return 'Пароль должен содержать хотя бы одну заглавную букву латинского алфавита';
  if (!/[a-z]/.test(pwd)) return 'Пароль должен содержать хотя бы одну строчную букву латинского алфавита';
  if (!/\d/.test(pwd))    return 'Пароль должен содержать не менее одной цифры';
  return null;
}
