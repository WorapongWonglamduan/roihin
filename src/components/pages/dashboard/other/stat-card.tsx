import type { ComponentType } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function StatCard({
  icon: Icon,
  label,
  value,
  tone,
}: {
  icon: ComponentType<{ className?: string }>;
  label: string;
  value: string;
  tone?: "default" | "warning";
}) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-3">
          <div
            className={
              tone === "warning"
                ? "flex size-9 shrink-0 items-center justify-center rounded-lg bg-amber-500/10"
                : "flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10"
            }
          >
            <Icon className={tone === "warning" ? "size-4.5 text-amber-600" : "size-4.5 text-primary"} />
          </div>
          <CardTitle className="text-sm text-muted-foreground">{label}</CardTitle>
        </div>
      </CardHeader>
      <CardContent>
        <span className="text-2xl font-semibold">{value}</span>
      </CardContent>
    </Card>
  );
}
