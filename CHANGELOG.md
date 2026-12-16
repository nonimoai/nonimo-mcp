# Changelog · @nonimo/mcp

## 0.2.12

- `privacy` answers more of what people ask: whether Microsoft can read it, installing it on their own server, what happens if a name is missed,
  why Nonimo, who receives what, where the Gateway runs and what it stores, documents it cannot read, and where to save the data sheet in PDF.
  What the dashboard also says is said with the same words.
- About photos and audio, it says that they reach the AI as they are, and how to send them as text instead.
- `privacy`: shorter answers. Each one opens with what protects the person; the longer text (`detail`) is only for whoever asks for more.
- Australia: `privacy` and `nonimo://privacy` speak of the Privacy Act 1988, the Australian Privacy Principles and the privacy officer, and link to
  nonimo.com.au. `signup` says Australia whenever the account is created there.
- United States: the same answers in the words of the dashboard there.
- The country of the words is the one of the linked account, when it has one, whatever the computer says.
- `privacy` names the Privacy page of the dashboard only when the Gateway has it (from 0.1.15 on); otherwise, the monthly report.
- The security page and the white paper are given in the language of whoever asks.
- `nonimo://privacy` has only questions and answers.
- `signup` says that the United States also goes to the payment page (nothing charged today).
- The assistant says by itself that photos, scans and audio are not masked, and how to send them as text, when they are about to be sent.
- `privacy` also tells what happens with a PDF that mixes text and scanned pages, when a trial is deleted, and that Claude uses its own API.

## 0.2.10

- While it waits for the person, the connector says WHERE to click: `waiting_line` in every answer that waits, and in `conectar` the
  last line of every run (from the second run on, also before it starts waiting). In 8 languages, with the button and the page named as
  the person sees them.
- New tool `privacy` and MCP resource `nonimo://privacy`: checked answers to the privacy questions people ask their assistant. The region
  is the one of the account. «Can Nonimo see my names?» and «What does Nonimo receive?», in 8 languages.
- New tool `test_file` and command `probar --fichero <path>`: what your Gateway masks in one text file. The assistant gets
  counts only, never the text; the result opens for the person on their computer and is deleted after a while. Nothing goes to the AI provider
  unless the person says yes (`send` / `--enviar`).
- Windows: what the connector keeps between two runs is in the person's own folder also when the system has no `HOME`, so a confirmation
  is asked once; `~\` and the drive letter in either case work in the paths of `import_custom_terms` and `test_file`.
- A yes to renew or revoke a key, to create an app or to remove a provider's key is for that request, once. Connecting still asks for ONE yes
  from beginning to end: it covers that setup (that folder, that provider and that key) for 45 minutes at most, and ends with it, or when the
  project is disconnected or the assistant unlinked. `install_keys` called again in the same setup keeps the key that is already in the project.
- Connecting asks once also when the keys could not be fetched right after the yes: the next run goes on with the link it already has.
- A yes counts only when the whole answer comes from Nonimo. If something on the network answers in its place, the connector says that it could
  not check the confirmation and changes nothing.
- Asking for the link again in the same setup does not ask the person again while the Gateway has no working key of the AI provider yet.
- `conectar`: a provider key put right in the project after the provider refused the first one is taken, with one yes to replace it.
- A key already in the Gateway is replaced only by a yes that names the new one.
- Windows: the project folder is found when the program names it (VS Code, Windsurf and others), also with spaces, accents or another drive.
  `save_keys` takes a path that starts with `~`.
- Every sentence with a number reads right when the number is one, in the 8 languages.
- `import_custom_terms` reads the lists Excel saves on Windows with their accents and their ñ.
- Every provider key of the project is registered before any tool runs, so no answer and no error can carry it, also without a known prefix.
- Gemini: the keys Google AI Studio creates now (`AQ.`) are accepted, and hidden in every answer like the `AIza` ones.
- Every answer hides keys by their shape too, the key of each app of your Gateway included, wherever they are in the text.
- `import_custom_terms`: the variables used by our own tests have no effect in the published package.
- With neither Chrome nor Edge on the computer, the extension asks for one of them, and no longer offers the Nonimo app.
- `conectar` no longer asks to run again «in silence» while it also asks to show its message every time.
- `conectar`: the waiting line is also for the description of the command, which some assistants show as their status.
- `llms.txt`: the whole closing message, as the connector gives it, and check that the app really loads its `.env`.
- After a test with a file, the names that stayed in view can be added to the vocabulary: only after a yes, and they wait in the
  dashboard until the person selects them and saves. A Gateway that cannot do it says so, and nothing is sent.
- One way to invite: `team invite` with the colleague's work email. Nonimo emails the account holder «Confirm the invitation to …» with one
  button and no code, also when the assistant was linked with one click. With their yes, each colleague gets an email with a button to install it.
- Only emails of the account holder's own company (Nonimo decides). Anyone else: no request, no seat, no email, and the reason in plain words.
- The yes is for those people, once, for one hour. It is never taken from, or kept in, the 45-minute approvals of other steps; `remove`,
  `approve`, `office_code`, `office_code_off` and `deploy_file` ask every time too. It never hands over a key or changes the link this computer has.
- Gone: `add`, `new_code`, `copy_instructions` and the messages to forward (codes in the chat), and `no_approval` (only in the panel).
  `install_extension` is for the account holder's own browser: it no longer takes a `name` (it made a seat for someone else without asking).
- The whole sentence (which email, which button) comes back in every wait, in the account's language even on a computer in another one.
- If the email cannot go out it says so for that person, and the Nonimo page shows it. A run cut halfway goes on without asking again.
- Needs Gateway 0.1.14 or later to invite; with an older Nonimo server it sends the person to their Gateway panel.

## 0.2.9

- `import_custom_terms` learns the company's own names the right way (the real test of 14-dic-2026 let half of them out and learned
  rubbish). Every table is read by its HEADER, in six languages: csv and tsv, Markdown tables, and now the tables of docx and xlsx
  (read on this computer when the Gateway can hold them for review; the Gateway only keeps people and companies from the text of a document, so a product catalogue gave 0).
  Only the columns of clients, companies, projects/works, code names, nicknames, machines/assets, products and services, plus the
  company's own codes when they mix letters and digits (GT-40); never contacts, people, phones, e-mails, tax IDs, bank accounts,
  amounts, dates, plates, serials, addresses, types or descriptions.
- A header is never learned (the header «codigo» went in as a name to cover in every request), and a stop list keeps out the common
  and technical words that would break an app's API calls (code, user, model, system, status, client, project, the AI providers…),
  single lower-case words, generic phrases («Reforma gabinetes») and descriptions («42 viviendas en Alboraya»).
- Markdown: tables by header; titles, separators (`|---|`) and prose are skipped; a quoted name in a note («Cliente Delta») is kept.
- E-mails and prose are not lists: a file with e-mail headers, or mostly sentences, or named like a letter/e-mail, gives nothing and is
  listed apart (`files_left_out`, with the reason).
- Nothing the connector sends is masked before the person has seen it. With a Gateway that holds names for review (`proponer` in
  `GET /api/personalizar`, Gateway 0.1.14), every name, from lists and from the tables of docx and xlsx, waits in the panel until the
  person ticks it and saves. With an older Gateway NOTHING from the lists is activated from the chat (its only yes would be a code the
  assistant itself sees): the panel opens at Customise, where the person pastes the list and chooses, or updates the Gateway. The
  first call says which of the two will happen (`what_happens_after_the_yes`).
- New tool `custom_terms`: how many names the Gateway learned, by kind (company, person, doubtful), how many wait for review and how
  many look like a common or technical word that could get in the way of an app (with the reason), in counts only. A brand (Oracle,
  SAP, Salesforce, Google…), a lower-case word or «Proyecto halcón» is never «suspicious»: they are often the company's own names.
  `remove` removes NOTHING from the chat, not even the suspicious ones, and takes no names (nothing to guess with): it opens the
  panel at Customise › Saved terms and says truthfully whether it opened (or gives the address). Pausing is not in the Gateway yet:
  said, never faked.
- `open_panel` takes `section: "customize"`: with Gateway 0.1.14 the one-time entry opens straight at Customise (D37); an older
  Gateway opens at the start (it would read the section as an expired link).
- With one name the sentences never say «1 names / 1 nombres», in any language: the count goes after the noun, or «one name».
- What the assistant promises has a way that works (review «promesas del asistente», 14-dic):
  the instructions say billing and cancelling need a link made with a code (with one click they are the account holder's);
  paying, the subscription and cancelling, with a one-click link, also offer to link again with a 6-letter code and do it from here;
  a trial that ended never sends the assistant to billing pay when that would fail;
  «you decide which are added» is true with every Gateway (an older one opens Customise, nothing is activated from the chat);
  no names found, a document the Gateway could not read, an expired link (never asking for an email), already paid, audit log off,
  a country not in the report and an AI the Gateway does not serve now say what to do, in 8 languages;
  and saying no on the Nonimo page is said for what was asked («nothing was done»), with the offer to ask again.
- What is protected and what is not (D40): after connecting, one line under «done» says the Gateway protects what the app sends and
  this conversation does not go through it; `status` says it in full (`what_is_protected`, with the extension for the browser), and the
  instructions forbid promising protection for files the assistant itself reads or summarises.
- After an import that leaves names waiting for review (D39), the panel opens at Customise, signed in, and the person is told the
  count and whether it opened (or the address); never a name.
- A CSV row with a separator inside an unquoted field («2,5 t») keeps its values in their columns.
- An honest summary for the assistant, per file: names, columns used and not used, how many values were left out and why, one-word
  names (covered wherever the word appears). Still never a term. Names found in the TEXT of documents are said to wait in the panel.
- `install_extension` opens the extension's store page IN Chrome or Edge, never in the default browser (on a Mac with Safari, the Chrome Web
  Store used to open in Safari, where nothing installs). Without `browser`, the connector takes the default browser when it is Chrome or Edge,
  else the only one of the two installed; with both and another default, it asks. `browser: "safari"` (or Firefox, or neither installed): no
  seat taken, and one line says the Safari extension comes with the Nonimo app for Mac and offers Chrome or Edge.
- The text for the person no longer says «click the Nonimo icon»: once added, a Nonimo tab opens by itself; paste the line there.
- `install_extension` with `check: "yes"`: the Gateway's own state of the person's seat (connected, pending, waiting for approval). An
  expired line is replaced on the spot (same seat).
- `install_extension`: if Chrome or Edge cannot be opened here, the store is never opened in the default browser (which may be Safari):
  the person gets the store link and the line instead.
- `team invite` linked with one click (or an account holder on a personal email): instead of «not with this quick link», a seat and a
  ready-to-forward message per colleague (`to_forward`), sent by the person. Nonimo emails nobody and nothing is invited through the Worker;
  like every invite, the seats are created only after the person confirms on the Nonimo page (`team_forward`). `team add` and `new_code`
  also ask first (`team_add`, `team_new_code`): their line connects an extension to the Gateway. If the Worker answers «only the account
  holder» to an invite, the forward path is offered instead of a bare no. The final menu's
  option 3 is the same for everyone again.

## 0.2.8

- nonimo.eu is now part of nonimo.ai. Europe's API is `https://api.nonimo.ai` (`--region eu`, the time zone or the language of a
  European system) and every link and page the connector names is on nonimo.ai (`/eu/` for Europe in English). `https://api.nonimo.eu`
  stays an allowed API: accounts saved by 0.2.4–0.2.7 and older Nonimo answers keep working, it is just never picked.
- The US region: `--region us` (or `NONIMO_REGION=us`, or the `region` argument of `link_account`) → `https://api-us.nonimo.ai`, and an
  account Nonimo places in the US (`api` in its answer) is kept there. The time zone and the language never pick the US region: the
  country the account signed up from does.
- Requests to any API but Australia's speak for nonimo.ai (`Origin`).
- The README on npm and `llms.txt` link the GitHub release of this version (`releases/tag/v0.2.8`), not `releases/latest`, which
  redirects and may describe a newer version. The websites keep the stable `releases/latest` link.

## 0.2.7

- Connecting the assistant is ONE click on the «Your Gateway» page the person already has open (decision 27): `link_account` and
  `conectar` ask Nonimo with `sin_codigo: true` and show no 6-letter code. The person reads, in their language and with their market's
  real page and button names, «go back to the Nonimo tab where you copied this and click “Yes, connect”; if you closed it, a Nonimo
  email with a button reaches you in a few minutes», and, once Nonimo says the backup email went out (`correo_respaldo: true`), «open
  the Nonimo email about your assistant and click its button» (never its subject: the one-click email has its own, still under native
  review; the code's way keeps quoting its subject as before). The sentence is repeated in every run (some assistants clear what they
  showed before), and the assistant is told in every run: «No browser tab was opened. Do NOT say you opened any page.»
- The wait goes on by itself: the first run comes back at once (exit 2); the next ones keep picking up (`recoger`, to know about the
  click and whether the backup email went out) for up to 90 s per run (`--esperar`; `--esperar 540` is offered only to Claude Code,
  whose shell tool allows 10 minutes). The backup email is queued by Nonimo when the request starts and sent by its own queue after
  about 2 minutes, even if nobody picks up. A pick-up that fails (no network, a 5xx) keeps the same request alive: no new card, no
  new email. The no-code request lives as long as Nonimo says (`caduca_ms`, at most 60 minutes); past it, the next run says it expired
  (exit 3) without asking Nonimo, and the code keeps its 15 minutes.
- «Too soon» from Nonimo when asking (429 `despacio` with `intervalo`) is a short quiet wait (exit 2, run it again), not «try in an
  hour». The pending request belongs to one folder (and one named assistant): another folder is its own card.
  `intervalo` is always read as seconds (1 to 600). An older `tope` with an `intervalo` on this path is the same quiet wait.
- An assistant linked with one click (no code) only connects and tests: paying, the subscription portal, team invitations and
  cancelling answer 403 `necesita_correo_del_titular` (no email is sent). The tools say so plainly in the person's language: paying,
  the subscription and cancelling, from the website's «Manage or cancel subscription» page (it emails the account holder the link);
  inviting the team, not with this quick link. The assistant gets `needs_account_holder_email` and «do not retry».
- Once linked with one click, this computer remembers it with the account (as long as the agent token lasts): team invite, billing
  pay/portal and cancel_subscription say so at once, with no code asked and no call to Nonimo. A classic link clears it. The name of
  the website's subscription page follows the account holder's market (in German: «Verträge hier kündigen» in Germany and Austria,
  «Abo verwalten oder kündigen» in Switzerland and Luxembourg).
- `link_account` with `classic: "true"` asks for the classic link with a 6-letter code, as in 0.2.6: offered only when the person asks
  to invite their team. Linking again later without `classic` replaces that full agent token with the quick one again (connect and
  test only).
- The code's way waits quietly too on a 429 `despacio` with `intervalo` (exit 2, run it again); without `intervalo`, «in an hour».
  A 429 wait is kept up to 60 minutes: over 5 minutes it stops (exit 3) and says how many minutes («when they have passed, tell me»,
  «a minute» when only one is left), and nothing is asked before then.
- Linked with one click, the final message's team option says who invites (the account holder, or the assistant with the classic link
  if the person asks) instead of promising it; the 7 options stay.
  `install_keys` inside `conectar` waits the same way. A true/false given for a text argument is told exactly how to pass it.
- After the click, when the project has no provider key and Nonimo says the card asks for it (`pegar_clave: true`), the person
  pastes it in that same card: nothing is opened (the panel is plan B, `tool open_panel`). Otherwise the panel opens as in 0.2.6.
  The key is detected by itself, then the test, and only then what to change in the app.
- Every way out says what happens next in plain words: the Gateway still being created (`gateway_no_listo`: it waits for the
  Gateway's `/health` and asks Nonimo again only when it is worth one of its starts; after 30 minutes, «tell me when the email
  arrives»), «It wasn't me», an expired request (asked again by itself on the next run), limits.
- A test through the Gateway that does not pass is never only a code. A key the provider refuses (a bad `OPENAI_API_KEY` in the
  project, moved by `install_keys`): the app is not touched, the Nonimo page is told (`avance` with `clave_mal`, so its card asks for
  another key), and the person reads «OpenAI did not accept the key that was in your project, so I have not changed anything in your
  app. Paste a working key into the Nonimo card… (never into this chat); if you do not have one, create it here: <link>. As soon as
  it is saved, I will test it and carry on by myself.» (the dashboard as plan B when the card does not ask for it); exit 2, run it
  again in silence. The next runs test again every ~15 s within their own time, 30 minutes in all (then exit 3 and no more tries
  until the person says a working key is saved); once it passes, «✓ OpenAI accepted the new key.» and on as always. The provider
  down, the Gateway out of reach, an ended trial, a subscription cancelled or expired (reactivate it on «Your Gateway», or the
  account holder; never the trial's words) or anything else: one plain sentence and no retries on its own. Over MCP, `test`
  brings the same sentence (`tell_the_person`) and what to do next. A good key already pasted and still on its way into the Gateway (`aplicando`)
  is waited for only within the run's own time (45 s per call over MCP, 60 s in all) and then says «saved, the Gateway is still
  putting it in place, I test again in a moment» (`still_applying_the_provider_key`, exit 2), never «I cannot reach your Gateway». While waiting, the Nonimo page is told once
  per run (or when the reason changes), not after every failed test. Claude's `authentication_error` counts as a refused key, and an
  unavailable or overloaded provider as a provider that is down.
- Keys already handed over (`keys_already_shown_once`: another computer, or a new setup on the same Gateway) are no longer an English
  dead end: the person reads, in their language, that wherever it is already connected everything keeps working, and the real way on
  here: the keys file from back then (the assistant uses `save_keys`), or the account holder clicks the real button of their page
  («Generate new keys», «Generar claves nuevas», «Neue Schlüssel erstellen»… as each of the 22 markets names it) and then runs it
  again; with new keys the old ones stop working in a few minutes, there too. `conectar` exits 3 and never deletes anything.
- A Nonimo server from before decision 27 (400 `campo_desconocido`) gets the same request again without the field: the 6-letter code,
  exactly as 0.2.6. Other sensitive steps keep the code.
- The final message opens with one plain question offering the two most useful next steps (the company's own names and the browser
  extension); a yes = options 1 and 2. The 7 options stay.
- The assistant is named on the card from its shell's variables when the copied text has no `--asistente` (Claude Code, Cursor,
  Gemini CLI, Codex, Antigravity, GitHub Copilot, or `AI_AGENT`: only variables checked in code).
- Install lines pin the exact version everywhere (the «Your Gateway» page copies that same pin).

## 0.2.6

- `change_provider_key` when the new key is not in the project and the Gateway already has the old one: it no longer takes the old
  key as the new one. It opens the panel and says where to replace it (Settings → AI providers → Replace key, the panel's own
  names, in the person's language); the assistant tests when the person says it is done.
- `set_provider_key` / `install_keys` / `change_provider_key` without the key in the project: a refused panel key
  (`panel_key_rejected`), a Gateway that does not answer (`gateway_unreachable`) and a provider the Gateway does not serve
  (`provider_not_served_by_this_gateway`, with how to add it: one email link to the account holder) are said at once, never waited
  for, and nothing is opened.
- Replacing a key names the panel's real places: the provider's section by its title (the host, or «name · host» with several
  outputs), and a key set on the Gateway's server is changed on the «Your Gateway» page (the panel has no «Replace key» for it).
- A hosted Gateway from 0.1.13 can also turn on Gemini, Mistral or Azure OpenAI from step 1 of its panel («Turn on {p}»): said as the
  second way. Claude not served → `gateway_action set_providers` with `claude=anthropic` (never `add_provider anthropic`).
- README: Claude Desktop installs the extension from
  https://github.com/nonimoai/nonimo-mcp/releases/latest/download/nonimo.mcpb.

## 0.2.5

- Every project gets its own app key; the provider key goes in the person's panel, never in the chat; one guided wait for both the
  terminal (`conectar`) and the MCP tools; the 6-letter code says what it authorises; provider changes need only the account
  holder's email link.
