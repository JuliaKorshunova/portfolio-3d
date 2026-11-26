const BASE = '/api';

function getToken() {
  return localStorage.getItem('token');
}

function handle401() {
  localStorage.removeItem('token');
  window.location.href = '/login';
}

async function request(method, url, data = null) {
  const headers = {
    'Content-Type': 'application/json',
  };

  const token = getToken();

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const options = { method, headers };

  if (data) {
    options.body = JSON.stringify(data);
  }

  const res = await fetch(`${BASE}${url}`, options);

  let responseData = null;

  try {
    responseData = await res.json();
  } catch {
    responseData = null;
  }

  if (res.status === 401) {
    const message =
      responseData?.message ||
      responseData?.error ||
      'Ошибка авторизации';

    if (token && url !== '/auth/login') {
      handle401();
    }

    const error = new Error(message);
    error.code = responseData?.code;
    error.status = res.status;

    throw error;
  }

  if (!res.ok) {
    const message =
      responseData?.message ||
      responseData?.error ||
      `Ошибка ${res.status}`;

    const error = new Error(message);
    error.code = responseData?.code;
    error.status = res.status;

    throw error;
  }

  return responseData;
}

async function postForm(url, formData) {
  const headers = {};
  const token   = getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${BASE}${url}`, {
    method:  'POST',
    headers,
    body:    formData,
  });

  if (res.status === 401) {
    handle401();
    throw new Error('Сессия истекла. Войдите снова.');
  }

  if (!res.ok) {
    let message = `Ошибка ${res.status}`;
    try {
      const json = await res.json();
      message    = json.error || json.message || message;
    } catch {}
    throw new Error(message);
  }

  try {
    return await res.json();
  } catch {
    return null;
  }
}

async function putForm(url, formData) {
  const headers = {};
  const token   = getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${BASE}${url}`, {
    method:  'PUT',
    headers,
    body:    formData,
  });

  if (res.status === 401) {
    handle401();
    throw new Error('Сессия истекла. Войдите снова.');
  }

  if (!res.ok) {
    let message = `Ошибка ${res.status}`;
    try {
      const json = await res.json();
      message    = json.error || json.message || message;
    } catch {}
    throw new Error(message);
  }

  try {
    return await res.json();
  } catch {
    return null;
  }
}

export const api = {
  get:      (url)        => request('GET',    url),
  post:     (url, data)  => request('POST',   url, data),
  put:      (url, data)  => request('PUT',    url, data),
  patch:    (url, data)  => request('PATCH',  url, data),
  delete:   (url)        => request('DELETE', url),
  postForm: (url, fd)    => postForm(url, fd),
  putForm:  (url, fd)    => putForm(url, fd),
};
