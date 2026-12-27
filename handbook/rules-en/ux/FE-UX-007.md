## Requirements

Translate messages that vary by count, gender, or order as complete meanings, using named placeholders to preserve objects and units. Show numbers and dates in the agreed regional format, but still submit the original contract values. Declare the page language, and mark fragment language changes as actually needed. Set language and writing direction separately, and isolate user input of unknown direction from surrounding punctuation and identifiers.

When switching between supported themes and languages, preserve the focus, selection, and unsubmitted values of the same task. Let the layout allow buttons and error messages to grow. Do not hide with an ellipsis the only suffix that distinguishes two objects. If a list really must truncate, the full content must also be reachable by keyboard and touch. Check errors, selection, and focus in both light and dark themes; see `FE-A11Y-006`.

## Rationale and typical failure consequences

Two suppliers differ only in the branch name at the end. On a narrow screen both are clipped to "East China Supply Chain Management Co…", and the user cannot tell which one they are approving. Translating the count, noun, and verb separately and concatenating them can also invert the meaning in other languages.

## Positive example

```html
<p lang="zh-Hans" dir="ltr">
  收款方 <bdi lang="ar" dir="rtl">شركة الميناء</bdi>，编号 <bdi dir="ltr">A-019</bdi>
</p>
```

收款方 (payee) precedes the Arabic company name. 编号 (ID) precedes A-019.

```js
// Message-catalog example: complete messages with plural forms and named placeholders; no fragment concatenation
const messages = {
  'zh-Hans': {
    'orders.selected': '已选 {count} 笔订单（{store}）'
  },
  en: {
    'orders.selected': {
      one: '{count} order selected ({store})',
      other: '{count} orders selected ({store})'
    }
  }
};
// Minimal t(): pick the plural form for the language, then fill named
// placeholders. Real projects use the equivalent mechanism of a mature i18n library.
function t(key, values, locale) {
  const entry = messages[locale][key];
  const template =
    typeof entry === 'string'
      ? entry
      : (entry[new Intl.PluralRules(locale).select(values.count)] ?? entry.other);
  return template.replace(/\{(\w+)\}/g, (_, name) => String(values[name]));
}
summary.textContent = t(
  'orders.selected',
  { count: selected.size, store: store.name },
  document.documentElement.lang
);

// Theme switching only changes an attribute on the root element; it never rebuilds the form:
// focus, selection, and unsubmitted values stay exactly as they were.
// Language switching likewise re-renders only the text, not the inputs themselves.
function switchTheme(theme) {
  document.documentElement.dataset.theme = theme;
}
```

`已选 {count} 笔订单（{store}）` corresponds to the singular and plural English messages below it in the catalog.

## Negative example

```js
summary.textContent = t('selected') + selected.size + t('orders') + store.name;
// Rebuilding the whole form on theme switch loses unsaved input along with the old nodes.
switchTheme.onclick = () => root.replaceChildren(createForm(initialValues));
```

## Exceptions and non-applicability

If switching region also changes the tenant, available products, or pricing rules, first confirm whether the original draft still applies. Proper nouns, terms, and the like are judged by the 3.1.2 exceptions; there is no need to mechanically tag the language of every abbreviation.

## Verification and coverage boundaries

Prepare three counts — 0, 1, and many — two long names with the same prefix, one mixed-direction name, and one long error. Edit the input by keyboard, then switch language and theme, and check the target, focus, visibility, and actual submitted value by identifier. Pseudo-localization can expose overflow; translation meaning still needs review by someone familiar with the target language.
