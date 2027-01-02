import assert from "node:assert/strict";
import { test } from "node:test";

import { basePackages } from "../src/app/lp/catalog/catalog.ts";
import { computeSaving, isComparable } from "../src/app/lp/catalog/savings.ts";

/*
 * ⚠️ סבב 96 — `evidenceTruncated` קרא שלושה מתוך ארבעת השדות
 * ש-`gateText` קורא, והשם הוא זה שחסר.
 *
 * `gateText` מרכיב `logicName + description + benefits +
 * priceAfterPromoNote`. השער שנבנה כדי לפסול רשומה שהראיה שלה נחתכה
 * התחיל ב-`description` לבדו, סבב 38 הרחיב אותו ל-`benefits`
 * ול-`priceAfterPromoNote` — ועצר שם. הקובץ עצמו מצהיר (מעל
 * `hasReadableName`) שעל רשומה בלי `description` ובלי `benefits` השם
 * הוא "הראיה היחידה שקיימת", ויש שש כאלה בקטלוג היום (ids 51, 18,
 * 22, 29, 100, 144). `logicName` הוא `rawName ?? name`, כלומר שדה
 * שהמחלץ כותב — בדיוק הסוג שהוא חותך.
 *
 * ⚠️ אפס תזוזה במספרים: אפס רשומות בקטלוג נושאות שם קטוע (נמדד),
 * ולכן הבריכה (11 סלולר, 2 בית) והבחירה בכל מסלול ובכל כמות 1..10
 * זהות לפני ואחרי. זה שער לרענון הבא, בכיוון הפסילה בלבד.
 */

const P = basePackages();
const byId = (id) => P.find((p) => String(p.id) === String(id));
const TRUNCATED = "300GB גלישה, 5,000 דקות ו…";

/*
 * ⚠️ רשומה ש-`description` ו-`benefits` שלה ריקים — אחרת הפסילה
 * נמדדת מול טקסט אחר ולא מול השם, וזה מה שהבדיקה באה לבודד.
 */
const named = (name) => ({
  ...byId(121),
  id: "zz-name",
  slug: "zz-name",
  rawName: name,
  name,
  description: null,
  benefits: null,
  priceAfterPromoNote: null,
  price: 25,
  priceAfterPromo: null,
});

test("שם שנחתך פוסל את הרשומה, כמו תיאור שנחתך", () => {
  assert.equal(isComparable(named("חבילה נקייה"), "cellular"), true, "ביקורת");
  assert.equal(isComparable(named(`חבילה ${TRUNCATED}`), "cellular"), false);
});

test("אותו טקסט קטוע פוסל באותה מידה בשם ובתיאור", () => {
  const inDescription = { ...named("חבילה נקייה"), description: `חבילה ${TRUNCATED}` };
  assert.equal(isComparable(inDescription, "cellular"), false);
  assert.equal(isComparable(named(`חבילה ${TRUNCATED}`), "cellular"), false);
});

/*
 * ⚠️ ואותו חריג של `benefits`: המחלץ מעתיק את התיאור לשדות אחרים
 * וחותך שם. שם שהוא רישא **שלמה** של `description` לא איבד ראיה —
 * הטקסט קריא במלואו בשדה השני — ופסילה שלו הייתה מוציאה מהבריכה
 * רשומה בריאה. זו אותה הכרעה שמתועדת על id 157.
 */
test("שם שהוא רישא של תיאור שלם אינו פוסל", () => {
  const p = {
    ...named("wecom300GB 5G …"),
    description: "wecom300GB 5G — 300GB גלישה, 5,000 דקות, מחיר 34 ש\"ח",
  };
  assert.equal(isComparable(p, "cellular"), true);
});

test("הבריכה והבחירה לא זזו — 11 סלולר, 2 בית, id 121 בקו בודד", () => {
  const pool = (track) =>
    P.filter((p) => isComparable(p, track))
      .map((p) => String(p.id))
      .sort();
  assert.equal(pool("cellular").length, 11);
  assert.equal(pool("home").length, 2);

  const one = computeSaving(P, "cellular", 1, 300);
  assert.equal(String(one.pick.id), "121");
  assert.equal(one.perLine, 34);
  const three = computeSaving(P, "cellular", 3, 300);
  assert.equal(String(three.pick.id), "117");
});
