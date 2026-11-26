import VisibilityIcon from "@mui/icons-material/Visibility";
import Tooltip from "@mui/material/Tooltip";
import { formatDateFullWithHs } from "../../../app/hooks/dataParse";
import type { Auditoria } from "../../../types/Auditoria";
import { etiquetaAccion, etiquetaEntidad } from "../labels";

type Props = {
  auditorias: Auditoria[];
  onVerDetalle: (auditoria: Auditoria) => void;
};

export default function AuditoriaTable({ auditorias, onVerDetalle }: Props) {
  if (auditorias.length === 0) {
    return (
      <p className="rounded-lg bg-cerulean-50 p-6 text-center text-sm text-cerulean-700">
        No se encontraron resultados con el criterio de búsqueda.
      </p>
    );
  }

  return (
    <div className="w-full overflow-x-auto">
      <table className="w-full min-w-[900px] text-left text-xs">
        <thead className="bg-cerulean-200 uppercase text-cerulean-900">
          <tr>
            <th className="p-2 font-bold">Fecha</th>
            <th className="p-2 font-bold">Usuario</th>
            <th className="p-2 font-bold">Operación</th>
            <th className="p-2 font-bold">Modelo</th>
            <th className="p-2 font-bold">Descripción</th>
            <th className="p-2 text-center font-bold">Detalle</th>
          </tr>
        </thead>
        <tbody>
          {auditorias.map((auditoria) => (
            <tr
              key={auditoria.id}
              className="border-b border-cerulean-200 align-top hover:bg-cerulean-50"
            >
              <td className="whitespace-nowrap p-2">
                {formatDateFullWithHs(auditoria.fecha)}
              </td>

              <td className="p-2">
                <span className="font-bold">
                  {auditoria.Usuario
                    ? `${auditoria.Usuario.nombre} ${auditoria.Usuario.apellido}`
                    : "Usuario no disponible"}
                </span>
                {auditoria.Usuario && (
                  <span className="block text-[10px] text-cerulean-600">
                    Legajo {auditoria.Usuario.legajo} · {auditoria.Usuario.rol}
                  </span>
                )}
              </td>

              <td className="p-2">{etiquetaAccion(auditoria.accion)}</td>
              <td className="p-2">{etiquetaEntidad(auditoria.entidad)}</td>

              <td className="max-w-xs p-2">
                {auditoria.descripcion ?? "-"}
              </td>

              <td className="p-2 text-center">
                <Tooltip title="Ver qué cambió">
                  <button
                    type="button"
                    onClick={() => onVerDetalle(auditoria)}
                    className="cursor-pointer text-cerulean-700 transition-colors duration-300 hover:text-cerulean-500"
                    aria-label="Ver detalle de la auditoría"
                  >
                    <VisibilityIcon fontSize="small" />
                  </button>
                </Tooltip>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
