import { Modal } from "@mui/material";
import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import type { Caja } from "../../../types/Caja";
import type { CobroConAcarreo } from "../../../types/Cobro";
import type { RootState } from "../../../app/store";
import CallToActionButton from "../../../components/ui/CallToActionButton";
import { formatDateFullWithHs } from "../../../app/hooks/dataParse";
import { formatCurrency } from "../../../app/utils/money";
import { getTurnoLabel } from "../../../app/constants/turnos";
import { obtenerDetalleTurnoCaja } from "../../cajeros/services/turnosCajaService";
import AgregarIncidenciaTurnoModal from "../../turnos/components/AgregarIncidenciaTurnoModal";

type Props = {
  open: boolean;
  setOpen: (open: boolean) => void;
  caja: Caja | null;
};

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex w-full justify-center gap-2 items-center">
      <span className="w-1/2 bg-cerulean-200 text-white px-2 py-1 font-bold rounded">
        {label}:
      </span>
      <span className="w-1/2 bg-cerulean-50 px-2 py-1 rounded">{value}</span>
    </div>
  );
}

export default function VerDetalleCajaModal({ open, setOpen, caja }: Props) {
  const { token } = useSelector((state: RootState) => state.auth);
  const turnoActivo = caja?.turno_caja_activo;
  const cajero = turnoActivo?.Usuario;
  const idTurno = turnoActivo?.id;

  // Cobros que está haciendo esta caja en su turno activo.
  const [cobros, setCobros] = useState<CobroConAcarreo[]>([]);
  const [cargandoCobros, setCargandoCobros] = useState(false);
  const [cobrosRefresh, setCobrosRefresh] = useState(0);
  const [incidenciaCobro, setIncidenciaCobro] = useState<CobroConAcarreo | null>(null);

  useEffect(() => {
    if (!open || !token || !idTurno) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setCobros([]);
      return;
    }

    let activo = true;
    setCargandoCobros(true);

    const cargar = async () => {
      try {
        const res = await obtenerDetalleTurnoCaja(token, idTurno);
        if (!activo) return;
        setCobros(res.data.cobros);
      } catch {
        if (!activo) return;
        setCobros([]);
      } finally {
        if (activo) setCargandoCobros(false);
      }
    };

    void cargar();

    return () => {
      activo = false;
    };
  }, [open, token, idTurno, cobrosRefresh]);

  return (
    <Modal open={open} onClose={() => setOpen(false)} sx={{ padding: 4 }}>
      <>
      <div className="absolute top-1/2 md:top-1/3 left-1/2 max-w-4/5 md:max-w-3xl max-h-[90vh] overflow-y-auto -translate-x-1/2 -translate-y-1/2 rounded-lg bg-cerulean-100 p-12 shadow-lg font-sans">
        <h2 className="text-center text-xl font-bold mb-2">
          {`Detalle de la caja N° ${caja?.numero_caja}`}
        </h2>
        <p className="text-center text-gray-600 mb-4">{`Referencia: ${caja?.referencia} - Referencia de pago: ${caja?.referencia_pago}`}</p>

        <div className="flex flex-col justify-center gap-2 pt-4 text-right">
          <Row label="Sucursal" value={caja?.Sucursal?.nombre ?? "-"} />
          <Row
            label="Estado"
            value={turnoActivo ? "Operando" : "Cerrada"}
          />

          {turnoActivo ? (
            <>
              <Row label="Turno" value={getTurnoLabel(turnoActivo.turno)} />
              <Row
                label="Cajero"
                value={
                  cajero
                    ? `${cajero.nombre} ${cajero.apellido}`
                    : "Sin asignar"
                }
              />
              <Row
                label="Apertura"
                value={formatDateFullWithHs(turnoActivo.apertura?.toString())}
              />
            </>
          ) : (
            <Row label="Turno activo" value="Sin turno activo" />
          )}
        </div>

        {/* Cobros que está haciendo esta caja en su turno activo. */}
        {turnoActivo && (
          <div className="mt-6">
            <h3 className="font-bold uppercase mb-2 text-left">
              Cobros del turno
            </h3>

            {cargandoCobros ? (
              <p className="text-xs text-cerulean-800">Cargando cobros...</p>
            ) : cobros.length === 0 ? (
              <p className="text-xs text-cerulean-800">
                Todavía no hay cobros registrados en este turno.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full table border-collapse">
                  <thead className="bg-cerulean-600 text-white text-left">
                    <tr className="text-sm border-b border-cerulean-400">
                      <th className="border-r px-2 py-2 border-cerulean-400">
                        Fecha y hora
                      </th>
                      <th className="border-r px-2 py-2 border-cerulean-400">
                        Patente
                      </th>
                      <th className="border-r px-2 py-2 border-cerulean-400">
                        Total
                      </th>
                      <th className="border-r px-2 py-2 border-cerulean-400">
                        Incidencias
                      </th>
                      <th className="px-2 py-2 border-cerulean-400">Acciones</th>
                    </tr>
                  </thead>

                  <tbody className="bg-cerulean-50 text-xs">
                    {cobros.map((cobro) => (
                      <tr key={cobro.id}>
                        <td className="border-r border-b border-cerulean-200 px-2 py-2">
                          {formatDateFullWithHs(cobro.fecha)}
                        </td>
                        <td className="border-r border-b border-cerulean-200 px-2 py-2 font-bold">
                          {cobro.Acarreo?.Vehiculo?.patente ?? "-"}
                        </td>
                        <td className="border-r border-b border-cerulean-200 px-2 py-2">
                          {formatCurrency(cobro.total)}
                        </td>
                        <td className="border-r border-b border-cerulean-200 px-2 py-2 whitespace-pre-line">
                          {cobro.incidencias ?? "-"}
                        </td>
                        <td className="border-b border-cerulean-200 px-2 py-2">
                          <CallToActionButton
                            type="button"
                            handleSubmit={() => setIncidenciaCobro(cobro)}
                          >
                            Agregar incidencia
                          </CallToActionButton>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        <div className="flex w-full gap-2 justify-end mt-4">
          <CallToActionButton type="button" handleSubmit={() => setOpen(false)}>
            Cerrar
          </CallToActionButton>
        </div>
      </div>

      <AgregarIncidenciaTurnoModal
        open={incidenciaCobro !== null}
        onClose={() => setIncidenciaCobro(null)}
        tipo="cobro"
        turno={incidenciaCobro}
        titulo="Incidencia del cobro"
        descripcion={
          incidenciaCobro
            ? `${incidenciaCobro.Acarreo?.Vehiculo?.patente ?? "Sin patente"} · Total ${formatCurrency(incidenciaCobro.total)}`
            : undefined
        }
        onSuccess={() => {
          setIncidenciaCobro(null);
          setCobrosRefresh((n) => n + 1);
        }}
      />
      </>
    </Modal>
  );
}
