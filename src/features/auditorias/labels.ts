/**
 * Etiquetas legibles para las acciones y los modelos auditados. Los valores
 * desconocidos se muestran "lindos" igual (sin guiones bajos y en minúscula)
 * para que un ENUM nuevo no rompa la tabla.
 */

const ACCIONES: Record<string, string> = {
  CREAR: "Crear",
  EDITAR: "Editar",
  ACTUALIZAR: "Actualizar",
  ELIMINAR: "Eliminar",
  LOGIN: "Iniciar sesión",
  LOGOUT: "Cerrar sesión",
  INICIAR_TURNO: "Iniciar turno",
  FINALIZAR_TURNO: "Finalizar turno",
  ASIGNAR: "Asignar",
  DESASIGNAR: "Desasignar",
  CAMBIAR_ESTADO: "Cambiar estado",
  REGISTRAR_COBRO: "Registrar cobro",
  INGRESAR_A_PLAYA: "Ingresar a playa",
  EGRESAR_DE_PLAYA: "Egresar de playa",
  SALIDA_SIN_CARGO: "Salida sin cargo",
  ASIGNAR_TURNO_BARRERA: "Asignar turno de barrera",
  FINALIZAR_TURNO_BARRERA: "Finalizar turno de barrera",
  FINALIZAR_TODOS_TURNOS_BARRERA: "Finalizar todos los turnos de barrera",
  AGREGAR_INCIDENCIA_ACARREO: "Agregar incidencia de acarreo",
  AGREGAR_INCIDENCIA_BARRERA: "Agregar incidencia de barrera",
  AGREGAR_INCIDENCIA_TURNO_CAJA: "Agregar incidencia de turno de caja",
  BLOQUEAR_USUARIO: "Bloquear usuario",
  DESBLOQUEAR_USUARIO: "Desbloquear usuario",
  OTRO: "Otro",
};

const ENTIDADES: Record<string, string> = {
  ACARREO: "Acarreo",
  BARRERA: "Barrera",
  CAJA: "Caja",
  COBRO: "Cobro",
  GRUA: "Grúa",
  SUCURSAL: "Sucursal",
  TARIFA: "Tarifa",
  TURNO_BARRERA: "Turno de barrera",
  TURNO_CAJA: "Turno de caja",
  TURNO_GRUA: "Turno de grúa",
  USUARIO: "Usuario",
};

const humanizar = (valor: string) => {
  const texto = valor.replaceAll("_", " ").toLowerCase();
  return texto.charAt(0).toUpperCase() + texto.slice(1);
};

export const etiquetaAccion = (accion: string) =>
  ACCIONES[accion] ?? humanizar(accion);

export const etiquetaEntidad = (entidad: string) =>
  ENTIDADES[entidad] ?? humanizar(entidad);
