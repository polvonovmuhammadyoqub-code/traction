# Security and deployment

Keep the default loopback binding and register the owner before allowing any network access. The first successful signup claims an empty private instance. Deleting the owner reopens signup. SINGLE_USER=false explicitly enables additional signups. Restrict database privileges and use TLS at any remote ingress.

Passwords require 12 or more characters and at most 72 UTF-8 bytes. bcrypt cost is 12. HS256 access JWTs expire after 15 minutes and require a live session. Opaque refresh tokens contain 32 random bytes. Only SHA-256 digests persist. Each rotation retires both old tokens. Reusing a retired refresh token revokes that family. The absolute lifetime is 30 days. Delete sessions to revoke access immediately. Rotate JWT_SECRET and revoke database sessions if compromise is suspected.

Helmet, a CORS origin allowlist, strict input schemas, 256 KiB JSON limit and process-local IP rate limits protect the API. The default authenticated route budget is 180 requests per minute per IP. Signup, login and refresh also allow 5, 10 and 30 requests per minute respectively. Configure reverse proxies carefully as Express uses the direct peer address.

Never submit card numbers, PINs, CVV, banking credentials or external passwords. The API rejects unknown resource fields, common credential labels and long card-like digit sequences in free text. Detection is heuristic. Unlabeled or obfuscated secrets can evade it. Use disk encryption and treat all exports and backups as sensitive. Audit events record identifiers and progress without request bodies. CSV exports escape spreadsheet formulas.

The local agent only proposes writes and requires confirmation. Subscriptions create internal accounting entries only. Permission records store preferences for future integrations. No financial transfer, external AI call or third-party synchronization is implemented.
