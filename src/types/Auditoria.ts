/** Registro de auditoría tal como lo devuelve `GET /api/auditorias`. */

export interface UsuarioAuditoria {
  id: string;
  nombre: string;
  apellido: string;
  legajo: number;
  rol: string;
  /** Sucursal del usuario que realizó la acción. */
  id_sucursal?: string | null;
  /** Sucursal del usuario (relación del backend). */
  Sucursal?: { id: string; nombre: string } | null;
}

export interface Auditoria {
  id: string;
  id_usuario: string;
  entidad: string;
  id_entidad: string | null;
  accion: string;
  descripcion: string | null;
  datos_anteriores: Record<string, unknown> | null;
  datos_nuevos: Record<string, unknown> | null;
  ip: string | null;
  user_agent: string | null;
  fecha: string;
  /** Usuario que realizó la acción (relación del backend). */
  Usuario: UsuarioAuditoria | null;
}

export interface FiltrosAuditoria {
  desde: string;
  hasta: string;
  accion: string;
  entidad: string;
  usuario: string;
  /** id de sucursal; filtra por la sucursal del usuario que realizó el evento. */
  sucursal: string;
  /** Palabra clave; busca en descripción, acción, entidad y datos del evento. */
  busqueda: string;
}

export interface RespuestaAuditorias {
  success: boolean;
  data: Auditoria[];
  total: number;
  pagina: number;
  limite: number;
  paginas: number;
  filtros: {
    acciones: string[];
    entidades: string[];
  };
  message?: string;
}
