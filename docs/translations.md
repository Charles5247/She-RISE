# Interface translations

The global language selector applies to public, participant, trainer, sponsor and
admin screens. Supported languages are English, Hausa, Yoruba, Nigerian Pidgin
and Igbo. The preference is stored locally and saved to the signed-in account.

Use `useLanguage().tr(text)` in client components or `<T text={text} />` in static
server-rendered content. Pass substitutions as `tr(text, { name, count })` rather
than constructing a sentence from translated fragments. Put every new phrase in
the UI dictionaries with all four translations. Proper names, locations and
participant-authored posts, biographies, feedback and uploaded materials retain
their original language. Dictionary translation does not translate arbitrary
user content.

Only translate visible labels. Preserve option values, identifiers, routes,
roles and API payloads in their original form. Igbo now has an actual interface
dictionary rather than the former English-only placeholder. New language copy
should receive native-speaker editorial review, especially survey wording.

Run `npm run test:i18n` when changing interface copy. It checks all page and
component files for raw JSX text, checks dictionary coverage for UI copy and API
validation messages, rejects translations inside data-bearing attributes, and
renders the landing page, staff navigation, referral and location forms in each
language. It also checks that names and template substitutions are preserved.
