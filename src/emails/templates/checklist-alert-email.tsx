import { Button, Section, Text } from "@react-email/components";
import { EmailLayout, buttonStyle, paragraphStyle } from "../components/email-layout";

export type ChecklistAlertFlaggedItem = {
  label: string;
  checked: boolean;
  comment: string | null;
};

export type ChecklistAlertSection = {
  sectionLabel: string;
  flaggedItems: ChecklistAlertFlaggedItem[];
  notesLabel: string;
  notesText?: string | null;
};

export type ChecklistAlertEmailProps = {
  title: string;
  driverName: string;
  checklistDate: string;
  tripName?: string | null;
  towingTrailerRegistration?: string | null;
  sections: ChecklistAlertSection[];
  dashboardUrl: string;
};

const notOkStyle = {
  color: "#dc2626",
  fontWeight: 700,
} as const;

function FlaggedItemLine({ item }: { item: ChecklistAlertFlaggedItem }) {
  const hasComment = Boolean(item.comment && item.comment.trim());
  return (
    <Text style={itemStyle}>
      <strong>{item.label}</strong>
      {!item.checked && (
        <>
          {" - "}
          <span style={notOkStyle}>Not OK</span>
        </>
      )}
      {hasComment && (
        <>
          {!item.checked ? " - " : ": "}
          {item.comment}
        </>
      )}
    </Text>
  );
}

function ChecklistSectionBlock({ section }: { section: ChecklistAlertSection }) {
  const hasNotes = Boolean(section.notesText && section.notesText.trim());

  return (
    <Section style={{ marginBottom: "16px" }}>
      <Text style={{ ...paragraphStyle, fontWeight: 700, marginBottom: "8px" }}>
        {section.sectionLabel}
      </Text>
      {section.flaggedItems.map((item, index) => (
        <FlaggedItemLine key={index} item={item} />
      ))}
      {hasNotes && (
        <Text style={itemStyle}>
          <strong>{section.notesLabel}:</strong> {section.notesText}
        </Text>
      )}
    </Section>
  );
}

export function ChecklistAlertEmail({
  title,
  driverName,
  checklistDate,
  tripName,
  towingTrailerRegistration,
  sections,
  dashboardUrl,
}: ChecklistAlertEmailProps) {
  return (
    <EmailLayout
      previewText={title}
      heading={title}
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

      {sections.map((section, index) => (
        <ChecklistSectionBlock key={index} section={section} />
      ))}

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
