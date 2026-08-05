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
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type TeamMember = InferSelectModel<typeof teamMembers>;

type ColumnKey =
  | "name"
  | "personalInfo"
  | "medicalAid"
  | "bankDetails"
  | "workContract"
  | "training"
  | "ticRescue"
  | "divvyCards"
  | "tdcMedicals";

const COLUMN_LABELS: Record<ColumnKey, string> = {
  name: "Name",
  personalInfo: "Personal Information",
  medicalAid: "Medical Aid",
  bankDetails: "Bank Details",
  workContract: "Work Contract",
  training: "Training",
  ticRescue: "TIC/Rescue.co",
  divvyCards: "Divvy Cards",
  tdcMedicals: "TDC Medicals",
};

// These columns have no data source yet - header only, filled in later.
const BLANK_COLUMNS = new Set<ColumnKey>([
  "medicalAid",
  "bankDetails",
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
    case "personalInfo":
      return (
        <PersonalInfoDialog member={member} displayName={`${member.name} ${member.surname}`} />
      );
  }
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
        {members.map((member) => (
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
