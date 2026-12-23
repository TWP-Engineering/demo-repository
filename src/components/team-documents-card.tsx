"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { FileText, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { formatDisplayDate } from "@/lib/utils";
import { uploadTeamMemberDocument, deleteTeamMemberDocument } from "@/app/(protected)/reviews/actions";
import { contractStatus, contractStatusBadgeClassName } from "@/lib/contract-status";
import { rescueInsuranceStatus, rescueInsuranceStatusBadgeClassName } from "@/lib/rescue-insurance-status";
import { passportStatus, passportStatusBadgeClassName } from "@/lib/passport-status";

const DOCUMENT_TYPES = ["Performance Review", "SOP", "Health & Safety Policy", "Other"] as const;
type DocumentType = (typeof DOCUMENT_TYPES)[number];

export type TeamMemberDocument = {
  id: number;
  documentType: DocumentType;
  fileName: string;
  uploadedAt: string;
};

const SELECT_CLASS =
  "h-9 w-full min-w-0 rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 md:text-sm dark:bg-input/30";

export function TeamDocumentsCard({
  teamMemberId,
  documents,
  workContractSignedDate,
  rescueCoExpiryDate,
  passportNumber,
  passportExpiry,
}: {
  teamMemberId: number;
  documents: TeamMemberDocument[];
  workContractSignedDate: string | null;
  rescueCoExpiryDate: string | null;
  passportNumber: string | null;
  passportExpiry: string | null;
}) {
  const status = contractStatus(workContractSignedDate);
  const insuranceStatus = rescueInsuranceStatus(rescueCoExpiryDate);
  const passport = passportStatus(passportExpiry);

  return (
    <Card className="space-y-3 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-medium">Documents</h2>
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground">Work Contract:</span>
            <Badge className={contractStatusBadgeClassName(status)}>{status}</Badge>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground">Rescue Insurance:</span>
            <Badge className={rescueInsuranceStatusBadgeClassName(insuranceStatus)}>{insuranceStatus}</Badge>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground">Passport:</span>
            <Badge className={passportStatusBadgeClassName(passport)}>{passport}</Badge>
          </div>
        </div>
      </div>
      {(passportNumber || passportExpiry) && (
        <p className="text-muted-foreground text-sm">
          {passportNumber ? `# ${passportNumber}` : "No number on record"}
          {passportExpiry ? ` · expires ${passportExpiry}` : ""}
        </p>
      )}
      {documents.length === 0 ? (
        <p className="text-muted-foreground text-sm">No documents uploaded yet.</p>
      ) : (
        <ul className="space-y-2">
          {documents.map((doc) => (
            <DocumentRow key={doc.id} document={doc} />
          ))}
        </ul>
      )}
      <UploadDocumentForm teamMemberId={teamMemberId} />
    </Card>
  );
}

function DocumentRow({ document }: { document: TeamMemberDocument }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleDelete(e: React.MouseEvent) {
    e.preventDefault();
    setError(null);
    const formData = new FormData();
    formData.set("id", String(document.id));

    startTransition(async () => {
      try {
        await deleteTeamMemberDocument(formData);
        setConfirming(false);
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Something went wrong.");
      }
    });
  }

  return (
    <li className="flex items-center justify-between gap-2 rounded-md border p-2 text-sm">
      <a
        href={`/api/team-documents/${document.id}`}
        target="_blank"
        rel="noopener noreferrer"
        className="flex min-w-0 items-center gap-2 hover:underline"
      >
        <FileText className="text-muted-foreground size-4 shrink-0" />
        <span className="truncate">{document.fileName}</span>
      </a>
      <div className="flex shrink-0 items-center gap-2">
        <span className="text-muted-foreground text-xs">{document.documentType}</span>
        <span className="text-muted-foreground text-xs">{formatDisplayDate(document.uploadedAt)}</span>
        <AlertDialog open={confirming} onOpenChange={(next) => { setConfirming(next); if (next) setError(null); }}>
          <AlertDialogTrigger asChild>
            <Button variant="ghost" size="icon-sm" title="Delete document">
              <Trash2 className="size-3.5" />
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete this document?</AlertDialogTitle>
              <AlertDialogDescription>
                &quot;{document.fileName}&quot; will be permanently removed. This can&apos;t be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            {error && <p className="text-destructive text-sm">{error}</p>}
            <AlertDialogFooter>
              <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
              <AlertDialogAction
                disabled={isPending}
                onClick={handleDelete}
                className="bg-destructive text-white hover:bg-destructive/90 focus-visible:ring-destructive/20 dark:bg-destructive/60 dark:focus-visible:ring-destructive/40"
              >
                {isPending ? "Deleting…" : "Confirm"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </li>
  );
}

function UploadDocumentForm({ teamMemberId }: { teamMemberId: number }) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [documentType, setDocumentType] = useState<DocumentType>("Performance Review");
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const file = fileInputRef.current?.files?.[0];
    if (!file) {
      setError("Choose a file to upload.");
      return;
    }

    const formData = new FormData();
    formData.set("teamMemberId", String(teamMemberId));
    formData.set("documentType", documentType);
    formData.set("file", file);

    startTransition(async () => {
      try {
        await uploadTeamMemberDocument(formData);
        router.refresh();
        setDocumentType("Performance Review");
        if (fileInputRef.current) fileInputRef.current.value = "";
      } catch (err) {
        setError(err instanceof Error ? err.message : "Something went wrong.");
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-2 pt-2">
      <select className={SELECT_CLASS} value={documentType} onChange={(e) => setDocumentType(e.target.value as DocumentType)}>
        {DOCUMENT_TYPES.map((type) => (
          <option key={type} value={type}>
            {type}
          </option>
        ))}
      </select>
      <input
        ref={fileInputRef}
        type="file"
        className="text-muted-foreground file:text-foreground h-9 w-full min-w-0 rounded-md border border-input bg-transparent text-sm outline-none file:mr-3 file:h-full file:border-0 file:bg-transparent file:px-3 file:font-medium"
      />
      {error && <p className="text-destructive col-span-2 text-sm">{error}</p>}
      <Button type="submit" size="sm" disabled={isPending} className="col-span-2">
        {isPending ? "Uploading…" : "Upload Document"}
      </Button>
    </form>
  );
}
