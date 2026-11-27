
const API = 'https://dog.ceo/api';

let imagenes = [];
let razas = [];
let razaElegida = '';
let cargando = false;
let error = null;
let tiempoCarga = null;

const MAX_IMAGENES = 100;
const LIMITE_LENTO = 3000;

let ultimaAccion = 'cargar';
let controlador = null;

const selectRaza = document.getElementById('filtro-raza');
const divMensaje = document.getElementById('mensaje');
const pContador = document.getElementById('contador');
const divGaleria = document.getElementById('galeria');
const btnMas = document.getElementById('btn-mas');

function capitalizar(texto) {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

function razaDeUrl(url) {
  return url.split('/breeds/')[1].split('/')[0];
}

function pedir(url, signal) {
  return fetch(url, { signal: signal })
    .then(function (res) {
      if (!res.ok) {
        throw new Error('La API respondió con el código ' + res.status);
      }

      return res.json();
    })
    .then(function (datos) {
      if (datos.status !== 'success') {
        throw new Error('La API devolvió un estado distinto de success');
      }

      return datos.message;
    });
}

function urlImagenes(cantidad) {
  if (razaElegida === '') {
    return API + '/breeds/image/random/' + cantidad;
  }

  return API + '/breed/' + razaElegida + '/images/random/' + cantidad;
}

function renderMensaje() {
  divMensaje.innerHTML = '';

  if (cargando) {
    const p = document.createElement('p');
    p.setAttribute('role', 'status');
    p.textContent = 'Cargando imágenes...';
    divMensaje.appendChild(p);
  }

  if (error) {
    const caja = document.createElement('div');
    caja.setAttribute('role', 'alert');

    const p = document.createElement('p');
    p.textContent = error;

    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'border px-3 py-1 mt-1';
    b.textContent = 'Reintentar';
    b.addEventListener('click', reintentar);

    caja.appendChild(p);
    caja.appendChild(b);
    divMensaje.appendChild(caja);
  }
}

function renderGaleria() {
  divGaleria.innerHTML = '';

  imagenes.forEach(function (url) {
    const raza = razaDeUrl(url);

    const figura = document.createElement('figure');
    const img = document.createElement('img');

    img.src = url;
    img.alt = 'Perro de raza ' + raza;
    img.loading = 'lazy';
    img.className = 'w-full h-48 object-cover';

    const pie = document.createElement('figcaption');
    pie.textContent = capitalizar(raza);

    figura.appendChild(img);
    figura.appendChild(pie);
    divGaleria.appendChild(figura);
  });
}

function renderContador() {
  const nombre = razaElegida === '' ? 'Todas' : capitalizar(razaElegida);

  let texto = imagenes.length + ' imágenes · raza: ' + nombre;

  if (tiempoCarga !== null) {
    texto += ' · última carga: ' + tiempoCarga + ' ms';

    if (tiempoCarga > LIMITE_LENTO) {
      texto += ' (lenta)';
    }
  }

  if (imagenes.length >= MAX_IMAGENES) {
    texto += ' · máximo de ' + MAX_IMAGENES + ' imágenes alcanzado';
  }

  pContador.textContent = texto;
}

function renderSelector() {
  selectRaza.length = 1;

  razas.forEach(function (raza) {
    const op = document.createElement('option');

    op.value = raza;
    op.textContent = capitalizar(raza);

    selectRaza.appendChild(op);
  });

  selectRaza.value = razaElegida;
}

function render() {
  renderMensaje();
  renderContador();
  renderGaleria();

  btnMas.disabled = cargando || imagenes.length >= MAX_IMAGENES;
}

function cargarImagenes() {
  ultimaAccion = 'cargar';

  if (controlador) controlador.abort();

  const miControlador = new AbortController();
  controlador = miControlador;

  cargando = true;
  error = null;
  imagenes = [];

  render();

  const inicio = Date.now();

  pedir(urlImagenes(50), miControlador.signal)
    .then(function (lista) {
      tiempoCarga = Date.now() - inicio;
      imagenes = Array.isArray(lista) ? lista : [lista];
    })
    .catch(function (err) {
      if (err.name === 'AbortError') return;

      error = 'No se pudieron cargar las imágenes. ' + err.message;
    })
    .finally(function () {
      if (controlador !== miControlador) return;

      cargando = false;
      render();
    });
}

function traerMas() {
  ultimaAccion = 'agregar';

  if (controlador) controlador.abort();

  const miControlador = new AbortController();
  controlador = miControlador;

  cargando = true;
  error = null;

  render();

  const inicio = Date.now();

  pedir(urlImagenes(5), miControlador.signal)
    .then(function (lista) {
      tiempoCarga = Date.now() - inicio;

      const nuevas = (Array.isArray(lista) ? lista : [lista])
        .filter(function (url) {
          return !imagenes.includes(url);
        });

      imagenes = imagenes.concat(nuevas).slice(0, MAX_IMAGENES);
    })
    .catch(function (err) {
      if (err.name === 'AbortError') return;

      error = 'No se pudieron traer más imágenes. ' + err.message;
    })
    .finally(function () {
      if (controlador !== miControlador) return;

      cargando = false;
      render();
    });
}

function cargarRazas() {
  pedir(API + '/breeds/list/all')
    .then(function (objeto) {
      razas = Object.keys(objeto).sort();
      renderSelector();
    })
    .catch(function (err) {
      ultimaAccion = 'razas';

      error = 'No se pudo cargar la lista de razas. ' + err.message;

      renderMensaje();
    });
}

function reintentar() {
  if (ultimaAccion === 'agregar') {
    traerMas();
  } else if (ultimaAccion === 'razas') {
    error = null;
    renderMensaje();
    cargarRazas();
  } else {
    cargarImagenes();
  }
}

selectRaza.addEventListener('change', function () {
  razaElegida = selectRaza.value;
  cargarImagenes();
});

btnMas.addEventListener('click', traerMas);

cargarRazas();
cargarImagenes();
