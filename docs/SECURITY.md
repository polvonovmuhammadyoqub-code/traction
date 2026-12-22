# Security and deployment

Keep the default loopback binding and register the owner before allowing any network access. The first successful signup claims an empty private instance. Deleting the owner reopens signup. SINGLE_USER=false explicitly enables additional signups. Restrict database privileges and use TLS at any remote ingress.

Passwords require 12 or more characters and at most 72 UTF-8 bytes. bcrypt cost is 12. HS256 access JWTs expire after 15 minutes and require a live session. Opaque refresh tokens contain 32 random bytes. Only SHA-256 digests persist. Each rotation retires both old tokens. Reusing a retired refresh token revokes that family. The absolute lifetime is 30 days. Delete sessions to revoke access immediately. Rotate JWT_SECRET and revoke database sessions if compromise is suspected.

Helmet, a CORS origin allowlist, strict input schemas, a 256 KiB limit for ordinary JSON requests and process-local IP rate limits protect the API. The default authenticated route budget is 180 requests per minute per IP. Signup, login and refresh also allow 5, 10 and 30 requests per minute respectively. Configure reverse proxies carefully as Express uses the direct peer address.

Never submit card numbers, PINs, CVV, banking credentials or external passwords. The API rejects unknown resource fields, common credential labels and long card-like digit sequences in free text. Detection is heuristic. Unlabeled or obfuscated secrets can evade it. Use disk encryption and treat all exports and backups as sensitive. Audit events record identifiers and progress without request bodies. CSV exports escape spreadsheet formulas.

The local agent only proposes writes and requires confirmation. Subscriptions create internal accounting entries only. Permission records store preferences for future integrations. No financial transfer or third-party synchronization is implemented. When GEMINI_API_KEY is set, assistant questions, the daily report facts (task titles, totals, schedule, projects) and the code that the Traction agent reads go to Gemini. Traction reads git-tracked files only and skips common secret file names. Push notifications go through the browser vendor, encrypted, and carry counts only. The server posts to known push services only.

The agent office sends each request to the service behind the chosen agent. Office text is not filtered for credential labels, because coding requests often mention passwords. The runner reads .env itself and does not pass database or JWT secrets to agent programs. Claude Code and Antigravity can still read files in OFFICE_WORKSPACE, including a .env stored there. File edits that the director requests wait for the owner. See [office](OFFICE.md).

## Documents and client devices

Authenticated document uploads have a separate 7 MiB JSON body limit and a 12 requests per minute IP limit. Each file may contain up to 5 MiB. The server checks MIME, base64 and signatures for PNG, JPEG and PDF. These checks cannot detect all malicious content. Open trusted documents only. The database holds the original bytes, which may contain location metadata. Use encrypted disks and backups. Enforce an equivalent request limit at the proxy. The standard JSON export includes document metadata only. Download each original separately before moving servers.

Only built web assets under apps/web/dist are served in combined mode. The service worker caches the application shell. API responses carry Cache-Control no-store. Session credentials stay in memory. Camera previews use local object URLs, and the agent does not upload frames. Browser speech services may process audio or spoken text remotely after user consent. Calendar files include event names and times. Protect local downloads as private data.
