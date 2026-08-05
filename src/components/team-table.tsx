"use client";

import { useState } from "react";
import { GripVertical } from "lucide-react";
import type { InferSelectModel } from "drizzle-orm";
import type { teamMembers } from "@/db/schema";
import { cn } from "@/lib/utils";
import { useColumnOrder } from "@/hooks/use-column-order";
import { SortableColumnHead } from "@/components/sortable-column-head";
import { PersonalInfoDialog } from "@/components/personal-info-dialog";
import {
  departmentBucket,
  departmentSortIndex,
  departmentColorClassName,
} from "@/lib/team-departments";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type TeamMember = InferSelectModel<typeof teamMembers>;

type ColumnKey =
  | "name"
  | "department"
  | "personalInfo"
  | "workContract"
  | "training"
  | "ticRescue"
  | "divvyCards"
  | "tdcMedicals";

const COLUMN_LABELS: Record<ColumnKey, string> = {
  name: "Name",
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

function renderCell(key: ColumnKey, member: TeamMember) {
  if (BLANK_COLUMNS.has(key)) {
    return <span className="text-muted-foreground">—</span>;
  }
  switch (key) {
    case "name":
      return `${member.name} ${member.surname}`;
    case "department": {
      const bucket = departmentBucket(member.team);
      return member.team ? (
        <span className={departmentColorClassName(bucket)}>{member.team}</span>
      ) : (
        <span className="text-muted-foreground">—</span>
      );
    }
    case "personalInfo":
      return (
        <PersonalInfoDialog member={member} displayName={`${member.name} ${member.surname}`} />
      );
  }
}

function sortByDepartment(members: TeamMember[]): TeamMember[] {
  return [...members].sort((a, b) => {
    const bucketDiff =
      departmentSortIndex(departmentBucket(a.team)) - departmentSortIndex(departmentBucket(b.team));
    if (bucketDiff !== 0) return bucketDiff;

    const bucketNameDiff = departmentBucket(a.team).localeCompare(departmentBucket(b.team));
    if (bucketNameDiff !== 0) return bucketNameDiff;

    return a.surname.localeCompare(b.surname) || a.name.localeCompare(b.name);
  });
}

export function TeamTable({ members }: { members: TeamMember[] }) {
  const { order, moveColumn } = useColumnOrder(COLUMN_ORDER_STORAGE_KEY, DEFAULT_COLUMN_ORDER);
  const [draggingKey, setDraggingKey] = useState<ColumnKey | null>(null);

  if (members.length === 0) {
    return (
      <p className="text-muted-foreground py-8 text-center text-sm">
        No team members yet.
      </p>
    );
  }

  const sortedMembers = sortByDepartment(members);

  return (
    <Table>
      <TableHeader>
        <TableRow>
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
              </span>
            </SortableColumnHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {sortedMembers.map((member) => (
          <TableRow key={member.id}>
            {order.map((columnKey) => (
              <TableCell key={columnKey} className={cn(columnKey === "name" && "font-medium")}>
                {renderCell(columnKey, member)}
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
