import { Button, Section, Text } from "@react-email/components";
import { EmailLayout, buttonStyle, paragraphStyle } from "../components/email-layout";

export type LicenseDiscAlertEmailProps = {
  registrationNumber: string;
  callsign?: string | null;
  expiryDate: string;
  daysRemaining: number;
  dashboardUrl: string;
};

export function LicenseDiscAlertEmail({
  registrationNumber,
  callsign,
  expiryDate,
  daysRemaining,
  dashboardUrl,
}: LicenseDiscAlertEmailProps) {
  const vehicleLabel = callsign ? `${registrationNumber} (${callsign})` : registrationNumber;
  const expired = daysRemaining < 0;

  return (
    <EmailLayout
      previewText={`${vehicleLabel}'s license disc expires soon`}
      heading={`License disc expiring soon - ${vehicleLabel}`}
      supportEmail="johan@thewildernessproject.org"
    >
      <Text style={paragraphStyle}>
        {expired ? (
          <>
            <strong>{vehicleLabel}</strong>&apos;s license disc expired on{" "}
            <strong>{expiryDate}</strong>.
          </>
        ) : (
          <>
            <strong>{vehicleLabel}</strong>&apos;s license disc expires on{" "}
            <strong>{expiryDate}</strong> ({daysRemaining} day
            {daysRemaining === 1 ? "" : "s"} from now).
          </>
        )}
      </Text>

      <Section style={{ marginTop: "24px" }}>
        <Button href={dashboardUrl} style={buttonStyle}>
          View in Dashboard
        </Button>
      </Section>
    </EmailLayout>
  );
}

export default LicenseDiscAlertEmail;
