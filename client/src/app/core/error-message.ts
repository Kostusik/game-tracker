import { HttpErrorResponse } from '@angular/common/http';

/** Server error codes (see server/src) in the words the user sees. */
const MESSAGES: Record<string, string> = {
  INVALID_CREDENTIALS: 'Неправильна пошта або пароль.',
  EMAIL_TAKEN: 'Акаунт із цією поштою вже є. Спробуйте увійти.',
  UNAUTHORIZED: 'Сесія завершилася. Увійдіть ще раз.',
  VALIDATION: 'Перевірте введені дані.',
  RATE_LIMITED: 'Забагато спроб. Зачекайте трохи й повторіть.',
  STEAM_UNAVAILABLE: 'Steam зараз не відповідає. Спробуйте за хвилину.',
  STEAM_APP_NOT_FOUND: 'Цієї гри немає в магазині Steam.',
  NOT_A_GAME: 'Це не гра, а саундтрек, програма або відео. До списку можна додати лише ігри.',
  ALREADY_ADDED: 'Ця гра вже є у вашому списку.',
  GAME_NOT_FOUND: 'Цієї гри вже немає у списку. Оновіть сторінку.',
};

export function errorMessage(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    const message = MESSAGES[error.error?.error?.code];
    if (message) return message;
    if (error.status === 0 || error.status >= 502)
      return 'Сервер недоступний. Перевірте з’єднання й повторіть.';
  }
  return 'Щось пішло не так. Спробуйте ще раз.';
}
