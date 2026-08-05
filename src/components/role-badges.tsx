import { Badge } from "@/components/ui/badge";
import { highlightedRoleClassName } from "@/lib/team-roles";

export function RoleBadges({ role }: { role: string }) {
  const parts = role
    .split("/")
    .map((part) => part.trim())
    .filter(Boolean);

  return (
    <div className="flex flex-wrap gap-1">
      {parts.map((part, index) => {
        const roleClass = highlightedRoleClassName(part);
        return roleClass ? (
          <Badge key={index} className={roleClass}>
            {part}
          </Badge>
        ) : (
          <span key={index}>{part}</span>
        );
      })}
    </div>
  );
}
