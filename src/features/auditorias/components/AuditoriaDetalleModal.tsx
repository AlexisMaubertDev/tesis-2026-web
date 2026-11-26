import Modal from "@mui/material/Modal";
import { formatDateFullWithHs } from "../../../app/hooks/dataParse";
import CallToActionButton from "../../../components/ui/CallToActionButton";
import DetailItem from "../../../components/ui/DetailItem";
import type { Auditoria } from "../../../types/Auditoria";
import { etiquetaAccion, etiquetaEntidad } from "../labels";

type Props = {
  open: boolean;
  onClose: () => void;
  auditoria: Auditoria | null;
};

/** Muestra el "antes" y el "después" (JSON) del registro auditado. */
const BloqueDatos = ({
  titulo,
  datos,
}: {
  titulo: string;
  datos: Record<string, unknown> | null;
}) => (
  <div className="mt-4">
    <h3 className="text-sm font-bold uppercase">{titulo}</h3>
    {datos ? (
      <pre className="mt-2 max-h-60 overflow-auto rounded-lg bg-cerulean-50 p-3 text-[11px] whitespace-pre-wrap break-words">
        {JSON.stringify(datos, null, 2)}
      </pre>
    ) : (
      <p className="mt-2 rounded-lg bg-cerulean-50 p-3 text-xs text-cerulean-700">
        Sin datos.
      </p>
    )}
  </div>
);

export default function AuditoriaDetalleModal({
  open,
  onClose,
  auditoria,
}: Props) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      sx={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 2,
      }}
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-lg bg-cerulean-100 p-6 font-sans shadow-lg">
        <h2 className="text-center font-bold uppercase">Detalle de auditoría</h2>

        <div className="mt-4 flex flex-col gap-2">
          <DetailItem
            etiqueta="Usuario"
            valor={
              auditoria?.Usuario
                ? `${auditoria.Usuario.nombre} ${auditoria.Usuario.apellido} (legajo ${auditoria.Usuario.legajo})`
                : "Usuario no disponible"
            }
          />
          <DetailItem
            etiqueta="Operación"
            valor={auditoria ? etiquetaAccion(auditoria.accion) : "-"}
          />
          <DetailItem
            etiqueta="Modelo"
            valor={auditoria ? etiquetaEntidad(auditoria.entidad) : "-"}
          />
          <DetailItem
            etiqueta="Fecha"
            valor={
              auditoria ? formatDateFullWithHs(auditoria.fecha) : "-"
            }
          />
          <DetailItem etiqueta="Descripción" valor={auditoria?.descripcion} />
          <DetailItem etiqueta="IP" valor={auditoria?.ip} />
        </div>

        <BloqueDatos
          titulo="Datos anteriores"
          datos={auditoria?.datos_anteriores ?? null}
        />
        <BloqueDatos
          titulo="Datos nuevos"
          datos={auditoria?.datos_nuevos ?? null}
        />

        <div className="mt-6 flex justify-center">
          <CallToActionButton type="button" handleSubmit={onClose}>
            Cerrar
          </CallToActionButton>
        </div>
      </div>
    </Modal>
  );
}
