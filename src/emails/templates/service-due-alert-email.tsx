import { Button, Section, Text } from "@react-email/components";
import { EmailLayout, buttonStyle, paragraphStyle } from "../components/email-layout";

export type ServiceDueAlertEmailProps = {
  registrationNumber: string;
  callsign?: string | null;
  currentMileage: number;
  nextServiceDueMileage: number;
  remainingKm: number;
  dashboardUrl: string;
};

export function ServiceDueAlertEmail({
  registrationNumber,
  callsign,
  currentMileage,
  nextServiceDueMileage,
  remainingKm,
  dashboardUrl,
}: ServiceDueAlertEmailProps) {
  const overdue = remainingKm <= 0;
  const vehicleLabel = callsign ? `${registrationNumber} (${callsign})` : registrationNumber;

  return (
    <EmailLayout
      previewText={`${vehicleLabel} is due for a service soon`}
      heading={`Service due soon - ${vehicleLabel}`}
      supportEmail="johan@thewildernessproject.org"
    >
      <Text style={paragraphStyle}>
        {overdue ? (
          <>
            <strong>{vehicleLabel}</strong> is overdue for its next service by{" "}
            <strong>{Math.abs(remainingKm).toLocaleString()} km</strong>.
          </>
        ) : (
          <>
            <strong>{vehicleLabel}</strong> has only{" "}
            <strong>{remainingKm.toLocaleString()} km</strong> left before its next
            service is due.
          </>
        )}
      </Text>

      <Text style={paragraphStyle}>
        <strong>Current mileage:</strong> {currentMileage.toLocaleString()} km
        <br />
        <strong>Next service due at:</strong> {nextServiceDueMileage.toLocaleString()} km
      </Text>

      <Section style={{ marginTop: "24px" }}>
        <Button href={dashboardUrl} style={buttonStyle}>
          View in Dashboard
        </Button>
      </Section>
    </EmailLayout>
  );
}

export default ServiceDueAlertEmail;
