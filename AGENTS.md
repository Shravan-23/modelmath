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
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- Cost and recommendation logic is deterministic code in `src/lib/engine/`; never call an LLM there. Why: the brief tests keeping AI out of the math.
- The LLM is used only for plain-English intake (`src/lib/intake/`), and its output is validated with zod before use. Why: model output is untrusted input.
- Prices live only in `src/lib/pricing/catalog.ts`; any change must update `PRICING_SOURCES.md` with URL and date. Why: every price must be traceable.
- Report, lead and counter tables are reached only through server code with the admin client; lead data is never returned by the public report loader. Why: emails must not leak into shared pages.
- Every server entry point that costs money or writes data checks `allow()` from `src/lib/guard.server.ts`. Why: abuse protection is a stated requirement.
- Engine or intake-schema changes need a test in `src/test/`, listed in `TESTS.md`. Why: reviewers run the tests.
