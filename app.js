/* Demo SAMMY: catálogo público con fichas por color y talla + panel privado (ventas, tablero, mini CRM y cumpleaños). */
(function () {
  'use strict';
  var C = window.SAMMY_CONFIG, CAT = window.CATALOGO || [], BASE = document.body.getAttribute('data-base') || '';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var pesos = function (n) { return '$ ' + Math.round(n || 0).toLocaleString('es-CO'); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  var ICO_WA = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2l-.5-.3Z"/></svg>';
  var ICO_SH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/></svg>';
  var prod = function (id) { return CAT.filter(function (p) { return p.id === id; })[0]; };
  var img = function (p, color, tipo, mini) { return BASE + 'img/p/' + p.id + '/' + color + '-' + tipo + (mini ? '-t' : '') + '.webp'; };
  var urlProducto = function (p) { return C.SITIO + 'p/' + p.id + '/'; };
  var tallasTxt = function (p) { return p.tallas.length === 1 && p.tallas[0] === 'Única' ? 'Talla única' : 'Tallas ' + p.tallas[0] + ' a ' + p.tallas[p.tallas.length - 1]; };
  function toast(msg, ms) { var t = $('#toast'); if (!t) return; t.textContent = msg; t.hidden = false; clearTimeout(toast.h); toast.h = setTimeout(function () { t.hidden = true; }, ms || 2800); }
  function compartir(titulo, url) {
    if (navigator.share) { navigator.share({ title: titulo, text: titulo, url: url }).catch(function () {}); return; }
    window.open('https://wa.me/?text=' + encodeURIComponent(titulo + '\n' + url), '_blank');
  }
  function waNegocio(texto) { return 'https://wa.me/' + C.WHATSAPP + '?text=' + encodeURIComponent(texto); }
  function waCliente(cel, texto) { return 'https://wa.me/57' + String(cel).replace(/\D/g, '').slice(-10) + '?text=' + encodeURIComponent(texto); }


  // ---------- Promoción (franja + descuento) ----------
  var PROMO = { promoActiva: false, promoVigente: false, promoTexto: '', promoDescuentoPct: 0, promoHasta: '', promoAlcance: 'todos', promoProductos: [] };
  function setPromo(c) {
    c = c || {};
    PROMO.promoActiva = !!c.promoActiva;
    PROMO.promoTexto = String(c.promoTexto || '');
    PROMO.promoDescuentoPct = Math.max(0, Math.min(70, Number(c.promoDescuentoPct) || 0));
    PROMO.promoHasta = String(c.promoHasta || '').slice(0, 10);
    PROMO.promoAlcance = c.promoAlcance === 'seleccion' ? 'seleccion' : 'todos';
    PROMO.promoProductos = Array.isArray(c.promoProductos) ? c.promoProductos.slice() : String(c.promoProductos || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean);
    if (typeof c.promoVigente === 'boolean') PROMO.promoVigente = c.promoVigente;
    else {
      var vigente = PROMO.promoActiva;
      if (vigente && PROMO.promoHasta) {
        var hoy = new Date().toLocaleString('en-CA', { timeZone: 'America/Bogota' }).slice(0, 10);
        if (hoy > PROMO.promoHasta) vigente = false;
      }
      PROMO.promoVigente = vigente;
    }
  }
  function promoVigente() { return !!PROMO.promoVigente; }
  function promoAplica(id) {
    if (!promoVigente() || !(PROMO.promoDescuentoPct > 0)) return false;
    if (PROMO.promoAlcance !== 'seleccion') return true;
    return PROMO.promoProductos.indexOf(id) >= 0;
  }
  function precioFinal(p) { return promoAplica(p.id) ? Math.round(p.precio * (1 - PROMO.promoDescuentoPct / 100)) : p.precio; }
  function htmlPrecio(p) {
    if (!promoAplica(p.id)) return '<div class="precio">' + pesos(p.precio) + '</div>';
    return '<div class="precio con-dto"><span class="antes">' + pesos(p.precio) + '</span><span class="ahora">' + pesos(precioFinal(p)) + '</span><span class="badge-dto">−' + PROMO.promoDescuentoPct + ' %</span></div>';
  }
  function textoPrecioWa(p) {
    if (!promoAplica(p.id)) return pesos(p.precio);
    return pesos(precioFinal(p)) + ' (antes ' + pesos(p.precio) + ', −' + PROMO.promoDescuentoPct + ' %)';
  }
  function pintarFranja() {
    var el = $('#franja-promo'); if (!el) return;
    if (promoVigente() && PROMO.promoTexto) { el.hidden = false; el.textContent = PROMO.promoTexto; }
    else { el.hidden = true; el.textContent = ''; }
  }
  var refrescarFichaPromo = function () {};
  function aplicarPreciosPromo() {
    pintarFranja();
    $$('.card[data-id]').forEach(function (card) {
      var pr = prod(card.getAttribute('data-id')), el = $('.precio', card);
      if (pr && el) el.outerHTML = htmlPrecio(pr);
    });
    $$('#sel-prod .op').forEach(function (b) {
      var pr = prod(b.getAttribute('data-id')), tag = $('b', b);
      if (pr && tag) tag.textContent = pesos(precioFinal(pr));
    });
    var hint = $('#info-precio-promo');
    if (hint && F && F.productoId) {
      var pr = prod(F.productoId);
      if (pr && promoAplica(pr.id)) {
        hint.hidden = false;
        hint.textContent = 'Precio con −' + PROMO.promoDescuentoPct + ' % (lista ' + pesos(pr.precio) + '). Puede editarlo.';
        if ($('#precio') && String($('#precio').value) === String(pr.precio)) { $('#precio').value = precioFinal(pr); calcular(); }
      } else if (hint) { hint.hidden = true; }
    }
    refrescarFichaPromo();
  }
  function cargarConfigPublica() {
    if (!C.API_URL) return Promise.resolve();
    var sep = C.API_URL.indexOf('?') >= 0 ? '&' : '?';
    return fetch(C.API_URL + sep + 'accion=config', { method: 'GET', redirect: 'follow' })
      .then(function (r) { return r.json(); })
      .catch(function () {
        return fetch(C.API_URL, { method: 'POST', body: JSON.stringify({ accion: 'config' }), headers: { 'Content-Type': 'text/plain;charset=utf-8' }, redirect: 'follow' })
          .then(function (r) { return r.json(); });
      })
      .then(function (j) { if (j && j.ok && j.config) { setPromo(j.config); aplicarPreciosPromo(); } })
      .catch(function () {});
  }

  // ---------- Catálogo ----------
  var grid = $('#grid');
  if (grid) {
    grid.innerHTML = CAT.map(function (p) {
      var c0 = p.colores[0];
      return '<article class="card" data-id="' + p.id + '"><a class="card-foto" href="' + BASE + 'p/' + p.id + '/"><img src="' + img(p, c0.id, 'modelo') + '" alt="' + esc(p.nombre + ' color ' + c0.nombre) + '" loading="lazy" width="768" height="1024"></a>' +
        '<div class="card-info"><span class="cat">' + esc(p.categoria) + '</span><h3><a href="' + BASE + 'p/' + p.id + '/">' + esc(p.nombre) + '</a></h3>' + htmlPrecio(p) +
        '<div class="dots">' + p.colores.map(function (c, i) { return '<button type="button" class="dot' + (i ? '' : ' on') + '" style="background:' + c.hex + '" data-c="' + c.id + '" aria-label="Ver color ' + esc(c.nombre) + '"></button>'; }).join('') + '</div>' +
        '<span class="mini-t">' + tallasTxt(p) + ' · ' + p.colores.length + ' colores</span><a class="ver" href="' + BASE + 'p/' + p.id + '/">Ver detalle ›</a></div></article>';
    }).join('');
    $$('.card').forEach(function (card) {
      var p = prod(card.getAttribute('data-id'));
      $$('.dot', card).forEach(function (d) {
        d.onclick = function () {
          var c = d.getAttribute('data-c'); $('.card-foto img', card).src = img(p, c, 'modelo');
          $$('.dot', card).forEach(function (x) { x.classList.toggle('on', x === d); });
          $$('a', card).forEach(function (a) { a.href = BASE + 'p/' + p.id + '/?c=' + c; });
        };
      });
    });
  }
  var bw = $('#btn-wa-general'); if (bw) bw.href = waNegocio('Hola, ' + C.NEGOCIO + '. Quiero información sobre las prendas del catálogo.');
  var bc = $('#btn-compartir-sitio'); if (bc) bc.onclick = function () { compartir('SAMMY · Catálogo', C.SITIO); };

  // ---------- Ficha de producto ----------
  var ficha = $('#ficha'), P = prod(document.body.getAttribute('data-producto'));
  if (ficha && P) {
    var q = (location.search.match(/[?&]c=([^&]+)/) || [])[1];
    var S = { color: (P.colores.filter(function (c) { return c.id === q; })[0] || P.colores[0]).id, talla: P.tallas.length === 1 ? P.tallas[0] : null };
    var g = P.guia;
    ficha.innerHTML = '<div class="ficha-top"><div class="gal" id="gal"></div><div class="gal-dots" id="gal-dots"></div><div class="thumbs" id="thumbs"></div></div>' +
      '<div class="ficha-info"><span class="cat">' + esc(P.categoria) + '</span><h1>' + esc(P.nombre) + '</h1>' + htmlPrecio(P) + '<p class="lead">' + esc(P.descripcion) + '</p>' +
      '<div class="sel-t">Color <span id="color-nom"></span></div><div class="colores" id="colores">' + P.colores.map(function (c) { return '<button type="button" data-c="' + c.id + '"><i style="background:' + c.hex + '"></i>' + esc(c.nombre) + '</button>'; }).join('') + '</div>' +
      '<div class="sel-t">Talla <span>' + (P.tallas.length === 1 ? 'Se ajusta de S a L' : 'Tallas colombianas') + '</span></div><div class="tallas" id="tallas">' + P.tallas.map(function (t) { return '<button type="button" data-t="' + esc(t) + '">' + esc(t) + '</button>'; }).join('') + '</div>' +
      '<details class="bloque" open><summary>Guía de tallas</summary><p class="nota-g">' + esc(g.titulo) + '</p><table class="guia"><thead><tr>' + g.columnas.map(function (c) { return '<th>' + esc(c) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      g.filas.map(function (f) { return '<tr>' + f.map(function (x) { return '<td>' + esc(x) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table><p class="nota-g">' + esc(g.nota) + '</p></details>' +
      '<details class="bloque"><summary>Detalles de la prenda</summary><dl class="det">' + P.detalles.map(function (d) { return '<dt>' + esc(d[0]) + '</dt><dd>' + esc(d[1]) + '</dd>'; }).join('') + '</dl></details>' +
      '<details class="bloque"><summary>Cuidado</summary><ul>' + P.cuidado.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') + '</ul></details>' +
      (C.WHATSAPP_DEMO ? '<p class="aviso-demo">Demo: el botón de WhatsApp usa un número de prueba.</p>' : '') + '</div>';
    $('#barra').innerHTML = '<div class="bp-info"><span id="bp-sel"></span><span id="bp-precio"><b>' + pesos(P.precio) + '</b></span></div><button class="btn bp-sh" type="button" id="bp-sh" aria-label="Compartir">' + ICO_SH + '</button><a class="btn" id="bp-wa" href="#" target="_blank" rel="noopener">' + ICO_WA + 'Pedir por WhatsApp</a>';
    var gal = $('#gal');
    function pintarColor() {
      var c = P.colores.filter(function (x) { return x.id === S.color; })[0], fotos = [['modelo', 'con modelo'], ['prenda', 'prenda sola']];
      gal.innerHTML = fotos.map(function (f, i) { return '<img src="' + img(P, c.id, f[0]) + '" alt="' + esc(P.nombre + ' ' + c.nombre + ', ' + f[1]) + '" width="768" height="1024"' + (i ? ' loading="lazy"' : '') + '>'; }).join('');
      $('#gal-dots').innerHTML = fotos.map(function (f, i) { return '<span' + (i ? '' : ' class="on"') + '></span>'; }).join('');
      $('#thumbs').innerHTML = fotos.map(function (f, i) { return '<button type="button" data-i="' + i + '" class="' + (i ? '' : 'on') + '" aria-label="Foto ' + (i + 1) + '"><img src="' + img(P, c.id, f[0], true) + '" alt=""></button>'; }).join('');
      $$('#thumbs button').forEach(function (b) { b.onclick = function () { gal.scrollTo({ left: gal.clientWidth * Number(b.getAttribute('data-i')), behavior: 'smooth' }); }; });
      gal.scrollLeft = 0; $('#color-nom').textContent = c.nombre;
      $$('#colores button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-c') === S.color); });
      if (history.replaceState) history.replaceState(null, '', '?c=' + S.color);
      actualizarPedido();
    }
    gal.addEventListener('scroll', function () {
      var i = Math.round(gal.scrollLeft / Math.max(1, gal.clientWidth));
      $$('#gal-dots span').forEach(function (s, k) { s.classList.toggle('on', k === i); });
      $$('#thumbs button').forEach(function (s, k) { s.classList.toggle('on', k === i); });
    }, { passive: true });
    $$('#colores button').forEach(function (b) { b.onclick = function () { S.color = b.getAttribute('data-c'); pintarColor(); }; });
    $$('#tallas button').forEach(function (b) { b.onclick = function () { S.talla = b.getAttribute('data-t'); actualizarPedido(); }; });
    function actualizarPedido() {
      var c = P.colores.filter(function (x) { return x.id === S.color; })[0];
      $$('#tallas button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-t') === S.talla); });
      $('#bp-sel').textContent = c.nombre + ' · ' + (S.talla ? (S.talla === 'Única' ? 'Talla única' : 'Talla ' + S.talla) : 'Elija talla');
      $('#bp-wa').href = waNegocio('Hola, ' + C.NEGOCIO + '. Quiero pedir esta prenda:\n*' + P.nombre + '*\nColor: ' + c.nombre + '\nTalla: ' + (S.talla || '-') +
        '\nPrecio: ' + textoPrecioWa(P) + '\n' + urlProducto(P) + '?c=' + c.id + '\n\n¿Está disponible? Entrega: recojo en tienda / contraentrega en Yopal / pago anticipado y envío.');
    }
    $('#bp-wa').addEventListener('click', function (e) {
      if (!S.talla) { e.preventDefault(); toast('Elija su talla antes de pedir'); $('#tallas').scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    });
    $('#bp-sh').onclick = function () { compartir(P.nombre + ' · ' + pesos(precioFinal(P)), urlProducto(P) + '?c=' + S.color); };
    refrescarFichaPromo = function () {
      var box = $('.ficha-info .precio'); if (box) box.outerHTML = htmlPrecio(P);
      var bp = $('#bp-precio');
      if (bp) bp.innerHTML = promoAplica(P.id) ? '<span class="antes">' + pesos(P.precio) + '</span><b>' + pesos(precioFinal(P)) + '</b>' : '<b>' + pesos(P.precio) + '</b>';
      actualizarPedido();
    };
    pintarColor();
  }

  cargarConfigPublica();

  // ---------- Panel privado ----------
  var modal = $('#modal-pin'); if (!modal) return;
  var vistaPub = $('#publico'), vistaAdm = $('#admin'), CLIENTES = [];
  function pin() { return sessionStorage.getItem('sj_pin') || ''; }
  function api(datos) {
    if (!C.API_URL) return Promise.reject(new Error('La demo aún no está conectada a Google Sheets (falta la URL de Apps Script en config.js).'));
    datos.pin = pin();
    return fetch(C.API_URL, { method: 'POST', body: JSON.stringify(datos), headers: { 'Content-Type': 'text/plain;charset=utf-8' }, redirect: 'follow' })
      .then(function (r) { return r.json(); })
      .then(function (j) { if (!j.ok) { if (j.error === 'PIN incorrecto' && !vistaAdm.hidden) salir(); throw new Error(j.error || 'Error'); } return j; });
  }
  function abrirPin() { modal.hidden = false; $('#pin').value = ''; $('#pin-error').textContent = ''; setTimeout(function () { $('#pin').focus(); }, 50); }
  function salir() { sessionStorage.removeItem('sj_pin'); location.hash = ''; }
  $('#pin-cancelar').onclick = function () { modal.hidden = true; if (!pin()) location.hash = ''; };
  $('#pin-form').onsubmit = function (e) {
    e.preventDefault(); var v = $('#pin').value.trim(), b = $('#pin-entrar');
    if (!/^\d{4,8}$/.test(v)) { $('#pin-error').textContent = 'Escriba el PIN de 4 dígitos.'; return; }
    sessionStorage.setItem('sj_pin', v); b.disabled = true; $('#pin-error').textContent = 'Verificando…';
    api({ accion: 'clientes' }).then(function (j) { CLIENTES = j.clientes; llenarDatalist(); modal.hidden = true; mostrar(); })
      .catch(function (err) { sessionStorage.removeItem('sj_pin'); $('#pin-error').textContent = err.message; })
      .then(function () { b.disabled = false; });
  };
  $('#btn-salir').onclick = salir;
  function mostrar() {
    var adm = location.hash === '#admin';
    if (adm && !pin()) { vistaPub.hidden = false; vistaAdm.hidden = true; abrirPin(); return; }
    vistaPub.hidden = adm; vistaAdm.hidden = !adm; modal.hidden = true; window.scrollTo(0, 0);
    if (adm) { pestana(sessionStorage.getItem('sj_tab') || 'registrar'); if (!CLIENTES.length) cargarClientes(); }
  }
  window.addEventListener('hashchange', mostrar);
  $$('.tab').forEach(function (t) { t.onclick = function () { pestana(t.getAttribute('data-tab')); }; });
  function pestana(n) {
    sessionStorage.setItem('sj_tab', n);
    $$('.tab').forEach(function (t) { t.classList.toggle('on', t.getAttribute('data-tab') === n); });
    ['registrar', 'tablero', 'clientes'].forEach(function (k) { $('#v-' + k).hidden = k !== n; });
    if (n === 'tablero') cargarTablero();
    if (n === 'clientes') cargarClientes();
  }
  function opciones(sel, vals, vacio) { $(sel).innerHTML = '<option value="">' + vacio + '</option>' + vals.map(function (v) { return '<option value="' + esc(v[0]) + '">' + esc(v[1]) + '</option>'; }).join(''); }
  var DIAS = []; for (var d = 1; d <= 31; d++) DIAS.push([d, d]);
  var MES_OP = MESES.map(function (m, i) { return [i + 1, m.charAt(0).toUpperCase() + m.slice(1)]; });
  var T_SUP = ['XS', 'S', 'M', 'L', 'XL'].map(function (t) { return [t, t]; }), T_JEAN = ['4', '6', '8', '10', '12', '14', '16'].map(function (t) { return [t, t]; });
  [['#cumple-dia', '#fc-dia', DIAS, 'Día'], ['#cumple-mes', '#fc-mes', MES_OP, 'Mes'], ['#talla-sup', '#fc-sup', T_SUP, '—'], ['#talla-jean', '#fc-jean', T_JEAN, '—']]
    .forEach(function (x) { opciones(x[0], x[2], x[3]); opciones(x[1], x[2], x[3]); });
  function llenarDatalist() { $('#lista-clientes').innerHTML = CLIENTES.map(function (c) { return '<option value="' + esc(c.nombre) + '">'; }).join(''); }
  function cargarClientes() { return api({ accion: 'clientes' }).then(function (j) { CLIENTES = j.clientes; llenarDatalist(); pintarClientes(); }).catch(function (e) { $('#lista-cli').innerHTML = '<p class="cargando">' + esc(e.message) + '</p>'; }); }

  // Registrar venta
  var F;
  function reiniciar() { F = { productoId: null, color: null, talla: null, tipoEntrega: null, medioPago: null, estado: null }; }
  reiniciar();
  $('#sel-prod').innerHTML = CAT.map(function (p) {
    return '<button type="button" class="op" data-id="' + p.id + '"><img src="' + img(p, p.colores[0].id, 'modelo', true) + '" alt="">' + '<div>' + esc(p.nombre) + '<b>' + pesos(p.precio) + '</b></div></button>';
  }).join('');
  function marcar(sel, val) { $$(sel).forEach(function (x) { x.classList.toggle('on', x.getAttribute('data-v') === val || x.getAttribute('data-id') === val); }); }
  $$('#sel-prod .op').forEach(function (b) {
    b.onclick = function () {
      var p = prod(b.getAttribute('data-id')); F.productoId = p.id; F.color = null; F.talla = p.tallas.length === 1 ? p.tallas[0] : null; marcar('#sel-prod .op', p.id);
      $('#f-colores').innerHTML = p.colores.map(function (c) { return '<button type="button" class="chip" data-v="' + esc(c.nombre) + '"><i style="background:' + c.hex + '"></i>' + esc(c.nombre) + '</button>'; }).join('');
      $('#f-tallas').innerHTML = p.tallas.map(function (t) { return '<button type="button" class="chip' + (F.talla === t ? ' on' : '') + '" data-v="' + esc(t) + '">' + esc(t) + '</button>'; }).join('');
      $$('#f-colores .chip').forEach(function (c) { c.onclick = function () { F.color = c.getAttribute('data-v'); marcar('#f-colores .chip', F.color); }; });
      $$('#f-tallas .chip').forEach(function (c) { c.onclick = function () { F.talla = c.getAttribute('data-v'); marcar('#f-tallas .chip', F.talla); }; });
      $('#bloque-var').hidden = false; $('#precio').value = precioFinal(p); calcular();
      var hp = $('#info-precio-promo');
      if (hp) {
        if (promoAplica(p.id)) { hp.hidden = false; hp.textContent = 'Precio con −' + PROMO.promoDescuentoPct + ' % (lista ' + pesos(p.precio) + '). Puede editarlo.'; }
        else { hp.hidden = true; hp.textContent = ''; }
      }
    };
  });
  var ESTADOS_POR = {
    'Recoge en tienda': [['Entregada', 'Pagada y entregada']],
    'Pago anticipado + envío': [['Pagada', 'Pagada · lista para despachar'], ['Pendiente de pago', 'Pendiente de pago · no despachar']],
    'Domicilio Yopal – contraentrega': [['Pendiente de pago', 'Alistando · se cobra al entregar'], ['Despachada', 'Despachada · cobrar al entregar']]
  };
  $$('#f-entrega .chip').forEach(function (b) {
    b.onclick = function () {
      var t = b.getAttribute('data-v'); F.tipoEntrega = t; marcar('#f-entrega .chip', t);
      var ops = ESTADOS_POR[t]; F.estado = ops[0][0];
      $('#f-estado').innerHTML = ops.map(function (o) { return '<button type="button" class="chip" data-v="' + o[0] + '">' + o[1] + '</button>'; }).join('');
      $$('#f-estado .chip').forEach(function (c) { c.onclick = function () { F.estado = c.getAttribute('data-v'); marcar('#f-estado .chip', F.estado); }; });
      marcar('#f-estado .chip', F.estado); $('#bloque-estado').hidden = false;
      $('#bloque-dir').hidden = t === 'Recoge en tienda'; $('#lbl-casco').hidden = t !== 'Domicilio Yopal – contraentrega';
      $('#direccion').placeholder = t === 'Pago anticipado + envío' ? 'Ciudad y dirección de envío' : 'Dirección y barrio en Yopal';
      var ef = $('#f-medios [data-v="Efectivo"]'); ef.disabled = t === 'Pago anticipado + envío';
      if (ef.disabled && F.medioPago === 'Efectivo') { F.medioPago = null; marcar('#f-medios .chip', null); }
      calcular();
    };
  });
  $$('#f-medios .chip').forEach(function (b) { b.onclick = function () { if (b.disabled) return; F.medioPago = b.getAttribute('data-v'); marcar('#f-medios .chip', F.medioPago); }; });
  var inCant = $('#cantidad');
  $('#menos').onclick = function () { inCant.value = Math.max(1, (parseInt(inCant.value, 10) || 1) - 1); calcular(); };
  $('#mas').onclick = function () { inCant.value = Math.min(50, (parseInt(inCant.value, 10) || 0) + 1); calcular(); };
  inCant.oninput = calcular; $('#precio').oninput = calcular;
  function calcular() {
    var n = Math.max(1, parseInt(inCant.value, 10) || 1), pr = parseInt($('#precio').value, 10) || 0, tot = n * pr;
    $('#r-total').textContent = pesos(tot);
    $('#r-cobro').textContent = !F.tipoEntrega ? 'Elija el tipo de entrega' : F.tipoEntrega === 'Recoge en tienda' ? 'Total pagado en tienda' :
      F.tipoEntrega === 'Pago anticipado + envío' ? 'Total antes de despachar' : 'Cobrar ' + pesos(tot) + ' al entregar';
  }
  function buscarCliente() {
    var cel = $('#celular').value.replace(/\D/g, '').slice(-10), nom = $('#cliente').value.trim().toLowerCase(), c = null;
    if (cel.length === 10) c = CLIENTES.filter(function (x) { return x.celular === cel; })[0];
    if (!c && nom) c = CLIENTES.filter(function (x) { return x.nombre.toLowerCase() === nom; })[0];
    var box = $('#info-cliente');
    if (!c) { box.hidden = true; return; }
    if (!$('#cliente').value.trim()) $('#cliente').value = c.nombre;
    if (cel.length !== 10 && c.celular) $('#celular').value = c.celular;
    box.hidden = false;
    box.innerHTML = '<b>Clienta registrada:</b> ' + esc(c.nombre) + ' · ' + c.compras + ' compras · ' + pesos(c.total) +
      (c.dia ? '<br>Cumpleaños: ' + c.dia + ' de ' + MESES[c.mes - 1] : '') + (c.tallaSup || c.tallaJean ? '<br>Tallas: ' + (c.tallaSup || '—') + ' / jean ' + (c.tallaJean || '—') : '') +
      (c.preferencias ? '<br>Prefiere: ' + esc(c.preferencias) : '');
  }
  $('#celular').addEventListener('input', buscarCliente); $('#cliente').addEventListener('change', buscarCliente);
  $('#form-venta').onsubmit = function (e) {
    e.preventDefault();
    var cel = $('#celular').value.replace(/\D/g, ''), dir = $('#direccion').value.trim();
    var falta = !F.productoId ? 'Elija la prenda.' : !F.color ? 'Elija el color.' : !F.talla ? 'Elija la talla.' : !$('#cliente').value.trim() ? 'Escriba el nombre de la clienta.' :
      (cel.length && cel.length !== 10) ? 'El celular debe tener 10 dígitos.' : !F.tipoEntrega ? 'Elija el tipo de entrega.' :
      (F.tipoEntrega === 'Domicilio Yopal – contraentrega' && !dir) ? 'Escriba la dirección y el barrio en Yopal.' :
      (F.tipoEntrega === 'Domicilio Yopal – contraentrega' && !$('#casco').checked) ? 'La contraentrega solo aplica en el casco urbano de Yopal: confirme la casilla.' :
      !F.medioPago ? 'Elija el medio de pago.' : '';
    if (falta) { toast(falta, 3500); return; }
    var b = $('#btn-guardar'); b.disabled = true; b.textContent = 'Guardando…';
    api({ accion: 'registrarVenta', productoId: F.productoId, color: F.color, talla: F.talla, cantidad: parseInt(inCant.value, 10) || 1, precio: parseInt($('#precio').value, 10) || 0,
      cliente: $('#cliente').value, celular: cel, medioPago: F.medioPago, tipoEntrega: F.tipoEntrega, estado: F.estado, direccion: dir, cascoUrbano: $('#casco').checked,
      cumpleDia: $('#cumple-dia').value, cumpleMes: $('#cumple-mes').value, tallaSup: $('#talla-sup').value, tallaJean: $('#talla-jean').value, preferencias: $('#preferencias').value, nota: $('#nota').value })
      .then(function (j) {
        toast('✔ Venta guardada: ' + j.venta.producto + ' · ' + j.venta.color + ' · ' + j.venta.talla + ' · ' + pesos(j.venta.total), 3800);
        $('#form-venta').reset(); inCant.value = 1; reiniciar(); $('#bloque-var').hidden = true; $('#bloque-estado').hidden = true; $('#bloque-dir').hidden = true; $('#info-cliente').hidden = true;
        $('#crm-extra').open = false; $$('#form-venta .on').forEach(function (x) { x.classList.remove('on'); }); calcular(); window.scrollTo(0, 0); cargarClientes();
      })
      .catch(function (err) { toast(err.message, 4500); })
      .then(function () { b.disabled = false; b.textContent = 'Guardar venta'; });
  };

  // Tablero
  function fechaCorta(iso) { var d = new Date(iso + ':00-05:00'); return d.getDate() + ' ' + MESES[d.getMonth()].slice(0, 3) + ' · ' + d.toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit', timeZone: 'America/Bogota' }); }
  function primer(n) { return String(n).split(' ')[0]; }
  function msgCumple(c, hoy) {
    return hoy ? '¡Feliz cumpleaños, ' + primer(c.nombre) + '! En ' + C.NEGOCIO + ' queremos celebrarte con un ' + C.DESCUENTO_CUMPLE + ' de descuento en tu próxima compra durante esta semana. Te esperamos.'
      : 'Hola, ' + primer(c.nombre) + '. ' + (c.faltan > 0 ? 'Se acerca tu cumpleaños (' + c.dia + ' de ' + MESES[c.mes - 1] + ')' : 'Este mes celebramos tu cumpleaños') + ' y en ' + C.NEGOCIO +
        ' queremos celebrarlo contigo: tienes un ' + C.DESCUENTO_CUMPLE + ' de descuento en tu prenda favorita durante tu semana de cumpleaños.';
  }
  function itemCumple(c, hoy) {
    return '<div class="item' + (hoy ? ' hoy' : '') + '"><div class="izq"><b>' + (hoy ? '🎂 ' : '') + esc(c.nombre) + '</b><small>' + c.dia + ' de ' + MESES[c.mes - 1] +
      (hoy ? ' · hoy' : c.faltan > 0 ? ' · en ' + c.faltan + (c.faltan === 1 ? ' día' : ' días') : ' · hace ' + (-c.faltan) + (c.faltan === -1 ? ' día' : ' días')) +
      (c.tallaSup || c.tallaJean ? ' · tallas ' + (c.tallaSup || '—') + ' / ' + (c.tallaJean || '—') : '') + (c.preferencias ? '<br>' + esc(c.preferencias) : '') + '</small></div>' +
      '<div class="der">' + (c.celular ? '<a class="btn-ico" target="_blank" rel="noopener" aria-label="Felicitar por WhatsApp" href="' + waCliente(c.celular, msgCumple(c, hoy)) + '">' + ICO_WA + '</a>' : '') + '</div></div>';
  }
  function hoyBogota() {
    var p = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
    var g = function (t) { return Number(p.filter(function (x) { return x.type === t; })[0].value); };
    return { y: g('year'), m: g('month'), d: g('day') };
  }
  function agruparCumples(lista) {
    var h = hoyBogota(), hoy = [], mes = [];
    (lista || []).forEach(function (c) {
      var dia = Number(c.dia), mesN = Number(c.mes);
      if (!dia || mesN !== h.m) return;
      var x = { nombre: c.nombre, celular: c.celular, dia: dia, mes: mesN, tallaSup: c.tallaSup, tallaJean: c.tallaJean, preferencias: c.preferencias, total: c.total, faltan: dia - h.d };
      if (dia === h.d) hoy.push(x); else mes.push(x);
    });
    mes.sort(function (a, b) { return a.dia - b.dia; });
    return { hoy: hoy, mes: mes, mesNombre: MESES[h.m - 1] };
  }
  function htmlBloqueCumple(g) {
    return '<div class="panel cumple"><h3>Cumpleaños <small style="color:var(--perla)">' + g.mesNombre + '</small></h3><div class="sub">Hoy</div>' +
      (g.hoy.length ? g.hoy.map(function (c) { return itemCumple(c, true); }).join('') : '<p class="vacio">Nadie cumple años hoy.</p>') +
      '<div class="sub">Este mes (' + g.mes.length + ')</div>' + (g.mes.length ? g.mes.map(function (c) { return itemCumple(c, false); }).join('') : '<p class="vacio">Sin más cumpleaños este mes.</p>') + '</div>';
  }
  function ranking(lista, campo) {
    if (!lista.length) return '<p class="cargando">Sin datos</p>';
    var max = Math.max.apply(null, lista.map(function (x) { return x[campo]; })) || 1;
    return lista.slice(0, 6).map(function (x) { return '<div class="rank"><span class="n">' + esc(x.nombre) + '</span><span class="b"><i style="width:' + Math.round(x[campo] / max * 100) + '%"></i></span><span class="v">' + (campo === 'total' ? pesos(x.total).replace('$ ', '$') : x.unidades + ' und') + '</span></div>'; }).join('');
  }
  var ACCION = { 'Pagada': 'Confirmar pago', 'Despachada': 'Marcar despachada', 'Entregada': 'Entregada y cobrada' };
  function etiqueta(v) { var cls = v.estado === 'Entregada' || v.estado === 'Pagada' ? 'ok' : v.estado === 'Despachada' ? 'desp' : 'pend'; return '<span class="tag ' + cls + '">' + esc(v.estado) + '</span>'; }
  function cargarTablero() {
    $('#tablero').innerHTML = '<p class="cargando">Cargando…</p>';
    api({ accion: 'tablero' }).then(pintarTablero).catch(function (err) { $('#tablero').innerHTML = '<p class="cargando">' + esc(err.message) + '</p>'; });
  }
  function pesosCorto(n) {
    n = Math.round(Number(n) || 0);
    if (n <= 0) return '$0';
    if (n < 1000) return '$' + n;
    if (n < 1000000) {
      var k = n / 1000, t = k >= 100 ? Math.round(k) : Math.round(k * 10) / 10;
      return '$' + String(t).replace('.', ',') + 'k';
    }
    var m = Math.round(n / 1e5) / 10;
    return '$' + String(m >= 10 ? Math.round(m) : m).replace('.', ',') + ' M';
  }
  function ticksEje(max) {
    max = Math.max(Number(max) || 0, 0);
    if (max === 0) return { top: 1, ticks: [0, 1] };
    var raw = max / 3, exp = Math.pow(10, Math.floor(Math.log(raw) / Math.log(10))), n = raw / exp, step;
    if (n <= 1) step = exp;
    else if (n <= 2) step = 2 * exp;
    else if (n <= 2.5) step = 2.5 * exp;
    else if (n <= 5) step = 5 * exp;
    else step = 10 * exp;
    var top = Math.ceil(max / step) * step, ticks = [], v;
    for (v = 0; v <= top + step / 2; v += step) ticks.push(v);
    return { top: top, ticks: ticks };
  }
  function htmlGrafVentas(dias, hoyIso) {
    dias = dias || [];
    var n = dias.length, i, d, tot = 0, best = null, max = 0;
    for (i = 0; i < n; i++) {
      d = dias[i]; tot += d.total;
      if (d.total > max) max = d.total;
      if (d.total > 0 && (!best || d.total >= best.total)) best = d;
    }
    var eje = ticksEje(max), meses = [];
    for (i = 0; i < n; i++) {
      var parts = String(dias[i].dia).split('-'), mesN = Number(parts[1]), nom = MESES[mesN - 1].slice(0, 3);
      if (!meses.length || meses[meses.length - 1].m !== mesN) meses.push({ m: mesN, nom: nom, from: i + 1, to: i + 1 });
      else meses[meses.length - 1].to = i + 1;
    }
    var h = '<div class="panel graf-panel"><h3>Ventas últimos ' + n + ' días</h3>';
    h += '<div class="graf-resumen"><span><small>Total</small><b>' + pesos(tot) + '</b></span>';
    h += '<span><small>Mejor día</small><b>' + (best ? (Number(best.dia.slice(8)) + ' ' + MESES[Number(best.dia.slice(5, 7)) - 1].slice(0, 3) + ' · ' + pesosCorto(best.total)) : '—') + '</b></span>';
    h += '<span><small>Promedio</small><b>' + pesosCorto(n ? tot / n : 0) + ' / día</b></span></div>';
    if (n > 16) h += '<p class="graf-hint">Desliza para ver los ' + n + ' días →</p>';
    h += '<div class="graf"><div class="graf-eje">';
    for (i = 0; i < eje.ticks.length; i++) h += '<span style="bottom:' + (eje.ticks[i] / eje.top * 100) + '%">' + (eje.ticks[i] === 0 ? '$0' : pesosCorto(eje.ticks[i])) + '</span>';
    h += '</div><div class="graf-scroll"><div class="graf-lienzo" style="--n:' + n + '">';
    h += '<div class="graf-plot"><div class="graf-grid">';
    for (i = 0; i < eje.ticks.length; i++) h += '<i style="bottom:' + (eje.ticks[i] / eje.top * 100) + '%"></i>';
    h += '</div><div class="graf-barras">';
    for (i = 0; i < n; i++) {
      d = dias[i];
      var diaN = Number(String(d.dia).slice(8)), mesNom = MESES[Number(String(d.dia).slice(5, 7)) - 1];
      var esHoy = d.dia === hoyIso, pct = eje.top ? Math.round(d.total / eje.top * 1000) / 10 : 0;
      var wd = new Date(d.dia + 'T12:00:00-05:00').toLocaleDateString('es-CO', { weekday: 'long', timeZone: 'America/Bogota' });
      var tip = esc(wd + ' ' + diaN + ' de ' + mesNom + (esHoy ? ' (hoy)' : '') + ' · ' + pesos(d.total));
      h += '<button type="button" class="gbar' + (esHoy ? ' hoy' : '') + (d.total <= 0 ? ' cero' : '') + '" data-tip="' + tip + '" aria-label="' + tip + '">';
      h += '<span class="gbar-val">' + (d.total <= 0 ? '—' : pesosCorto(d.total)) + '</span>';
      h += '<span class="gbar-col" style="height:' + (d.total > 0 ? Math.max(pct, 4) : 1.5) + '%"></span></button>';
    }
    h += '</div></div><div class="graf-fechas">';
    for (i = 0; i < n; i++) h += '<span' + (dias[i].dia === hoyIso ? ' class="hoy"' : '') + '>' + Number(String(dias[i].dia).slice(8)) + '</span>';
    h += '</div><div class="graf-meses">';
    for (i = 0; i < meses.length; i++) h += '<span style="grid-column:' + meses[i].from + ' / ' + (meses[i].to + 1) + '">' + meses[i].nom + '</span>';
    h += '</div></div></div></div><div class="graf-tip" hidden></div></div>';
    return h;
  }
  function activarGrafica(root) {
    var panel = $('.graf-panel', root); if (!panel) return;
    var tip = $('.graf-tip', panel);
    var cerrar = function () { tip.hidden = true; $$('.gbar.on', panel).forEach(function (b) { b.classList.remove('on'); }); };
    panel.onclick = function (e) {
      var b = e.target.closest ? e.target.closest('.gbar') : null;
      if (!b || !panel.contains(b)) { cerrar(); return; }
      e.preventDefault();
      if (b.classList.contains('on')) { cerrar(); return; }
      cerrar();
      b.classList.add('on');
      tip.textContent = b.getAttribute('data-tip');
      tip.hidden = false;
      var gr = panel.getBoundingClientRect(), br = b.getBoundingClientRect();
      var tw = tip.offsetWidth, th = tip.offsetHeight;
      var left = br.left + br.width / 2 - gr.left - tw / 2;
      tip.style.left = Math.min(Math.max(8, left), gr.width - tw - 8) + 'px';
      tip.style.top = Math.max(8, br.top - gr.top - th - 8) + 'px';
    };
    var sc = $('.graf-scroll', panel);
    if (sc) sc.addEventListener('scroll', cerrar, { passive: true });
  }

  function htmlFranjaPromo() {
    var a = PROMO.promoActiva, txt = PROMO.promoTexto || '', pct = PROMO.promoDescuentoPct || 0, alcance = PROMO.promoAlcance || 'todos';
    var h = '<div class="panel promo-card" id="promo-card"><h3>Franja de promoción</h3>';
    h += '<label class="switch"><input type="checkbox" id="promo-activa"' + (a ? ' checked' : '') + '> Promoción activa</label>';
    h += '<label class="mini" for="promo-texto">Texto de la cinta (máx. 80)</label>';
    h += '<textarea class="campo" id="promo-texto" maxlength="80" rows="3" placeholder="Temporada decembrina: 10 % de descuento en toda la tienda">' + esc(txt) + '</textarea>';
    h += '<p class="mini-n" id="promo-texto-n">' + txt.length + ' / 80</p>';
    h += '<div class="franja-promo preview" id="promo-preview"' + (txt ? '' : ' hidden') + '>' + esc(txt) + '</div>';
    h += '<div class="fila2"><div><label class="mini" for="promo-pct">Descuento %</label>';
    h += '<input class="campo" id="promo-pct" type="number" inputmode="numeric" min="0" max="70" step="1" value="' + pct + '"></div>';
    h += '<div><label class="mini" for="promo-hasta">Hasta (opcional)</label>';
    h += '<input class="campo" id="promo-hasta" type="date" value="' + esc(PROMO.promoHasta || '') + '"></div></div>';
    h += '<label class="mini">Aplicar a</label><div class="chips" id="promo-alcance">';
    h += '<button type="button" class="chip' + (alcance !== 'seleccion' ? ' on' : '') + '" data-v="todos">Toda la tienda</button>';
    h += '<button type="button" class="chip' + (alcance === 'seleccion' ? ' on' : '') + '" data-v="seleccion">Prendas seleccionadas</button></div>';
    h += '<div class="promo-lista" id="promo-lista"' + (alcance === 'seleccion' ? '' : ' hidden') + '>';
    h += CAT.map(function (p) {
      var on = PROMO.promoProductos.indexOf(p.id) >= 0;
      return '<label class="promo-item"><input type="checkbox" value="' + esc(p.id) + '"' + (on ? ' checked' : '') + '>' +
        '<img src="' + img(p, p.colores[0].id, 'modelo', true) + '" alt="" width="40" height="54">' +
        '<span>' + esc(p.nombre) + '<small>' + pesos(p.precio) + '</small></span></label>';
    }).join('');
    h += '</div><button class="btn btn-oro" type="button" id="promo-guardar">Guardar promoción</button></div>';
    return h;
  }
  function activarFranjaPromo(root) {
    var card = $('#promo-card', root); if (!card) return;
    var texto = $('#promo-texto', card), prev = $('#promo-preview', card), n = $('#promo-texto-n', card);
    var lista = $('#promo-lista', card);
    function preview() {
      var v = texto.value.trim();
      n.textContent = texto.value.length + ' / 80';
      if (v) { prev.hidden = false; prev.textContent = v; } else { prev.hidden = true; prev.textContent = ''; }
    }
    texto.oninput = preview;
    $$('#promo-alcance .chip', card).forEach(function (b) {
      b.onclick = function () {
        $$('#promo-alcance .chip', card).forEach(function (x) { x.classList.toggle('on', x === b); });
        lista.hidden = b.getAttribute('data-v') !== 'seleccion';
      };
    });
    $('#promo-guardar', card).onclick = function () {
      var b = $('#promo-guardar', card);
      var alcance = ($('#promo-alcance .chip.on', card) || { getAttribute: function () { return 'todos'; } }).getAttribute('data-v');
      var ids = $$('#promo-lista input:checked', card).map(function (i) { return i.value; });
      var pct = parseInt($('#promo-pct', card).value, 10);
      if (isNaN(pct)) pct = 0;
      b.disabled = true; b.textContent = 'Guardando…';
      api({
        accion: 'guardarConfig',
        promoActiva: $('#promo-activa', card).checked,
        promoTexto: texto.value,
        promoDescuentoPct: pct,
        promoHasta: $('#promo-hasta', card).value,
        promoAlcance: alcance,
        promoProductos: ids
      }).then(function (j) {
        setPromo(j.config);
        aplicarPreciosPromo();
        toast('✔ Promoción actualizada' + (PROMO.promoVigente ? (PROMO.promoAlcance === 'seleccion' ? ' · ' + PROMO.promoProductos.length + ' prendas' : ' · toda la tienda') : ' · cinta oculta'));
      }).catch(function (err) { toast(err.message, 4000); })
        .then(function () { b.disabled = false; b.textContent = 'Guardar promoción'; });
    };
  }

  function pintarTablero(j) {
    var r = j.resumen, h = '';
    if (j.config) setPromo(j.config);
    h += '<button type="button" class="chip-cumple" id="ir-cumples"><span>🎂 <b>' + j.cumpleHoy.length + ' hoy</b> · ' + j.cumpleMes.length + ' este mes</span><span class="hint">Ver en Clientes ›</span></button>';
    h += htmlFranjaPromo();
    var k = function (t, o, cls) { return '<div class="kpi ' + (cls || '') + '"><span>' + t + '</span><b>' + pesos(o.total) + '</b><small>' + o.ventas + ' ventas · ' + o.unidades + ' und</small></div>'; };
    h += '<div class="kpis">' + k('Hoy', r.hoy, 'oro') + k('Esta semana', r.semana) + k('Este mes', r.mes) + k('Mes anterior', r.mesAnterior) + '</div>';
    var pc = j.porCobrar;
    h += '<div class="kpis"><div class="kpi"><span>Contraentregas por cobrar</span><b>' + pesos(pc.contraentrega.total) + '</b><small>' + pc.contraentrega.n + ' pedidos en Yopal</small></div>' +
      '<div class="kpi"><span>Anticipados sin pago</span><b>' + pesos(pc.anticipado.total) + '</b><small>' + pc.anticipado.n + ' (no despachar) · ' + pc.porDespachar.n + ' por despachar</small></div></div>';
    h += '<div class="panel"><h3>Pedidos en curso <small>' + j.pendientes.length + '</small></h3>' + (j.pendientes.length ? j.pendientes.map(function (v) {
      return '<div class="item"><div class="izq"><b>' + esc(v.cliente) + ' · ' + pesos(v.total) + '</b><small>' + esc(v.producto) + ' · ' + esc(v.color) + ' · ' + esc(v.talla) + '<br>' + esc(v.entrega) + (v.direccion ? ' · ' + esc(v.direccion) : '') + ' · ' + esc(v.medio) + '</small>' + etiqueta(v) + '</div>' +
        '<div class="der"><button class="btn btn-oro btn-sm" type="button" data-id="' + v.id + '" data-est="' + v.siguiente + '">' + ACCION[v.siguiente] + '</button></div></div>';
    }).join('') : '<p class="cargando">No hay pedidos pendientes.</p>') + '</div>';
    h += htmlGrafVentas(j.dias, j.hoy);
    h += '<div class="panel"><h3>Prendas más vendidas <small>60 días</small></h3>' + ranking(j.productos, 'unidades') + '</div>';
    h += '<div class="panel"><h3>Tallas más vendidas <small>60 días</small></h3>' + ranking(j.tallas, 'unidades') + '</div>';
    h += '<div class="panel"><h3>Colores más vendidos</h3>' + ranking(j.colores, 'unidades') + '</div>';
    h += '<div class="panel"><h3>Medios de pago</h3>' + ranking(j.medios, 'total') + '</div>';
    h += '<div class="panel"><h3>Tipo de entrega</h3>' + ranking(j.entregas, 'total') + '</div>';
    h += '<div class="panel"><h3>Últimas ventas</h3>' + j.ultimas.map(function (v) {
      return '<div class="item"><div class="izq"><b>' + esc(v.cliente) + '</b><small>' + fechaCorta(v.fecha) + ' · ' + esc(v.producto) + ' · ' + esc(v.color) + ' · ' + esc(v.talla) + (v.cantidad > 1 ? ' · ' + v.cantidad + ' und' : '') + '</small></div><div class="der" style="flex-direction:column;align-items:flex-end;gap:0"><b>' + pesos(v.total) + '</b>' + etiqueta(v) + '</div></div>';
    }).join('') + '</div>';
    h += '<div class="panel"><h3>Mejores clientas <small>' + j.totalClientes + ' en total</small></h3>' + j.topClientes.map(function (c) {
      return '<div class="item"><div class="izq"><b>' + esc(c.nombre) + '</b><small>' + c.compras + ' compras · ' + pesos(c.total) + (c.dia ? ' · cumple ' + c.dia + ' ' + MESES[c.mes - 1].slice(0, 3) : '') + '</small></div><div class="der">' +
        (c.celular ? '<a class="btn-ico" target="_blank" rel="noopener" aria-label="WhatsApp" href="' + waCliente(c.celular, 'Hola, ' + primer(c.nombre) + '. Te saluda Samuel de ' + C.NEGOCIO + '. ') + '">' + ICO_WA + '</a>' : '') + '</div></div>';
    }).join('') + '</div>';
    h += '<p style="text-align:center;color:var(--gris);font-size:13px">Actualizado: ' + fechaCorta(j.generado) + ' · <a href="#" id="recargar">Actualizar</a></p>';
    var t = $('#tablero'); t.innerHTML = h;
    $('#ir-cumples').onclick = function () { pestana('clientes'); };
    activarGrafica(t);
    activarFranjaPromo(t);
    $('#recargar').onclick = function (e) { e.preventDefault(); cargarTablero(); };
    $$('[data-est]', t).forEach(function (b) {
      b.onclick = function () {
        var est = b.getAttribute('data-est');
        if (!confirm(est === 'Entregada' ? '¿Confirmar que se entregó la prenda y se recibió el pago total?' : est === 'Pagada' ? '¿Confirmar que se recibió el pago total?' : '¿Marcar el pedido como despachado?')) return;
        b.disabled = true; b.textContent = 'Guardando…';
        api({ accion: 'actualizarEstado', id: b.getAttribute('data-id'), estado: est }).then(function () { toast('✔ Pedido actualizado: ' + est); cargarTablero(); })
          .catch(function (err) { toast(err.message, 4000); b.disabled = false; b.textContent = ACCION[est]; });
      };
    });
  }

  // Clientes (mini CRM)
  function pintarClientes() {
    var g = agruparCumples(CLIENTES), celHoy = {}, celMes = {};
    g.hoy.forEach(function (c) { celHoy[c.celular || c.nombre] = 1; });
    g.mes.forEach(function (c) { celMes[c.celular || c.nombre] = 1; });
    $('#bloque-cumple').innerHTML = htmlBloqueCumple(g);
    var q = $('#buscar').value.trim().toLowerCase(), qd = q.replace(/\D/g, '');
    var lista = CLIENTES.filter(function (c) { return !q || c.nombre.toLowerCase().indexOf(q) >= 0 || (qd && c.celular.indexOf(qd) >= 0); });
    $('#lista-cli').innerHTML = '<div class="panel"><h3>Clientas <small>' + lista.length + '</small></h3>' + (lista.length ? lista.map(function (c) {
      var k = c.celular || c.nombre, badge = celHoy[k] ? '<span class="badge-cumple hoy">🎂 hoy</span>' : celMes[k] ? '<span class="badge-cumple">🎂 este mes</span>' : '';
      return '<div class="item"><div class="izq"><b>' + esc(c.nombre) + badge + '</b><small>' + esc(c.celular || 'sin celular') + (c.dia ? ' · 🎂 ' + c.dia + ' ' + MESES[c.mes - 1].slice(0, 3) : '') +
        ' · tallas ' + esc(c.tallaSup || '—') + ' / ' + esc(c.tallaJean || '—') + '<br>' + c.compras + ' compras · ' + pesos(c.total) + (c.ultima ? ' · última ' + c.ultima.slice(8) + '/' + c.ultima.slice(5, 7) : '') +
        (c.preferencias ? '<br>' + esc(c.preferencias) : '') + '</small></div><div class="der">' +
        (c.celular ? '<a class="btn-ico" target="_blank" rel="noopener" aria-label="WhatsApp" href="' + waCliente(c.celular, 'Hola, ' + primer(c.nombre) + '. Te saluda Samuel de ' + C.NEGOCIO + '. ') + '">' + ICO_WA + '</a>' : '') +
        '<button class="btn-ed" type="button" data-cel="' + esc(c.celular) + '">Editar</button></div></div>';
    }).join('') : '<p class="cargando">Sin resultados</p>') + '</div>';
    $$('[data-cel]', $('#lista-cli')).forEach(function (b) { b.onclick = function () { editarCliente(CLIENTES.filter(function (c) { return c.celular === b.getAttribute('data-cel'); })[0]); }; });
  }
  $('#buscar').oninput = pintarClientes;
  function editarCliente(c) {
    var f = $('#form-cliente'); f.hidden = false; $('#fc-titulo').textContent = c ? 'Editar clienta' : 'Nueva clienta';
    $('#fc-nombre').value = c ? c.nombre : ''; $('#fc-celular').value = c ? c.celular : ''; $('#fc-celular').readOnly = !!c;
    $('#fc-dia').value = c && c.dia ? c.dia : ''; $('#fc-mes').value = c && c.mes ? c.mes : ''; $('#fc-sup').value = c ? c.tallaSup : ''; $('#fc-jean').value = c ? c.tallaJean : ''; $('#fc-pref').value = c ? c.preferencias : '';
    f.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  $('#btn-nuevo-cliente').onclick = function () { editarCliente(null); };
  $('#fc-cancelar').onclick = function () { $('#form-cliente').hidden = true; };
  $('#form-cliente').onsubmit = function (e) {
    e.preventDefault(); var b = $('#fc-guardar'); b.disabled = true;
    api({ accion: 'guardarCliente', nombre: $('#fc-nombre').value, celular: $('#fc-celular').value, cumpleDia: $('#fc-dia').value, cumpleMes: $('#fc-mes').value,
      tallaSup: $('#fc-sup').value, tallaJean: $('#fc-jean').value, preferencias: $('#fc-pref').value })
      .then(function (j) { toast(j.nuevo ? '✔ Clienta creada' : '✔ Datos actualizados'); $('#form-cliente').hidden = true; return cargarClientes(); })
      .catch(function (err) { toast(err.message, 4000); }).then(function () { b.disabled = false; });
  };
  calcular(); mostrar();
})();
