import api from "../../../services/api";
import { obtenerConCache } from "../../../app/offline/cache";
import { escribir, exigirConexion } from "../../../app/offline/writes";
import type { Vehiculo } from "../../../types/Vehiculo";

export const obtenerVehiculos = async (token: string, busqueda?: string) => {
  const busquedaNormalizada = busqueda?.trim() ?? "";

  return obtenerConCache({
    // Sin búsqueda la lista es "todos los vehículos (sin egresados)"; con
    // búsqueda incluidos los egresados. La cache guarda cada variante aparte.
    key: busquedaNormalizada
      ? `vehiculos:busqueda:${busquedaNormalizada.toLowerCase()}`
      : "vehiculos",
    fetcher: async () => {
      const query = busquedaNormalizada
        ? `?busqueda=${encodeURIComponent(busquedaNormalizada)}`
        : "";

      const res = await api.get(`/vehiculos${query}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      return res.data;
    },
  });
};

export const TAMANIO_PAGINA_VEHICULOS = 20;

export type ConsultaVehiculos = {
  busqueda?: string;
  sucursales?: string[];
  estados?: string[];
  fechaDesde?: string;
  fechaHasta?: string;
  page?: number;
};

/**
 * Pide una página de vehículos (20 por defecto) con los mismos filtros de la
 * tabla. El server devuelve `total` (cantidad de vehículos que cumplen los
 * filtros) para poder armar los controles de página.
 */
export const obtenerVehiculosPaginado = async (
  token: string,
  consulta: ConsultaVehiculos = {},
) => {
  const params = new URLSearchParams();
  const busqueda = consulta.busqueda?.trim();

  if (busqueda) params.set("busqueda", busqueda);
  consulta.sucursales?.forEach((sucursal) => {
    if (sucursal) params.append("sucursal", sucursal);
  });
  consulta.estados?.forEach((estado) => {
    if (estado) params.append("estado", estado);
  });
  if (consulta.fechaDesde) params.set("fecha_desde", consulta.fechaDesde);
  if (consulta.fechaHasta) params.set("fecha_hasta", consulta.fechaHasta);

  params.set("limit", String(TAMANIO_PAGINA_VEHICULOS));
  params.set(
    "offset",
    String(Math.max(0, (consulta.page ?? 1) - 1) * TAMANIO_PAGINA_VEHICULOS),
  );

  const res = await api.get(`/vehiculos?${params.toString()}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  return {
    data: (res.data.data ?? []) as Vehiculo[],
    total: (res.data.total ?? res.data.data?.length ?? 0) as number,
  };
};

export type FiltrosInformeVehiculos = {
  busqueda?: string;
  sucursales?: string[];
  estados?: string[];
  fechaDesde?: string;
  fechaHasta?: string;
};

/**
 * Abre el PDF del listado de vehículos en una pestaña nueva.
 *
 * El PDF lo genera el servidor aplicando los mismos filtros que la tabla
 * (búsqueda por patente/modelo, sucursal, estado y fecha del último acarreo).
 * Se pide como blob porque la ruta requiere el token: hacer `window.open`
 * directo perdería el encabezado de autorización.
 */
export const abrirInformeVehiculosPdf = async (
  token: string,
  filtros: FiltrosInformeVehiculos,
) => {
  // Online-only (Fase 7).
  exigirConexion("el informe en PDF de vehículos");
  const params = new URLSearchParams();
  const busqueda = filtros.busqueda?.trim();

  if (busqueda) params.set("busqueda", busqueda);
  filtros.sucursales?.forEach((sucursal) => {
    if (sucursal) params.append("sucursal", sucursal);
  });
  filtros.estados?.forEach((estado) => {
    if (estado) params.append("estado", estado);
  });
  if (filtros.fechaDesde) params.set("fecha_desde", filtros.fechaDesde);
  if (filtros.fechaHasta) params.set("fecha_hasta", filtros.fechaHasta);

  const query = params.toString();
  const pestania = window.open("", "_blank");

  try {
    const res = await api.get(
      `/vehiculos/informe.pdf${query ? `?${query}` : ""}`,
      {
        headers: { Authorization: `Bearer ${token}` },
        responseType: "blob",
      },
    );

    const blobUrl = window.URL.createObjectURL(res.data as Blob);

    if (pestania) {
      pestania.location.href = blobUrl;
    } else {
      window.open(blobUrl, "_blank", "noopener,noreferrer");
    }

    // Se libera el blob cuando el navegador ya lo cargó.
    setTimeout(() => window.URL.revokeObjectURL(blobUrl), 60_000);
  } catch (err) {
    pestania?.close();
    throw err;
  }
};

export const editarVehiculo = async (
  token: string,
  id: string,
  vehiculo: Partial<Omit<Vehiculo, "id">>,
) => {
  // Online-only (Fase 7).
  exigirConexion("la edición del vehículo");
  const res = await api.put(`/vehiculos/${id}`, vehiculo, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  return res.data;
};

export const eliminarVehiculo = async (token: string, id: string) => {
  // Online-only (Fase 7).
  exigirConexion("la baja del vehículo");
  const res = await api.delete(`/vehiculos/${id}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  return res.data;
};

export const obtenerAcarreosPorPatente = async (
  token: string,
  patente: string,
) => {
  const patenteNormalizada = patente.trim().toUpperCase();

  return obtenerConCache({
    key: `acarreos:patente:${patenteNormalizada}`,
    fetcher: async () => {
      const res = await api.get(
        `/acarreos/patente/${encodeURIComponent(patenteNormalizada)}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );
      return res.data;
    },
  });
};

/**
 * Ingreso a playa desde la barrera: el acarreo ACARREADO pasa a EN_PLAYA.
 * La usa el home del playero.
 *
 * Modo offline (Fase 4): la operación va a la outbox con el recurso por
 * patente (estado esperado ACARREADO); el `:acarreoId` se resuelve al
 * sincronizar (el id puede ser null si el acarreo aún no existe en el server).
 */
export const ingresarAcarreoAPlaya = async (
  token: string,
  acarreoId: string,
  opciones?: { patente?: string | null },
) => {
  return escribir(
    {
      tipo: "INGRESO",
      metodo: "PUT",
      ruta: "/acarreos/:acarreoId/ingresar",
      body: {},
      recurso: {
        tipo: "ACARREO",
        patente: opciones?.patente ?? "",
        estadoRequerido: "ACARREADO",
        id: acarreoId ?? null,
      },
    },
    () =>
      api.put(`/acarreos/${acarreoId}/ingresar`, {}, {
        headers: { Authorization: `Bearer ${token}` },
      }),
  );
};

/**
 * Salida de playa desde la barrera: el acarreo COBRADO (abonado) pasa a
 * RETIRADO. La usa el home del playero.
 */
export const egresarAcarreo = async (
  token: string,
  acarreoId: string,
  opciones?: { patente?: string | null },
) => {
  return escribir(
    {
      tipo: "EGRESO",
      metodo: "PUT",
      ruta: "/acarreos/:acarreoId/egresar",
      body: {},
      recurso: {
        tipo: "ACARREO",
        patente: opciones?.patente ?? "",
        estadoRequerido: "COBRADO",
        id: acarreoId ?? null,
      },
    },
    () =>
      api.put(`/acarreos/${acarreoId}/egresar`, {}, {
        headers: { Authorization: `Bearer ${token}` },
      }),
  );
};

/**
 * Salida sin cargo: un acarreo EN_PLAYA pasa a SIN_CARGO guardando el motivo.
 * Sólo el supervisor (o sistemas) puede autorizarla.
 */
export const sacarSinCargo = async (
  token: string,
  acarreoId: string,
  motivo: string,
  opciones?: { patente?: string | null },
) => {
  return escribir(
    {
      tipo: "SIN_CARGO",
      metodo: "PUT",
      ruta: "/acarreos/:acarreoId/sin-cargo",
      body: { motivo },
      recurso: {
        tipo: "ACARREO",
        patente: opciones?.patente ?? "",
        estadoRequerido: "EN_PLAYA",
        id: acarreoId ?? null,
      },
    },
    () =>
      api.put(`/acarreos/${acarreoId}/sin-cargo`, { motivo }, {
        headers: { Authorization: `Bearer ${token}` },
      }),
  );
};

/**
 * Señala siniestro en un acarreo (barrera). Requiere una incidencia de texto
 * obligatoria, que se acumula al historial del acarreo, y marca
 * `tuvo_siniestro = true` si no lo estaba. Playero con turno de barrera
 * asignado, supervisor o sistemas.
 */
export const senalarSiniestro = async (
  token: string,
  acarreoId: string,
  incidencias: string,
) => {
  // Online-only (Fase 7).
  exigirConexion("la carga de siniestro");
  const res = await api.put(
    `/acarreos/${acarreoId}/siniestro`,
    { incidencias },
    { headers: { Authorization: `Bearer ${token}` } },
  );
  return res.data;
};

/**
 * Agrega una incidencia al acarreo (el vehículo). Sólo el supervisor (o
 * sistemas) puede agregarla.
 */
export const agregarIncidenciaAcarreo = async (
  token: string,
  acarreoId: string,
  incidencias: string,
) => {
  // Online-only (Fase 7).
  exigirConexion("la carga de la incidencia del acarreo");
  const res = await api.put(
    `/acarreos/${acarreoId}/incidencias`,
    { incidencias },
    { headers: { Authorization: `Bearer ${token}` } },
  );
  return res.data;
};
