
document.addEventListener("DOMContentLoaded", () => {

const recuerdos = window.LunivaRecuerdos;
const pantalla = document.getElementById("content");

if (!recuerdos || !pantalla) return;

const mostrarAnterior = window.show;

let vista = 0;
let urls = [];

function limpiar() {

urls.forEach(url => URL.revokeObjectURL(url));
urls = [];

return ++vista;

}

function escapar(valor) {

const elemento = document.createElement("div");
elemento.textContent = String(valor ?? "");

return elemento.innerHTML;

}

function fechaBonita(fecha) {

if (!fecha) return "Sin fecha";

return fecha.split("-").reverse().join("/");

}

function error(e) {

alert(e.message || "No se ha podido completar la operación");

}

window.show = function(pagina) {

limpiar();

if (pagina === "recuerdos") {

mostrarRecuerdos();
return;

}

if (pagina === "tiempo") {

mostrarTiempo();
return;

}

mostrarAnterior(pagina);

};

async function mostrarRecuerdos(filtro = "todos") {

const actual = limpiar();

window.scrollTo(0, 0);

pantalla.innerHTML = "<p>Cargando tus recuerdos...</p>";

try {

await recuerdos.sincronizarAventuras();

const albumes = filtro === "favoritos"
? await recuerdos.obtenerFavoritos()
: await recuerdos.obtenerAlbumes();

if (actual !== vista) return;

pantalla.innerHTML = `

<div class="hero">

<h2>❤️ Mis recuerdos</h2>

<p>Momentos que merecen durar para siempre.</p>

</div>

<button class="primary" onclick="nuevoRecuerdo()">

＋ Crear un recuerdo

</button>

<div class="grid">

<button class="tile" style="background:#FFD9D1"
onclick="verTodosRecuerdos()">

<span class="emoji">📸</span>
Todos mis álbumes

</button>

<button class="tile" style="background:#FFE5A3"
onclick="verFavoritosRecuerdos()">

<span class="emoji">⭐</span>
Mis favoritos

</button>

</div>

<button class="primary" style="background:#C5F5EF"
onclick="show('tiempo')">

⏳ Máquina del tiempo

</button>

<h3>${filtro === "favoritos" ? "⭐ Favoritos" : "📚 Nuestros álbumes"}</h3>

${albumes.length ? albumes.map(album => `

<div class="panel">

<div id="portada-${album.id}"></div>

<h3>${album.favorito ? "⭐ " : ""}${escapar(album.titulo)}</h3>

<p>📍 ${escapar(album.destino || "Sin ubicación")}</p>

<p>📅 ${escapar(fechaBonita(album.fecha))}</p>

<button class="primary"
onclick="abrirRecuerdo('${album.id}')">

❤️ Revivir este momento

</button>

</div>

`).join("") : `

<div class="panel">

<p>Todavía no hay álbumes en esta sección.</p>

<p>¡Los mejores recuerdos están por llegar!</p>

</div>

`}

<button class="primary" onclick="show('inicio')">

Volver al inicio

</button>

`;

for (const album of albumes) {

const archivos = await recuerdos.obtenerArchivos(album.id);

if (actual !== vista) return;

const foto = archivos.find(a => a.tipo.startsWith("image/"));

const portada = document.getElementById("portada-" + album.id);

if (foto && portada) {

const url = URL.createObjectURL(foto.blob);

urls.push(url);

const imagen = document.createElement("img");

imagen.src = url;
imagen.alt = "Portada del álbum";
imagen.style.cssText = "width:100%;height:180px;object-fit:cover;border-radius:18px";

portada.appendChild(imagen);

}

}

} catch (e) {

if (actual === vista) {

pantalla.innerHTML = "<div class='panel'>No se han podido cargar los recuerdos.</div>";

error(e);

}

}

}

window.verTodosRecuerdos = () => mostrarRecuerdos();

window.verFavoritosRecuerdos = () => mostrarRecuerdos("favoritos");

window.nuevoRecuerdo = function() {

limpiar();

window.scrollTo(0, 0);

pantalla.innerHTML = `

<div class="hero">

<h2>✨ Un nuevo recuerdo</h2>

<p>No todos los momentos especiales necesitan un plan.</p>

</div>

<div class="panel">

<label>Nombre del recuerdo</label>

<input id="recTitulo" placeholder="Un día inolvidable">

<label>Lugar</label>

<input id="recDestino" placeholder="¿Dónde ocurrió?">

<label>Fecha</label>

<input id="recFecha" type="date">

<button class="primary" onclick="crearRecuerdo()">

❤️ Crear álbum

</button>

</div>

<button class="primary" onclick="show('recuerdos')">

Volver

</button>

`;

};

window.crearRecuerdo = async function() {

const titulo = document.getElementById("recTitulo").value.trim();

const destino = document.getElementById("recDestino").value.trim();

const fecha = document.getElementById("recFecha").value;

if (!titulo) {

return alert("Escribe un nombre para tu recuerdo");

}

try {

const album = await recuerdos.crearAlbum(titulo, destino, fecha);

abrirRecuerdo(album.id);

} catch (e) {

error(e);

}

};

window.abrirRecuerdo = async function(id) {

const actual = limpiar();

window.scrollTo(0, 0);

pantalla.innerHTML = "<p>Abriendo tu álbum...</p>";

try {

const album = await recuerdos.obtenerAlbum(id);

const archivos = await recuerdos.obtenerArchivos(id);

if (actual !== vista) return;

if (!album) return mostrarRecuerdos();

pantalla.innerHTML = `

<button class="primary" onclick="show('recuerdos')">

← Mis recuerdos

</button>

<div class="hero" style="margin-top:15px">

<h2>${escapar(album.titulo)}</h2>

<p>📍 ${escapar(album.destino || "Sin ubicación")}</p>

<p>📅 ${escapar(fechaBonita(album.fecha))}</p>

<button class="primary" style="background:#FFD45C"
onclick="favoritoRecuerdo('${id}')">

${album.favorito ? "⭐ Quitar de favoritos" : "☆ Añadir a favoritos"}

</button>

</div>

<div class="panel">

<h3>📖 Nuestra historia</h3>

<textarea id="recHistoria" rows="6"
placeholder="¿Qué hizo especial este día?">${escapar(album.historia)}</textarea>

<button class="primary" onclick="guardarHistoriaRecuerdo('${id}')">

Guardar nuestra historia

</button>

</div>

<div class="panel">

<h3>📸 Captura el momento</h3>

<div class="grid">

<button class="tile" style="background:#FFD9D1"
onclick="document.getElementById('recCamara').click()">

<span class="emoji">📷</span>
Hacer foto

</button>

<button class="tile" style="background:#C5F5EF"
onclick="document.getElementById('recVideo').click()">

<span class="emoji">🎥</span>
Grabar vídeo

</button>

</div>

<input id="recCamara" type="file" accept="image/*"
capture="environment" hidden
onchange="subirRecuerdos('${id}',this)">

<input id="recVideo" type="file" accept="video/*"
capture="environment" hidden
onchange="subirRecuerdos('${id}',this)">

<input id="recGaleria" type="file"
accept="image/*,video/*" multiple hidden
onchange="subirRecuerdos('${id}',this)">

<button class="primary"
onclick="document.getElementById('recGaleria').click()">

🖼️ Añadir desde la galería

</button>

<p id="recEstado"></p>

<small>Máximo 100 MB por archivo. Almacenamiento local.</small>

</div>

<h3>🌈 Nuestros momentos (${archivos.length})</h3>

<div id="recArchivos"></div>

${!album.aventuraId ? `

<button class="primary" style="background:#FFD9D1"
onclick="borrarAlbumRecuerdo('${id}')">

🗑️ Eliminar álbum

</button>

` : `

<div class="panel">

<small>Este álbum está vinculado a una aventura vivida.</small>

</div>

`}

`;

const contenedor = document.getElementById("recArchivos");

if (!archivos.length) {

contenedor.innerHTML = "<p>Añade tu primera fotografía o vídeo.</p>";

}

for (const archivo of archivos) {

const url = URL.createObjectURL(archivo.blob);

urls.push(url);

const tarjeta = document.createElement("div");

tarjeta.className = "panel";

const esFoto = archivo.tipo.startsWith("image/");

const medio = document.createElement(esFoto ? "img" : "video");

medio.src = url;

medio.style.cssText = "width:100%;max-height:420px;object-fit:contain;border-radius:15px";

if (esFoto) {

medio.alt = archivo.nombre;
medio.loading = "lazy";

} else {

medio.controls = true;
medio.playsInline = true;
medio.preload = "metadata";

}

tarjeta.appendChild(medio);

const nombre = document.createElement("p");

nombre.textContent = archivo.nombre;

tarjeta.appendChild(nombre);

const descargar = document.createElement("a");

descargar.href = url;
descargar.download = archivo.nombre;
descargar.textContent = "⬇️ Descargar original";

tarjeta.appendChild(descargar);

const borrar = document.createElement("button");

borrar.className = "primary";
borrar.style.background = "#FFD9D1";
borrar.textContent = "🗑️ Eliminar recuerdo";

borrar.onclick = () => borrarArchivoRecuerdo(id, archivo.id);

tarjeta.appendChild(borrar);

contenedor.appendChild(tarjeta);

}

} catch (e) {

if (actual === vista) error(e);

}

};

window.guardarHistoriaRecuerdo = async function(id) {

try {

await recuerdos.guardarHistoria(
id,
document.getElementById("recHistoria").value
);

alert("❤️ Nuestra historia ha sido guardada");

} catch (e) {

error(e);

}

};

window.favoritoRecuerdo = async function(id) {

try {

await recuerdos.guardarHistoria(
id,
document.getElementById("recHistoria").value
);

await recuerdos.cambiarFavorito(id);

abrirRecuerdo(id);

} catch (e) {

error(e);

}

};

window.subirRecuerdos = async function(id, input) {

const archivos = Array.from(input.files || []);

if (!archivos.length) return;

const actual = vista;

const estado = document.getElementById("recEstado");

const historia = document.getElementById("recHistoria").value;

const botones = pantalla.querySelectorAll("button");

botones.forEach(b => b.disabled = true);

let guardados = 0;

try {

await recuerdos.guardarHistoria(id, historia);

for (const archivo of archivos) {

if (estado) {

estado.textContent = "Guardando " + (guardados + 1) + " de " + archivos.length + "...";

}

await recuerdos.agregarArchivo(id, archivo);

guardados++;

}

} catch (e) {

alert("Archivos guardados: " + guardados + ". " + (e.message || "No hay espacio suficiente o ha ocurrido un error"));

} finally {

botones.forEach(b => b.disabled = false);

if (actual === vista) abrirRecuerdo(id);

}

};

window.borrarArchivoRecuerdo = async function(albumId, archivoId) {

if (!confirm("¿Eliminar este archivo del álbum?")) return;

try {

await recuerdos.guardarHistoria(
albumId,
document.getElementById("recHistoria").value
);

await recuerdos.eliminarArchivo(archivoId);

abrirRecuerdo(albumId);

} catch (e) {

error(e);

}

};

window.borrarAlbumRecuerdo = async function(id) {

if (!confirm("¿Eliminar este álbum y todos sus recuerdos?")) return;

try {

await recuerdos.eliminarAlbum(id);

mostrarRecuerdos();

} catch (e) {

error(e);

}

};

async function mostrarTiempo() {

const actual = limpiar();

window.scrollTo(0, 0);

pantalla.innerHTML = "<p>Buscando recuerdos del pasado...</p>";

try {

await recuerdos.sincronizarAventuras();

const albumes = await recuerdos.maquinaDelTiempo();

if (actual !== vista) return;

pantalla.innerHTML = `

<div class="hero">

<h2>⏳ Máquina del tiempo</h2>

<p>Hay momentos que merecen vivirse más de una vez.</p>

</div>

<h3>✨ Un día como hoy</h3>

${albumes.length ? albumes.map(album => `

<div class="panel">

<h3>${escapar(album.titulo)}</h3>

<p>📅 ${escapar(fechaBonita(album.fecha))}</p>

<p>📍 ${escapar(album.destino)}</p>

<button class="primary"
onclick="abrirRecuerdo('${album.id}')">

❤️ Volver a vivirlo

</button>

</div>

`).join("") : `

<div class="panel">

<p>Todavía no tienes recuerdos de un día como hoy en años anteriores.</p>

<p>Hoy puedes crear uno para tu futuro.</p>

</div>

`}

<button class="primary" onclick="show('recuerdos')">

Ver todos mis recuerdos

</button>

`;

} catch (e) {

if (actual === vista) error(e);

}

}

});
