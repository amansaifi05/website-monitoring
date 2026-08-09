import { ChartNoAxesCombined } from 'lucide-react';

export default function ReportsPage() {
  return (
    <div className="flex min-h-[400px] flex-col items-center justify-center rounded-lg border border-dashed border-border/60 bg-card/20 p-8 text-center backdrop-blur-md">
      <ChartNoAxesCombined className="size-10 text-muted-foreground mb-4" />
      <h3 className="text-lg font-semibold">Reports & Analytics</h3>
      <p className="text-sm text-muted-foreground mt-1">This section is currently under construction.</p>
    </div>
  );
}
