/* Mejoras progresivas. El sitio funciona completo sin este archivo. */
(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;
  var meta = doc.querySelector('meta[name="csrf-token"]');
  var token = meta ? meta.getAttribute('content') : '';
  var canFetch = typeof window.fetch === 'function';

  function post(url, data) {
    return window.fetch(url, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-CSRF-Token': token },
      body: JSON.stringify(data),
    }).then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json();
    });
  }

  function closest(el, selector) {
    return el && el.closest ? el.closest(selector) : null;
  }

  function hideBanner() {
    var banner = doc.getElementById('aviso-cookies');
    if (banner) banner.hidden = true;
  }

  /* ---------- Aviso de cookies: responder sin recargar ---------- */
  var consentForm = doc.querySelector('[data-consentimiento]');
  if (consentForm && canFetch) {
    consentForm.addEventListener('click', function (event) {
      var button = closest(event.target, 'button[name="accion"]');
      if (!button) return;
      event.preventDefault();
      post(consentForm.action, { accion: button.value })
        .then(function (data) {
          // El estado llega del servidor: las cookies no son legibles desde aquí.
          doc.body.setAttribute('data-multimedia', data.multimedia ? 'si' : 'no');
          hideBanner();
          var main = doc.getElementById('contenido');
          if (main) main.focus();
        })
        .catch(function () {
          // Sin red o con token caducado: envío normal del formulario, con el botón elegido.
          var field = doc.createElement('input');
          field.type = 'hidden';
          field.name = 'accion';
          field.value = button.value;
          consentForm.appendChild(field);
          consentForm.submit();
        });
    });
  }

  /* ---------- Tema: sistema, claro u oscuro, sin recargar ---------- */
  var themeForm = doc.querySelector('[data-tema]');
  if (themeForm && canFetch) {
    themeForm.addEventListener('click', function (event) {
      var button = closest(event.target, 'button[name="tema"]');
      if (!button) return;
      event.preventDefault();
      var choice = button.value;
      // «sistema» quita el atributo y deja decidir a la consulta de medios de la hoja de estilos.
      if (choice === 'claro' || choice === 'oscuro') root.setAttribute('data-theme', choice);
      else root.removeAttribute('data-theme');
      var buttons = themeForm.querySelectorAll('button[name="tema"]');
      for (var b = 0; b < buttons.length; b += 1) {
        buttons[b].setAttribute('aria-pressed', buttons[b] === button ? 'true' : 'false');
      }
      post(themeForm.action, { tema: choice }).catch(function () {});
    });
  }

  /* ---------- Sugerencia de idioma: descartar sin recargar ---------- */
  var langNotice = doc.querySelector('[data-aviso-idioma]');
  if (langNotice && canFetch) {
    var dismiss = langNotice.querySelector('[data-cerrar]');
    if (dismiss) {
      dismiss.addEventListener('click', function (event) {
        event.preventDefault();
        langNotice.hidden = true;
        // La misma dirección del enlace guarda la elección; aquí solo se evita la recarga.
        window.fetch(dismiss.href, { credentials: 'same-origin' }).catch(function () {});
      });
    }
  }

  /* ---------- Videos externos: nada se pide a terceros hasta que la persona lo permite ---------- */
  var ALLOWED = ['https://www.youtube-nocookie.com/embed/', 'https://player.vimeo.com/video/'];

  function allowed(url) {
    for (var a = 0; a < ALLOWED.length; a += 1) {
      if (url.indexOf(ALLOWED[a]) === 0) return true;
    }
    return false;
  }

  function loadPlayer(frame) {
    var src = frame.getAttribute('data-marco') || '';
    if (!allowed(src)) return false;
    var iframe = doc.createElement('iframe');
    iframe.src = src;
    iframe.title = frame.getAttribute('data-titulo') || '';
    iframe.setAttribute('allow', 'autoplay; encrypted-media; picture-in-picture; fullscreen');
    iframe.setAttribute('allowfullscreen', '');
    iframe.setAttribute('loading', 'lazy');
    iframe.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
    while (frame.firstChild) frame.removeChild(frame.firstChild);
    frame.appendChild(iframe);
    frame.removeAttribute('data-video');
    iframe.focus();
    return true;
  }

  doc.addEventListener('click', function (event) {
    var play = closest(event.target, '[data-reproducir]');
    var load = closest(event.target, '[data-cargar]');
    var frame = closest(play || load, '[data-video]');
    if (!frame) return;

    if (play) {
      // Con Ctrl, Mayús o botón central se respeta el enlace normal al sitio del video.
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.button) return;
      event.preventDefault();
      if (doc.body.getAttribute('data-multimedia') === 'si') {
        if (!loadPlayer(frame)) window.location.href = play.href;
        return;
      }
      var notice = frame.querySelector('[data-aviso]');
      if (!notice) { window.location.href = play.href; return; }
      play.hidden = true;
      notice.hidden = false;
      notice.focus();
      return;
    }

    // «Cargar el video»: primero se guarda el permiso y solo después se pide el reproductor.
    var fallback = frame.querySelector('[data-reproducir]');
    if (!canFetch) {
      if (fallback) window.location.href = fallback.href;
      return;
    }
    load.disabled = true;
    post('/cookies/consentimiento', { accion: 'multimedia' })
      .then(function () {
        doc.body.setAttribute('data-multimedia', 'si');
        hideBanner();
        if (!loadPlayer(frame) && fallback) window.location.href = fallback.href;
      })
      .catch(function () {
        if (fallback) window.location.href = fallback.href;
      });
  });

  /* ---------- Formulario de contacto: contador y doble envío ---------- */
  var contactForm = doc.querySelector('[data-contacto]');
  if (contactForm) {
    var area = contactForm.querySelector('textarea[name="mensaje"]');
    var help = area ? area.parentNode.querySelector('.campo__ayuda') : null;
    var soFar = contactForm.getAttribute('data-llevas');
    if (area && help && soFar) {
      var base = help.textContent;
      area.addEventListener('input', function () {
        help.textContent = base + ' ' + soFar.replace('{n}', area.value.length);
      });
    }
    contactForm.addEventListener('submit', function () {
      var button = contactForm.querySelector('button[type="submit"]');
      var sending = contactForm.getAttribute('data-enviando');
      if (button) {
        // Se desactiva tras el envío para que el valor del formulario viaje completo.
        window.setTimeout(function () {
          button.disabled = true;
          if (sending) button.textContent = sending;
        }, 0);
      }
    });
    var firstError = contactForm.querySelector('[aria-invalid="true"]');
    if (firstError) firstError.focus();
  }

  /* ---------- Enlaces externos en pestaña nueva ---------- */
  var links = doc.querySelectorAll('a[rel~="external"]');
  for (var i = 0; i < links.length; i += 1) links[i].setAttribute('target', '_blank');
})();
