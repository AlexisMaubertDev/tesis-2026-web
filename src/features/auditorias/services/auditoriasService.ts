import api from "../../../services/api";
import type { RespuestaAuditorias } from "../../../types/Auditoria";

export type ConsultaAuditorias = {
  desde?: string;
  hasta?: string;
  accion?: string;
  entidad?: string;
  usuario?: string;
  sucursal?: string;
  busqueda?: string;
  page?: number;
  limit?: number;
};

/** Trae las auditorías paginadas y filtradas (sólo rol SISTEMAS). */
export const obtenerAuditorias = async (
  token: string,
  consulta: ConsultaAuditorias,
) => {
  const res = await api.get<RespuestaAuditorias>("/auditorias", {
    headers: {
      Authorization: `Bearer ${token}`,
    },
    params: consulta,
  });
  return res.data;
};
