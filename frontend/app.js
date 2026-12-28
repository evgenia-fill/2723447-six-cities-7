const API = (window.localStorage.getItem('six-cities-api') || 'http://localhost:4000').replace(/\/$/, '');
const CITIES = ['Paris', 'Cologne', 'Brussels', 'Amsterdam', 'Hamburg', 'Dusseldorf'];
const HOUSING = ['apartment', 'house', 'room', 'hotel'];
const AMENITIES = ['Breakfast', 'Air conditioning', 'Laptop friendly workspace', 'Baby seat', 'Washer', 'Towels', 'Fridge'];
const COORDINATES = {Paris: [48.85661, 2.351499], Cologne: [50.938361, 6.959974], Brussels: [50.846557, 4.351697], Amsterdam: [52.370216, 4.895168], Hamburg: [53.550341, 10.000654], Dusseldorf: [51.225402, 6.776314]};
const app = document.querySelector('#app');
let token = sessionStorage.getItem('six-cities-token') || '';
let user = null;
let city = localStorage.getItem('six-cities-city') || 'Amsterdam';

const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[char]));
const attr = escapeHtml;
const money = (value) => Number(value || 0).toLocaleString('en-US');
const formatDate = (value) => value ? new Date(value).toLocaleDateString('en-GB') : '';
const path = () => decodeURIComponent(location.pathname);
const image = (url, fallback = '/assets/img/apartment-01.jpg') => {
  if (!url) return fallback;
  if (url.startsWith('/')) return `${API}${url}`;
  return url;
};
const errorMessage = (error) => String(error instanceof Error ? error.message : error);

async function request(endpoint, options = {}) {
  const headers = {...options.headers};
  if (options.body && !(options.body instanceof FormData)) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  let response;
  try {
    response = await fetch(API + endpoint, {...options, headers});
  } catch {
    throw new Error('Сервер API недоступен. Проверь запуск бэкенда на порту 4000.');
  }
  let payload = null;
  if (response.status !== 204) {
    const contentType = response.headers.get('content-type') || '';
    payload = contentType.includes('json') ? await response.json() : await response.text();
  }
  if (!response.ok) {
    if (response.status === 401) {
      token = '';
      user = null;
      sessionStorage.removeItem('six-cities-token');
    }
    const detail = payload && typeof payload === 'object' ? payload.message || payload.error || JSON.stringify(payload) : payload;
    throw new Error(`${response.status}: ${detail || response.statusText}`);
  }
  return payload;
}

function navigate(next) {
  history.pushState({}, '', next);
  void render();
}

function header() {
  return `<header class="app-header"><a href="/" data-link><img class="logo" src="/assets/img/logo.svg" alt="Six Cities"></a><nav><a href="/" data-link>Offers</a>${user ? `<a href="/new" data-link>Add an offer</a><a href="/favorites" data-link>Favorites</a><span>${escapeHtml(user.email)}</span><button class="header-action" id="logout">Sign out</button>` : '<a href="/login" data-link>Sign in</a><a href="/register" data-link>Register</a>'}</nav></header>`;
}

function shell(body) {
  app.innerHTML = `<div class="page page--gray">${header()}<main class="app-content">${body}</main><footer class="app-footer">Six Cities · REST API integration</footer></div>`;
  document.querySelectorAll('a[data-link]').forEach((link) => link.addEventListener('click', (event) => {event.preventDefault(); navigate(link.getAttribute('href'));}));
  document.querySelector('#logout')?.addEventListener('click', async () => {
    try {await request('/auth/logout', {method: 'POST'});} catch (error) {console.warn(errorMessage(error));}
    token = '';
    user = null;
    sessionStorage.removeItem('six-cities-token');
    navigate('/');
  });
}

function showError(message) {
  const box = document.querySelector('#message');
  if (box) {
    box.innerHTML = `<div class="app-error">${escapeHtml(message)}</div>`;
    box.scrollIntoView({block: 'nearest'});
  } else {
    shell(`<div class="app-error">${escapeHtml(message)}</div><p><a href="/" data-link>Back to offers</a></p>`);
  }
}

function offerCard(offer) {
  return `<article class="offer-tile"><a href="/offer/${encodeURIComponent(offer.id)}" data-link><img src="${attr(image(offer.previewImage))}" alt="${attr(offer.title)}"></a><div class="offer-info">${offer.isPremium ? '<span class="offer-tag">Premium</span>' : ''}<h3><a href="/offer/${encodeURIComponent(offer.id)}" data-link>${escapeHtml(offer.title)}</a></h3><p class="offer-price">€${money(offer.price)} / night</p><p>${escapeHtml(offer.type)} · ★ ${escapeHtml(offer.rating)}</p><p class="muted">${escapeHtml(offer.city)} · ${Number(offer.commentsCount || 0)} reviews</p></div></article>`;
}

async function listOffers(favorites = false) {
  shell(`<h1>${favorites ? 'Saved places' : 'Places to stay'}</h1>${favorites ? '' : `<div class="tabs-cities">${CITIES.map((name) => `<button class="tab-city ${name === city ? 'active' : ''}" data-city="${name}">${name}</button>`).join('')}</div>`}<div class="status" id="message"></div><div class="loader" id="listing">Loading offers…</div>`);
  if (favorites && !user) return navigate('/login');
  document.querySelectorAll('[data-city]').forEach((button) => button.addEventListener('click', () => {
    city = button.dataset.city;
    localStorage.setItem('six-cities-city', city);
    void listOffers();
  }));
  try {
    const items = await request(favorites ? '/favorites' : '/offers');
    const shown = favorites ? items : items.filter((offer) => offer.city === city);
    document.querySelector('#listing').outerHTML = shown.length ? `<div class="offers-grid">${shown.map(offerCard).join('')}</div>` : `<p>No offers in ${escapeHtml(city)} yet.</p>`;
    document.querySelectorAll('.offers-grid a[data-link]').forEach((link) => link.addEventListener('click', (event) => {event.preventDefault(); navigate(link.getAttribute('href'));}));
  } catch (error) {
    document.querySelector('#listing').textContent = '';
    showError(errorMessage(error));
  }
}

function authPage(isRegistration) {
  if (user) return navigate('/');
  shell(`<form class="app-form" id="auth-form"><h1>${isRegistration ? 'Create an account' : 'Sign in'}</h1><div id="message"></div>${isRegistration ? '<label>Name<input name="name" minlength="1" maxlength="15" required></label>' : ''}<label>Email<input type="email" name="email" autocomplete="email" required></label><label>Password<input type="password" name="password" minlength="6" maxlength="12" autocomplete="${isRegistration ? 'new-password' : 'current-password'}" required></label>${isRegistration ? '<label class="checkbox-row"><input type="checkbox" name="isPro"> Pro account</label>' : ''}<button class="btn-primary" type="submit">${isRegistration ? 'Register' : 'Sign in'}</button><p>${isRegistration ? 'Already have an account? <a href="/login" data-link>Sign in</a>' : 'New here? <a href="/register" data-link>Create an account</a>'}</p></form>`);
  document.querySelector('#auth-form a[data-link]')?.addEventListener('click', (event) => {event.preventDefault(); navigate(event.target.getAttribute('href'));});
  document.querySelector('#auth-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    const submit = form.querySelector('button[type=submit]');
    submit.disabled = true;
    try {
      if (isRegistration) await request('/users', {method: 'POST', body: JSON.stringify({name: data.name, email: data.email, password: data.password, isPro: data.isPro === 'on'})});
      const result = await request('/auth/login', {method: 'POST', body: JSON.stringify({email: data.email, password: data.password})});
      if (!result?.token) throw new Error('Сервер не вернул токен');
      token = result.token;
      sessionStorage.setItem('six-cities-token', token);
      user = await request('/auth/check');
      navigate('/');
    } catch (error) {showError(errorMessage(error));} finally {submit.disabled = false;}
  });
}

async function offerDetails(id) {
  shell('<div class="loader">Loading offer…</div>');
  try {
    const [offer, comments] = await Promise.all([request(`/offers/${encodeURIComponent(id)}`), request(`/offers/${encodeURIComponent(id)}/comments`)]);
    const gallery = (offer.images?.length ? offer.images : [offer.previewImage]).map((url) => `<img src="${attr(image(url))}" alt="${attr(offer.title)}">`).join('');
    shell(`<section class="app-detail"><div class="detail-gallery">${gallery}</div><div class="detail-box"><h1>${escapeHtml(offer.title)}</h1>${offer.isPremium ? '<span class="offer-tag">Premium</span>' : ''}<p>${escapeHtml(offer.city)} · ${escapeHtml(offer.type)} · ★ ${escapeHtml(offer.rating)}</p><h2>€${money(offer.price)} / night</h2><p>${Number(offer.bedrooms || 0)} bedrooms · ${Number(offer.maxAdults || 0)} guests</p><p>${escapeHtml(offer.description)}</p><h3>Inside</h3><p>${(offer.conveniences || []).map(escapeHtml).join(' · ')}</p><p>Host: ${escapeHtml(offer.host?.name || 'Unknown')}</p><div id="message"></div>${user ? `<button class="btn-primary" id="bookmark">${offer.isFavorite ? 'Remove from favorites' : 'Add to favorites'}</button>` : '<p><a href="/login" data-link>Sign in</a> to save this place or leave a review.</p>'}<h2>Reviews (${comments.length})</h2><div id="review-list">${comments.length ? comments.map((comment) => `<div class="comment"><strong>${escapeHtml(comment.author?.name || 'Guest')}</strong> · ★ ${escapeHtml(comment.rating)} <span class="muted">${formatDate(comment.postDate)}</span><p>${escapeHtml(comment.text)}</p></div>`).join('') : '<p>No reviews yet.</p>'}</div>${user ? '<form class="app-form" id="review-form"><h3>Leave a review</h3><label>Rating<select name="rating" required><option value="5">5</option><option value="4">4</option><option value="3">3</option><option value="2">2</option><option value="1">1</option></select></label><label>Review<textarea name="text" minlength="5" maxlength="1024" required></textarea></label><button class="btn-primary">Submit review</button></form>' : ''}</div></section>`);
    document.querySelector('#bookmark')?.addEventListener('click', async (event) => {
      const button = event.currentTarget;
      button.disabled = true;
      try {
        await request(`/favorites/${encodeURIComponent(id)}`, {method: offer.isFavorite ? 'DELETE' : 'PUT'});
        void offerDetails(id);
      } catch (error) {showError(errorMessage(error));button.disabled = false;}
    });
    document.querySelector('#review-form')?.addEventListener('submit', async (event) => {
      event.preventDefault();
      const form = event.currentTarget;
      const data = Object.fromEntries(new FormData(form));
      const button = form.querySelector('button');
      button.disabled = true;
      try {
        await request(`/offers/${encodeURIComponent(id)}/comments`, {method: 'POST', body: JSON.stringify({text: data.text, rating: Number(data.rating)})});
        void offerDetails(id);
      } catch (error) {showError(errorMessage(error));button.disabled = false;}
    });
    document.querySelectorAll('.app-detail a[data-link]').forEach((link) => link.addEventListener('click', (event) => {event.preventDefault();navigate(link.getAttribute('href'));}));
  } catch (error) {showError(errorMessage(error));}
}

function newOfferPage() {
  if (!user) return navigate('/login');
  shell(`<form class="app-form" id="new-offer"><h1>Add an offer</h1><div id="message"></div><label>Title (10–100 characters)<input name="title" minlength="10" maxlength="100" required></label><label>Description (20–1024 characters)<textarea name="description" minlength="20" maxlength="1024" required></textarea></label><div class="form-row"><label>City<select name="city">${CITIES.map((name) => `<option ${name === city ? 'selected' : ''}>${name}</option>`).join('')}</select></label><label>Housing type<select name="type">${HOUSING.map((name) => `<option>${name}</option>`).join('')}</select></label></div><label>Preview image URL<input name="previewImage" type="url" required></label><label>Six photo URLs (one URL per line)<textarea name="images" rows="6" required></textarea></label><div class="form-row"><label>Bedrooms (1–8)<input type="number" name="bedrooms" min="1" max="8" value="1" required></label><label>Guests (1–10)<input type="number" name="maxAdults" min="1" max="10" value="2" required></label><label>Price per night (€100–€100000)<input type="number" name="price" min="100" max="100000" value="1000" required></label><label>Latitude<input type="number" name="latitude" step="any" required></label><label>Longitude<input type="number" name="longitude" step="any" required></label></div><label class="checkbox-row"><input type="checkbox" name="isPremium"> Premium listing</label><fieldset><legend>Amenities (select at least one)</legend>${AMENITIES.map((item, index) => `<label><input type="checkbox" name="amenities" value="${attr(item)}" ${index === 0 ? 'checked' : ''}>${escapeHtml(item)}</label>`).join('')}</fieldset><button class="btn-primary">Publish offer</button></form>`);
  const form = document.querySelector('#new-offer');
  const fillCoords = () => {
    const [latitude, longitude] = COORDINATES[form.elements.city.value];
    form.elements.latitude.value = latitude;
    form.elements.longitude.value = longitude;
  };
  fillCoords();
  form.elements.city.addEventListener('change', fillCoords);
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const photos = String(data.get('images') || '').split(/\r?\n/).map((value) => value.trim()).filter(Boolean);
    if (photos.length !== 6) return showError('Нужно указать ровно 6 ссылок на фотографии.');
    const amenities = data.getAll('amenities');
    if (!amenities.length) return showError('Выбери хотя бы одно удобство.');
    const button = form.querySelector('button[type=submit]');
    button.disabled = true;
    try {
      const offer = await request('/offers', {method: 'POST', body: JSON.stringify({title: data.get('title'), description: data.get('description'), postDate: new Date().toISOString(), city: data.get('city'), previewImage: data.get('previewImage'), images: photos, isPremium: data.has('isPremium'), type: data.get('type'), bedrooms: Number(data.get('bedrooms')), maxAdults: Number(data.get('maxAdults')), price: Number(data.get('price')), conveniences: amenities, location: {latitude: Number(data.get('latitude')), longitude: Number(data.get('longitude'))}})});
      navigate(`/offer/${encodeURIComponent(offer.id)}`);
    } catch (error) {showError(errorMessage(error));button.disabled = false;}
  });
}

async function render() {
  const url = path();
  if (url === '/' || url === '') return listOffers();
  if (url === '/login') return authPage(false);
  if (url === '/register') return authPage(true);
  if (url === '/new') return newOfferPage();
  if (url === '/favorites') return listOffers(true);
  if (/^\/offer\/[a-f0-9]{24}$/i.test(url)) return offerDetails(url.split('/')[2]);
  shell('<h1>Page not found</h1><a href="/" data-link>Go home</a>');
}

window.addEventListener('popstate', () => void render());
(async () => {
  if (token) {
    try {user = await request('/auth/check');} catch {token = '';sessionStorage.removeItem('six-cities-token');}
  }
  await render();
})();
