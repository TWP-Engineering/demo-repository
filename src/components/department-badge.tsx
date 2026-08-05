import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  departmentParts,
  departmentBadgeClassName,
  departmentBadgeLabel,
} from "@/lib/team-departments";

export function DepartmentBadge({ team }: { team: string | null }) {
  const parts = departmentParts(team);

  if (parts.length === 0) {
    return <span className="text-muted-foreground">—</span>;
  }

  if (parts.length === 1) {
    return (
      <Badge className={departmentBadgeClassName(parts[0])}>{departmentBadgeLabel(parts[0])}</Badge>
    );
  }

  // Compound role (e.g. "Management/Fundraising") - one pill split into a
  // color segment per department, in the order they appear.
  return (
    <div className="inline-flex overflow-hidden rounded-full text-xs font-medium">
      {parts.map((part, index) => (
        <span key={index} className={cn("px-2 py-0.5", departmentBadgeClassName(part))}>
          {departmentBadgeLabel(part)}
        </span>
      ))}
    </div>
  );
}
