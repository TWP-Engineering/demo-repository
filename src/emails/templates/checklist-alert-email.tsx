import { Button, Section, Text } from "@react-email/components";
import { EmailLayout, buttonStyle, paragraphStyle } from "../components/email-layout";

export type ChecklistAlertFlaggedItem = {
  label: string;
  checked: boolean;
  comment: string | null;
};

export type ChecklistAlertEmailProps = {
  registrationNumber: string;
  checklistLabel: string;
  driverName: string;
  checklistDate: string;
  tripName?: string | null;
  towingTrailerRegistration?: string | null;
  flaggedItems: ChecklistAlertFlaggedItem[];
  notesLabel: string;
  notesText?: string | null;
  dashboardUrl: string;
};

function flaggedItemReason(item: ChecklistAlertFlaggedItem): string {
  if (!item.checked) {
    return item.comment ? `Not confirmed OK - ${item.comment}` : "Not confirmed OK";
  }
  return item.comment ?? "";
}

export function ChecklistAlertEmail({
  registrationNumber,
  checklistLabel,
  driverName,
  checklistDate,
  tripName,
  towingTrailerRegistration,
  flaggedItems,
  notesLabel,
  notesText,
  dashboardUrl,
}: ChecklistAlertEmailProps) {
  return (
    <EmailLayout
      previewText={`${checklistLabel} flagged for ${registrationNumber}`}
      heading={`${checklistLabel} flagged - ${registrationNumber}`}
      supportEmail="johan@thewildernessproject.org"
    >
      <Text style={paragraphStyle}>
        <strong>Driver:</strong> {driverName}
        <br />
        <strong>Date:</strong> {checklistDate}
        {tripName ? (
          <>
            <br />
            <strong>Trip:</strong> {tripName}
          </>
        ) : null}
        {towingTrailerRegistration ? (
          <>
            <br />
            <strong>Towing trailer:</strong> {towingTrailerRegistration}
          </>
        ) : null}
      </Text>

      {flaggedItems.length > 0 && (
        <Section>
          <Text style={{ ...paragraphStyle, fontWeight: 600, marginBottom: "8px" }}>
            Items needing attention:
          </Text>
          {flaggedItems.map((item, index) => (
            <Text key={index} style={itemStyle}>
              - {item.label}
              {flaggedItemReason(item) ? `: ${flaggedItemReason(item)}` : ""}
            </Text>
          ))}
        </Section>
      )}

      {notesText && (
        <Section>
          <Text style={{ ...paragraphStyle, fontWeight: 600, marginBottom: "4px" }}>
            {notesLabel}:
          </Text>
          <Text style={paragraphStyle}>{notesText}</Text>
        </Section>
      )}

      <Section style={{ marginTop: "24px" }}>
        <Button href={dashboardUrl} style={buttonStyle}>
          View in Dashboard
        </Button>
      </Section>
    </EmailLayout>
  );
}

const itemStyle = {
  ...paragraphStyle,
  margin: "0 0 6px",
} as const;

export default ChecklistAlertEmail;
