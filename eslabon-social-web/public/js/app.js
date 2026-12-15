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

  /* ---------- Idioma: conservar el ancla (#salud) al cambiar de idioma ---------- */
  // El ancla no viaja al servidor: se añade a la dirección de vuelta justo antes de navegar.
  doc.addEventListener('click', function (event) {
    var link = closest(event.target, '.idiomas a');
    var hash = window.location.hash;
    if (!link || !/^#[\w-]{1,60}$/.test(hash)) return;
    var at = link.href.indexOf('volver=');
    if (at < 0 || link.href.indexOf('%23', at) >= 0) return;
    link.href += encodeURIComponent(hash);
  });

  /* ---------- Galería: filtro por área sin recargar ---------- */
  var grid = doc.querySelector('[data-galeria]');
  var filters = doc.querySelector('[data-filtros]');
  var counter = doc.querySelector('[data-cuenta]');

  function visiblePhotos() {
    var all = grid ? grid.querySelectorAll('[data-ampliar]') : [];
    var out = [];
    for (var p = 0; p < all.length; p += 1) {
      var item = closest(all[p], '.foto');
      if (item && !item.hidden) out.push(all[p]);
    }
    return out;
  }

  function applyFilter(area) {
    var items = grid.querySelectorAll('.foto');
    var shown = 0;
    for (var f = 0; f < items.length; f += 1) {
      var match = !area || items[f].getAttribute('data-area') === area;
      items[f].hidden = !match;
      if (match) shown += 1;
    }
    var links = filters.querySelectorAll('[data-filtro]');
    for (var l = 0; l < links.length; l += 1) {
      if (links[l].getAttribute('data-filtro') === area) links[l].setAttribute('aria-current', 'true');
      else links[l].removeAttribute('aria-current');
    }
    if (counter) {
      var one = counter.getAttribute('data-una') || '';
      var many = counter.getAttribute('data-varias') || '';
      counter.textContent = shown === 1 ? one : many.replace('{n}', shown);
    }
  }

  if (grid && filters) {
    filters.addEventListener('click', function (event) {
      var link = closest(event.target, '[data-filtro]');
      if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.button) return;
      event.preventDefault();
      applyFilter(link.getAttribute('data-filtro') || '');
      // La dirección sigue siendo la del enlace: se puede compartir y funciona sin JavaScript.
      if (window.history && window.history.replaceState) window.history.replaceState(null, '', link.href);
    });
  }

  /* ---------- Galería: visor de fotos en un <dialog> ---------- */
  // Sin <dialog> o sin JavaScript, cada miniatura es un enlace normal a la foto grande.
  var viewer = doc.querySelector('[data-visor]');
  if (grid && viewer && typeof viewer.showModal === 'function') {
    var stage = viewer.querySelector('[data-imagen]');
    var captionBox = viewer.querySelector('[data-pie]');
    var creditBox = viewer.querySelector('[data-credito-visor]');
    var positionBox = viewer.querySelector('[data-posicion-texto]');
    var prevButton = viewer.querySelector('[data-anterior]');
    var nextButton = viewer.querySelector('[data-siguiente]');
    var positionText = viewer.getAttribute('data-posicion') || '';
    var photos = [];
    var current = -1;

    var empty = function (node) {
      while (node.firstChild) node.removeChild(node.firstChild);
    };

    var show = function (index) {
      if (index < 0 || index >= photos.length) return;
      current = index;
      var link = photos[index];
      var item = closest(link, '.foto');
      var thumb = link.querySelector('img');

      var width = Number(link.getAttribute('data-ancho')) || 0;
      // La foto nunca se muestra más ancha que su archivo más grande: no se amplía ni se ve borrosa.
      var sizes = width ? 'min(' + width + 'px, 100vw)' : '100vw';
      var picture = doc.createElement('picture');
      var source = doc.createElement('source');
      source.type = 'image/webp';
      source.setAttribute('srcset', link.getAttribute('data-webp') || '');
      source.setAttribute('sizes', sizes);
      var img = doc.createElement('img');
      img.setAttribute('srcset', link.getAttribute('data-jpg') || '');
      img.setAttribute('sizes', sizes);
      img.src = link.href;
      img.alt = thumb ? thumb.alt : '';
      img.width = width;
      img.height = Number(link.getAttribute('data-alto')) || 0;
      img.decoding = 'async';
      picture.appendChild(source);
      picture.appendChild(img);
      empty(stage);
      stage.appendChild(picture);

      var caption = item ? item.querySelector('.foto__pie') : null;
      captionBox.textContent = caption ? caption.textContent : '';
      empty(creditBox);
      var credit = item ? item.querySelector('[data-credito]') : null;
      if (credit) creditBox.appendChild(credit.cloneNode(true));
      positionBox.textContent = positionText.replace('{n}', index + 1).replace('{total}', photos.length);
      prevButton.disabled = index === 0;
      nextButton.disabled = index === photos.length - 1;
    };

    grid.addEventListener('click', function (event) {
      var link = closest(event.target, '[data-ampliar]');
      // Con Ctrl, Mayús o botón central se respeta el enlace normal a la foto.
      if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.button) return;
      photos = visiblePhotos();
      var index = photos.indexOf(link);
      if (index < 0) return;
      event.preventDefault();
      show(index);
      root.className = (root.className + ' con-visor').replace(/^\s+/, '');
      viewer.showModal();
    });

    prevButton.addEventListener('click', function () { show(current - 1); });
    nextButton.addEventListener('click', function () { show(current + 1); });
    viewer.querySelector('[data-cerrar]').addEventListener('click', function () { viewer.close(); });

    viewer.addEventListener('keydown', function (event) {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      var key = event.key;
      if (key === 'ArrowLeft' || key === 'Left') { show(current - 1); event.preventDefault(); }
      else if (key === 'ArrowRight' || key === 'Right') { show(current + 1); event.preventDefault(); }
      else if (key === 'Home') { show(0); event.preventDefault(); }
      else if (key === 'End') { show(photos.length - 1); event.preventDefault(); }
    });

    // Un clic en el fondo oscuro (fuera del cuadro) cierra el visor.
    viewer.addEventListener('click', function (event) {
      if (event.target !== viewer) return;
      var box = viewer.getBoundingClientRect();
      var inside = event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom;
      if (!inside) viewer.close();
    });

    // Al cerrar (botón, Esc o fondo), el foco vuelve a la miniatura de la foto que se estaba viendo.
    viewer.addEventListener('close', function () {
      root.className = root.className.replace(/(^|\s)con-visor(?=\s|$)/g, '').replace(/^\s+/, '');
      var back = photos[current];
      empty(stage);
      if (back && back.focus) back.focus();
    });
  }

  /* ---------- Enlaces externos en pestaña nueva ---------- */
  var links = doc.querySelectorAll('a[rel~="external"]');
  for (var i = 0; i < links.length; i += 1) links[i].setAttribute('target', '_blank');
})();
