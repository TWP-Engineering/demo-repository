import { Button, Section, Text } from "@react-email/components";
import { EmailLayout, buttonStyle, paragraphStyle } from "../components/email-layout";

export type PasswordResetEmailProps = {
  name: string;
  url: string;
};

export function PasswordResetEmail({ name, url }: PasswordResetEmailProps) {
  return (
    <EmailLayout
      previewText="Reset your TWP Dashboard password"
      heading="Reset your password"
      supportEmail="johan@thewildernessproject.org"
    >
      <Text style={paragraphStyle}>Hi {name},</Text>
      <Text style={paragraphStyle}>
        An admin has requested a password reset for your TWP Dashboard account. Click
        below to set a new password. This link expires in 1 hour.
      </Text>

      <Section style={{ margin: "24px 0" }}>
        <Button href={url} style={buttonStyle}>
          Reset Password
        </Button>
      </Section>

      <Text style={paragraphStyle}>
        If you weren&apos;t expecting this, you can ignore this email - your password
        won&apos;t change unless you click the link above and set a new one.
      </Text>
    </EmailLayout>
  );
}

export default PasswordResetEmail;
