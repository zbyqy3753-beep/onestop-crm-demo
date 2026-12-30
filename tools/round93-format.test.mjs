import assert from "node:assert/strict";
import { test } from "node:test";

import { basePackages } from "../src/app/lp/catalog/catalog.ts";
import { detailRows, extenderIncludedInProse } from "../src/app/lp/catalog/format.ts";

/*
 * ⚠️ סבב 93 — `עלולה` כשיבוש של `כלולה`.
 *
 * שלוש רשומות של פרטנר (ids 86, 98, 99) כותבות מילה במילה:
 *   "שכירות יחידה ראשונה של מגדיל טווח Partner Easy Mesh **עלולה**
 *    בסך התשלום החודשי עבור החבילה."
 * `עלולה בסך` אינו עברית תקינה (הפועל דורש שם-פועל אחריו), בזמן
 * ש-`כלולה בסך התשלום החודשי עבור החבילה` הוא ה-boilerplate המדויק
 * של פרטנר. זו אותה מחלקת פגם ש-`של`↔`ש״ח` מתועדת בה (סבב 78),
 * הפעם באות אחת.
 *
 * `extenderIncluded` הוא `null` בשלושתן, ולכן עד כאן לא הייתה שורת
 * `מגדיל טווח` כלל: הכרטיס שתק, ובטבלת ההשוואה מול id 115 הגולש קרא
 * "— ‖ כלול במחיר" — בדיוק הנפילה שסבב 58 תיקן, בניסוח שכן.
 *
 * ⚠️ והעוגן הוא הביטוי המלא ולא המילה: `עלול` היא מילה אמיתית
 * שמשמעותה הפוכה, והכנסתה ללקסיקון `כלול` הייתה הופכת הסתייגות
 * להכללה.
 */

const P = basePackages();
const byId = (id) => P.find((p) => String(p.id) === String(id));
const row = (p, label) => detailRows(p).find((r) => r.label === label) ?? null;

test("סבב 93: שלוש הרשומות של פרטנר מקבלות את שורת מגדיל הטווח שהן הצהירו", () => {
  for (const id of ["86", "98", "99"]) {
    const p = byId(id);
    assert.ok(p, `id ${id} אינו בקטלוג`);
    assert.equal(p.spec.extenderIncluded, null, `id ${id} כבר נשען על הדגל — הבדיקה התיישנה`);
    assert.equal(extenderIncludedInProse(p), true, `id ${id}: הפרוזה עדיין אינה נקראת`);
    assert.deepEqual(
      row(p, "מגדיל טווח"),
      { label: "מגדיל טווח", value: "כלול במחיר" },
      `id ${id}: הכרטיס שותק על הכללה שהרשומה מוסרת`,
    );
  }
});

test("סבב 93: `עלול` לבדה אינה הכללה — רק הביטוי המלא", () => {
  const fake = (text) => ({
    ...byId("86"),
    id: "fake",
    description: text,
    benefit: null,
    notes: null,
    terms: null,
  });

  // המשמעות ההפוכה של המילה האמיתית — אסור שתיקרא כהכללה.
  for (const text of [
    "מגדיל טווח עלול לגרור חיוב חודשי נוסף",
    "מגדיל טווח — שימוש חורג עלול להפסיק את ההטבה",
    "מגדיל טווח עלול להיות מחויב בנפרד",
  ]) {
    assert.equal(extenderIncludedInProse(fake(text)), false, `נקרא כהכללה: ${text}`);
  }

  // והצורה החיה, בשני האיותים, כן.
  for (const text of [
    "שכירות יחידה ראשונה של מגדיל טווח Partner Easy Mesh עלולה בסך התשלום החודשי עבור החבילה.",
    "שכירות יחידה ראשונה של מגדיל טווח Partner Easy Mesh כלולה בסך התשלום החודשי עבור החבילה.",
  ]) {
    assert.equal(extenderIncludedInProse(fake(text)), true, `לא נקרא: ${text}`);
  }

  // החלון אינו חוצה שבירת שורה ולא נקודה — `עלולה` של פריט אחר.
  assert.equal(
    extenderIncludedInProse(fake("מגדיל טווח\n\nהשכרת ממיר עלולה בסך התשלום החודשי")),
    false,
    "ההכללה נלקחה מפריט אחר מעבר למפריד הבלוקים",
  );
});

test("סבב 93: אפס תזוזה — רק שלוש שורות חדשות בכל הקטלוג", () => {
  const withRow = P.filter((p) => row(p, "מגדיל טווח") != null)
    .map((p) => String(p.id))
    .sort();
  assert.deepEqual(
    withRow,
    ["115", "154", "70", "71", "72", "86", "98", "99"].sort(),
    "מספר הרשומות שנושאות את שורת מגדיל הטווח זז מעבר לשלוש של סבב 93",
  );
});
