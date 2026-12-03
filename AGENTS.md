<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Lead data goes through the `LeadRepository` interface in src/lib/leads/repository.ts, backed by server functions in leads.functions.ts. Why: keeps the UI independent of storage.
- `leads` RLS: anon may only INSERT (checked policy); all reads/updates use the service role in server functions after the PIN check. Why: lead data is private and the inbox has no user accounts.
- Inbox live updates use a data-free public broadcast doorbell (topic leads-inbox) and refetch via the PIN-protected server function. Why: no user accounts to authorize private realtime topics, so no lead data goes over realtime.
- Lead field names mirror future table columns (snake_case) in src/lib/leads/types.ts. Why: 1:1 mapping when the database is connected.
- Every inbox server function verifies the PIN against the INBOX_PIN secret. Why: the browser gate alone is not security.
