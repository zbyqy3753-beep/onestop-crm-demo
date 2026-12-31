import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";

import { basePackages } from "../src/app/lp/catalog/catalog.ts";
import { computeSaving, phoneLineCostsExtra } from "../src/app/lp/catalog/savings.ts";

const SRC = readFileSync(new URL("../src/app/lp/ui/SavingsCalculator.tsx", import.meta.url), "utf8");
/** רק הקוד שמרונדר, בלי הערות התיעוד — שבהן המילה "חודשית" כן נאמרת. */
const RENDERED = SRC.replace(/\/\*[\s\S]*?\*\//g, "");

/*
 * סבב 94, `SavingsCalculator.tsx`: המילה "חודשית" שלא נמסרה ברשומה.
 *
 * המסך הצהיר ש"ממיר נוסף הוא תוספת **חודשית** שהרשומה מצהירה עליה"
 * ושקו הטלפון "כלול בתוספת **חודשית**" — ושתי הרשומות שהשערים דולקים
 * עליהן אינן נושאות שום סמן תקופה:
 *   id 157: `ממיר 1 כלולים במחיר כל ממיר נוסף 15 שח`
 *           `קו ביתי כלול בתוכנית עם 1000 דקות בתוספת 20 ש"ח`
 * גם `PHONE_LINE_SURCHARGE` ב-`savings.ts` אינו דורש סמן כזה — הוא
 * דווקא מחריג `עלות התקנה` כחד-פעמי, כלומר ההבחנה מוכרת ולא הוחלה.
 *
 * המשטח השכן כבר מקפיד: `fee("ממיר נוסף", …)` ב-`format.ts` מדפיס
 * `₪15` בלי "לחודש", ו-`routerDetail` מחזיק שני נוסחים נפרדים בדיוק
 * כדי לא להציג חיוב חד-פעמי כחוזר.
 *
 * ⚠️ נוסח בלבד: אף מספר במנוע אינו זז, ושני השערים ממשיכים לדלוק על
 * אותן רשומות בדיוק.
 */

const P = basePackages();
const byId = (id) => P.find((p) => String(p.id) === String(id));

test("סבב 94: הרשומה שעליה הנוסח נאמר אינה מצהירה על תקופה", () => {
  const p = byId("157");
  assert.ok(p, "id 157 אינו בקטלוג");
  assert.equal(String(computeSaving(P, "home", 1, 350).pick?.id), "157", "הבחירה הביתית זזה");
  assert.equal(phoneLineCostsExtra(p), true, "שער תוספת הקו כבוי — הבדיקה התיישנה");
  assert.equal(p.spec.extraConverterCost, 15, "`extraConverterCost` השתנה — הבדיקה התיישנה");

  const prose = `${p.description ?? ""} ${p.notes ?? ""}`;
  assert.match(prose, /כל ממיר נוסף 15/, "ניסוח הממיר הנוסף השתנה ברשומה");
  assert.match(prose, /קו ביתי כלול בתוכנית/, "ניסוח הקו הביתי השתנה ברשומה");
  for (const sentence of ["כל ממיר נוסף 15 שח", 'בתוספת 20 ש"ח']) {
    const at = prose.indexOf(sentence);
    assert.ok(at >= 0, `"${sentence}" אינו ברשומה`);
    assert.doesNotMatch(
      prose.slice(at, at + sentence.length + 12),
      /לחודש|חודשי/,
      `"${sentence}": הרשומה כן מצהירה על תקופה — אפשר להחזיר את המילה`,
    );
  }
});

test("סבב 94: המסך אינו מצהיר על תוספת חודשית, וההערה לנציג מסכימה אתו", () => {
  assert.doesNotMatch(
    RENDERED,
    /תוספת חודשית/,
    "הנוסח המרונדר חזר להצהיר על תקופה שהרשומה אינה מוסרת",
  );
  for (const phrase of [
    "הם תוספת שהרשומה מצהירה עליה",
    "הוא תוספת שהרשומה מצהירה עליה",
    "כלול בתוספת שהרשומה מצהירה עליה",
    "בתוספת לפי הרשומה; לתמחר בנפרד",
  ]) {
    assert.ok(RENDERED.includes(phrase), `הנוסח "${phrase}" אינו על המסך/בהערה`);
  }
});
