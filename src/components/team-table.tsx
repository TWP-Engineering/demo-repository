"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { GripVertical, Filter } from "lucide-react";
import type { InferSelectModel } from "drizzle-orm";
import type { teamMembers } from "@/db/schema";
import { cn, formatMonthYear } from "@/lib/utils";
import { useColumnOrder } from "@/hooks/use-column-order";
import { SortableColumnHead } from "@/components/sortable-column-head";
import { StickyHorizontalScrollbar } from "@/components/sticky-horizontal-scrollbar";
import { PersonalInfoDialog } from "@/components/personal-info-dialog";
import { WorkContractDialog } from "@/components/work-contract-dialog";
import { RescueCoDialog } from "@/components/rescue-co-dialog";
import { DivvyCardDialog } from "@/components/divvy-card-dialog";
import { DepartmentBadge } from "@/components/department-badge";
import { RoleBadges } from "@/components/role-badges";
import { workContractRenewalDate } from "@/lib/team-contracts";
import { expiryBadgeClassName, expiryBadgeLabel } from "@/lib/expiry-status";
import { displayShortName } from "@/lib/team-names";
import {
  departmentBucket,
  departmentSortIndex,
  departmentParts,
  departmentBadgeClassName,
  dividerGroupLabel,
} from "@/lib/team-departments";
import { roleParts, ROLE_OPTIONS } from "@/lib/team-roles";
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
  | "wildmedix"
  | "tic"
  | "swift"
  | "rescueCo"
  | "divvyCards"
  | "tdcMedicals";

const COLUMN_LABELS: Record<ColumnKey, string> = {
  name: "",
  role: "Role",
  department: "Department",
  personalInfo: "Personal Information",
  workContract: "Work Contract",
  wildmedix: "Wildmedix",
  tic: "TIC",
  swift: "SWIFT",
  rescueCo: "Rescue.co",
  divvyCards: "Divvy Cards",
  tdcMedicals: "TDC Medicals",
};

// These columns have no data source yet - header only, filled in later.
const BLANK_COLUMNS = new Set<ColumnKey>(["tic", "swift", "tdcMedicals"]);

const RESCUE_CO_WARNING_THRESHOLD_DAYS = 14;
const DIVVY_CARD_WARNING_THRESHOLD_DAYS = 60;
// Matches the CFO's manual contract renewal scan, which flags renewals due
// within 60 days.
const WORK_CONTRACT_WARNING_THRESHOLD_DAYS = 60;

const DEFAULT_COLUMN_ORDER = Object.keys(COLUMN_LABELS) as ColumnKey[];

const COLUMN_ORDER_STORAGE_KEY = "team-table-column-order";

// Temporarily hidden from Team Overview - department is now shown via the
// section dividers instead, role is filterable from the toolbar without its
// own column, and personal info opens from the person's name instead of a
// dedicated column. Column definitions/data wiring stay intact in case any
// of these are re-enabled.
const HIDDEN_COLUMNS = new Set<ColumnKey>(["department", "role", "personalInfo"]);

function renderCell(key: ColumnKey, member: TeamMember) {
  if (BLANK_COLUMNS.has(key)) {
    return <span className="text-muted-foreground">—</span>;
  }
  const displayName = `${member.name} ${member.surname}`;
  switch (key) {
    case "name":
      return (
        <PersonalInfoDialog
          member={member}
          displayName={displayName}
          trigger={
            <button
              type="button"
              className="text-left hover:underline underline-offset-4"
            >
              {displayShortName(member.name, member.surname, member.nickname)}
            </button>
          }
        />
      );
    case "role":
      return member.role ? (
        <RoleBadges role={member.role} />
      ) : (
        <span className="text-muted-foreground">—</span>
      );
    case "department":
      return <DepartmentBadge team={member.team} />;
    case "personalInfo":
      return <PersonalInfoDialog member={member} displayName={displayName} />;
    case "workContract": {
      const renewal = workContractRenewalDate(member.workContractSignedDate);
      return (
        <WorkContractDialog
          memberId={member.id}
          displayName={displayName}
          fileName={member.workContractFileName}
          trigger={
            renewal ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className={cn(
                  expiryBadgeClassName(renewal, WORK_CONTRACT_WARNING_THRESHOLD_DAYS),
                  "border-transparent hover:opacity-90"
                )}
              >
                {expiryBadgeLabel(renewal)}
              </Button>
            ) : (
              <button type="button" className="text-left text-muted-foreground hover:underline underline-offset-4">
                Not added yet
              </button>
            )
          }
        />
      );
    }
    case "wildmedix": {
      const due = member.wildmedixRefresherDueDate;
      return due ? (
        <span>{formatMonthYear(due)}</span>
      ) : (
        <span className="text-muted-foreground">Not added yet</span>
      );
    }
    case "rescueCo": {
      const expiry = member.rescueCoExpiryDate;
      return (
        <RescueCoDialog
          member={member}
          displayName={displayName}
          trigger={
            expiry ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className={cn(
                  expiryBadgeClassName(expiry, RESCUE_CO_WARNING_THRESHOLD_DAYS),
                  "border-transparent hover:opacity-90"
                )}
              >
                {expiryBadgeLabel(expiry)}
              </Button>
            ) : (
              <button type="button" className="text-left text-muted-foreground hover:underline underline-offset-4">
                Not added yet
              </button>
            )
          }
        />
      );
    }
    case "divvyCards": {
      const expiry = member.divvyCardExpiryDate;
      return (
        <DivvyCardDialog
          memberId={member.id}
          displayName={displayName}
          expiryDate={expiry}
          trigger={
            expiry ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className={cn(
                  expiryBadgeClassName(expiry, DIVVY_CARD_WARNING_THRESHOLD_DAYS),
                  "border-transparent hover:opacity-90"
                )}
              >
                {expiryBadgeLabel(expiry)}
              </Button>
            ) : (
              <button type="button" className="text-left text-muted-foreground hover:underline underline-offset-4">
                Not added yet
              </button>
            )
          }
        />
      );
    }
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

// Within the Operations bucket, people sort by their most senior matching
// role before falling back to alphabetical - roles not in this list (or no
// role at all) sort after all four.
const ROLE_PRIORITY_ORDER = ["Manager", "Expedition Lead", "Boat Captain", "Land Support"];

function rolePriorityIndex(role: string | null): number {
  const indices = roleParts(role)
    .map((part) => ROLE_PRIORITY_ORDER.indexOf(part))
    .filter((i) => i !== -1);
  return indices.length > 0 ? Math.min(...indices) : ROLE_PRIORITY_ORDER.length;
}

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

    const roleDiff = rolePriorityIndex(a.role) - rolePriorityIndex(b.role);
    if (roleDiff !== 0) return roleDiff;

    return a.surname.localeCompare(b.surname) || a.name.localeCompare(b.name);
  });
}

// Soonest expiry first; people with no Rescue.co expiry date recorded sort
// to the end rather than to the (arbitrary) front.
function sortByRescueCoExpiry(members: TeamMember[]): TeamMember[] {
  return [...members].sort((a, b) => {
    if (!a.rescueCoExpiryDate && !b.rescueCoExpiryDate) return 0;
    if (!a.rescueCoExpiryDate) return 1;
    if (!b.rescueCoExpiryDate) return -1;
    return a.rescueCoExpiryDate.localeCompare(b.rescueCoExpiryDate);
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

function FilterButton({
  label,
  active,
  children,
}: {
  label: string;
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            "inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm transition-colors hover:bg-accent",
            active ? "border-primary text-primary" : "border-input text-muted-foreground"
          )}
        >
          <Filter className="size-3.5" />
          {label}
        </button>
      </PopoverTrigger>
      <PopoverContent align="start">{children}</PopoverContent>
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

export function TeamTable({
  members,
  addMemberSlot,
}: {
  members: TeamMember[];
  addMemberSlot?: React.ReactNode;
}) {
  const { order: fullOrder, moveColumn } = useColumnOrder(
    COLUMN_ORDER_STORAGE_KEY,
    DEFAULT_COLUMN_ORDER
  );
  const order = fullOrder.filter((columnKey) => !HIDDEN_COLUMNS.has(columnKey));
  const tableWrapperRef = useRef<HTMLDivElement>(null);
  const [draggingKey, setDraggingKey] = useState<ColumnKey | null>(null);
  const [search, setSearch] = useState("");
  const [columnFilters, setColumnFilters] = useState<Partial<Record<ColumnKey, string>>>({});
  const [departmentFilter, setDepartmentFilter] = useState<string | null>(null);
  const [roleFilter, setRoleFilter] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [sortMode, setSortMode] = useState<"department" | "rescueCoExpiry">("department");

  if (members.length === 0) {
    return (
      <p className="text-muted-foreground py-8 text-center text-sm">
        No team members yet.
      </p>
    );
  }

  const departmentOptions = [
    ...new Set(members.flatMap((m) => departmentParts(m.team))),
  ]
    .filter((part) => !["Board", "CEO", "CFO"].includes(part))
    .sort((a, b) => departmentSortIndex(a) - departmentSortIndex(b) || a.localeCompare(b));

  const roleOptions = [...ROLE_OPTIONS];

  const rescueCoExpiryOptions = [
    ...new Set(members.map((m) => m.rescueCoExpiryDate).filter((d): d is string => Boolean(d))),
  ].sort();

  const sortedMembers =
    sortMode === "rescueCoExpiry" ? sortByRescueCoExpiry(members) : sortByDepartment(members);

  const visibleMembers = sortedMembers.filter((member) => {
    const searchTerm = search.trim().toLowerCase();
    if (searchTerm) {
      const name = [member.name, member.nickname, member.surname]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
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
        <FilterButton label="Department" active={departmentFilter !== null}>
          <SingleSelectFilterMenu
            options={departmentOptions}
            value={departmentFilter}
            onChange={setDepartmentFilter}
          />
        </FilterButton>
        <FilterButton label="Role" active={roleFilter !== null}>
          <SingleSelectFilterMenu options={roleOptions} value={roleFilter} onChange={setRoleFilter} />
        </FilterButton>
        {selectedIds.size > 0 && (
          <DeleteSelectedButton
            selectedIds={[...selectedIds]}
            onDeleted={() => setSelectedIds(new Set())}
          />
        )}
        <div className="ml-auto">{addMemberSlot}</div>
      </div>

      <div ref={tableWrapperRef} className="team-table-scroll-container">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="sticky left-0 z-20 w-8 bg-background">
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
                className={columnKey === "name" ? "sticky left-8 z-20 border-r bg-background" : undefined}
              >
                <span className="inline-flex items-center gap-1">
                  <GripVertical className="text-muted-foreground size-3.5 shrink-0" />
                  {COLUMN_LABELS[columnKey]}
                  {columnKey === "rescueCo" ? (
                    <ColumnFilterIcon active={sortMode === "rescueCoExpiry"}>
                      <div className="space-y-0.5">
                        <button
                          type="button"
                          onClick={() => setSortMode("department")}
                          className={cn(
                            "block w-full rounded px-2 py-1 text-left text-sm hover:bg-accent",
                            sortMode === "department" && "font-semibold"
                          )}
                        >
                          All
                        </button>
                        {rescueCoExpiryOptions.map((expiry) => (
                          <button
                            key={expiry}
                            type="button"
                            onClick={() => setSortMode("rescueCoExpiry")}
                            className="block w-full rounded px-2 py-1 text-left text-sm hover:bg-accent"
                          >
                            {formatMonthYear(expiry)}
                          </button>
                        ))}
                      </div>
                    </ColumnFilterIcon>
                  ) : (
                    columnKey !== "name" && (
                      <ColumnFilterIcon active={Boolean(columnFilters[columnKey]?.trim())}>
                        <Input
                          value={columnFilters[columnKey] ?? ""}
                          onChange={(e) =>
                            setColumnFilters((prev) => ({ ...prev, [columnKey]: e.target.value }))
                          }
                          placeholder="Filter..."
                          className="h-8 text-xs"
                          autoFocus
                        />
                      </ColumnFilterIcon>
                    )
                  )}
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
            (sortMode === "department"
              ? withDividers(visibleMembers)
              : visibleMembers.map((member): RenderRow => ({ type: "row", member }))
            ).map((item, index) =>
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
                  <TableCell className="sticky left-0 z-20 bg-background">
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
                      className={cn(
                        columnKey === "name" &&
                          "sticky left-8 z-20 border-r bg-background font-medium"
                      )}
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
      <StickyHorizontalScrollbar wrapperRef={tableWrapperRef} />
    </div>
  );
}
