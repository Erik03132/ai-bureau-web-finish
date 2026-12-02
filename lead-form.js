(function () {
  'use strict';

  /**
   * Форма заявки AI Bureau -> Worker /api/lead -> Telegram владельцу.
   * Один endpoint на оба сайта: поле site в записи отделяет AI Bureau от
   * AI-Traffic PRO. Молчаливого «успеха» нет: либо «заявка отправлена»,
   * либо видимая ошибка и ссылка в Telegram с уже готовым текстом.
   */
  var API = 'https://ai-traffic-pro-api.erik03132.workers.dev/api/lead/';
  var SITE = 'ai-bureau.online';
  var YM_ID = 113314969;
  var form = document.getElementById('lead-form');
  if (!form) { return; }

  var btn = form.querySelector('[data-submit]');
  var okBox = form.querySelector('[data-status="success"]');
  var errBox = form.querySelector('[data-status="error"]');
  var errText = form.querySelector('[data-error-text]');
  var tgLink = form.querySelector('[data-telegram-fallback]');
  var btnLabel = btn ? btn.textContent : '';

  function goal(name, params) {
    if (typeof window.ym === 'function') {
      window.ym(YM_ID, 'reachGoal', name, params);
    }
  }

  /* UTM запоминаем на сессию: человек пришёл из Telegram на статью, потом
     ходит по сайту — источник должен остаться первым. */
  function utm() {
    var keys = { source: 'utm_source', campaign: 'utm_campaign', content: 'utm_content' };
    var saved = {};
    try { saved = JSON.parse(window.sessionStorage.getItem('aib_utm') || '{}'); } catch (e) { saved = {}; }
    var out = {
      source: saved.source || '',
      campaign: saved.campaign || '',
      content: saved.content || ''
    };
    var params = new URLSearchParams(window.location.search);
    var changed = false;
    Object.keys(keys).forEach(function (field) {
      var value = params.get(keys[field]);
      if (value) { out[field] = value.slice(0, 200); changed = true; }
    });
    if (changed) {
      try { window.sessionStorage.setItem('aib_utm', JSON.stringify(out)); } catch (e) { /* приватный режим */ }
    }
    return out;
  }

  function field(name) { return form.querySelector('[name="' + name + '"]'); }

  function clearErrors() {
    form.querySelectorAll('[data-invalid]').forEach(function (el) {
      el.removeAttribute('data-invalid');
      var hint = el.querySelector('.lead-err');
      if (hint) { hint.textContent = ''; hint.hidden = true; }
    });
  }

  function setError(name, message) {
    var input = field(name);
    if (!input) { return; }
    var wrap = input.closest('.lead-field');
    if (!wrap) { return; }
    wrap.setAttribute('data-invalid', 'true');
    var hint = wrap.querySelector('.lead-err');
    if (hint) { hint.textContent = message; hint.hidden = false; }
  }

  function telegramLink(data) {
    var u = utm();
    var lines = [
      'Заявка с сайта ai-bureau.online',
      '',
      'Имя: ' + (data.name || ''),
      'Контакт: ' + (data.contact || ''),
      'Услуга: ' + (data.service || ''),
      data.business ? 'Компания / сайт: ' + data.business : '',
      data.comment ? 'О проекте: ' + data.comment : '',
      u.source ? 'Источник: ' + [u.source, u.campaign, u.content].filter(Boolean).join(' / ') : ''
    ].filter(Boolean);
    return 'https://t.me/erik03132?text=' + encodeURIComponent(lines.join('\n'));
  }

  function showError(message, data) {
    if (tgLink) { tgLink.href = telegramLink(data || {}); }
    if (errText) { errText.textContent = message; }
    if (errBox) {
      errBox.hidden = false;
      errBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    clearErrors();
    if (okBox) { okBox.hidden = true; }
    if (errBox) { errBox.hidden = true; }

    var data = {};
    new FormData(form).forEach(function (value, key) { data[key] = value; });

    // Honeypot: бот заполняет скрытое поле. Отвечаем «успехом» и молчим.
    if (data.website) {
      form.reset();
      if (okBox) { okBox.hidden = false; }
      return;
    }

    var consent = field('consent');
    var bad = false;
    if ((data.name || '').trim().length < 2) { setError('name', 'Укажите имя'); bad = true; }
    if ((data.contact || '').trim().length < 5) { setError('contact', 'Нужен Telegram, телефон или email'); bad = true; }
    if (!consent || !consent.checked) {
      showError('Отметьте согласие на обработку персональных данных.', data);
      bad = true;
    }
    if (bad) { return; }

    var u = utm();
    var payload = {
      name: data.name,
      contact: data.contact,
      service: data.service,
      business: data.business,
      comment: data.comment,
      consent: true,
      website: '',
      source: window.location.pathname,
      site: SITE,
      utmSource: u.source,
      utmCampaign: u.campaign,
      utmContent: u.content
    };

    if (btn) { btn.disabled = true; btn.textContent = 'Отправляем…'; }

    var controller = typeof AbortController === 'function' ? new AbortController() : null;
    var timer = controller ? setTimeout(function () { controller.abort(); }, 15000) : null;

    fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller ? controller.signal : undefined
    })
      .then(function (response) {
        return response.json().catch(function () { return {}; }).then(function (body) {
          if (!response.ok || !body.ok) { throw new Error('HTTP ' + response.status); }
          return body;
        });
      })
      .then(function () {
        form.reset();
        if (okBox) {
          okBox.hidden = false;
          okBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
        goal('lead_submit', { service: data.service || 'не указана', page: window.location.pathname });
      })
      .catch(function (error) {
        if (window.console) { console.error('Lead submit failed:', error); }
        showError('Не получилось отправить. Напишите в Telegram — кнопка ниже, текст заявки уже готов.', data);
      })
      .then(function () {
        if (timer) { clearTimeout(timer); }
        if (btn) { btn.disabled = false; btn.textContent = btnLabel; }
      });
  });
})();
