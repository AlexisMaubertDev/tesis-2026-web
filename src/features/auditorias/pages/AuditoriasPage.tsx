import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Navigate } from "react-router-dom";
import type { RootState } from "../../../app/store";
import { showError } from "../../../app/store/snackbarSlice";
import MainLayout from "../../../components/layout/MainLayout";
import PageLayout from "../../../components/layout/PageLayout";
import BreadcrumbsMenu from "../../../components/ui/BreadcrumbsMenu";
import CallToActionButton from "../../../components/ui/CallToActionButton";
import FiltroFechas from "../../../components/ui/FiltroFechas";
import Search from "../../../components/ui/Search";
import SkeletonCarga from "../../../components/ui/SkeletonCarga";
import type {
  Auditoria,
  FiltrosAuditoria,
  RespuestaAuditorias,
} from "../../../types/Auditoria";
import type { Sucursal } from "../../../types/Sucursal";
import AuditoriaDetalleModal from "../components/AuditoriaDetalleModal";
import AuditoriaTable from "../components/AuditoriaTable";
import { etiquetaAccion, etiquetaEntidad } from "../labels";
import { obtenerAuditorias } from "../services/auditoriasService";
import { obtenerSucursales } from "../../sucursales/services/sucursalesService";

const FILTROS_VACIOS: FiltrosAuditoria = {
  desde: "",
  hasta: "",
  accion: "",
  entidad: "",
  usuario: "",
  sucursal: "",
  busqueda: "",
};

const LIMITE = 20;

export default function AuditoriasPage() {
  const { usuario, token } = useSelector((state: RootState) => state.auth);
  const dispatch = useDispatch();

  const [filtros, setFiltros] = useState<FiltrosAuditoria>(FILTROS_VACIOS);
  const [busquedaUsuario, setBusquedaUsuario] = useState("");
  const [busquedaPalabraClave, setBusquedaPalabraClave] = useState("");
  const [sucursales, setSucursales] = useState<Sucursal[]>([]);
  const [pagina, setPagina] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);

  const [auditorias, setAuditorias] = useState<Auditoria[]>([]);
  const [total, setTotal] = useState(0);
  const [paginas, setPaginas] = useState(1);
  const [opciones, setOpciones] = useState<RespuestaAuditorias["filtros"]>({
    acciones: [],
    entidades: [],
  });
  const [cargando, setCargando] = useState(true);
  const [detalle, setDetalle] = useState<Auditoria | null>(null);

  useEffect(() => {
    if (!token) return;

    let cancelado = false;

    const cargar = async () => {
      setCargando(true);

      try {
        const res = await obtenerAuditorias(token, {
          desde: filtros.desde || undefined,
          hasta: filtros.hasta || undefined,
          accion: filtros.accion || undefined,
          entidad: filtros.entidad || undefined,
          usuario: filtros.usuario || undefined,
          sucursal: filtros.sucursal || undefined,
          busqueda: filtros.busqueda || undefined,
          page: pagina,
          limit: LIMITE,
        });

        if (cancelado) return;

        setAuditorias(res.data);
        setTotal(res.total);
        setPaginas(res.paginas);
        setOpciones(res.filtros);
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
      } catch (error: any) {
        if (cancelado) return;

        dispatch(
          showError(
            error.response?.data?.message ||
              "Error al cargar las auditorías. Intenta nuevamente más tarde.",
          ),
        );
      } finally {
        if (!cancelado) setCargando(false);
      }
    };

    cargar();

    return () => {
      cancelado = true;
    };
  }, [token, dispatch, filtros, pagina, refreshKey]);

  // Lista de sucursales para el filtro por sucursal (CU08).
  useEffect(() => {
    if (!token) return;

    let cancelado = false;

    const cargarSucursales = async () => {
      try {
        const res = await obtenerSucursales(token);
        if (cancelado) return;
        setSucursales(res.data ?? []);
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
      } catch (error: any) {
        if (cancelado) return;
        // No bloquea la lista de eventos; sólo deja el filtro sin opciones.
        console.error(error.response?.data ?? error.message);
      }
    };

    void cargarSucursales();

    return () => {
      cancelado = true;
    };
  }, [token]);

  if (!usuario) {
    return <Navigate to="/login" replace />;
  }

  const aplicarFiltro = (cambio: Partial<FiltrosAuditoria>) => {
    setFiltros((actuales) => ({ ...actuales, ...cambio }));
    setPagina(1);
  };

  const buscarPorUsuario = () => {
    aplicarFiltro({ usuario: busquedaUsuario.trim() });
  };

  const buscarPorPalabraClave = () => {
    aplicarFiltro({ busqueda: busquedaPalabraClave.trim() });
  };

  const limpiarFiltros = () => {
    setFiltros(FILTROS_VACIOS);
    setBusquedaUsuario("");
    setBusquedaPalabraClave("");
    setPagina(1);
  };

  const hayFiltros =
    Object.values(filtros).some(Boolean) ||
    Boolean(busquedaUsuario) ||
    Boolean(busquedaPalabraClave);

  return (
    <PageLayout>
      <MainLayout>
        <aside className="w-full p-4 text-sm">
          <BreadcrumbsMenu page="Auditoría" />
        </aside>

        <main className="flex flex-col items-center justify-start px-4 py-4">
          <section className="mx-4 mt-4 flex w-full flex-col gap-4 rounded bg-cerulean-100 p-4 shadow">
            <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
              <h1 className="self-center text-lg font-bold uppercase sm:text-lg">
                Auditoría
              </h1>

              <div className="flex gap-2">
                {hayFiltros && (
                  <CallToActionButton
                    type="button"
                    handleSubmit={limpiarFiltros}
                  >
                    Limpiar filtros
                  </CallToActionButton>
                )}
                <CallToActionButton
                  type="button"
                  handleSubmit={() => setRefreshKey((k) => k + 1)}
                >
                  Refrescar
                </CallToActionButton>
              </div>
            </div>

            <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <div className="flex flex-col gap-1">
                <span className="text-xs font-bold uppercase">Usuario</span>
                <Search
                  value={busquedaUsuario}
                  onChange={(e) => setBusquedaUsuario(e.target.value)}
                  onSearch={buscarPorUsuario}
                  title="Buscar por nombre o apellido del usuario"
                />
              </div>

              <div className="flex flex-col gap-1">
                <span className="text-xs font-bold uppercase">Fecha</span>
                <FiltroFechas
                  desde={filtros.desde}
                  hasta={filtros.hasta}
                  setDesde={(valor) => aplicarFiltro({ desde: valor })}
                  setHasta={(valor) => aplicarFiltro({ hasta: valor })}
                />
              </div>

              <label className="flex flex-col gap-1 text-xs">
                <span className="font-bold uppercase">Operación</span>
                <select
                  name="accion"
                  value={filtros.accion}
                  onChange={(e) => aplicarFiltro({ accion: e.target.value })}
                  className="w-full rounded-lg border border-cerulean-700 bg-cerulean-50 p-2 text-xs focus-visible:outline-2 focus-visible:outline-cerulean-500"
                >
                  <option value="">Todas</option>
                  {opciones.acciones.map((accion) => (
                    <option key={accion} value={accion}>
                      {etiquetaAccion(accion)}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1 text-xs">
                <span className="font-bold uppercase">Modelo</span>
                <select
                  name="entidad"
                  value={filtros.entidad}
                  onChange={(e) => aplicarFiltro({ entidad: e.target.value })}
                  className="w-full rounded-lg border border-cerulean-700 bg-cerulean-50 p-2 text-xs focus-visible:outline-2 focus-visible:outline-cerulean-500"
                >
                  <option value="">Todos</option>
                  {opciones.entidades.map((entidad) => (
                    <option key={entidad} value={entidad}>
                      {etiquetaEntidad(entidad)}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1 text-xs">
                <span className="font-bold uppercase">Sucursal</span>
                <select
                  name="sucursal"
                  value={filtros.sucursal}
                  onChange={(e) => aplicarFiltro({ sucursal: e.target.value })}
                  className="w-full rounded-lg border border-cerulean-700 bg-cerulean-50 p-2 text-xs focus-visible:outline-2 focus-visible:outline-cerulean-500"
                >
                  <option value="">Todas</option>
                  {sucursales.map((sucursal) => (
                    <option key={sucursal.id ?? sucursal.nombre} value={sucursal.id ?? ""}>
                      {sucursal.nombre}
                    </option>
                  ))}
                </select>
              </label>

              <div className="flex flex-col gap-1">
                <span className="text-xs font-bold uppercase">Palabra clave</span>
                <Search
                  value={busquedaPalabraClave}
                  onChange={(e) => setBusquedaPalabraClave(e.target.value)}
                  onSearch={buscarPorPalabraClave}
                  title="Buscar por palabra clave en la descripción y los datos del evento"
                />
              </div>
            </div>

            {!cargando && (
              <p className="text-xs text-cerulean-700">
                Mostrando {auditorias.length} de {total} registro
                {total === 1 ? "" : "s"}.
              </p>
            )}
          </section>

          <section className="mx-4 mt-4 w-full overflow-x-hidden rounded bg-cerulean-100 p-4 shadow">
            {cargando ? (
              <SkeletonCarga filas={10} alto={36} />
            ) : (
              <AuditoriaTable
                auditorias={auditorias}
                onVerDetalle={setDetalle}
              />
            )}

            {!cargando && paginas > 1 && (
              <div className="mt-4 flex items-center justify-center gap-3 text-xs">
                <CallToActionButton
                  type="button"
                  disabled={pagina <= 1}
                  handleSubmit={() => setPagina((p) => Math.max(1, p - 1))}
                >
                  Anterior
                </CallToActionButton>

                <span className="font-bold">
                  Página {pagina} de {paginas}
                </span>

                <CallToActionButton
                  type="button"
                  disabled={pagina >= paginas}
                  handleSubmit={() =>
                    setPagina((p) => Math.min(paginas, p + 1))
                  }
                >
                  Siguiente
                </CallToActionButton>
              </div>
            )}
          </section>
        </main>

        <AuditoriaDetalleModal
          open={Boolean(detalle)}
          onClose={() => setDetalle(null)}
          auditoria={detalle}
        />
      </MainLayout>
    </PageLayout>
  );
}
