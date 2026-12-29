/**
 * סבב 80 — `PROSE_TIER` וסדר היחידה שהאח כבר קורא.
 *
 * `oneTimeFeeInProse` קורא סכום בשני סדרי היחידה — `₪30` וגם `30 ₪` —
 * ומנמק זאת בהערה שלו. `PROSE_TIER[0]`, שקורא את אותה משפחת סכומים,
 * נכתב סביב הסדר האחד: יחידה אחרי המספר. זה הדפוס החוזר של הקובץ —
 * אותה הצהרה, נוסח שכן, תיקון שהוחל על עותק אחד ולא על אחיו.
 *
 * כיוון הכשל הוא **הכחשה**: הרשומה נוקבת בהנחת כמות והטבלה מדפיסה
 * `—` לידה. על שיבוט של id 11 שבו רק סדר היחידה הוחלף
 * (`2 קווים ומעלה ₪28`), `usableLineTiers` החזירה `[]` לפני התיקון.
 *
 * ⚠️ **אפס תזוזה נמדדה, וגם id 28 נשארת שותקת.** אין בקטלוג של היום
 * אף התאמה חדשה: הרשומה היחידה שנושאת סימן מטבע לפני סכום *וגם*
 * הצהרת מדרגה היא id 28, ושני חסמים נוספים עומדים בדרכה — הכמות היא
 * סודר אחרי היחידה (`לכל קו שני`) והסכום יושב מעבר ל-`\n\n` שהמחלץ
 * שותל. הבדיקה מקבעת את שתי העובדות: שהשער החדש קורא את הצורה, ושהוא
 * אינו מזיז אף מספר בקטלוג.
 */
import assert from "node:assert/strict";
import { test } from "node:test";

const { basePackages } = await import("../src/app/lp/catalog/catalog.ts");
const { usableLineTiers } = await import("../src/app/lp/catalog/format.ts");

const PKGS = basePackages();
const byId = (id) => PKGS.find((p) => String(p.id) === String(id));
/** שיבוט נקי — רק הטקסט שנבדק, בלי שאר הפרוזה של הרשומה. */
const say = (base, text) => ({
  ...base,
  name: "x",
  description: text,
  benefits: "",
  spec: { ...base.spec, lineTiers: null },
});

test("סימן המטבע לפני הסכום נקרא כמדרגת כמות, כמו אחרי", () => {
  const base = byId("11");
  assert.ok(base, "id 11 קיימת בקטלוג");
  assert.equal(base.price, 39.9);

  // הצורה שהקטלוג כבר נושא — יחידה אחרי המספר.
  assert.deepEqual(usableLineTiers(say(base, "2 קווים ומעלה 28 שח כל קו")), [{ lines: 2, price: 28 }]);

  // אותה הצהרה, סדר היחידה ההפוך. לפני התיקון: [].
  assert.deepEqual(usableLineTiers(say(base, "2 קווים ומעלה ₪28")), [{ lines: 2, price: 28 }]);
  assert.deepEqual(usableLineTiers(say(base, '3 מנויים ויותר ש"ח 30')), [{ lines: 3, price: 30 }]);
});

test("השער אינו מתיר מגדיל-לקו לפני הסכום", () => {
  const base = byId("11");
  // `לקו` לפני מספר הוא יחידת נתון, לא מחיר: אסור שייקרא כמדרגה.
  assert.deepEqual(usableLineTiers(say(base, "2 קווים ומעלה לקו 5000 דקות")), []);
});

test("האריתמטיקה של האח חלה גם על הצורה החדשה", () => {
  const base = byId("11");
  // מדרגה שאינה זולה מהכותרת (39.9) אינה מדרגת כמות.
  assert.deepEqual(usableLineTiers(say(base, "2 קווים ומעלה ₪42")), []);
  // כמות מחוץ ל-2..10 נפסלת.
  assert.deepEqual(usableLineTiers(say(base, "11 קווים ומעלה ₪28")), []);
  assert.deepEqual(usableLineTiers(say(base, "1 קו ומעלה ₪28")), []);
});

test("id 28 נשארת שותקת — החלון אינו חוצה את מפריד הבלוקים", () => {
  const p = byId("28");
  assert.ok(p, "id 28 קיימת בקטלוג");
  assert.match(p.description, /לכל קו שני\n\n₪32\.00/);
  assert.deepEqual(usableLineTiers(p), []);
});

test("אפס תזוזה: אף רשומה בקטלוג לא קיבלה מדרגה חדשה", () => {
  // הצילום נלקח לפני התיקון (על עץ העבודה, לא על HEAD — ראה
  // `worktree-head-not-master`): בדיוק חמש רשומות סלולר מדפיסות
  // מדרגות מהפרוזה, וארבע מוסרות אותן ב-`spec`. אחרי התיקון הרשימות
  // והערכים זהים לחלוטין, כולל id 1 שהשער החדש מתאים עליה **באותו**
  // זוג (2, 25) שהאח כבר קרא — כלומר התאמה כפולה שאינה מוסיפה מדרגה.
  const fromProse = PKGS.filter(
    (p) => p.category === "cellular" && p.spec?.lineTiers == null && usableLineTiers(p).length > 0,
  ).map((p) => String(p.id));
  // ⚠️ ומסבב 92 id 42 ברשימה: הסכום והכמות שלה יושבים בשתי
  // פסקאות, ו-`PROSE_TIER[4]` הוא החלופה היחידה שחוצה במכוון את
  // מפריד הבלוקים. זה **אינו** היפוך של ההכרעה על id 28
  // שנבדקת בבדיקה שמעל: שם האיסור הוא על **הרחבת החלון
  // הקיים** `[^.\n•]{0,30}`, ו-id 28 עדיין שותקת (הכמות שלה היא
  // סודר אחרי היחידה, `לכל קו שני`, ואין לה עוגן כמו
  // `לחודש למנוי`/`לרוכשים`). ראה `round92-format.test.mjs`.
  assert.deepEqual(fromProse.sort(), ["1", "11", "129", "2", "42", "48"].sort());

  const fromSpec = PKGS.filter((p) => Array.isArray(p.spec?.lineTiers)).map((p) => String(p.id));
  assert.deepEqual(fromSpec.sort(), ["36", "37", "57", "68"].sort());
});
