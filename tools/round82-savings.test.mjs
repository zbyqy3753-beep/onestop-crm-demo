/**
 * סבב 82 — שער התוסף קורא את תקופת החינם גם כשהיא נכתבת **אחרי** סימן
 * החינם, ושני קוראי מדרגות ב-`format.ts` קיבלו את הצורה השכנה.
 *
 * 1. `ADDON_FREE_THEN_PAID` (`savings.ts`) דרש שבין "חינם" ל-"לאחר מכן"
 *    יעמדו לכל היותר 12 תווים ובלי שום ספרה. זה בדיוק אורכה של תקופת
 *    חינם שנכתבת אחרי הסימן: `ללא עלות למשך חודשיים,` נפל על האורך,
 *    ו-`חינם ל-3 חודשים,` נפל על הספרה. הקטלוג כותב את שני הסדרים —
 *    id 83 (`3 חודשים חינם, לאחר מכן 20 ₪`) בסדר שנתפס, ו-id 42
 *    (`גלישה בדור 5 ללא עלות למשך חודשיים`) בסדר שלא.
 *
 * 2. `tierPricePeriod` (`format.ts`) הכיר `שנה` ו-`N חודשים` בלבד, בזמן
 *    שהשער החוסם שלידו (`TIER_TIME_CLAIM`) מכיר גם `שנתיים`. רשומה
 *    שמגבילה מדרגת כמות לשנתיים הדליקה את השער, לא קיבלה תקופה, והשורה
 *    כולה נעלמה — `usableLineTiers` החזירה `[]` במקום להדפיס את הסיפא.
 *
 * 3. `tierLines` (`format.ts`) בדק `ומעלה|ויותר` בלבד; `ואילך` חי
 *    בקטלוג (id 42), ובלעדיו השורה הכריזה כמות מדויקת על מחיר שחל
 *    מאותה כמות ומעלה.
 *
 * שלושת הקוראים הפנימיים נבדקים דרך הצרכן המיוצא (`detailRows` /
 * `usableLineTiers`) ולא בייצוא חדש.
 *
 * **אפס תזוזה במספרים**, נמדד: הבריכה (11 סלולר, 2 בית), הבחירה בכל
 * מסלול × 1..10 קווים, ותשע שורות המדרגות — כולן זהות.
 */
import assert from "node:assert/strict";
import { test } from "node:test";

const { basePackages } = await import("../src/app/lp/catalog/catalog.ts");
const sv = await import("../src/app/lp/catalog/savings.ts");
const fmt = await import("../src/app/lp/catalog/format.ts");

const PKGS = basePackages();
const byId = (id) => PKGS.find((p) => String(p.id) === String(id));
const clone = (id, patch) => ({ ...structuredClone(byId(id)), ...patch });
const tierRow = (pkg) =>
  fmt.detailRows(pkg).find((r) => r.label === "מחיר לפי מספר קווים")?.value ?? null;

test("`addonFreeThenPaid` תופס את שני סדרי המילים של תקופת החינם", () => {
  const sentences = [
    "3 חודשים חינם, לאחר מכן 20 ₪", // הסדר שנתפס גם קודם (id 83)
    "ללא עלות למשך חודשיים, לאחר מכן 20 ₪", // 15 תווים — נפל על האורך
    "חינם ל-3 חודשים, לאחר מכן 20 ₪", // נפל על הספרה
    "חינם ל3 חודש, לאחר מכן 20 ₪",
    "במתנה למשך שנה, לאחר מכן 20 ₪",
  ];
  for (const s of sentences) {
    assert.equal(sv.addonFreeThenPaid(clone("3", { description: s })), true, s);
  }
});

test("והספרה מותרת רק בתוך ביטוי תקופה — עליית מחיר נשארת עליית מחיר", () => {
  // id 58 מילה במילה: אין בה סימן חינם כלל, ולכן החלופה הראשונה אינה
  // נוגעת בה. זו ההכרעה שהחלון נטול-הספרה נועד להגן עליה.
  const rise = "מחיר מוזל של 39.90 שח לחודשיים ראשונים ולאחר מכן 49.90 לחודש";
  assert.equal(sv.addonFreeThenPaid(clone("3", { description: rise, benefits: null })), false);
  // וסכום חופשי בין סימן החינם ל-"לאחר מכן" עדיין אינו נקרא כתקופה.
  const priced = "חודש ראשון חינם, המחיר 39.90 לאחר מכן 49.90";
  assert.equal(sv.addonFreeThenPaid(clone("3", { description: priced, benefits: null })), false);
});

test("אף רשומה אינה מצטרפת ל-`addonFreeThenPaid` בעקבות ההרחבה", () => {
  /*
   * ⚠️ סבב 83: id 53 הצטרפה. היא כותבת את הסדר השלישי — סימן-חינם →
   * **סכום** → עוגן-זמן (`בחינם … עלות 14.90 אחרי שנה`) — שאף אחת
   * משתי החלופות של סבב 82 לא כיסתה; ראה `round83-savings`. ההרחבה
   * של סבב 82 עצמה עדיין אינה מוסיפה איש, וההכרעות שהבדיקות שמעל
   * מגנות עליהן (עליית מחיר אינה תוסף) לא זזו.
   *
   * ⚠️ ואפס תזוזה על המסך: id 53 נפסלת ממילא ב-
   * `flatMonthlyFeeNotInPrice` ובשער הכשרות, ולכן הבריכה (11 סלולר,
   * 2 בית) וכל 180 הבחירות זהות — נמדד.
   */
  assert.deepEqual(
    PKGS.filter((p) => sv.addonFreeThenPaid(p)).map((p) => String(p.id)),
    // ⚠️ סבב 89: ids 158 ו-104 הצטרפו בהרחבת חלון שם-הפריט
    // ב-`ADDON_PAID_THEN_FREE`; שתיהן נפסלות ממילא ב-`routerPricedSeparately`,
    // והבריכה והבחירות לא זזו. ההרחבה של סבב 82 עצמה עדיין אינה מוסיפה איש.
    ["53", "54", "70", "158", "104", "123", "83"],
  );
});

test("`tierPricePeriod` מכיר את לקסיקון הזמן של השער החוסם שלידו", () => {
  // id 11 מדפיסה היום `2 קווים ₪34.9 (למשך שנה)`. אותה רשומה עם
  // `שנתיים` איבדה לפני התיקון את השורה כולה, לא רק את הסיפא.
  assert.deepEqual(fmt.usableLineTiers(byId("11")), [{ lines: 2, price: 34.9 }]);
  assert.equal(tierRow(byId("11")), "2 קווים ₪34.9 (למשך שנה)");
  for (const period of ["שנתיים", "חודשיים", "5 שנים"]) {
    // הביטוי יושב בשני שדות פרוזה; החלפה באחד בלבד משאירה את המקור.
    const re = (v) => (v == null ? v : String(v).replace(/למשך שנה/g, `למשך ${period}`));
    const swapped = clone("11", {
      description: re(byId("11").description),
      benefits: re(byId("11").benefits),
    });
    assert.deepEqual(fmt.usableLineTiers(swapped), [{ lines: 2, price: 34.9 }], period);
    assert.equal(tierRow(swapped), `2 קווים ₪34.9 (למשך ${period})`, period);
  }
});

test("`tierLines` מכיר `ואילך` כמגדיל כמות", () => {
  const base = byId("129");
  assert.equal(tierRow(base), "2 קווים ומעלה ₪35");
  const swap = (v) => (v == null ? v : String(v).replace(/ומעלה/g, "ואילך"));
  const swapped = clone("129", {
    description: swap(base.description),
    benefits: swap(base.benefits),
    name: base.name,
  });
  assert.equal(tierRow(swapped), "2 קווים ומעלה ₪35");
});

test("אפס תזוזה: הבריכה, תשע שורות המדרגות והבחירה בכל מסלול וכמות", () => {
  assert.deepEqual(
    PKGS.filter((p) => sv.isComparable(p, "cellular")).map((p) => String(p.id)),
    ["91", "65", "66", "90", "93", "116", "117", "121", "25", "30", "35"],
  );
  assert.deepEqual(
    PKGS.filter((p) => sv.isComparable(p, "home")).map((p) => String(p.id)),
    ["157", "3"],
  );
  /*
   * ⚠️ מסבב 92 **עשר**, ו-id 42 יושבת בין 48 ל-57 לפי סדר הקטלוג.
   * השורה נוספה בעקבות הכרעה מפורשת של בעל המערכת
   * (29.12.2026) על ה-boilerplate של HOT — מחיר "דמי השימוש" הוא
   * מחיר המדרגה — והיא **אינה מזיזה את המנוע**: שתי הבריכות
   * מעליה ושלוש הבחירות מתחתיה זהות לפני ואחרי, וזו בדיוק
   * הסיבה ששלוש האסרציות האלה יושבות באותה בדיקה. id 42 אינה
   * בבריכה מלכתחילה. ראה `round92-format.test.mjs`.
   */
  assert.deepEqual(
    PKGS.filter((p) => fmt.usableLineTiers(p).length > 0).map((p) => String(p.id)),
    ["129", "48", "42", "57", "68", "2", "11", "36", "37", "1"],
  );
  const picks = new Set();
  for (const track of ["cellular", "home"]) {
    for (let lines = 1; lines <= 10; lines++) {
      for (const spend of [50, 100, 200, 500, 1200, 2000]) {
        const s = sv.computeSaving(PKGS, track, lines, spend);
        picks.add(`${track}:${s.pick.id}`);
        assert.equal(s.yearly, s.monthly * 12);
      }
    }
  }
  assert.deepEqual([...picks].sort(), ["cellular:117", "cellular:121", "home:157"]);
});
