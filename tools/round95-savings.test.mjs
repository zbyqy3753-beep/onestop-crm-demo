import assert from "node:assert/strict";
import { test } from "node:test";

import { basePackages } from "../src/app/lp/catalog/catalog.ts";
import { addonFreeThenPaid, computeSaving, isComparable } from "../src/app/lp/catalog/savings.ts";

/*
 * ⚠️ סבב 95 — **מחזור חיוב** כיחידת זמן, בשני העותקים של `addonFreeThenPaid`.
 *
 * `MONTHS_UNIT` נקבע בקובץ כ"חודש בשפה של המפעיל", והיחידה חיה בקטלוג
 * בתשע רשומות (1, 2, 19, 31, 36–40; id 36 מילה במילה `למשך 13 מחזורי
 * החיוב הראשונים`). `RISE_IN_TEXT`, התאום של השער הזה, נושאת את שתי
 * הצורות — `מחודש ה-N` **וגם** `מהמחזור ה-N`. שני השערים שמרכיבים את
 * `ADDON_FREE_THEN_PAID` קיבלו את צורת החודש לבדה:
 *
 *   (א) `LATER_ANCHOR` — עוגן ה"אחר כך" — מנה `מחודש ה-N` בלבד.
 *   (ב) `FREE_PERIOD_GAP` — חלון התקופה שאחרי סימן החינם — מנה
 *       `חודשים|חודש|שנים|שנה` במקום `MONTHS_UNIT`.
 *
 * למה זה חשוב: `declaresRiseInText` **אינה גיבוי** כאן. `isComparable`
 * קוראת אותה רק כש-`priceAfterPromo === null`, ול-id 70 (`סיב 1000/100
 * כולל NEXT TV`) יש 135. `addonFreeThenPaid` הוא השער היחיד שמחזיק
 * אותה מחוץ לבריכה, וה-135 שלה זולה מ-149 של id 157 — כלומר כל חור
 * בשער הופך אותה מיד לנבחרת, והכותרת על חשבון של ₪350 עולה מ-₪2,412
 * ל-₪2,580. אותן ₪168 בשנה שסבבים 85–91 מדדו, על מחיר שהרשומה מגבילה.
 *
 * שתי הצורות רדומות בקטלוג של היום (אפס מופעים מתוך 109), ולכן אפס
 * תזוזה בבריכה ובבחירה — שער לרענון הבא, בכיוון הפסילה בלבד.
 */

const P = basePackages();
const byId = (id) => P.find((p) => String(p.id) === String(id));
/*
 * ⚠️ `benefits` מתאפס, ולא רק `description`. `gateText` משרשר
 * `logicName + description + benefits + priceAfterPromoNote`, ושני
 * השדות של id 70 נושאים את אותו משפט עם `אח״כ` — כלומר twin שמחליף
 * את התיאור לבדו נשאר `true` דרך ההטבות, וכל בדיקת שער כאן הייתה
 * עוברת גם בלי התיקון. זה בדיוק "בדיקה שנעשית מקור הפגם שהיא אוסרת"
 * (סבב 68), והיא נתפסה כאן לפני שנכנסה.
 */
const twinOf = (p, sentence) => ({
  ...p,
  id: "t95",
  description: sentence,
  benefits: null,
  priceAfterPromoNote: null,
});

/** המשפט החי של id 70, עם מילת העוגן או יחידת התקופה מוחלפת. */
const addonSentence = (anchor) => `הטבה 3 חודשים 12 ערוצי דרמות חינם ${anchor} 49.9 ש״ח`;

test("סבב 95: `מהמחזור ה-N` הוא עוגן 'אחר כך', בדיוק כמו `מחודש ה-N`", () => {
  const base = byId("70");
  assert.ok(base, "id 70 אינו בקטלוג");

  for (const anchor of [
    "מחודש ה-3",
    "מהחודש ה",
    "לאחר 3 מחזורי חיוב",
    // שתי הצורות שסבב 95 הוסיף — התאום ש-`RISE_IN_TEXT` כבר נושאת.
    "מהמחזור ה-3",
    "ממחזור החיוב ה-3",
  ]) {
    const twin = twinOf(base, addonSentence(anchor));
    assert.equal(
      addonFreeThenPaid(twin),
      true,
      `"${anchor}" אינו נקרא כעוגן 'אחר כך', ולכן id 70 נכנסת לבריכה`,
    );
  }
});

test("סבב 95: `מחזורי חיוב` הוא חלון תקופה, בדיוק כמו `חודשים`", () => {
  const base = byId("70");

  for (const period of [
    "ל-3 חודשים",
    "למשך 3 חודשים",
    "למשך שנה",
    "ל-2 שנים",
    // שתי הצורות שסבב 95 הוסיף.
    "ל-3 מחזורי חיוב",
    "למשך 3 מחזורי חיוב",
  ]) {
    const twin = twinOf(base, `הטבה 12 ערוצי דרמות חינם ${period} אח״כ 49.9 ש״ח`);
    assert.equal(
      addonFreeThenPaid(twin),
      true,
      `"${period}" אינו נקרא כחלון תקופה, ולכן id 70 נכנסת לבריכה`,
    );
  }
});

test("סבב 95: קבוצת ה-addon לא זזה", () => {
  assert.deepEqual(
    P.filter((p) => addonFreeThenPaid(p)).map((p) => String(p.id)),
    ["53", "54", "70", "158", "104", "123", "83"],
    "קבוצת `addonFreeThenPaid` זזה — שתי הצורות החדשות אינן אמורות להיות חיות בקטלוג",
  );
});

test("סבב 95: בריכת ההשוואה והבחירה בכל מסלול וכמות לא זזו", () => {
  assert.deepEqual(
    P.filter((p) => isComparable(p, "cellular")).map((p) => String(p.id)),
    ["91", "65", "66", "90", "93", "116", "117", "121", "25", "30", "35"],
    "בריכת הסלולר זזה",
  );
  assert.deepEqual(
    P.filter((p) => isComparable(p, "home")).map((p) => String(p.id)),
    ["157", "3"],
    "בריכת הבית זזה",
  );

  const cell = computeSaving(P, "cellular", 1, 300);
  assert.equal(String(cell.pick?.id), "121", "הבחירה בסלולר לקו בודד זזה");
  assert.equal(cell.yearly, 3192);

  const home = computeSaving(P, "home", 1, 350);
  assert.equal(String(home.pick?.id), "157", "הבחירה בבית זזה");
  assert.equal(home.yearly, 2412, "הכותרת על חשבון של ₪350 זזה — id 70 נכנסה לבריכה");
});
