import assert from "node:assert/strict";
import { test } from "node:test";

import { basePackages } from "../src/app/lp/catalog/catalog.ts";
import { convertersInProse } from "../src/app/lp/catalog/format.ts";

/*
 * ⚠️ סבב 95 — `convertersInProse` הכיר סדר מילים אחד, והסדר שחי
 * בקטלוג הוא דווקא השני.
 *
 * העוגן דרש מספר **אחרי** מילת הציוד (`ממיר 1 כלול`), וארבע רשומות
 * חיות כותבות את אותה הצהרה במספר **לפני**: ids 108 ו-109 (`2 ממירים
 * כלולים במחיר`) ו-ids 102 ו-107 (`2 ממירים וחבילת ספורט 5 כלולים
 * במחיר ללא פקיעה`). שלושת האחים באותו בלוק ציוד כבר נושאים את שני
 * הסדרים, כל אחד בהערה משלו: `ROUTER_INCLUDED_BARE`,
 * `EXTENDER_INCLUDED_BARE` ו-`VOD_INCLUDED`. העותק הרביעי לא קיבל זאת.
 *
 * ⚠️ אפס תזוזה על המסך היום: כל הארבע נושאות `spec.converters: 2`,
 * והקורא נקרא רק כש-`spec.converters` הוא `null`. התיקון הוא שער
 * לרענון שישמיט את השדה — כפי שהוא כבר משמיט אותו ב-ids 157 ו-4 —
 * שאחרת היה מחזיר `cardStats` ריק לגמרי לארבעתן, ואז הטבלה הייתה
 * מדפיסה `ממירים: —` מולן, מעל שורת `ממיר נוסף: ₪15` של אותו כרטיס.
 *
 * ⚠️ ו-`עד` חוסם. מספר שהרשומה מצהירה עליו כ**מקסימום** אינו מספר
 * הכלולים — id 89 (`מקסימום עד 7 ממירים`) ו-ids 104/158 (`מקסימום עד
 * 7 סטרימרים`) — ו-id 3 (`טלויזיה עם ממיר 1`) אומרת מספר בלי להצהיר
 * שהוא כלול. שער על טקסט חופשי אינו מנחש.
 */

const P = basePackages();
const byId = (id) => P.find((p) => String(p.id) === String(id));

/*
 * ⚠️ גם `name` וגם `benefits` מתאפסים, ולא רק `description`.
 * `installationProse` משרשר `logicName + description + benefits`,
 * ו-twin שמחליף את התיאור לבדו נקרא עדיין מול השם ("טריפל פלוס 149")
 * ומול ההטבות של הרשומה — שזה בדיוק מקור הפגם שהבדיקה אוסרת (סבב 68).
 */
const twinOf = (p, prose) => ({
  ...p,
  id: "t95",
  name: "חבילת בדיקה",
  description: prose,
  benefits: null,
});

test("סבב 95: שני סדרי המילים של 'N ממירים כלולים' נקראים", () => {
  const base = byId("157");
  assert.ok(base, "id 157 אינו בקטלוג");

  for (const [prose, expected] of [
    // הסדר שכבר נקרא — מספר אחרי מילת הציוד.
    ["ממיר 1 כלול בחבילה", 1],
    ["ממיר 2 כלולים במחיר", 2],
    // הסדר שסבב 95 הוסיף — מספר לפני מילת הציוד.
    ["2 ממירים כלולים במחיר", 2],
    ["2 ממירים וחבילת ספורט 5 כלולים במחיר ללא פקיעה", 2],
    ["3 סטרימרים כלולים במחיר", 3],
  ]) {
    const twin = twinOf(base, prose);
    assert.equal(
      convertersInProse(twin),
      expected,
      `"${prose}" אינו נקרא כהצהרה על ממירים כלולים`,
    );
  }
});

test("סבב 95: `עד N ממירים` הוא מקסימום ולא כלולים", () => {
  const base = byId("157");

  for (const prose of [
    "מקסימום עד 7 ממירים ללקוח . כאשר הראשון כלול",
    "עד 2 סטרימרים חינם . מקסימום עד 7 סטרימרים כלולים",
    "טלויזיה עם ממיר 1",
  ]) {
    const twin = twinOf(base, prose);
    assert.equal(
      convertersInProse(twin),
      null,
      `"${prose}" נקרא כהצהרה על כלולים, והוא מקסימום או מספר בלי הצהרה`,
    );
  }
});

test("סבב 95: ארבע הרשומות החדשות מסכימות עם ה-spec, ואף ערך קיים לא זז", () => {
  // הקורא מסכים עם `spec.converters: 2` של כל הארבע — הסכמה, לא סתירה.
  for (const id of ["102", "107", "108", "109"]) {
    assert.equal(convertersInProse(byId(id)), 2, `id ${id} אינו נקרא כ-2 ממירים כלולים`);
  }
  // שתי הרשומות שכבר נתפסו, בסדר השני.
  assert.equal(convertersInProse(byId("157")), 1, "id 157 זזה");
  assert.equal(convertersInProse(byId("4")), 1, "id 4 זזה");
  // ושלוש הרשומות שהשער חייב להמשיך לדלג עליהן.
  for (const id of ["89", "104", "158", "3"]) {
    assert.equal(convertersInProse(byId(id)), null, `id ${id} נתפס בטעות`);
  }
});
