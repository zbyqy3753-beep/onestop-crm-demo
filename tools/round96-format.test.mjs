import assert from "node:assert/strict";
import { test } from "node:test";

import { basePackages } from "../src/app/lp/catalog/catalog.ts";
import { cardStats } from "../src/app/lp/catalog/format.ts";

/*
 * ⚠️ סבב 96 — מאגר משותף לדקות ול-SMS שנכתב בצורה השכנה.
 *
 * `SHARED_USAGE_CAP` דרש שתי מילים יחד — `עד` **וגם** `יחידות שימוש`
 * — ולכן הכיר רק את הניסוח של ids 19 ו-21. id 57 (`Partner Star`,
 * ₪39.9, פרטנר) מוסרת בדיוק את אותה הצהרה בלי שתיהן: "כולל 3500
 * שיחות והודעות", כלומר **מספר אחד שחולש על שתי הקטגוריות**. המחלץ
 * גזר ממנו `minutes: 3500` וגם `sms: 3500`, והכרטיס הדפיס `3,500`
 * מתחת ל"דקות שיחה" ו-`3,500` מתחת ל"הודעות SMS" — 7,000 יחידות על
 * רשומה שמסרה 3,500 יחד. זו ההבטחה הכפולה שהשער נבנה למנוע, בניסוח
 * שהקטלוג משתמש בו בפועל.
 *
 * ⚠️ אפס תזוזה במספרים: הסייג מודפס ואף מספר אינו נמחק, מאותו כלל
 * שההערה על `SHARED_USAGE_CAP` כבר קובעת. id 57 היא ההתאמה היחידה
 * בקטלוג (נמדד), והבריכה של מנוע החיסכון אינה נוגעת בשדות האלה.
 */

const SUFFIX = " · לדקות ול-SMS יחד";
const P = basePackages();
const byId = (id) => P.find((p) => String(p.id) === String(id));
const statOf = (p, caption) => cardStats(p).find((s) => s.caption === caption);

test("id 57 — מאגר משותף שנכתב בלי 'עד' ובלי 'יחידות שימוש' מסויג בשני האריחים", () => {
  const p = byId(57);
  assert.ok(p, "id 57 חייבת להיות בקטלוג");
  assert.match(String(p.description), /3500\s*שיחות\s*והודעות/, "הניסוח שהבדיקה נשענת עליו");
  assert.equal(p.spec.minutes, 3500);
  assert.equal(p.spec.sms, 3500);

  assert.equal(statOf(p, "דקות שיחה").value, `3,500${SUFFIX}`);
  assert.equal(statOf(p, "הודעות SMS").value, `3,500${SUFFIX}`);
});

test("הצורה הוותיקה לא נסוגה — ids 19 ו-21 נשארות מסויגות", () => {
  assert.equal(statOf(byId(19), "דקות שיחה").value, `עד 3,000${SUFFIX}`);
  assert.equal(statOf(byId(21), "דקות שיחה").value, `עד 5,000${SUFFIX}`);
  assert.equal(statOf(byId(21), "הודעות SMS").value, `עד 5,000${SUFFIX}`);
});

/*
 * ⚠️ הדרישה ל-`ו` **הצמודה** היא מה שמפריד את המאגר המשותף משני
 * מספרים נפרדים: "3500 דקות ו-500 הודעות" הן שתי הצהרות, ורשומה
 * כזו אסור לה לקבל את הסייג. אין כזו בקטלוג היום, ולכן היא נבדקת
 * על שיבוט מסונתז.
 */
test("שני מספרים נפרדים אינם מאגר משותף", () => {
  const twin = {
    ...byId(57),
    id: "zz-pair",
    rawName: null,
    name: "בדיקה",
    description: "כולל 3500 דקות ו-500 הודעות",
    benefits: null,
    spec: { ...byId(57).spec, minutes: 3500, sms: 500 },
  };
  assert.equal(statOf(twin, "דקות שיחה").value, "3,500");
  assert.equal(statOf(twin, "הודעות SMS").value, "500");
});

test("הסייג לא התפשט — שלוש רשומות בדיוק נושאות אותו", () => {
  const carrying = P.filter((p) => JSON.stringify(cardStats(p)).includes(SUFFIX)).map((p) =>
    String(p.id),
  );
  assert.deepEqual(carrying.sort(), ["19", "21", "57"]);
});
