/// <reference types="npm:@types/react@18.3.1" />

import * as React from 'npm:react@18.3.1'

import {
  Body,
  Container,
  Head,
  Heading,
  Html,
  Img,
  Preview,
  Text,
  Hr,
} from 'npm:@react-email/components@0.0.22'

interface WaitlistNotificationProps {
  fullName: string
  workEmail: string
  company: string
  role: string
  agentCount: string
  submittedAt: string
}

export const WaitlistNotificationEmail = ({
  fullName,
  workEmail,
  company,
  role,
  agentCount,
  submittedAt,
}: WaitlistNotificationProps) => (
  <Html lang="en" dir="ltr">
    <Head />
    <Preview>New waitlist request from {fullName} at {company}</Preview>
    <Body style={main}>
      <Container style={container}>
        <Img src="https://acorrovcxrzgauyosqcc.supabase.co/storage/v1/object/public/email-assets/nzube-icon.png" width="40" height="40" alt="Nzube" style={logo} />
        <Heading style={h1}>New Access Request</Heading>
        <Text style={text}>
          Someone just requested early access to Nzube. Here are the details:
        </Text>
        <Hr style={divider} />
        <table style={detailsTable}>
          <tbody>
            <tr>
              <td style={labelCell}>Name</td>
              <td style={valueCell}>{fullName}</td>
            </tr>
            <tr>
              <td style={labelCell}>Email</td>
              <td style={valueCell}>{workEmail}</td>
            </tr>
            <tr>
              <td style={labelCell}>Company</td>
              <td style={valueCell}>{company}</td>
            </tr>
            <tr>
              <td style={labelCell}>Role</td>
              <td style={valueCell}>{role}</td>
            </tr>
            <tr>
              <td style={labelCell}>AI Agents</td>
              <td style={valueCell}>{agentCount}</td>
            </tr>
            <tr>
              <td style={labelCell}>Submitted</td>
              <td style={valueCell}>{submittedAt}</td>
            </tr>
          </tbody>
        </table>
        <Hr style={divider} />
        <Text style={footer}>
          This is an automated notification from Nzube waitlist.
        </Text>
      </Container>
    </Body>
  </Html>
)

export default WaitlistNotificationEmail

const main = { backgroundColor: '#ffffff', fontFamily: "'DM Sans', Arial, sans-serif" }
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
const divider = {
  borderColor: '#e4e4e7',
  margin: '20px 0',
}
const detailsTable = {
  width: '100%' as const,
  borderCollapse: 'collapse' as const,
}
const labelCell = {
  fontSize: '13px',
  fontWeight: '600' as const,
  color: '#1a1a2e',
  padding: '8px 16px 8px 0',
  verticalAlign: 'top' as const,
  whiteSpace: 'nowrap' as const,
}
const valueCell = {
  fontSize: '13px',
  color: '#7c8495',
  padding: '8px 0',
  verticalAlign: 'top' as const,
}
const footer = { fontSize: '12px', color: '#a1a1aa', margin: '8px 0 0' }
