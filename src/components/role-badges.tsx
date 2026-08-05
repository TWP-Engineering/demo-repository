import { Badge } from "@/components/ui/badge";
import { highlightedRoleClassName, roleParts } from "@/lib/team-roles";

export function RoleBadges({ role }: { role: string }) {
  const parts = roleParts(role);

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
