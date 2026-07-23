import { Text } from "@react-email/components";
import { EmailLayout, paragraphStyle } from "../components/email-layout";

export type SystemTestEmailProps = {
  appName?: string;
  message?: string;
};

export function SystemTestEmail({
  appName = "TWP Operations Dashboard",
  message = "Email delivery is configured correctly.",
}: SystemTestEmailProps) {
  return (
    <EmailLayout
      previewText={`${appName} email test`}
      heading={`${appName} email test`}
      supportEmail="johan@thewildernessproject.org"
    >
      <Text style={paragraphStyle}>{message}</Text>
    </EmailLayout>
  );
}

export default SystemTestEmail;
