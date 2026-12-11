
window.LunivaRecuerdos = (() => {

const nombreDB = "luniva_recuerdos";
const versionDB = 1;

function conectar() {

return new Promise((resolve, reject) => {

const solicitud = indexedDB.open(nombreDB, versionDB);

solicitud.onupgradeneeded = () => {

const db = solicitud.result;

if (!db.objectStoreNames.contains("albumes")) {

db.createObjectStore("albumes", {
keyPath: "id"
});

}

if (!db.objectStoreNames.contains("archivos")) {

const archivos = db.createObjectStore("archivos", {
keyPath: "id"
});

archivos.createIndex("albumId", "albumId", {
unique: false
});

}

};

solicitud.onsuccess = () => resolve(solicitud.result);

solicitud.onerror = () => reject(solicitud.error);

});

}

async function operar(almacen, modo, accion) {

const db = await conectar();

return new Promise((resolve, reject) => {

const transaccion = db.transaction(almacen, modo);

let solicitud;

try {

solicitud = accion(transaccion.objectStore(almacen));

} catch (error) {

transaccion.abort();
db.close();
reject(error);
return;

}

transaccion.oncomplete = () => {

const resultado = solicitud.result;
db.close();
resolve(resultado);

};

transaccion.onerror = () => {

db.close();
reject(transaccion.error);

};

transaccion.onabort = () => {

db.close();
reject(transaccion.error || new Error("Operación cancelada"));

};

});

}

async function obtenerAlbumes() {

const albumes = await operar(
"albumes",
"readonly",
store => store.getAll()
);

return albumes.sort((a, b) =>
String(b.fecha).localeCompare(String(a.fecha))
);

}

async function obtenerAlbum(id) {

return operar(
"albumes",
"readonly",
store => store.get(id)
);

}

async function guardarAlbum(album) {

return operar(
"albumes",
"readwrite",
store => store.put(album)
);

}

function fechaActual() {

const hoy = new Date();

return [
hoy.getFullYear(),
String(hoy.getMonth() + 1).padStart(2, "0"),
String(hoy.getDate()).padStart(2, "0")
].join("-");

}

async function crearAlbum(
titulo,
destino = "",
fecha = "",
aventuraId = null
) {

if (!String(titulo).trim()) {

throw new Error("Escribe un nombre para tu recuerdo");

}

const id = aventuraId
? "aventura_" + aventuraId
: crypto.randomUUID();

const existente = await obtenerAlbum(id);

if (existente) return existente;

const album = {

id,
aventuraId,
titulo: String(titulo).trim(),
destino,
fecha: fecha || fechaActual(),
historia: "",
favorito: false,
creado: new Date().toISOString()

};

await guardarAlbum(album);

return album;

}

async function sincronizarAventuras() {

if (!window.LunivaAventuras) return [];

const aventuras = window.LunivaAventuras.obtener();

for (const aventura of aventuras) {

if (aventura.estado === "vivida") {

await crearAlbum(
aventura.titulo,
aventura.destino,
aventura.fecha,
aventura.id
);

}

}

return obtenerAlbumes();

}

async function guardarHistoria(id, historia) {

const album = await obtenerAlbum(id);

if (!album) {

throw new Error("No se encuentra el álbum");

}

album.historia = String(historia);

await guardarAlbum(album);

return album;

}

async function cambiarFavorito(id) {

const album = await obtenerAlbum(id);

if (!album) {

throw new Error("No se encuentra el álbum");

}

album.favorito = !album.favorito;

await guardarAlbum(album);

return album;

}

async function agregarArchivo(albumId, archivo) {

const album = await obtenerAlbum(albumId);

if (!album) {

throw new Error("No se encuentra el álbum");

}

if (!archivo || !archivo.size) {

throw new Error("El archivo está vacío");

}

if (
!archivo.type.startsWith("image/") &&
!archivo.type.startsWith("video/")
) {

throw new Error("Selecciona una fotografía o un vídeo");

}

const limite = 100 * 1024 * 1024;

if (archivo.size > limite) {

throw new Error("El archivo supera los 100 MB");

}

const recuerdo = {

id: crypto.randomUUID(),
albumId,
nombre: archivo.name,
tipo: archivo.type,
tamano: archivo.size,
fecha: new Date().toISOString(),
blob: archivo

};

await operar(
"archivos",
"readwrite",
store => store.put(recuerdo)
);

return recuerdo;

}

async function obtenerArchivos(albumId) {

const archivos = await operar(
"archivos",
"readonly",
store => store.index("albumId").getAll(albumId)
);

return archivos.sort((a, b) =>
b.fecha.localeCompare(a.fecha)
);

}

async function eliminarArchivo(id) {

return operar(
"archivos",
"readwrite",
store => store.delete(id)
);

}

async function eliminarAlbum(id) {

const db = await conectar();

return new Promise((resolve, reject) => {

const transaccion = db.transaction(
["albumes", "archivos"],
"readwrite"
);

const albumes = transaccion.objectStore("albumes");

const archivos = transaccion.objectStore("archivos");

albumes.delete(id);

const cursor = archivos.index("albumId").openCursor(
IDBKeyRange.only(id)
);

cursor.onsuccess = () => {

const elemento = cursor.result;

if (elemento) {

elemento.delete();
elemento.continue();

}

};

transaccion.oncomplete = () => {

db.close();
resolve(true);

};

transaccion.onerror = () => {

db.close();
reject(transaccion.error);

};

transaccion.onabort = () => {

db.close();
reject(transaccion.error || new Error("Operación cancelada"));

};

});

}

async function maquinaDelTiempo() {

const albumes = await obtenerAlbumes();

const hoy = fechaActual();

return albumes.filter(album =>
album.fecha &&
album.fecha.slice(5, 10) === hoy.slice(5, 10) &&
album.fecha.slice(0, 4) < hoy.slice(0, 4)
);

}

async function obtenerFavoritos() {

const albumes = await obtenerAlbumes();

return albumes.filter(album => album.favorito);

}

async function estadisticas() {

const albumes = await obtenerAlbumes();

let fotos = 0;
let videos = 0;
let espacio = 0;

for (const album of albumes) {

const archivos = await obtenerArchivos(album.id);

for (const archivo of archivos) {

if (archivo.tipo.startsWith("image/")) fotos++;

if (archivo.tipo.startsWith("video/")) videos++;

espacio += archivo.tamano;

}

}

return {

albumes: albumes.length,
fotos,
videos,
espacio,
megabytes: (espacio / 1024 / 1024).toFixed(2)

};

}

return {

obtenerAlbumes,
obtenerAlbum,
crearAlbum,
sincronizarAventuras,
guardarHistoria,
cambiarFavorito,
agregarArchivo,
obtenerArchivos,
eliminarArchivo,
eliminarAlbum,
maquinaDelTiempo,
obtenerFavoritos,
estadisticas

};

})();
