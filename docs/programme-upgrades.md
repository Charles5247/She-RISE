# Programme upgrades — October 2026

## Where to find the workflows

- `/`: public programme landing page; `/refer`: consent-based referral intake; `/community`: public community survey.
- `/programme`: participant profile, sponsorship offers, exercises/tests and graduation decisions.
- `/community-survey`: signed-in participant experience survey, stored separately from community responses.
- `/learning-materials`: published resources for the participant's track.
- `/trainer/programme`: assigned/track participants, profiles, graduation nominations and assessment feedback.
- `/trainer/materials`: upload drafts, publish to a track or unpublish.
- `/sponsor/programme`: browse all participants, filtered collective progress and sponsorship nominations.
- `/admin/programme`: sponsorship invitations, graduation reviews, participant profiles and assessments.
- `/admin/intake`: screen referrals one stage at a time and link enrolled participants to managed accounts.
- `/admin/users` and `/admin/participants`: search and state/LGA filtering.
- `/admin/broadcasts`: individual recipients or audiences by role, state and LGA.
- `/inbox`: messages and workflow notifications for every role.

## Confirmed rules

Graduation is manual: a trainer nominates, an administrator reviews evidence and approves or returns the nomination. Lesson completion alone does not confer graduate status.

Sponsorship follows nomination → administrator invitation → participant acceptance. Only acceptance creates the active relationship. Repeated or unauthorised transitions are rejected. The older direct-add sponsorship endpoint is disabled; existing relationships are retained. Ending an existing relationship also closes its accepted request so a future nomination is possible.

Sponsors can browse photos, first names, bios, businesses, locations and progress. Phone, email, home address, family name and next-of-kin fields are omitted from sponsor API responses and exports. Participants see their own full profile; administrators and trainers responsible for their track/assignment can see private details. A documented purpose is required for each audited PDF or Excel download.

Participants complete phone, email, bio, address, business, state/LGA and next-of-kin fields before entering the dashboard. Administrators can provision an account first; existing incomplete profiles are prompted to finish their details. Photos are uploaded with the existing picker. Participants can select an available training track when editing their profile.

Broadcast delivery is to in-app inboxes. No SMS or email delivery service is claimed. Sponsorship proposals record support type, NGN amount if applicable, frequency, duration and expectations; the app does not process payments.

## Database and deployment

`src/lib/schema.sql` remains additive and repeatable, following the existing bootstrap mechanism in `src/lib/db.ts`. New tables/columns are applied on the next server database initialisation. Existing users, lessons and relationships are retained. State is backfilled only where the LGA uniquely determines it; ambiguous LGAs require a profile update.

New private tables, plus user/referral/survey records, are restricted from anonymous/authenticated Supabase Data API roles. The application uses its existing server-side database connection and custom session checks. Deploy using the existing database owner/server role, not an anonymous key.

Profile PDFs bundle Noto Sans (`public/fonts`, with its OFL licence) for accented names. Excel exports use real `.xlsx` workbooks and include the profile photo. Material uploads retain the existing private Supabase Storage configuration; publishing grants only track-scoped signed download access.

The code is prepared in this workspace; it has not been deployed by this change.

## Verification

Run `npm run lint`, `npx tsc --noEmit`, then `npm run build`.

The integration suite uses a random isolated database schema, synthetic accounts and its own local production server. It checks login/session persistence, profile privacy, required fields, location filters, trainer scope, coaching, sponsorship consent and duplicates, graduation permissions, assignments, selective broadcasts, survey separation, referral progression, material publication and PDF/Excel output. It removes its schema and server in `finally` and writes synthetic sample exports under ignored `.tmp/programme-tests`.

PowerShell:

```powershell
$env:ALLOW_PROGRAMME_TEST_SCHEMA = '1'
node scripts/test-programme.mjs
```

A database role permitted to create/drop the isolated test schema is required. The suite never changes existing participant records. Build first: tests exercise the built application.

Browser visual verification still requires a connected browser. The session's browser inventory was empty.

A dependency audit identified pre-existing Next.js/toolchain advisories. The new ExcelJS UUID dependency is overridden to patched version 11.1.1. Framework security upgrades should be handled before production release; no unrelated framework upgrade is included here.
