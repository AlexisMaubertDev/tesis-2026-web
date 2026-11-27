import { Modal } from "@mui/material";
import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import type { RootState } from "../../../app/store";
import { showError, showSuccess } from "../../../app/store/snackbarSlice";
import CallToActionButton from "../../../components/ui/CallToActionButton";
import TextArea from "../../../components/ui/TextArea";
import type { Vehiculo } from "../../../types/Vehiculo";
import { senalarSiniestro } from "../services/vehiculosService";

type Props = {
  open: boolean;
  onClose: () => void;
  vehiculo: Vehiculo | null;
  onSuccess?: () => void;
};

/**
 * Señalar siniestro en un vehículo, en dos pasos:
 * 1) Confirmar "¿Deseás señalar siniestro?".
 * 2) Si confirma, abrir otra ventana con un campo de texto obligatorio que
 *    agrega una incidencia a ese acarreo. Al finalizar, el acarreo queda con
 *    `tuvo_siniestro = true` si no lo estaba.
 */
export default function SenalarSiniestroModal({
  open,
  onClose,
  vehiculo,
  onSuccess,
}: Props) {
  const { token } = useSelector((state: RootState) => state.auth);
  const dispatch = useDispatch();

  const [etapa, setEtapa] = useState<"confirmar" | "incidencia">("confirmar");
  const [texto, setTexto] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setEtapa("confirmar");
    setTexto("");
    setError("");
    setEnviando(false);
  }, [open, vehiculo]);

  if (!open || !vehiculo) return null;

  const patente = vehiculo.patente ?? "";
  const acarreoId = vehiculo.ultimo_acarreo_id;

  const handleClose = () => {
    if (enviando) return;
    onClose();
  };

  const handleSubmit = async () => {
    if (!token || !acarreoId) {
      setError("No se pudo identificar el acarreo.");
      return;
    }

    if (texto.trim() === "") {
      setError("La incidencia es obligatoria.");
      return;
    }

    setEnviando(true);
    setError("");

    try {
      await senalarSiniestro(token, acarreoId, texto.trim());
      dispatch(showSuccess("Siniestro señalado y incidencia agregada"));
      onSuccess?.();
      onClose();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (err: any) {
      const mensaje =
        err.response?.data?.message ||
        err.response?.data?.error ||
        "No se pudo señalar siniestro.";
      setError(mensaje);
      dispatch(showError(mensaje));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <>
      {etapa === "confirmar" ? (
        <Modal open={open} onClose={handleClose} sx={{ padding: 4 }}>
          <div className="absolute top-1/2 md:top-1/3 left-1/2 max-w-4/5 md:max-w-md -translate-x-1/2 -translate-y-1/2 rounded-lg bg-cerulean-100 p-8 shadow-lg font-sans flex flex-col gap-4">
            <h2 className="text-center text-xl font-bold">
              ¿Deseás señalar siniestro?
            </h2>
            <p className="text-center text-sm font-semibold text-cerulean-900">
              {patente || "Sin patente"}
            </p>
            <p className="text-center text-xs text-gray-600">
              Se agregará una incidencia al acarreo y se marcará el vehículo
              como con siniestro.
            </p>
            <div className="flex justify-center gap-3 pt-2">
              <CallToActionButton type="button" handleSubmit={handleClose}>
                No
              </CallToActionButton>
              <CallToActionButton
                type="button"
                handleSubmit={() => setEtapa("incidencia")}
              >
                Sí
              </CallToActionButton>
            </div>
          </div>
        </Modal>
      ) : (
        <Modal open={open} onClose={handleClose} sx={{ padding: 4 }}>
          <div className="absolute top-1/2 left-1/2 w-4/5 md:max-w-md -translate-x-1/2 -translate-y-1/2 rounded-lg bg-cerulean-100 p-6 shadow-lg font-sans flex flex-col gap-4">
            <h2 className="text-center text-xl font-bold">
              Señalar siniestro
            </h2>
            <p className="text-center text-sm font-semibold text-cerulean-900">
              {patente || "Sin patente"}
            </p>

            <div className="flex flex-col gap-1">
              <h3 className="text-xs font-bold uppercase">
                Incidencia <span className="text-scarlet-rush-700">*</span>
              </h3>
              <TextArea
                value={texto}
                onChange={(e) => setTexto(e.target.value)}
                placeholder="Describí el siniestro (obligatorio)"
                name="siniestro"
              />
            </div>

            {error && (
              <p className="text-xs text-scarlet-rush-700 text-center">
                {error}
              </p>
            )}

            <div className="flex justify-center gap-3">
              <CallToActionButton
                type="button"
                handleSubmit={() => setEtapa("confirmar")}
                disabled={enviando}
              >
                Atrás
              </CallToActionButton>
              <CallToActionButton
                type="button"
                handleSubmit={handleSubmit}
                disabled={enviando || texto.trim() === "" || !acarreoId}
              >
                {enviando ? "Señalando..." : "Señalar siniestro"}
              </CallToActionButton>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
