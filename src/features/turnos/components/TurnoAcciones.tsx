import CallToActionButton from "../../../components/ui/CallToActionButton";

type Props = {
  /** Abre el detalle del turno. */
  onVerDetalle: () => void;
  /** Genera/abre el informe PDF del turno en otra pestaña. */
  onVerInforme: () => void;
  verDetalleDisabled?: boolean;
  verInformeDisabled?: boolean;
};

/**
 * Acciones comunes de una fila de turno: **Ver detalle** + **Ver informe**.
 * Reemplaza el marcado duplicado en las tablas de turnos de grúa y barrera.
 */
export default function TurnoAcciones({
  onVerDetalle,
  onVerInforme,
  verDetalleDisabled = false,
  verInformeDisabled = false,
}: Props) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <CallToActionButton
        type="button"
        handleSubmit={onVerDetalle}
        disabled={verDetalleDisabled}
      >
        Ver detalle
      </CallToActionButton>
      <CallToActionButton
        type="button"
        handleSubmit={onVerInforme}
        disabled={verInformeDisabled}
      >
        Ver informe
      </CallToActionButton>
    </div>
  );
}
