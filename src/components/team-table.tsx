"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { GripVertical, Filter } from "lucide-react";
import type { InferSelectModel } from "drizzle-orm";
import type { teamMembers } from "@/db/schema";
import { cn } from "@/lib/utils";
import { useColumnOrder } from "@/hooks/use-column-order";
import { SortableColumnHead } from "@/components/sortable-column-head";
import { PersonalInfoDialog } from "@/components/personal-info-dialog";
import { DepartmentBadge } from "@/components/department-badge";
import { RoleBadges } from "@/components/role-badges";
import {
  departmentBucket,
  departmentSortIndex,
  departmentParts,
  departmentBadgeClassName,
  dividerGroupLabel,
} from "@/lib/team-departments";
import { roleParts } from "@/lib/team-roles";
import { deleteTeamMembers } from "@/app/(protected)/team/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type TeamMember = InferSelectModel<typeof teamMembers>;

type ColumnKey =
  | "name"
  | "role"
  | "department"
  | "personalInfo"
  | "workContract"
  | "training"
  | "ticRescue"
  | "divvyCards"
  | "tdcMedicals";

const COLUMN_LABELS: Record<ColumnKey, string> = {
  name: "Department",
  role: "Role",
  department: "Department",
  personalInfo: "Personal Information",
  workContract: "Work Contract",
  training: "Training",
  ticRescue: "TIC/Rescue.co",
  divvyCards: "Divvy Cards",
  tdcMedicals: "TDC Medicals",
};

// These columns have no data source yet - header only, filled in later.
const BLANK_COLUMNS = new Set<ColumnKey>([
  "workContract",
  "training",
  "ticRescue",
  "divvyCards",
  "tdcMedicals",
]);

const DEFAULT_COLUMN_ORDER = Object.keys(COLUMN_LABELS) as ColumnKey[];

const COLUMN_ORDER_STORAGE_KEY = "team-table-column-order";

// Temporarily hidden from Team Overview - department is now shown via the
// section dividers instead. Column definition/data wiring stays intact for
// when it's re-enabled.
const HIDDEN_COLUMNS = new Set<ColumnKey>(["department"]);

function renderCell(key: ColumnKey, member: TeamMember) {
  if (BLANK_COLUMNS.has(key)) {
    return <span className="text-muted-foreground">—</span>;
  }
  switch (key) {
    case "name":
      return `${member.name} ${member.surname}`;
    case "role":
      return member.role ? (
        <RoleBadges role={member.role} />
      ) : (
        <span className="text-muted-foreground">—</span>
      );
    case "department":
      return <DepartmentBadge team={member.team} />;
    case "personalInfo":
      return (
        <PersonalInfoDialog member={member} displayName={`${member.name} ${member.surname}`} />
      );
  }
}

// Plain-text representation of a column's value, used for the free-text
// column filters. Columns with no real data yet (BLANK_COLUMNS) have
// nothing to filter on.
function filterableText(key: ColumnKey, member: TeamMember): string {
  switch (key) {
    case "name":
      return `${member.name} ${member.surname}`;
    default:
      return "";
  }
}

// Specific people pinned to the top of their own department bucket, by id.
const PINNED_TOP_IDS = new Set<number>([
  18, // Kim Von Brandis - Logistics
  41, // Rainer Von Brandis - Research
  22, // Johan Christiaan Van Der Westhuizen - Operations
  5, // Matthew Victor Sousa - Development
]);

function sortByDepartment(members: TeamMember[]): TeamMember[] {
  return [...members].sort((a, b) => {
    const bucketDiff =
      departmentSortIndex(departmentBucket(a.team)) - departmentSortIndex(departmentBucket(b.team));
    if (bucketDiff !== 0) return bucketDiff;

    const bucketNameDiff = departmentBucket(a.team).localeCompare(departmentBucket(b.team));
    if (bucketNameDiff !== 0) return bucketNameDiff;

    const aPinned = PINNED_TOP_IDS.has(a.id);
    const bPinned = PINNED_TOP_IDS.has(b.id);
    if (aPinned !== bPinned) return aPinned ? -1 : 1;

    return a.surname.localeCompare(b.surname) || a.name.localeCompare(b.name);
  });
}

function DeleteSelectedButton({
  selectedIds,
  onDeleted,
}: {
  selectedIds: number[];
  onDeleted: () => void;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleConfirm() {
    setError(null);
    startTransition(async () => {
      try {
        await deleteTeamMembers(selectedIds);
        setOpen(false);
        onDeleted();
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Delete failed.");
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="destructive" size="sm">
          Delete Selected ({selectedIds.length})
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            Delete {selectedIds.length} team member{selectedIds.length === 1 ? "" : "s"}?
          </DialogTitle>
        </DialogHeader>
        <p className="text-muted-foreground text-sm">
          This permanently deletes the selected team member
          {selectedIds.length === 1 ? "" : "s"} and all their personal information. This cannot be
          undone.
        </p>
        {error && <p className="text-destructive text-sm">{error}</p>}
        <div className="flex gap-2">
          <Button variant="outline" className="flex-1" onClick={() => setOpen(false)}>
            No
          </Button>
          <Button
            variant="destructive"
            className="flex-1"
            onClick={handleConfirm}
            disabled={isPending}
          >
            {isPending ? "Deleting..." : "Yes"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function ColumnFilterIcon({
  active,
  children,
}: {
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          draggable={false}
          onClick={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          className={cn(
            "rounded p-0.5 transition-colors hover:bg-accent",
            active ? "text-primary" : "text-muted-foreground"
          )}
        >
          <Filter className="size-3.5" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        onClick={(e) => e.stopPropagation()}
        onMouseDown={(e) => e.stopPropagation()}
      >
        {children}
      </PopoverContent>
    </Popover>
  );
}

function SingleSelectFilterMenu({
  options,
  value,
  onChange,
}: {
  options: string[];
  value: string | null;
  onChange: (value: string | null) => void;
}) {
  return (
    <div className="space-y-0.5">
      <button
        type="button"
        onClick={() => onChange(null)}
        className={cn(
          "block w-full rounded px-2 py-1 text-left text-sm hover:bg-accent",
          value === null && "font-semibold"
        )}
      >
        All
      </button>
      {options.map((option) => (
        <button
          key={option}
          type="button"
          onClick={() => onChange(option)}
          className={cn(
            "block w-full rounded px-2 py-1 text-left text-sm hover:bg-accent",
            value === option && "font-semibold"
          )}
        >
          {option}
        </button>
      ))}
    </div>
  );
}

type RenderRow =
  | { type: "divider"; label: string }
  | { type: "row"; member: TeamMember };

function withDividers(members: TeamMember[]): RenderRow[] {
  const rows: RenderRow[] = [];
  let lastGroup: string | null = null;
  for (const member of members) {
    const group = dividerGroupLabel(departmentBucket(member.team));
    if (group !== lastGroup) {
      rows.push({ type: "divider", label: group });
      lastGroup = group;
    }
    rows.push({ type: "row", member });
  }
  return rows;
}

export function TeamTable({ members }: { members: TeamMember[] }) {
  const { order: fullOrder, moveColumn } = useColumnOrder(
    COLUMN_ORDER_STORAGE_KEY,
    DEFAULT_COLUMN_ORDER
  );
  const order = fullOrder.filter((columnKey) => !HIDDEN_COLUMNS.has(columnKey));
  const [draggingKey, setDraggingKey] = useState<ColumnKey | null>(null);
  const [search, setSearch] = useState("");
  const [columnFilters, setColumnFilters] = useState<Partial<Record<ColumnKey, string>>>({});
  const [departmentFilter, setDepartmentFilter] = useState<string | null>(null);
  const [roleFilter, setRoleFilter] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());

  if (members.length === 0) {
    return (
      <p className="text-muted-foreground py-8 text-center text-sm">
        No team members yet.
      </p>
    );
  }

  const departmentOptions = [
    ...new Set(members.flatMap((m) => departmentParts(m.team))),
  ].sort((a, b) => departmentSortIndex(a) - departmentSortIndex(b) || a.localeCompare(b));

  const roleOptions = [...new Set(members.flatMap((m) => roleParts(m.role)))].sort((a, b) =>
    a.localeCompare(b)
  );

  const visibleMembers = sortByDepartment(members).filter((member) => {
    const searchTerm = search.trim().toLowerCase();
    if (searchTerm) {
      const name = `${member.name} ${member.surname}`.toLowerCase();
      if (!name.includes(searchTerm)) return false;
    }
    if (departmentFilter && !departmentParts(member.team).includes(departmentFilter)) {
      return false;
    }
    if (roleFilter && !roleParts(member.role).includes(roleFilter)) {
      return false;
    }
    for (const key of order) {
      if (key === "name" || key === "role") continue;
      const filterValue = columnFilters[key]?.trim().toLowerCase();
      if (!filterValue) continue;
      if (!filterableText(key, member).toLowerCase().includes(filterValue)) return false;
    }
    return true;
  });

  const allVisibleSelected =
    visibleMembers.length > 0 && visibleMembers.every((m) => selectedIds.has(m.id));

  function toggleSelected(id: number) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleSelectAllVisible() {
    setSelectedIds((prev) => {
      if (allVisibleSelected) {
        const next = new Set(prev);
        for (const m of visibleMembers) next.delete(m.id);
        return next;
      }
      const next = new Set(prev);
      for (const m of visibleMembers) next.add(m.id);
      return next;
    });
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search team members..."
          className="max-w-xs"
        />
        {selectedIds.size > 0 && (
          <DeleteSelectedButton
            selectedIds={[...selectedIds]}
            onDeleted={() => setSelectedIds(new Set())}
          />
        )}
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-8">
              <input
                type="checkbox"
                className="size-4"
                checked={allVisibleSelected}
                onChange={toggleSelectAllVisible}
                aria-label="Select all visible team members"
              />
            </TableHead>
            {order.map((columnKey) => (
              <SortableColumnHead
                key={columnKey}
                columnKey={columnKey}
                draggingKey={draggingKey}
                onDragStateChange={setDraggingKey}
                onReorder={moveColumn}
              >
                <span className="inline-flex items-center gap-1">
                  <GripVertical className="text-muted-foreground size-3.5 shrink-0" />
                  {COLUMN_LABELS[columnKey]}
                  <ColumnFilterIcon
                    active={
                      columnKey === "name"
                        ? departmentFilter !== null
                        : columnKey === "role"
                          ? roleFilter !== null
                          : Boolean(columnFilters[columnKey]?.trim())
                    }
                  >
                    {columnKey === "name" ? (
                      <SingleSelectFilterMenu
                        options={departmentOptions}
                        value={departmentFilter}
                        onChange={setDepartmentFilter}
                      />
                    ) : columnKey === "role" ? (
                      <SingleSelectFilterMenu
                        options={roleOptions}
                        value={roleFilter}
                        onChange={setRoleFilter}
                      />
                    ) : (
                      <Input
                        value={columnFilters[columnKey] ?? ""}
                        onChange={(e) =>
                          setColumnFilters((prev) => ({ ...prev, [columnKey]: e.target.value }))
                        }
                        placeholder="Filter..."
                        className="h-8 text-xs"
                        autoFocus
                      />
                    )}
                  </ColumnFilterIcon>
                </span>
              </SortableColumnHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {visibleMembers.length === 0 ? (
            <TableRow>
              <TableCell colSpan={order.length + 1} className="text-muted-foreground text-center">
                No team members match your search/filters.
              </TableCell>
            </TableRow>
          ) : (
            withDividers(visibleMembers).map((item, index) =>
              item.type === "divider" ? (
                <TableRow key={`divider-${item.label}-${index}`} className="group hover:bg-transparent">
                  <TableCell colSpan={order.length + 1} className="p-0">
                    <div
                      className={cn(
                        "flex h-1.5 items-center overflow-hidden px-3 text-sm font-semibold transition-all duration-200 ease-out group-hover:h-8",
                        departmentBadgeClassName(item.label)
                      )}
                    >
                      <span className="opacity-0 whitespace-nowrap transition-opacity duration-150 group-hover:opacity-100">
                        {item.label}
                      </span>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                <TableRow key={item.member.id}>
                  <TableCell>
                    <input
                      type="checkbox"
                      className="size-4"
                      checked={selectedIds.has(item.member.id)}
                      onChange={() => toggleSelected(item.member.id)}
                      aria-label={`Select ${item.member.name} ${item.member.surname}`}
                    />
                  </TableCell>
                  {order.map((columnKey) => (
                    <TableCell
                      key={columnKey}
                      className={cn(columnKey === "name" && "font-medium")}
                    >
                      {renderCell(columnKey, item.member)}
                    </TableCell>
                  ))}
                </TableRow>
              )
            )
          )}
        </TableBody>
      </Table>
    </div>
  );
}
