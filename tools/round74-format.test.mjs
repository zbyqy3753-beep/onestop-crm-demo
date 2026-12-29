/**
 * סבב 74 — `lineTiers` היה השדה האחרון בקובץ שקרא את ה-`spec` לבדו.
 *
 * שלוש רשומות חיות (ids 2, 11, 1) מוסרות מחירון לפי כמות **במילים**,
 * נושאות `spec.lineTiers: null`, וקיבלו שורה ריקה — ובטבלת ההשוואה
 * `—`, ליד id 37 שבה המדרגות כן מודפסות. אחרי התיקון שלושתן מדפיסות
 * את מה שהרשומה אומרת, עם התקופה שהרשומה הגבילה בה.
 *
 * ⚠️ בריכת ההשוואה והמנוע **אינם זזים**: `savings.ts` קורא
 * `spec.lineTiers` ישירות (שורות 1430 ו-1639) ואינו עובר דרך
 * `usableLineTiers`. נמדד לפני ואחרי — הבריכה נשארה 11 סלולר / 2 בית
 * וכל 180 הבחירות (שני מסלולים × 1..10 קווים × 9 גבהי חשבון) זהות.
 * מה שזז על המסך הוא בדיוק שלוש שורות חדשות ואפס שורות אחרות.
 */
import assert from "node:assert/strict";
import { test } from "node:test";

const { basePackages } = await import("../src/app/lp/catalog/catalog.ts");
const { usableLineTiers, detailRows, priceNote } = await import("../src/app/lp/catalog/format.ts");

const PKGS = basePackages();
const byId = (id) => PKGS.find((p) => String(p.id) === String(id));
const tierRow = (p) => detailRows(p).find((r) => r.label === "מחיר לפי מספר קווים")?.value ?? null;

test("מדרגות כמות שהרשומה מסרה במילים נקראות כשה-`spec` שותק", () => {
  const kasher = byId("2");
  assert.equal(kasher.spec.lineTiers, null, "id 2 נושאת spec.lineTiers ריק");
  assert.deepEqual(usableLineTiers(kasher), [{ lines: 2, price: 30 }]);

  // ⚠️ "ומעלה" ולא שוויון: הרשומה כותבת "שני מנויים ומעלה" בלי שום
  // ספרה, ולכן המגדיל לא נדלק והשורה הכריזה "2 קווים ₪30" — לקוח עם
  // שלושה קווים לא ידע ש-₪30 חל גם עליו.
  assert.equal(tierRow(kasher), "2 קווים ומעלה ₪30 (למשך 24 מחזורי חיוב)");

  const prince = byId("11");
  assert.equal(prince.spec.lineTiers, null);
  assert.deepEqual(usableLineTiers(prince), [{ lines: 2, price: 34.9 }]);
  assert.equal(tierRow(prince), "2 קווים ₪34.9 (למשך שנה)");

  const kasherCellcom = byId("1");
  assert.deepEqual(usableLineTiers(kasherCellcom), [{ lines: 2, price: 25 }]);
  assert.equal(tierRow(kasherCellcom), "2 קווים ומעלה ₪25 (למשך 24 מחזורי חיוב)");
});

test("מחיר שאחרי ההטבה אינו נקרא כמדרגת כמות, גם באותו ניסוח", () => {
  // id 2 ממשיכה ב-"בתום התקופה: 55 ₪ למנוי אחד, לשני מנויים ומעלה- 50 ₪
  // לכל מנוי" — אותה צורה בדיוק, מספר שאינו מדרגה. בלי השער
  // האריתמטי השורה הייתה מדפיסה "2 קווים ומעלה ₪30 · 2 קווים ומעלה ₪50".
  const row = tierRow(byId("2"));
  assert.ok(!row.includes("50"), `השורה לא מצטטת את מחיר הקבע: ${row}`);
  assert.ok(!tierRow(byId("1")).includes("45"));

  // והצורה עצמה, מנותקת מהרשומה: מדרגה ביוקר מהכותרת אינה מדרגה.
  const clone = {
    ...byId("2"),
    price: 35,
    description: "שני מנויים ומעלה תשלום חודשי בסך50 ₪ למשך 24 מחזורי חיוב",
    benefits: null,
  };
  assert.deepEqual(usableLineTiers(clone), []);
});

test("מדרגה שתקופתה מוצהרת על הבלוק ולא ליד הסכום אינה מודפסת", () => {
  /*
   * id 59 (`400GB plus`) מוסרת חמש מדרגות אמיתיות (₪35/33/30/28 לפי
   * 2/3/4/5 מנויים) תחת כותרת-בלוק "תעריפים ב 12 החודשים הראשנים",
   * ומוסיפה "מהחודש ה 13 69.90 שח למנוי". `tierPricePeriod` קורא את
   * התקופה **צמוד לסכום** בהכרעה מתועדת (id 57 תלויה בה: המדרגה
   * שלה שאינה מוגבלת בזמן לא מקבלת סיומת), ולכן התקופה כאן אינה
   * ניתנת לקריאה — והשורה נראית כמחירון קבע.
   *
   * חמש מדרגות שאינן מודפסות הן המחיר הנכון מול הדפסת מחירי מבצע
   * כמחירון קבע. ההכרעה הפתוחה: קורא תקופה בהיקף בלוק.
   */
  const plus = byId("59");
  assert.ok(/תעריפים ב 12 החודשים הראשנים/.test(plus.description));
  assert.ok(/35 לחודש בהצטרפות 2 מנויים/.test(plus.description));
  assert.deepEqual(usableLineTiers(plus), []);
  assert.equal(tierRow(plus), null);

  // ואותה רשומה בלי הצהרת הזמן כן נקראת — כלומר הקורא עצמו עובד,
  // והשער הוא הזמן ולא הצורה.
  const timeless = {
    ...plus,
    description: "35 לחודש בהצטרפות 2 מנויים. 30 לחודש בהצטרפות 4 מנויים",
    benefits: null,
    priceAfterPromoNote: null,
  };
  assert.deepEqual(usableLineTiers(timeless), [
    { lines: 2, price: 35 },
    { lines: 4, price: 30 },
  ]);
});

test("`spec` פגום נשאר פגום ואינו נופל לפרוזה מהדלת האחורית", () => {
  // ההבדל בין "ה-`spec` שותק" (`null`) ל"רשומה פגומה" (שדה שאינו
  // מערך) מתועד ב-`savings.ts:1636` ומקובע ב-`round40-browse`.
  // הקורא החדש אינו מבטל אותו.
  const kasher = byId("2");
  assert.deepEqual(usableLineTiers({ ...kasher, spec: { ...kasher.spec, lineTiers: "2 קווים ב30" } }), []);
  assert.deepEqual(usableLineTiers({ ...kasher, spec: { ...kasher.spec, lineTiers: [] } }), []);
});

test("ארבע הרשומות שה-`spec` שלהן מוסר מדרגות אינן זזות", () => {
  // הפרוזה אינה גוברת על שדה מוצהר — אותה הכרעה שהקובץ אוסר בשלוש
  // הערות נפרדות.
  assert.deepEqual(usableLineTiers(byId("57")), [
    { lines: 3, price: 33 },
    { lines: 4, price: 30 },
  ]);
  assert.equal(tierRow(byId("57")), "2–3 קווים ₪33 (למשך שנה) · 4 קווים ומעלה ₪30");
  assert.equal(
    tierRow(byId("36")),
    "עד 2 קווים ₪39.9 · 3 קווים ומעלה ₪34.9 (למשך 13 מחזורי החיוב הראשונים)",
  );
  assert.equal(tierRow(byId("37")), "עד 2 קווים ₪59.9 · 3 קווים ומעלה ₪54.9");
  assert.ok(usableLineTiers(byId("68")).length > 0);
});

test("אף הסתייגות מחיר אחרת לא זזה משלוש השורות החדשות", () => {
  // ⚠️ `usableLineTiers` הוא שער גם ב-`priceNote` (ענף `familyPriceOnly`
  // וענף `tiersAreAllCheaperThanHeadline`), ולכן קורא חדש יכול היה
  // להשתיק הסתייגות נכונה. שלוש הרשומות נמדדו: `priceNote` שלהן היה
  // `null` לפני ונשאר `null`.
  for (const id of ["2", "11", "1"]) {
    assert.equal(priceNote(byId(id)), null, `priceNote של id ${id}`);
  }
  // id 117, שבשבילה ענף `familyPriceOnly` נכתב, נשארת מסויגת.
  assert.deepEqual(priceNote(byId("117")), {
    label: "תנאי המחיר",
    value: "מחיר למנוי במסלול משפחתי — משני מנויים ומעלה",
  });
});

test("בדיוק שלוש שורות מדרגות נוספו לקטלוג כולו", () => {
  // ⚠️ המדידה שמחליפה "נראה בסדר": קורא פרוזה חדש על 109 רשומות
  // יכול להדליק שורה ברשומה שלא נבדקה. היו 4, יש 7 — ומסבב 75
  // שמונה: id 129 ("בצירוף 2 קווים ומעלה 35 לקו") נוספה כשמגדיר
  // ה"לקו" התקבל כחלופה לסימן המטבע ב-`PROSE_TIER[0]`.
  //
  // ⚠️ ומסבב 78 **תשע**: id 48 (`Partner Kosher`) נוספה. היא כותבת
  // `2קווים ומעלה 25.9של לקו`, ו-`של` שם היא השיבוש של `ש״ח` (ל' ו-ח'
  // שכנות במקלדת העברית) — אותה סובלנות לשיבושי הקטלוג שהקובץ מפעיל
  // בשם `מנווים`. היא הייתה הרשומה היחידה בקטלוג שנוקבת בהנחת כמות
  // (₪4 לקו, 13% מהמחיר) והדף הדפיס עליה `—` מול id 129 ו-id 11.
  // התזוזה מכוונת ונמדדה: זו הרשומה היחידה בקטלוג שזזה, והבריכה
  // ו-180 הבחירות במנוע לא זזו. ראה `round78-format.test.mjs`.
  //
  // ⚠️ ומסבב 92 **עשר**: id 42 (`TOP 400 GB 2025`, HOT) נוספה.
  // הסכום והכמות שלה יושבים בשתי פסקאות (`₪30 לחודש למנוי,
  // למשך שנתיים` ואז `לרוכשים 3 מנויים ואילך`), ולכן נדרשה
  // חלופה שחוצה את מפריד הבלוקים (`PROSE_TIER[4]`).
  //
  // ⚠️ זו **הכרעה מפורשת של בעל המערכת** (29.12.2026) ולא
  // סגירת נוסח: סבב 90 השאיר את הרשומה פתוחה במכוון, כי שני
  // המספרים (₪30 ו-₪39.90) צמודים לאותה פסוקית של שלושה
  // מנויים. ההכרעה: מחיר "דמי השימוש" הוא מחיר המדרגה.
  // היפוך דורש הכרעה חדשה. ראה `round92-format.test.mjs`.
  const withRow = PKGS.filter((p) => tierRow(p) != null).map((p) => String(p.id));
  assert.deepEqual(withRow.sort(), ["1", "11", "129", "2", "36", "37", "42", "48", "57", "68"].sort());
});
