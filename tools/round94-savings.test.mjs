import assert from "node:assert/strict";
import { test } from "node:test";

import { basePackages } from "../src/app/lp/catalog/catalog.ts";
import { computeSaving, declaresRiseInText, isComparable } from "../src/app/lp/catalog/savings.ts";

/*
 * ⚠️ סבב 94 — שתי יחידות שהלקסיקון של "המחיר מוגבל בזמן" לא הכיר.
 *
 * (א) `לאחר/אחרי N שנים`. החלופה הזו מנתה `חודשים|מחזורי חיוב` בלבד,
 *     בזמן שהאחיות שלה באותה רשימה (`למשך \d+ שנים`, `לתקופה של
 *     שנה|שנתיים`, `תוקף…\d+ שנים`) כבר מנו שנים. רדום בקטלוג (אפס
 *     מופעים), ולכן זה שער לרענון הבא — אבל היחידה עצמה חיה (id 64:
 *     `למשך 5 שנים`).
 *
 * (ב) `פקיעה` — שם העצם שהקטלוג עצמו משתמש בו לסוף ההטבה, ושלא היה
 *     בלקסיקון כלל. ids 61 ו-50 כותבות `פקיעה אחרי שנה וחצי, מחיר
 *     לאחר פקיעה 44.9 ש"ח` ונתפסו עד כה רק דרך שני חצאי המשפט
 *     השכנים (`אחרי שנה`, `מחיר לאחר`).
 *
 * ⚠️ והחלופה דורשת מילת יחס לפני השם. `פקיעה` חשופה הייתה הופכת את
 * ids 102 ו-107 ל-`true` — ושתיהן כותבות `כלולים במחיר **ללא
 * פקיעה**`, ההצהרה ההפוכה בדיוק. זה הלקח של סבב 91.
 */

const P = basePackages();
const byId = (id) => P.find((p) => String(p.id) === String(id));
const clone = (p, patch) => ({ ...p, ...patch });

test("סבב 94: `לאחר N שנים` מגביל את המחיר בזמן, בדיוק כמו `לאחר N חודשים`", () => {
  const base = byId("121");
  assert.ok(base, "id 121 אינו בקטלוג");
  assert.equal(declaresRiseInText(base), false, "id 121 כבר מצהירה על עלייה — הבדיקה התיישנה");

  for (const text of [
    "לאחר 12 חודשים 69.9 ש״ח",
    "לאחר 2 שנים 69.9 ש״ח",
    "אחרי 5 שנים 69.9 ש״ח",
  ]) {
    const twin = clone(base, { id: "t94", description: `${base.description}\n\n${text}` });
    assert.equal(declaresRiseInText(twin), true, `"${text}" אינו נקרא כהגבלת זמן`);
  }
});

test("סבב 94: `פקיעה` עם מילת יחס היא סוף הטבה, ו-`ללא פקיעה` אינה", () => {
  const base = byId("121");
  for (const text of [
    "עם פקיעת ההטבה המחיר יהיה 69.9 ש״ח",
    "בפקיעת המבצע 69.9 ש״ח",
    "מחיר לאחר פקיעה 69.9 ש״ח",
  ]) {
    const twin = clone(base, { id: "t94", description: `${base.description}\n\n${text}` });
    assert.equal(declaresRiseInText(twin), true, `"${text}" אינו נקרא כסוף הטבה`);
  }

  const denial = clone(base, {
    id: "t94",
    description: `${base.description}\n\n2 ממירים כלולים במחיר ללא פקיעה`,
  });
  assert.equal(
    declaresRiseInText(denial),
    false,
    "`ללא פקיעה` הוא ההצהרה ההפוכה, והשער קורא אותו כעלייה",
  );
});

test("סבב 94: שלוש הרשומות שנושאות `פקיעה` לא זזו", () => {
  // 61 כבר `true` דרך חצאי המשפט השכנים; 102 ו-107 כותבות `ללא פקיעה`.
  assert.equal(declaresRiseInText(byId("61")), true, "id 61 חדלה להצהיר על עלייה");
  assert.equal(declaresRiseInText(byId("102")), false, "id 102 נקראת כעלייה למרות `ללא פקיעה`");
  assert.equal(declaresRiseInText(byId("107")), false, "id 107 נקראת כעלייה למרות `ללא פקיעה`");
});

test("סבב 94: בריכת ההשוואה והבחירה בכל מסלול וכמות לא זזו", () => {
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

  // שתי הנקודות שהמסך באמת מציג: קו בודד בסלולר, וחשבון בית טיפוסי.
  const cell = computeSaving(P, "cellular", 1, 300);
  assert.equal(String(cell.pick?.id), "121");
  assert.equal(cell.yearly, 3192);
  const home = computeSaving(P, "home", 1, 350);
  assert.equal(String(home.pick?.id), "157");
  assert.equal(home.yearly, 2412);
});
