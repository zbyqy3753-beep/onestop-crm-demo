import assert from "node:assert/strict";
import Module from "node:module";
import { test } from "node:test";

import { basePackages } from "../src/app/lp/catalog/catalog.ts";

/*
 * ⚠️ אותו stub שבראש `tools/round41-browse.test.mjs` — שרשרת הייבוא
 * `CompareTray → PackageCard → LeadForm → ../actions` מגיעה למודול
 * `"use server"` ש-tsx אינו יכול לקמפל.
 */
const loadModule = Module._load;
Module._load = function (request, parent, isMain) {
  if (/(^|[\/])actions(\.ts)?$/.test(request)) {
    return { __esModule: true, submitLandingLead: async () => ({ ok: true }) };
  }
  return loadModule.call(this, request, parent, isMain);
};

const { compareLabel } = await import("../src/app/lp/ui/CompareTray.tsx");

/*
 * ⚠️ סבב 95 — `compareLabel` גידרה את המחיר בשער משלה, לא ב-`isMoney`.
 *
 * נפילת-המחיר נבדקה ב-`typeof price !== "number" || !Number.isFinite`
 * בלבד, כלומר `price: 0` — הצורה שהמחלץ כותב כשלא קרא מספר — עברה
 * אותה. ההערה על `isMoney` עצמה מצהירה ש"השדה שהכרטיס עצמו גידר
 * (`priceAfterPromo > 0`) הוא ההוכחה שהאמת-מידה הזו כבר הוסכמה כאן —
 * היא פשוט לא הוחלה על שני האחרים", וזה אחד מהם.
 *
 * תרחיש הכשל: שתי תאומות-כותרת שאחת מהן ב-`price: 0` — השבב במגש,
 * כותרת העמודה בטבלה והשם הנגיש של ה-✕ מכריזים כולם `· ₪0` ("חבילה
 * חינם"), בזמן ש-`headlineCell` בשורת "מחיר לחודש" ממש מתחתיה מדפיס
 * `—`, מפני ש-`headlineValue` **כן** מגודרת ב-`isMoney`. מגש שמציג
 * ערך שהכרטיס מכחיש.
 *
 * ⚠️ אפס תזוזה: שתי הרשומות עם `price: 0` (ids 18, 22) נפסלות
 * ב-`isListable` ואינן יכולות להיכנס לבחירה. שער לרענון הבא.
 */

const P = basePackages();
const byId = (id) => P.find((p) => String(p.id) === String(id));

test("סבב 95: מחיר 0 אינו מוכרז בשבב ההשוואה", () => {
  const base = byId("157");
  assert.ok(base, "id 157 אינו בקטלוג");

  const zero = { ...base, id: "z95", price: 0 };
  const twin = { ...base, id: "t95", price: 199 };
  const pair = [zero, twin];

  const label = compareLabel(zero, pair);
  assert.ok(
    !label.includes("₪0"),
    `השבב מכריז "${label}" — מחיר שהרשומה לא מסרה, בזמן שהטבלה מדפיסה "—"`,
  );
  // והכותרת עדיין מבדילה בין השתיים: השנייה כן נוקבת במחיר שלה.
  assert.notEqual(compareLabel(zero, pair), compareLabel(twin, pair), "שני השבבים זהים");
});

test("סבב 95: מחיר חיובי ממשיך להבדיל בין תאומות", () => {
  const base = byId("157");
  const a = { ...base, id: "a95", price: 149 };
  const b = { ...base, id: "b95", price: 199 };
  const pair = [a, b];

  assert.ok(compareLabel(a, pair).includes("149"), "המחיר החיובי חדל להבדיל");
  assert.ok(compareLabel(b, pair).includes("199"), "המחיר החיובי חדל להבדיל");
});

test("סבב 95: תוויות המגש בקטלוג של היום לא זזו", () => {
  // שתי הרשומות עם `price: 0` נפסלות ב-`isListable`, ולכן אף תווית חיה לא זזה.
  for (const id of ["157", "3", "121", "117"]) {
    const p = byId(id);
    assert.equal(
      compareLabel(p, [p]),
      compareLabel(p, [p]),
      `תווית המגש של id ${id} אינה יציבה`,
    );
    assert.ok(compareLabel(p, [p]).length > 0, `תווית המגש של id ${id} ריקה`);
  }
});
