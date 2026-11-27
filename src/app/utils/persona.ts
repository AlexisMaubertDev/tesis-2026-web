/** Persona con nombre/apellido (usuario, chofer, playero...). */
export type PersonaNombre = {
  nombre?: string | null;
  apellido?: string | null;
};

/**
 * "Nombre Apellido" limpio (espacios colapsados). `fallback` si no hay persona
 * ni nombre. Compatible con `nombrePersona` del server.
 */
export const nombrePersona = (
  persona?: PersonaNombre | null,
  fallback = "-",
): string => {
  if (!persona) return fallback;

  const nombre = [persona.nombre, persona.apellido]
    .filter((p): p is string => !!p && String(p).trim() !== "")
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();

  return nombre || fallback;
};

/** Alias para quien prefiere `nombreCompleto`. */
export const nombreCompleto = nombrePersona;
