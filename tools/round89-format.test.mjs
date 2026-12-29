/**
 * סבב 89 — `tierPricePeriod` קוראת את סכום המדרגה בשני סדרי היחידה.
 *
 * הקובץ מצהיר פעמיים שזו נעילה אסורה: `oneTimeFeeInProse` קורא את
 * הסכום גם כ-`₪30` וגם כ-`30 ₪` ומנמק זאת במפורש ("ושני סדרי היחידה
 * נקראים, ולא זה שנמדד עכשיו"), ו-`PROSE_TIER[3]` נוסף במיוחד בשביל
 * הסדר `₪N`. `tierPricePeriod` — הקורא שמחזיר את סיפת התקופה שבלעדיה
 * `TIER_TIME_CLAIM` מוחק את שורת המדרגות **כולה** מהמסך — נשארה על
 * מספר-ואז-מטבע לבדו. הקטלוג כותב את הסדר ההפוך בשש רשומות סלולר
 * (ids 42, 24, 25, 28, 30, 35), ובהן id 42 מילה במילה:
 * `דמי שימוש בסך של ₪30 לחודש למנוי, למשך שנתיים`.
 *
 * **אפס תזוזה במספרים:** בארבע הרשומות שמדפיסות היום שורת מדרגות עם
 * סיפת תקופה (36, 37, 11, 68) הסכום נכתב מספר-ואז-מטבע, ו-id 42
 * נחסמת ממילא מוקדם יותר — מחיר המדרגה שלה שווה למחיר הכותרת
 * (39.90 = 39.9), ו-`lineTiersInProse` פוסלת `price >= headline`.
 * תשע שורות המדרגות על המסך זהות, נמדד לפני ואחרי.
 */
import assert from "node:assert/strict";
import { test } from "node:test";

const { basePackages } = await import("../src/app/lp/catalog/catalog.ts");
const fmt = await import("../src/app/lp/catalog/format.ts");

const PKGS = basePackages();
const byId = (id) => PKGS.find((p) => String(p.id) === String(id));
const tierRow = (pkg) =>
  fmt.detailRows(pkg).find((r) => r.label === "מחיר לפי מספר קווים")?.value ?? null;

test("`tierPricePeriod` קוראת את סכום המדרגה בשני סדרי היחידה", () => {
  /*
   * הסדר שתמיד נקרא מול הסדר ההפוך, על אותה רשומה ובאותן מילים.
   * לפני התיקון הסדר ההפוך לא החזיר תקופה, `TIER_TIME_CLAIM` נדלק על
   * `למשך`, והשורה כולה נעלמה מהמסך במקום להידפס עם הסיפא.
   */
  const base = byId(11);
  const tiered = (prose) => ({
    ...structuredClone(base),
    id: "t",
    benefits: null,
    description: prose,
    spec: { ...structuredClone(base).spec, lineTiers: null },
  });

  for (const [tag, prose] of [
    ["מספר-ואז-מטבע", '2 קווים 34.9 ש"ח כל קו למשך שנתיים'],
    ["מטבע-ואז-מספר", "2 קווים ₪34.9 כל קו למשך שנתיים"],
  ]) {
    const pkg = tiered(prose);
    assert.deepEqual(fmt.usableLineTiers(pkg), [{ lines: 2, price: 34.9 }], tag);
    assert.equal(tierRow(pkg), "2 קווים ₪34.9 (למשך שנתיים)", tag);
  }

  // הצורה חיה בקטלוג: id 42 כותבת את סכום דמי השימוש כ-`₪30`.
  assert.match(byId(42).description ?? "", /₪30 לחודש למנוי, למשך שנתיים/);
});

/*
 * ⚠️ סבב 92: הרשימה גדלה לעשר, ו-id 42 היא השורה החדשה. הסיפא
 * של הבדיקה הזו קיבעה את השתיקה של id 42 עם הנימוק "מחיר
 * המדרגה הוא מחיר הכותרת" — זו הייתה אחת משתי הקריאות
 * האפשריות של רשומה סותרת, וסבב 90 השאיר את הבחירה פתוחה
 * במכוון. בעל המערכת הכריע (29.12.2026) ש**מחיר דמי השימוש הוא
 * מחיר המדרגה**, ולכן ₪30 מודפס והכותרת ₪39.9 היא מחיר הקו
 * הבודד. ראה `round92-format.test.mjs`.
 */
test("אפס תזוזה: עשר שורות המדרגות שעל המסך", () => {
  const rows = {};
  for (const p of PKGS) {
    const t = fmt.usableLineTiers(p);
    if (t.length) rows[String(p.id)] = t;
  }
  assert.deepEqual(rows, {
    1: [{ lines: 2, price: 25 }],
    2: [{ lines: 2, price: 30 }],
    11: [{ lines: 2, price: 34.9 }],
    36: [
      { lines: 2, price: 39.9 },
      { lines: 3, price: 34.9 },
    ],
    37: [
      { lines: 2, price: 59.9 },
      { lines: 3, price: 54.9 },
    ],
    48: [{ lines: 2, price: 25.9 }],
    57: [
      { lines: 3, price: 33 },
      { lines: 4, price: 30 },
    ],
    68: [
      { lines: 2, price: 44.9 },
      { lines: 3, price: 39.9 },
    ],
    42: [{ lines: 3, price: 30 }],
    129: [{ lines: 2, price: 35 }],
  });
  // ו-id 42 מדפיסה את מדרגת דמי השימוש שלה, והכותרת היא מחיר הבודד.
  assert.deepEqual(fmt.usableLineTiers(byId(42)), [{ lines: 3, price: 30 }]);
  assert.equal(byId(42).price, 39.9);
  assert.match(byId(42).description ?? "", /3 מנויים ואילך, עבור מנוי בודד 39\.90 ₪/);
});
