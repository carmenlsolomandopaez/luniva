
window.LunivaAventuras = (() => {
  const clave = "luniva_aventuras_v2";

  function obtener() {
    return JSON.parse(localStorage.getItem(clave) || "[]");
  }

  function guardar(datos) {
    localStorage.setItem(clave, JSON.stringify(datos));
  }

  function crear(titulo, destino, fecha, presupuesto = 0) {
    const aventura = {
      id: crypto.randomUUID(),
      titulo,
      destino,
      fecha,
      presupuesto: Math.max(0, Number(presupuesto) || 0),
      ahorro: 0,
      actividades: [],
      gastos: [],
      estado: "pendiente"
    };
    const datos = obtener();
    datos.push(aventura);
    guardar(datos);
    return aventura;
  }

  function modificar(id, accion) {
    const datos = obtener();
    const aventura = datos.find(a => a.id === id);
    if (!aventura) return null;
    accion(aventura);
    guardar(datos);
    return aventura;
  }

  function actividad(id, nombre, coste = 0) {
    return modificar(id, a => {
      a.actividades.push({
        id: crypto.randomUUID(),
        nombre,
        coste: Math.max(0, Number(coste) || 0),
        completada: false
      });
    });
  }

  function completarActividad(id, actividadId) {
    return modificar(id, a => {
      const item = a.actividades.find(
        x => x.id === actividadId
      );
      if (item) item.completada = !item.completada;
    });
  }

  function ahorrar(id, cantidad) {
    return modificar(id, a => {
      a.ahorro += Math.max(0, Number(cantidad) || 0);
    });
  }

  function gasto(id, concepto, cantidad) {
    return modificar(id, a => {
      a.gastos.push({
        concepto,
        cantidad: Math.max(0, Number(cantidad) || 0)
      });
    });
  }

  function resumen(id) {
    const a = obtener().find(x => x.id === id);
    if (!a) return null;

    const gastado = a.gastos.reduce(
      (total, g) => total + g.cantidad, 0
    );

    return {
      presupuesto: a.presupuesto,
      ahorro: a.ahorro,
      gastado,
      restante: a.presupuesto - gastado,
      faltaAhorrar: Math.max(0, a.presupuesto - a.ahorro),
      progreso: a.presupuesto > 0
        ? Math.min(100, Math.round(
            a.ahorro / a.presupuesto * 100
          ))
        : 0
    };
  }

  function finalizar(id) {
    return modificar(id, a => {
      a.estado = "vivida";
    });
  }

  function eliminar(id) {
    guardar(obtener().filter(a => a.id !== id));
  }

  return {
    obtener,
    crear,
    actividad,
    completarActividad,
    ahorrar,
    gasto,
    resumen,
    finalizar,
    eliminar
  };
})();
      
