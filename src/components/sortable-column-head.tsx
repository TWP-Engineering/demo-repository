"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { TableHead } from "@/components/ui/table";

export function SortableColumnHead<T extends string>({
  columnKey,
  draggingKey,
  onDragStateChange,
  onReorder,
  alignRight,
  className,
  children,
}: {
  columnKey: T;
  draggingKey: T | null;
  onDragStateChange: (key: T | null) => void;
  onReorder: (from: T, to: T) => void;
  alignRight?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <TableHead
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData("text/plain", columnKey);
        e.dataTransfer.effectAllowed = "move";
        onDragStateChange(columnKey);
      }}
      onDragEnd={() => onDragStateChange(null)}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        const from = e.dataTransfer.getData("text/plain") as T;
        onReorder(from, columnKey);
        onDragStateChange(null);
      }}
      className={cn(
        "cursor-grab select-none active:cursor-grabbing",
        alignRight && "text-right",
        draggingKey === columnKey && "opacity-40",
        className
      )}
    >
      {children}
    </TableHead>
  );
}
