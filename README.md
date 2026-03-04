# email-verifier

## Overview
`email-verifier` is a powerful, dependency-free (except for Jest during testing) Node.js library for comprehensively validating email addresses. It goes beyond simple regex matching by performing syntax validation, typo detection, DNS MX record lookups, and simulated SMTP RCPT exchanges to verify if a mailbox truly exists.

## API Documentation

### `verifyEmail(email, options)`
The primary exported function that verifies an email address.

**Arguments:**
- `email` (string): The email address to verify.
- `options` (object, optional):
  - `timeoutMs` (number): SMTP connection timeout in milliseconds. Defaults to `8000`.
  - `fromAddress` (string): The email address used in the SMTP `MAIL FROM` command. Defaults to `"check@localhost"`.
  - `port` (number): The SMTP port to connect to. Defaults to `25`.

**Returns:**
A Promise resolving to a standardized result schema object:
- `email`: The original requested email.
- `result`: The final status, either `"valid"`, `"invalid"`, or `"unknown"`.
- `resultcode`: The numeric representation of the status (`1` for valid, `6` for invalid, `3` for unknown).
- `subresult`: A detailed categorizer explaining the reason for the result (e.g., `"mailbox_exists"`, `"typo_detected"`, `"invalid_syntax"`).
- `domain`: The extracted email domain (string or null).
- `mxRecords`: An array of discovered Mail Exchange (MX) records.
- `executiontime`: The time it took to complete the check in seconds.
- `error`: Internal error messages if an exception occurred (otherwise `null`).
- `timestamp`: The ISO 8601 timestamp of the verification.
- `didyoumean`: The suggested correct email address if a typo was detected (optional).

## How It Works
The verification process follows a strict 5-step pipeline:

1. **Typo Detection (Did You Mean):** Compares the domain against known common email providers using explicit maps and fuzzy Levenshtein distance (<= 2). If a typo is detected, it halts immediately.
2. **Syntax Validation:** Verifies the email structure strictly follows standard `local@domain.tld` formats (e.g., checks lengths, rejects spaces or consecutive dots).
3. **Domain Extraction:** Safely extracts and formats the domain.
4. **MX Lookup:** Resolves the Mail Exchange records for the domain using `dns.promises.resolveMx`, sorting them by priority.
5. **SMTP RCPT Check:** Connects to the primary (highest priority) MX record on port 25. It simulates a conversation (`220` Greeting -> `EHLO` -> `MAIL FROM` -> `RCPT TO`) to confirm if the server accepts mail for that specific user.

## Examples

### Example 1: `typo_detected`
\`\`\`javascript
const { verifyEmail } = require('email-verifier');

verifyEmail('user@gmial.com').then(console.log);
/* Output:
{
  email: 'user@gmial.com',
  result: 'invalid',
  resultcode: 6,
  subresult: 'typo_detected',
  domain: null,
  mxRecords: [],
  executiontime: 0.001,
  error: null,
  timestamp: '2026-03-04T12:00:00.000Z',
  didyoumean: 'user@gmail.com'
}
*/
\`\`\`

### Example 2: `invalid_syntax`
\`\`\`javascript
verifyEmail('user example.com').then(console.log);
/* Output:
{
  email: 'user example.com',
  result: 'invalid',
  resultcode: 6,
  subresult: 'invalid_syntax',
  domain: null,
  mxRecords: [],
  executiontime: 0.001,
  error: null,
  timestamp: '2026-03-04T12:00:00.000Z'
}
*/
\`\`\`

### Example 3: `unknown` (No MX Records)
\`\`\`javascript
verifyEmail('user@nonexistent-domain-1234.com').then(console.log);
/* Output:
{
  email: 'user@nonexistent-domain-1234.com',
  result: 'unknown',
  resultcode: 3,
  subresult: 'no_mx_records', // or connection_timeout based on server status
  domain: 'nonexistent-domain-1234.com',
  mxRecords: [],
  executiontime: 0.050,
  error: null,
  timestamp: '2026-03-04T12:00:00.000Z'
}
*/
\`\`\`

## Running the Tests
This project uses Jest for testing. The test suite includes over 40 isolated unit tests mocking both DNS and SMTP socket layers to simulate edge cases like timeouts, `550` invalid recipients, and `450` greylisting, all without requiring an active internet connection.

To install dependencies and run the tests:
\`\`\`bash
npm install
npm test
\`\`\`

## Limitations
- **Greylisting & Catch-alls:** Many modern SMTP servers employ catch-all strategies or greylisting (`4xx` response codes) to thwart spam. This causes otherwise valid emails to return an `"unknown"` (`resultcode: 3`) status since we cannot definitively prove the mailbox exists.
- **Port 25 Restrictions:** Many cloud providers (AWS, GCP, DigitalOcean) and residential ISPs block outgoing traffic on port 25. If deploying this library in such environments without requesting port unblocking, the SMTP verification step will fail resulting in connection timeouts.
