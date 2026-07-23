import type { ReactNode } from "react";
import {
  Body,
  Container,
  Head,
  Heading,
  Html,
  Hr,
  Link,
  Preview,
  Section,
  Text,
} from "@react-email/components";

type EmailLayoutProps = {
  previewText: string;
  heading: string;
  supportEmail?: string;
  children: ReactNode;
};

export function EmailLayout({
  previewText,
  heading,
  supportEmail,
  children,
}: EmailLayoutProps) {
  return (
    <Html lang="en">
      <Head />
      <Preview>{previewText}</Preview>

      <Body style={body}>
        <Container style={container}>
          <Text style={brand}>The Wilderness Project</Text>
          <Heading style={headingStyle}>{heading}</Heading>
          <Hr style={divider} />

          <Section>{children}</Section>

          <Text style={signOff}>
            Kind regards,
            <br />
            <strong>TWP Operations</strong>
          </Text>

          {supportEmail && (
            <>
              <Hr style={divider} />
              <Text style={footer}>
                Need help? <Link href={`mailto:${supportEmail}`}>{supportEmail}</Link>
              </Text>
            </>
          )}
        </Container>
      </Body>
    </Html>
  );
}

export const paragraphStyle = {
  color: "#374151",
  fontSize: "16px",
  lineHeight: "26px",
  margin: "0 0 16px",
} as const;

export const buttonStyle = {
  backgroundColor: "#2563eb",
  borderRadius: "8px",
  color: "#ffffff",
  display: "inline-block",
  fontSize: "16px",
  fontWeight: "600",
  padding: "14px 28px",
  textDecoration: "none",
} as const;

const body = {
  backgroundColor: "#f3f4f6",
  fontFamily:
    "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
  margin: "0",
  padding: "40px 20px",
} as const;

const container = {
  backgroundColor: "#ffffff",
  borderRadius: "12px",
  margin: "0 auto",
  maxWidth: "600px",
  padding: "32px",
} as const;

const brand = {
  color: "#166534",
  fontSize: "13px",
  fontWeight: "600",
  letterSpacing: "0.05em",
  margin: "0 0 8px",
  textTransform: "uppercase",
} as const;

const headingStyle = {
  color: "#111827",
  fontSize: "26px",
  margin: "0 0 24px",
} as const;

const divider = {
  borderColor: "#e5e7eb",
  margin: "24px 0",
} as const;

const signOff = {
  ...paragraphStyle,
  marginTop: "32px",
} as const;

const footer = {
  color: "#6b7280",
  fontSize: "13px",
  lineHeight: "20px",
  margin: "0",
} as const;
