/*
 * ⚠️ סבב 94: המילה `חודשית` ירדה מנוסחי ההסתייגות שהקובץ
 * הזה מקבע, ולכן העוגנים כאן עודכו. שתי הרשומות שהשערים
 * דולקים עליהן כותבות `כל ממיר נוסף 15 שח` ו-`קו ביתי כלול בתוכנית
 * עם 1000 דקות בתוספת 20 ש"ח` — בלי שום סמן תקופה, וגם
 * `PHONE_LINE_SURCHARGE` ב-`savings.ts` אינו דורש סמן כזה. המשטח השכן כבר
 * מקפיד: `fee("ממיר נוסף", …)` מדפיס `₪15` בלי "לחודש", ו-`routerDetail`
 * מחזיק שני נוסחים נפרדים כדי לא להציג חיוב חד-פעמי כחוזר. הטענה
 * שכל בדיקה כאן מקבעת — שההסתייגות נאמרת, שיש לה נוסח לכל שדה,
 * ושהיא מגיעה גם לנציג — לא השתנתה. אף מספר במנוע אינו זז.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { basePackages } from "../src/app/lp/catalog/catalog.ts";
import { isComparable } from "../src/app/lp/catalog/savings.ts";

/*
 * סבב 55, המחשבון. אותו שיקול של `round47/51-calc-ui`: מצב האשף חי
 * ב-`useState` בתוך `"use client"`, ולכן האמירות נבדקות על **המקור**.
 */
const SRC = readFileSync("src/app/lp/ui/SavingsCalculator.tsx", "utf8");
const CODE = SRC.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "");

const P = basePackages();
const byId = (id) => P.find((p) => String(p.id) === String(id));

/*
 * גילוי הציוד הוא `OR` על שני שדות נפרדים, והנוסח נקב בשניהם בלי קשר
 * לזה שנדלק — בזמן ש-`phoneDisclosure`, שורה מתחתיו, מחזיק שני
 * נוסחים ומנמק את הפיצול ("מחרוזת אחת לשתי עובדות היא הכחשה של עובדה
 * שהרשומה מסרה").
 */

test("סבב 55: לגילוי הציוד שלושה נוסחים, אחד לכל שדה", () => {
  assert.match(CODE, /equipConverter && equipExtender/);
  /*
   * ⚠️ סבב 56 הוציא את "מעל זה שכלול" מתוך שני המשפטים אל
   * `extraConverterPhrase`, שנגזר מ-`spec.converters`: הפסוקית קבעה
   * שממיר אחד **כלול** במחיר, בזמן שהשער היחיד שהחזיק אותה היה
   * ההצהרה על ה**תוספת**. שני הנוסחים עצמם לא אוחדו — זה מה שהבדיקה
   * הזו מקבעת — ולכן האסרציה עברה לצורה המוזרקת.
   */
  assert.match(CODE, /\$\{extraConverterPhrase\}, ומגדיל טווח, הם תוספת/);
  assert.match(CODE, /\$\{extraConverterPhrase\} הוא תוספת/);
  /*
   * ⚠️ סבב 61 הפך גם את הנוסח השלישי לתבנית (במקום
   * מחרוזת במרכאות כפולות), כדי שגם הוא ישא את `${notDeducted}` —
   * שלושת הנוסחים עדיין נפרדים, וזה מה שהבדיקה הזו מקבעת.
   */
  assert.match(CODE, /`מגדיל טווח הוא תוספת/);
  // ואותם שלושה בהערה לנציג.
  assert.match(CODE, /"ממיר נוסף בתוספת לפי הרשומה; לתמחר בנפרד"/);
  assert.match(CODE, /"מגדיל טווח בתוספת לפי הרשומה; לתמחר בנפרד"/);
});

test("והראיה: תשע רשומות בית נושאות מגדיל טווח בלבד ואינן מזכירות ממיר", () => {
  const extenderOnly = P.filter(
    (p) =>
      p.category === "home" &&
      p.spec &&
      typeof p.spec.extraExtenderCost === "number" &&
      p.spec.extraConverterCost == null,
  );
  assert.equal(extenderOnly.length, 9);
  // id 153 היא הקרובה לבריכה מביניהן — `declaresRiseInText` לבדו
  // מחזיק אותה בחוץ (ההכרעה הפתוחה של סבב 45).
  const p153 = byId(153);
  assert.equal(p153.spec.extraConverterCost, null);
  assert.equal(p153.spec.extraExtenderCost, 11.9);
  assert.equal(isComparable(p153, "home"), false);
});

test("ושתי רשומות בריכת הבית נושאות את שדה הממיר בלבד — התוספת למגדיל היא פרוזה", () => {
  for (const id of [157, 3]) {
    const p = byId(id);
    assert.equal(isComparable(p, "home"), true);
    assert.equal(p.spec.extraConverterCost, 15);
    // ⚠️ ההערה בקוד הצהירה ש-157 נושאת גם ₪14.90 בשדה. היא `null`.
    assert.equal(p.spec.extraExtenderCost, null);
    assert.match(String(p.description ?? ""), /מגדיל טווח/);
  }
});
