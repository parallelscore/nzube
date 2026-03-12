/// <reference types="npm:@types/react@18.3.1" />

import * as React from 'npm:react@18.3.1'

import {
  Body,
  Container,
  Head,
  Heading,
  Html,
  Img,
  Link,
  Preview,
  Text,
  Hr,
  Section,
} from 'npm:@react-email/components@0.0.22'

interface WaitlistConfirmationProps {
  fullName: string
  unsubscribeUrl: string
}

export const WaitlistConfirmationEmail = ({
  fullName,
  unsubscribeUrl,
}: WaitlistConfirmationProps) => {
  const firstName = fullName.split(' ')[0] || fullName

  return (
    <Html lang="en" dir="ltr">
      <Head />
      <Preview>You're on the list — we'll be in touch soon</Preview>
      <Body style={main}>
        <Container style={container}>
          <Img
            src="https://acorrovcxrzgauyosqcc.supabase.co/storage/v1/object/public/email-assets/nzube-icon.png"
            width="40"
            height="40"
            alt="Nzube"
            style={logo}
          />
          <Heading style={h1}>You're on the list!</Heading>
          <Text style={text}>
            Hey {firstName}, thanks for requesting early access to Nzube. We're
            reviewing requests on a rolling basis and will be in touch within 24
            hours.
          </Text>
          <Section style={highlightBox}>
            <Text style={highlightText}>
              <strong>What's next?</strong> Our team will review your request and
              send you onboarding instructions when your account is ready.
            </Text>
          </Section>
          <Text style={text}>
            In the meantime, if you have any questions, just reply to this email
            — we'd love to hear from you.
          </Text>
          <Hr style={divider} />
          <Text style={footer}>
            Nzube — Governance for autonomous infrastructure
          </Text>
          <Text style={unsubscribeText}>
            <Link href={unsubscribeUrl} style={unsubscribeLink}>Unsubscribe</Link> from future emails.
          </Text>
        </Container>
      </Body>
    </Html>
  )
}

export default WaitlistConfirmationEmail

const main = {
  backgroundColor: '#ffffff',
  fontFamily: "'DM Sans', Arial, sans-serif",
}
const container = { padding: '32px 28px' }
const logo = { marginBottom: '24px' }
const h1 = {
  fontSize: '22px',
  fontWeight: 'bold' as const,
  color: '#1a1a2e',
  margin: '0 0 16px',
}
const text = {
  fontSize: '14px',
  color: '#7c8495',
  lineHeight: '1.6',
  margin: '0 0 20px',
}
const highlightBox = {
  backgroundColor: '#f0f0ff',
  borderLeft: '3px solid #6366F1',
  borderRadius: '6px',
  padding: '16px 20px',
  margin: '0 0 20px',
}
const highlightText = {
  fontSize: '14px',
  color: '#1a1a2e',
  lineHeight: '1.6',
  margin: '0',
}
const divider = {
  borderColor: '#e4e4e7',
  margin: '20px 0',
}
const footer = { fontSize: '12px', color: '#a1a1aa', margin: '8px 0 0' }
const unsubscribeText = { fontSize: '11px', color: '#a1a1aa', margin: '8px 0 0' }
const unsubscribeLink = { color: '#a1a1aa', textDecoration: 'underline' as const }
