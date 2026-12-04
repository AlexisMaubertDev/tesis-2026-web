import { useNavigate } from "react-router-dom";
import MainLayout from "../components/layout/MainLayout";
import PageLayout from "../components/layout/PageLayout";
import CallToActionButton from "../components/ui/CallToActionButton";

/**
 * 404 · Página no encontrada.
 *
 * Se renderiza para cualquier ruta no registrada (`path="*"` en el router).
 * El titular es grande y en negrita; los accesos directos son volver al inicio
 * o volver a atrás (navegación hacia atrás en el historial).
 */
export default function NotFoundPage() {
  const navigate = useNavigate();

  const volverAlInicio = () => {
    navigate("/");
  };

  const volverAtras = () => {
    navigate(-1);
  };

  return (
    <PageLayout>
      <MainLayout>
        <main className="flex flex-col justify-start items-center py-4 px-4 w-full">
          <section className="w-full max-w-6xl bg-san-marino-100 rounded shadow p-8 flex flex-col gap-6 items-center text-center">
            <p className="text-xs font-bold uppercase tracking-widest text-scarlet-rush-700">
              Error 404
            </p>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold uppercase text-zinc-900">
              Página no encontrada
            </h1>
            <p className="text-sm text-cerulean-900 max-w-xl">
              La página que buscás no existe o se movió a otra dirección. Revisá
              el menú o volvé para continuar trabajando.
            </p>

            <div className="flex flex-wrap gap-2 justify-center pt-2">
              <CallToActionButton type="button" handleSubmit={volverAlInicio}>
                Volver al inicio
              </CallToActionButton>
              <CallToActionButton type="button" handleSubmit={volverAtras}>
                Volver a atrás
              </CallToActionButton>
            </div>

            <p className="text-xs text-cerulean-800">
              Si el problema persiste, contactá al equipo de sistemas.
            </p>
          </section>
        </main>
      </MainLayout>
    </PageLayout>
  );
}
