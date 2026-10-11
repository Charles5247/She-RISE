/* eslint-disable @typescript-eslint/no-require-imports -- This CommonJS test loads transpiled TS components with scoped dependency mocks. */
/* Run with: node scripts/test-i18n.cjs */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Module = require("node:module");
const ts = require("typescript");
const root = path.resolve(__dirname, "..");
function loadTs(relative, overrides = {}) {
  const filename = path.join(root, relative);
  const output = ts.transpileModule(fs.readFileSync(filename, "utf8"), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      esModuleInterop: true,
      jsx: ts.JsxEmit.ReactJSX,
    },
  }).outputText;
  const mod = new Module(filename, module);
  mod.filename = filename;
  mod.paths = Module._nodeModulePaths(path.dirname(filename));
  const originalRequire = mod.require.bind(mod);
  mod.require = (name) =>
    Object.hasOwn(overrides, name) ? overrides[name] : originalRequire(name);
  mod._compile(output, filename);
  return mod.exports;
}
const { translateUi, hasUiTranslation, UI_STRINGS } = loadTs("src/i18n/ui.ts");
const languages = ["ha", "yo", "pcm", "ig"];
const invariant = new Set([
  "SheRISE",
  "SheRISE.",
  "SheRISE M&E",
  "SHE",
  "SHE.",
  "SR",
  "S",
  "Facebook",
  "LinkedIn",
  "English",
  "Hausa",
  "Yorùbá",
  "Ìgbò",
  "Igbo",
  "Nigerian Pidgin",
  "Pidgin English",
  "Adaeze",
  "Okafor",
  "XP",
  "MB",
]);
const required = new Set(UI_STRINGS.map((row) => row[0]));
const unwrapped = [],
  translatedValues = [];
let files = 0;
function add(text) {
  text = text.trim();
  if (/[A-Za-z]{2}/.test(text) && !invariant.has(text)) required.add(text);
}
function literals(node) {
  if (!node) return;
  if (ts.isStringLiteral(node)) add(node.text);
  else if (ts.isJsxExpression(node)) literals(node.expression);
  else if (ts.isConditionalExpression(node)) {
    literals(node.whenTrue);
    literals(node.whenFalse);
  } else if (
    ts.isBinaryExpression(node) &&
    [ts.SyntaxKind.BarBarToken, ts.SyntaxKind.QuestionQuestionToken].includes(
      node.operatorToken.kind,
    )
  )
    literals(node.right);
}
function walk(directory) {
  for (const file of fs.readdirSync(directory, { withFileTypes: true })) {
    const filename = path.join(directory, file.name);
    if (file.isDirectory()) {
      walk(filename);
      continue;
    }
    if (!filename.endsWith(".tsx")) continue;
    files++;
    const source = ts.createSourceFile(
      filename,
      fs.readFileSync(filename, "utf8"),
      ts.ScriptTarget.Latest,
      true,
      ts.ScriptKind.TSX,
    );
    function visit(n) {
      if (ts.isJsxText(n)) {
        const text = n.text
          .replace(/\s+/g, " ")
          .trim()
          .replace(/&amp;/g, "&")
          .replace(/&(?:ldquo|rdquo|apos|quot|nbsp);/g, " ");
        if (/[A-Za-z]{2}/.test(text) && !invariant.has(text))
          unwrapped.push(`${path.relative(root, filename)}: ${text}`);
      }
      if (
        ts.isCallExpression(n) &&
        [
          "tr",
          "setError",
          "setMessage",
          "setNotice",
          "setSuccess",
          "setUploadError",
        ].includes(n.expression.getText(source))
      )
        n.arguments.forEach(literals);
      if (ts.isJsxAttribute(n)) {
        const name = n.name.getText(source);
        if (
          [
            "text",
            "label",
            "title",
            "subtitle",
            "placeholder",
            "aria-label",
            "hint",
            "description",
          ].includes(name)
        )
          literals(n.initializer);
        if (
          [
            "key",
            "value",
            "defaultValue",
            "role",
            "href",
            "name",
            "id",
            "type",
          ].includes(name) &&
          /\btr\(/.test(n.initializer?.getText(source) ?? "")
        )
          translatedValues.push(`${filename}: ${n.getText(source)}`);
      }
      if (
        ts.isPropertyAssignment(n) &&
        ["label", "l", "hint"].includes(n.name.getText(source))
      )
        literals(n.initializer);
      ts.forEachChild(n, visit);
    }
    visit(source);
  }
}
walk(path.join(root, "src/app"));
walk(path.join(root, "src/components"));
function apiMessages(directory) {
  for (const file of fs.readdirSync(directory, { withFileTypes: true })) {
    const filename = path.join(directory, file.name);
    if (file.isDirectory()) {
      apiMessages(filename);
      continue;
    }
    if (!filename.endsWith(".ts")) continue;
    const source = ts.createSourceFile(
      filename,
      fs.readFileSync(filename, "utf8"),
      ts.ScriptTarget.Latest,
      true,
    );
    function visit(n) {
      if (ts.isPropertyAssignment(n) && n.name.getText(source) === "message")
        literals(n.initializer);
      if (
        ts.isCallExpression(n) &&
        n.expression.getText(source) === "badRequest"
      )
        n.arguments.forEach(literals);
      ts.forEachChild(n, visit);
    }
    visit(source);
  }
}
apiMessages(path.join(root, "src/app/api"));
// Labels supplied through record maps and server-owned report definitions.
for (const file of ["extended.json", "messages.json", "errors.json"]) {
  for (const row of require(path.join(root, "src/i18n", file))) {
    assert.equal(row.length, 5, `Incomplete language row: ${row[0]}`);
    row.forEach((value) =>
      assert.ok(
        typeof value === "string" && value.trim(),
        `Empty translation: ${row[0]}`,
      ),
    );
    add(row[0]);
  }
}
const missing = [...required].flatMap((text) =>
  languages
    .filter((locale) => !hasUiTranslation(locale, text))
    .map((locale) => `${locale}: ${text}`),
);
assert.deepEqual(unwrapped, [], "Untranslated JSX text");
assert.deepEqual(
  translatedValues,
  [],
  "Translations must never change form values, routes or keys",
);
assert.deepEqual(missing, [], "Missing UI translations");
for (const locale of languages) {
  assert.notEqual(
    translateUi(locale, "Loading participants..."),
    "Loading participants...",
    `${locale}: loading translated`,
  );
  assert.equal(
    translateUi(locale, "Loading participants..."),
    translateUi(locale, "Loading participants…"),
  );
  assert.equal(
    translateUi(locale, " FIRST NAME "),
    ` ${translateUi(locale, "First name")} `,
  );
  assert.equal(
    translateUi(locale, "Ada's original business story"),
    "Ada's original business story",
  );
  const notification = translateUi(
    locale,
    "$& Ada sent you an assignment: Sewing $1",
  );
  assert.ok(
    notification.includes("$& Ada") && notification.includes("Sewing $1"),
    "Names and authored titles preserved literally",
  );
}
assert.equal(translateUi("en", "TRAINERS"), "TRAINERS");
assert.equal(translateUi("unknown", "Save"), "Save");
assert.equal(translateUi("toString", "Save"), "Save");
for (const locale of languages) {
  assert.equal(translateUi(locale, "constructor"), "constructor");
  assert.equal(translateUi(locale, "toString"), "toString");
  assert.ok(translateUi(locale, "{title} Ada sent you an assignment: Sewing").includes("{title} Ada"));
  assert.ok(translateUi(locale, "Remove {name} and their account data? This cannot be undone.", { name: "$& {title} Ada" }).includes("$& {title} Ada"));
}

// Render the actual page/shared components in each language. Network/session
// dependencies are mocked; translation lookup and React rendering are real.
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const element = React.createElement;
for (const locale of ["en", ...languages]) {
  const language = {
    useLanguage: () => ({ locale, tr: (text) => translateUi(locale, text) }),
    T: ({ text }) => translateUi(locale, text),
  };
  const overrides = {
    "@/i18n/LanguageProvider": language,
    "next/link": ({ children, ...props }) => element("a", props, children),
    "next/navigation": {
      useRouter: () => ({}),
      usePathname: () => "/trainer/dashboard",
    },
    "@/lib/apiClient": {},
    "@/lib/nigeria-locations": {
      NIGERIA_STATES: [{ name: "Lagos", lgas: ["Ikeja"] }],
    },
  };
  const { LocationFields } = loadTs(
    "src/components/LocationFields.tsx",
    overrides,
  );
  const { PButton } = loadTs("src/components/PButton.tsx", overrides);
  const { StaffPortal } = loadTs("src/components/StaffPortal.tsx", {
    ...overrides,
    "./PButton": { PButton },
    "./Avatar": { Avatar: () => null },
  });
  const { IntakeForm } = loadTs("src/components/IntakeForm.tsx", {
    ...overrides,
    "./LocationFields": { LocationFields },
  });
  const Home = loadTs("src/app/page.tsx", overrides).default;
  const escape = (text) =>
    renderToStaticMarkup(element("span", null, text)).slice(6, -7);
  const contains = (html, key) =>
    assert.ok(
      html.includes(escape(translateUi(locale, key))),
      `${locale}: rendered ${key}`,
    );
  const home = renderToStaticMarkup(element(Home));
  contains(home, "Every woman deserves");
  contains(home, "Meet the team");
  const portal = renderToStaticMarkup(
    element(StaffPortal, {
      role: "Trainer",
      name: "Ada",
      title: "Your programme workspace",
    }),
  );
  contains(portal, "Participants & programme");
  contains(portal, "Log out");
  assert.ok(
    portal.includes('href="/trainer/dashboard"'),
    "Translated role must not change routing",
  );
  const intake = renderToStaticMarkup(
    element(IntakeForm, { kind: "referral" }),
  );
  contains(intake, "Referral source");
  contains(intake, "Community leader");
  assert.ok(
    intake.includes('value="Community leader"'),
    "Referral values remain stable in every language",
  );
  const location = renderToStaticMarkup(
    element(LocationFields, {
      state: "Lagos",
      lga: "Ikeja",
      onChange: () => {},
    }),
  );
  contains(location, "All states");
  assert.ok(
    location.includes("Lagos") && location.includes("Ikeja"),
    "Place names remain unchanged",
  );
}
console.log(
  `PASS: ${files} UI files audited; ${required.size} strings covered in Hausa, Yoruba, Pidgin and Igbo; values and authored text preserved.`,
);
