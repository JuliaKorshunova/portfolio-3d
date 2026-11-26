export const ROUTES = {
  // Для авторизованных главная — /home
  // Для неавторизованных главная — /  (PublicLanding)
  HOME:    '/home',
  LOGIN:   '/login',
  PROFILE: '/profile',

  FORGOT_PASSWORD: '/forgot-password',
  RESET_PASSWORD:  '/reset-password',

  PORTFOLIO:      '/portfolio',
  PORTFOLIO_NEW:  '/portfolio/new',
  PORTFOLIO_EDIT: (id = ':id') => `/portfolio/${id}/edit`,
  PORTFOLIO_VIEW: (id = ':id') => `/portfolio/${id}`,

  CATALOG:           '/catalog',
  STUDENT_PORTFOLIO: (id = ':studentId') => `/catalog/student/${id}`,

  USERS:      '/users',
  USERS_NEW:  '/users/new',
  USERS_EDIT: (id = ':id') => `/users/${id}/edit`,

  GROUPS: '/groups',
};
