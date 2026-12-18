# The Beautiful Chaos Letterbox

A tiny illustrated world in the mood of a period film (think *Pride & Prejudice* or *Atonement*). Golden-hour light falls on a weathered stone garden wall with ivy, red spider lilies, a Victorian carriage lamp and an old letterbox. Visitors find a letter waiting, read your note about pen pals, become your pen pal, and write to you about life, thoughts and perspectives. You read the letters in a private inbox and reply when one sparks your interest.

The look comes from:
- textured stone with relief lighting
- aged parchment with foxing, ink and quill, and wax seals
- a flickering carriage lamp and candle, and rain on a study window
- drifting spider-lily petals, fireflies, dust in the light and soft film grain
- gusts of wind through the ivy and lilies
- soft music composed live in the browser, with a little wind outside and rain in the study (there's a music switch in the corner)

- **Nothing is ever public.**
- **No emails, no names and no accounts:** replies come back to the same letterbox.
- **Warning: it’s not that serious.**

Built with Next.js, Tailwind CSS and Supabase. Resend is optional and only sends *you* an alert when a letter arrives.

---

## The journey

Each step is a scene, not a page.

1. **The wall.** A weathered stone wall at golden hour, with a bottle-green Victorian letterbox. Around it:
   - a brass “No. 10” plate, ivy, and red spider lilies that sway at the foot of the wall
   - a wall-mounted carriage lamp with a flickering candle, and a bundle of letters tied with ribbon on the gravel
   - a typed “You’ve got mail!” card on a string and a wax-seal notification badge
   - an envelope peeking out of the slot

   Hint: *Well, well, well… someone has mail!*
2. **Click the letterbox.** The door swings open and there’s an envelope inside.
3. **The envelope** is aged paper addressed in script: *To whoever found this…*. It has a stamp, a pressed sprig and a wax seal. On hover it wiggles and says “Open me!”. On click, it’s lifted out, the seal peels off, the flap opens and the letter slides out.
4. **Your letter** unfolds on parchment, in script and italic ink with margin notes, a postmark, an ink blot and a pressed flower. It's your pen-pal story: the English class chapter, the pricey apps that didn't stir your cup of tea, and the experiment. It ends *So… what’s on your mind today?* and P.S. *Warning: it’s not that serious.*
5. **The invitation:**
   - **Maybe another time…** shows a friendly message, then they can go back to the letter or close the mailbox.
   - **YES! LET’S BE PEN PALS ✉** stamps “Accepted” on the letter in red ink, scatters spider-lily petals and gold flecks, and folds the letter. Then: *Well, look at us! We’ve officially started a correspondence.*
6. **ENTER MY LITTLE POST OFFICE →** puts you in a chair at one end of a long polished table, with the arms of your chair softly out of focus. The table runs away from you, in real perspective, toward a wide window on a cherry-wine wall. Rain falls on a dusky garden outside and drops trickle down the glass. Candlesticks burn at the far end, and an empty chair waits there for your pen pal. Also in the room:
   - a brass plaque and a framed card of house rules:
     1. No personal bonding.
     2. No small talk.
     3. No expectations.
     4. Must be meaningful.
   - your letterbox ("Your mail") on the wall
   - a cup of tea and a bundle of letters close to you

   The rules are repeated on the writing sheet. On the table:
   - **Write me a letter** (an open book with quill and inkwell): stationery with an optional title, optional anonymous or nickname sign-off, optional kind of letter, a “Surprise me” prompt and a saved draft. **FOLD IT & SEND IT ✉** folds the letter into an envelope, stamps it and posts it into the letterbox, then shows *OFF IT GOES!…*
   - **Open when…** (a wooden box of envelopes): six “open when” envelopes, each with a prompt that starts a letter.
   - **Your mail** (the letterbox on the wall): every letter sent from this browser, with any replies.

### How do visitors get your reply without an email?

- **The same browser remembers their letters.** When they come back to your link, the letterbox badge shows a new reply. The envelope inside says *You’ve got a reply!* and opens straight into Your mail. There's nothing to sign up for.
- **On another device**, they use their **mailbox key**. That's a private link they get after sending, which they can copy, or paste into Your mail. Opening it on a new device adds their letters there too.

If someone clears their browser *and* loses their key, their reply can’t be found. The site tells them this when they send. Returning pen pals skip the intro and go straight to the post office.

### The mailbag: letters from strangers

Every new letter goes into the **mailbag**, the bundle of letters by the teacup on the desk. Anyone who finds the letterbox can open it, read the letters and write back to any of them. It's all anonymous: there are no accounts, and a letter or answer only shows a nickname if the writer chose one.

- The letter's writer sees strangers' answers in their Your mail, next to your own reply.
- The writer can delete their own letter from Your mail at any time. It disappears from the mailbag too, along with any answers.
- Your own replies stay private: only the letter's writer can read them.
- Letters written before the mailbag existed stay private.
- In `/admin` you can take any letter out of the mailbag, and hide or delete any answer.

## Your private inbox (`/admin`)

- See every letter with its date and an unread, read or replied status. Filter by unread, read, replied, not replied, signed or anonymous, and search.
- Read the full letter, including the “open when” prompt they wrote from, plus their nickname (or “anonymous”) and the kind of letter.
- Write a reply. It appears in their Your mail and on their key link.
- Mark letters unread, read or replied, copy their mailbox key, or delete a letter. Deleting it also disables their key.

## Privacy and security

- **No personal data is collected.** There are no email or name fields; anything extra sent to the server is dropped. The nickname is optional.
- **What is public:** letters and strangers' answers in the mailbag, with only the text, date, category and an optional nickname. Mailbox keys, your replies, read status and anything else stay private. A key unlocks only its own letter.
- **Row-level security** is on for every table, with no public policies. Only the site’s server, using the secret service-role key, can reach the data.
- **Mailbox keys:**
  - 256-bit random.
  - The database keeps a SHA-256 hash for lookups, plus an AES-256-GCM encrypted copy so you can copy a key from the admin page.
- **Admin login:**
  - A scrypt-hashed password.
  - A signed, `httpOnly`, `SameSite=Strict` session that lasts 12 hours.
  - At most 5 failed tries per 15 minutes.
  - Every admin page and action checks the session.
- **Spam protection:**
  - a hidden honeypot field and a minimum writing time
  - a limit on links per letter
  - an origin check
  - 5 letters an hour and 15 a day per connection, and 6 answers an hour and 20 a day. IP addresses are only kept as a keyed hash.
  - server-side validation of every field
- Admin and key pages are `noindex`, `no-referrer` and never cached.
- **Accessibility:**
  - everything works with a keyboard and has labels for screen readers
  - all animation stops for people who turn on “reduce motion”

---

## Try it on your computer

You need Node.js 20 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000. Your inbox is at http://localhost:3000/admin, and the local password is **`dear-stranger-dev`**.

With no settings, letters are saved in `.data/letters.json`. Delete the `.data` folder to start fresh. To see the intro again after accepting, clear the site's storage in your browser (or use a private window).

## Go live

1. **Supabase:**
   1. Create a project at https://supabase.com.
   2. Go to **SQL Editor → New query**, paste `supabase/schema.sql` and press **Run**.
   If you set up the database before the mailbag existed, run `supabase/schema.sql` again: it adds the new parts and keeps your letters.
   3. From **Project Settings → API**, copy the Project URL (`SUPABASE_URL`) and the **service_role** secret (`SUPABASE_SERVICE_ROLE_KEY`).
2. **Secrets:**
   ```bash
   npm run secrets                                        # SESSION_SECRET and EMAIL_ENCRYPTION_KEY
   npm run hash-password -- "a long phrase only you know"     # ADMIN_PASSWORD_HASH
   ```
3. **Optional new-letter alerts:** create a Resend account at https://resend.com, verify your domain, then set `RESEND_API_KEY`, `EMAIL_FROM` and `ADMIN_NOTIFY_EMAIL`.
4. **Deploy on Vercel:**
   1. Put the folder in a GitHub repository and import it at https://vercel.com.
   2. Add every value from `.env.example`, with `SITE_URL` set to your address.
   3. Press **Deploy**.
5. **Test it:**
   1. Open your link, accept the invitation and send a letter.
   2. Reply to it from `/admin`.
   3. Reload your link and check that the letterbox shows a new reply.

The local file storage is switched off in production. The site needs Supabase there unless you deliberately set `ALLOW_LOCAL_STORE=1`.

| Variable | Required | Purpose |
| --- | --- | --- |
| `SITE_URL` | yes | Your public address, used in mailbox keys |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | yes | Database |
| `ADMIN_PASSWORD_HASH` | yes | Your login |
| `SESSION_SECRET` | yes | Signs your login session |
| `EMAIL_ENCRYPTION_KEY` | yes | Encrypts the stored copies of mailbox keys. Keep it safe and don't change it |
| `RESEND_API_KEY`, `EMAIL_FROM`, `ADMIN_NOTIFY_EMAIL` | no | An email alert to you when a letter arrives |

## Make it yours

| What | Where |
| --- | --- |
| Your opening letter (wording) | `components/scene/intro-letter.tsx` |
| “Open when…” envelopes, surprise prompts, letter kinds | `lib/letters.ts` |
| House rules, post office objects, the window, tea | `components/scene/office.tsx` |
| Music, wind and rain sound | `lib/ambient.ts`, or drop your own `public/audio/music.mp3` |
| Wall decorations: ivy, spider lilies, carriage lamp, house plate | `components/scene/wall.tsx` |
| The letterbox drawing | `components/scene/mailbox.tsx` |
| Colours and fonts | `app/globals.css` (`@theme`); scene layout in `app/scene.css`; the period look in `app/vintage.css` and `app/study.css` |

All illustrations are original inline SVG and CSS; none of the reference photos are used.

The fonts are bundled locally, with licences in `licenses/`:
- IM Fell English for headings and notes
- Pinyon Script for flourishes
- Cormorant Garamond for reading text
- Special Elite for typewritten labels

The first three use the SIL Open Font License; Special Elite uses Apache 2.0.

## A live preview (no server needed)

```bash
npm run preview:build
```

This writes a static, browser-only copy of the experience to `preview-out/`, which you can put on any static host to show people the design. In that copy:
- letters stay in the visitor's own browser
- a sample reply appears after about 30 seconds
- there is no admin area

It's for showing the design only. The real site needs the setup above.

## Checks

`npm run check` runs the type check, the unit tests and a production build.
