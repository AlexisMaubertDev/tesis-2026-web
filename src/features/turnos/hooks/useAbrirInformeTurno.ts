import { useCallback, useState } from "react";

type Opciones = {
  /** Función que abre el informe PDF (ya recibe token + id). */
  abrir: (token: string, id: string) => Promise<void>;
  /** Token de auth. */
  token: string | null;
  /** Se llama si falla. */
  onError: (mensaje: string) => void;
  mensajeError?: string;
};

/**
 * Encapsula el patrón "abrir informe PDF en otra pestaña" repetido en las
 * tablas de turnos: `abriendoInforme` + `setAbriendoInforme(true)` + `try/catch`
 * + `setAbriendoInforme(false)`.
 */
export const useAbrirInformeTurno = ({
  abrir,
  token,
  onError,
  mensajeError = "No se pudo generar el informe.",
}: Opciones) => {
  const [abriendoInforme, setAbriendoInforme] = useState(false);

  const verInforme = useCallback(
    async (id: string) => {
      if (!token) return;

      setAbriendoInforme(true);

      try {
        // Abre el PDF del informe del turno (con sus acarreos) en otra pestaña.
        await abrir(token, id);
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
      } catch (err: any) {
        onError(
          err?.response?.data?.message ||
            err?.response?.data?.error ||
            mensajeError,
        );
      } finally {
        setAbriendoInforme(false);
      }
    },
    [abrir, token, onError, mensajeError],
  );

  return { abriendoInforme, verInforme };
};
