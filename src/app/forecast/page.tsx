import { AppShell } from "@/components/app-shell";
import { ForecastView } from "@/components/pages/forecast-view";

export default function ForecastPage() {
  return (
    <AppShell title="Forecast" eyebrow="Deterministic scenario planning">
      <ForecastView />
    </AppShell>
  );
}
