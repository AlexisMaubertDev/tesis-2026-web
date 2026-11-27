import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useSearchParams } from "react-router-dom";
import MainLayout from "../../../components/layout/MainLayout";
import PageLayout from "../../../components/layout/PageLayout";
import BreadcrumbsMenu from "../../../components/ui/BreadcrumbsMenu";
import CallToActionButton from "../../../components/ui/CallToActionButton";
import Search from "../../../components/ui/Search";
import type { RootState } from "../../../app/store";
import { showError } from "../../../app/store/snackbarSlice";
import { ESTADOS_ACARREO } from "../../../app/constants/estados";
import type { Sucursal } from "../../../types/Sucursal";
import type { EstadoAcarreo, Vehiculo } from "../../../types/Vehiculo";
import type { Turno_Barrera } from "../../../types/Barrera";
import { obtenerSucursales } from "../../sucursales/services/sucursalesService";
import { obtenerMiTurnoBarrera } from "../../barreras/services/barrerasService";
import VehiculosTable from "../components/VehiculosTable";
import SkeletonCarga from "../../../components/ui/SkeletonCarga";
import EditarVehiculoModal from "../components/EditarVehiculoModal";
import VehiculoDetalleModal from "../components/VehiculoDetalleModal";
import VehiculosFiltros from "../components/VehiculosFiltros";
import PlayeroHome from "../components/PlayeroHome";
import {
  abrirInformeVehiculosPdf,
  obtenerVehiculosPaginado,
  TAMANIO_PAGINA_VEHICULOS,
} from "../services/vehiculosService";

export type FiltrosVehiculos = {
  sucursales: string[];
  estados: EstadoAcarreo[];
  fechaDesde: string;
  fechaHasta: string;
};

const FILTROS_VACIOS: FiltrosVehiculos = {
  sucursales: [],
  estados: [],
  fechaDesde: "",
  fechaHasta: "",
};

// Arma los filtros a partir de la URL. El home del playero enlaza a
// `/vehiculos?estado=EN_PLAYA&sucursal=<nombre>` para prefiltrar la tabla.
// `estado` se puede repetir para seleccionar más de un estado.
const filtrosDesdeParams = (params: URLSearchParams): FiltrosVehiculos => ({
  ...FILTROS_VACIOS,
  estados: params
    .getAll("estado")
    .filter((estado): estado is EstadoAcarreo =>
      (ESTADOS_ACARREO as string[]).includes(estado),
    ),
  sucursales: params.get("sucursal") ? [params.get("sucursal")!] : [],
});

/** Tabla de vehículos: el comportamiento original de la pantalla. */
function VehiculosTabla({
  filtrarSucursalUsuario = false,
}: {
  /** Prefiltra por la sucursal del usuario (playero sin turno de barrera). */
  filtrarSucursalUsuario?: boolean;
}) {
  const { token, usuario } = useSelector((state: RootState) => state.auth);
  const dispatch = useDispatch();
  const [searchParams] = useSearchParams();
  const [vehiculos, setVehiculos] = useState<Vehiculo[]>([]);
  const [cargando, setCargando] = useState(true);
  const [total, setTotal] = useState(0);
  const [pagina, setPagina] = useState(1);
  const [sucursales, setSucursales] = useState<Sucursal[]>([]);

  // Sucursal del usuario (nombre) para el filtro por defecto.
  const sucursalUsuario = usuario?.Sucursal?.nombre ?? "";

  // Si no hay sucursal por URL, prefiltra por la sucursal del usuario.
  const conSucursalUsuario = (
    base: FiltrosVehiculos,
  ): FiltrosVehiculos => {
    if (
      !filtrarSucursalUsuario ||
      !sucursalUsuario ||
      base.sucursales.length > 0
    ) {
      return base;
    }
    return { ...base, sucursales: [sucursalUsuario] };
  };

  const [filtros, setFiltros] = useState<FiltrosVehiculos>(() =>
    conSucursalUsuario(filtrosDesdeParams(searchParams)),
  );
  const [search, setSearch] = useState("");
  // Texto de búsqueda ya aplicado (con debounce). Es el que dispara el pedido.
  const [busqueda, setBusqueda] = useState("");
  const [vehiculoAEditar, setVehiculoAEditar] = useState<Vehiculo | null>(null);
  const [vehiculoDetalle, setVehiculoDetalle] = useState<Vehiculo | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [generandoPdf, setGenerandoPdf] = useState(false);

  const paginas = Math.max(1, Math.ceil(total / TAMANIO_PAGINA_VEHICULOS));

  const recargar = () => setRefreshKey((k) => k + 1);

  // Si la URL trae filtros (por ejemplo, desde el home del playero), se
  // sincronizan con el estado local. Se compara antes de pisar el estado para
  // no disparar un pedido de más al montar la pantalla.
  useEffect(() => {
    const desdeUrl = conSucursalUsuario(filtrosDesdeParams(searchParams));

    // eslint-disable-next-line react-hooks/set-state-in-effect
    setFiltros((actuales) =>
      JSON.stringify(actuales) === JSON.stringify(desdeUrl)
        ? actuales
        : desdeUrl,
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, filtrarSucursalUsuario, sucursalUsuario]);

  // La búsqueda se aplica con un pequeño debounce mientras se escribe.
  useEffect(() => {
    const temporizador = setTimeout(() => {
      setBusqueda(search.trim());
      setPagina(1);
    }, 350);

    return () => clearTimeout(temporizador);
  }, [search]);

  useEffect(() => {
    if (!token) return;

    let activo = true;

    const cargarVehiculos = async () => {
      setCargando(true);

      try {
        // El server pagina de a 20 y aplica los mismos filtros que el PDF.
        const res = await obtenerVehiculosPaginado(token, {
          busqueda,
          sucursales: filtros.sucursales,
          estados: filtros.estados,
          fechaDesde: filtros.fechaDesde,
          fechaHasta: filtros.fechaHasta,
          page: pagina,
        });

        if (!activo) return;

        setVehiculos(res.data);
        setTotal(res.total);

        // Si la página quedó vacía (por ejemplo, se eliminó el último vehículo
        // de la última página), se retrocede a la última página con datos.
        if (res.data.length === 0 && res.total > 0 && pagina > 1) {
          setPagina(
            Math.max(1, Math.ceil(res.total / TAMANIO_PAGINA_VEHICULOS)),
          );
        }
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
      } catch (error: any) {
        if (!activo) return;
        dispatch(
          showError(
            error.response?.data?.message ||
              "Error al cargar vehículos. Intenta nuevamente más tarde.",
          ),
        );
      } finally {
        if (activo) setCargando(false);
      }
    };

    void cargarVehiculos();

    return () => {
      activo = false;
    };
  }, [
    token,
    dispatch,
    refreshKey,
    busqueda,
    pagina,
    filtros.sucursales,
    filtros.estados,
    filtros.fechaDesde,
    filtros.fechaHasta,
  ]);

  useEffect(() => {
    if (!token) return;

    const cargarSucursales = async () => {
      try {
        const res = await obtenerSucursales(token);
        setSucursales(res.data);
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
      } catch (error: any) {
        console.error(error.response?.data);
      }
    };

    cargarSucursales();
  }, [token]);

  // El buscador fuerza el pedido de la página 1 con el texto ya escrito.
  const buscarVehiculos = () => {
    setBusqueda(search.trim());
    setPagina(1);
    setRefreshKey((k) => k + 1);
  };

  const cambiarPagina = (nueva: number) => {
    setPagina(Math.min(Math.max(1, nueva), paginas));
  };

  // Al cambiar un filtro se vuelve a la primera página.
  const cambiarFiltros: typeof setFiltros = (valor) => {
    setFiltros(valor);
    setPagina(1);
  };

  const generarPdf = async () => {
    // Sin resultados no hay nada que imprimir: el botón también queda
    // deshabilitado, pero se protege el handler por si se dispara por otra vía.
    if (!token || generandoPdf || total === 0) return;

    setGenerandoPdf(true);

    try {
      await abrirInformeVehiculosPdf(token, {
        busqueda: search,
        sucursales: filtros.sucursales,
        estados: filtros.estados,
        fechaDesde: filtros.fechaDesde,
        fechaHasta: filtros.fechaHasta,
      });
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (error: any) {
      dispatch(
        showError(
          error.response?.data?.message ||
          error.message ||
            "No se pudo generar el PDF del listado de vehículos.",
        ),
      );
    } finally {
      setGenerandoPdf(false);
    }
  };

  return (
    <PageLayout>
      <MainLayout>
        <aside className="w-full p-4 text-sm">
          <BreadcrumbsMenu page="Vehiculos" />
        </aside>
        <main className="flex flex-col justify-start items-center py-4 px-4">
          <section className="flex flex-col md:flex-row justify-between items-start lg:items-center w-full bg-cerulean-100 rounded shadow p-4 mt-4 mx-4 gap-4">
            <h1 className=" sm:text-lg font-bold uppercase self-center">
              Vehiculos
            </h1>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 w-full md:w-auto">
              <div className="flex gap-2 w-full sm:col-span-2">
                <Search
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onSearch={buscarVehiculos}
                  title="Buscar por patente o modelo"
                />
                <VehiculosFiltros
                  sucursales={sucursales}
                  filtros={filtros}
                  setFiltros={cambiarFiltros}
                />
              </div>
              <CallToActionButton type="button" handleSubmit={recargar}>
                Refrescar
              </CallToActionButton>
              <CallToActionButton
                type="button"
                handleSubmit={generarPdf}
                disabled={generandoPdf || total === 0}
                className="whitespace-nowrap"
              >
                {generandoPdf ? "Generando..." : "Generar PDF"}
              </CallToActionButton>
            </div>
          </section>

          <section className="w-full bg-cerulean-100 rounded shadow p-4 mt-4 mx-4 overflow-x-auto">
            {cargando ? (
              <SkeletonCarga filas={20} alto={44} />
            ) : total === 0 ? (
              <p className="text-center text-cerulean-600 font-bold">
                No se encontraron vehículos
              </p>
            ) : (
              <VehiculosTable
                vehiculos={vehiculos}
                onEditar={setVehiculoAEditar}
                onVerMas={setVehiculoDetalle}
                onDeleted={recargar}
              />
            )}

            {!cargando && total > 0 && (
              <div className="mt-4 flex flex-col items-center justify-between gap-3 text-xs sm:flex-row">
                <span className="text-cerulean-700">
                  Mostrando {vehiculos.length} de {total} vehículo
                  {total === 1 ? "" : "s"}.
                </span>

                {paginas > 1 && (
                  <div className="flex items-center gap-3">
                    <CallToActionButton
                      type="button"
                      disabled={pagina <= 1}
                      handleSubmit={() => cambiarPagina(pagina - 1)}
                    >
                      Anterior
                    </CallToActionButton>

                    <span className="font-bold">
                      Página {pagina} de {paginas}
                    </span>

                    <CallToActionButton
                      type="button"
                      disabled={pagina >= paginas}
                      handleSubmit={() => cambiarPagina(pagina + 1)}
                    >
                      Siguiente
                    </CallToActionButton>
                  </div>
                )}
              </div>
            )}
          </section>

          {vehiculoAEditar && (
            <EditarVehiculoModal
              key={vehiculoAEditar.id ?? vehiculoAEditar.patente}
              open
              vehiculo={vehiculoAEditar}
              onClose={() => setVehiculoAEditar(null)}
              onSuccess={recargar}
            />
          )}

          {vehiculoDetalle && (
            <VehiculoDetalleModal
              key={vehiculoDetalle.id ?? vehiculoDetalle.patente}
              open
              vehiculo={vehiculoDetalle}
              onClose={() => setVehiculoDetalle(null)}
            />
          )}
        </main>
      </MainLayout>
    </PageLayout>
  );
}

/**
 * Pantalla `/vehiculos`. Si el usuario es un playero con turno de barrera
 * activo (y no llegó con filtros por URL) se muestra su home; en cualquier
 * otro caso, la tabla de vehículos.
 */
export default function VehiculosPage() {
  const { usuario, token } = useSelector((state: RootState) => state.auth);
  const dispatch = useDispatch();
  const [searchParams] = useSearchParams();

  const esPlayero = usuario?.rol === "PLAYERO";
  const tieneFiltrosUrl =
    searchParams.has("estado") || searchParams.has("sucursal");

  const [turno, setTurno] = useState<Turno_Barrera | null>(null);
  const [cargandoTurno, setCargandoTurno] = useState(esPlayero);

  useEffect(() => {
    if (!esPlayero || !token || tieneFiltrosUrl) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setCargandoTurno(false);
      return;
    }

    let activo = true;

    const cargarTurno = async () => {
      setCargandoTurno(true);
      try {
        const res = await obtenerMiTurnoBarrera(token);
        if (activo) setTurno(res.data ?? null);
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
      } catch (error: any) {
        if (activo) {
          dispatch(
            showError(
              error.response?.data?.message ||
                "No se pudo cargar el turno de barrera.",
            ),
          );
        }
      } finally {
        if (activo) setCargandoTurno(false);
      }
    };

    cargarTurno();

    return () => {
      activo = false;
    };
  }, [esPlayero, token, tieneFiltrosUrl, dispatch]);

  if (esPlayero && !tieneFiltrosUrl) {
    if (cargandoTurno) {
      return (
        <PageLayout>
          <MainLayout>
            <main className="flex flex-col justify-start items-center py-4 px-4 w-full mt-6">
              <SkeletonCarga filas={5} alto={48} />
            </main>
          </MainLayout>
        </PageLayout>
      );
    }

    if (turno) {
      return <PlayeroHome turno={turno} />;
    }
  }

  return (
    <VehiculosTabla filtrarSucursalUsuario={esPlayero && !turno} />
  );
}
