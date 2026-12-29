/**
 * סבב 91 — שני לקסיקונים שהכירו הצהרה בצורה אחת ופספסו את השכנה.
 *
 * **1. `LATER_ANCHOR` מול `RISE_IN_TEXT`: שלושת העוגנים האחרונים.**
 * ההערה שמעל `LATER_ANCHOR` קובעת "אותו לקסיקון, ולא רשימה מקוצרת
 * שתתיישן בעותק הזה בלבד", וסבבים 85/87/88/89 כבר השלימו אליו עוגנים
 * אחרים. שלושה נשארו בחוץ, וכולם קיימים ב-`RISE_IN_TEXT`:
 * `לאחר תום`, `(?:בתום|בסיום|לאחר|אחרי)\s+תקופת` ו-`מחיר רגיל`. הצורה
 * ב-ב' לבדה הייתה מכוסה (`ב(?:תום|סיום)\s*ה?תקופ[הת]`), כלומר
 * `לאחר תקופת ההטבה` — הניסוח השכן והחוקי לגמרי — השתיק את השער.
 * הכיוון הוא **ניפוח**: העוגן החסר משתיק את `addonFreeThenPaid`
 * ומכניס רשומה לבריכה.
 *
 * **2. `ROUTER_PRICED_SEPARATELY`: סדר המילים ההפוך עם שתי מילות
 * החיוב האחרות.** שלוש החלופות בסדר "ציוד → מילת חיוב" נושאות את
 * שלושתן (`ב?עלות`, `ב?תשלום`, `ב?תוספת`), והחלופה בסדר ההפוך נשארה
 * על `ב?תוספת` לבדה — בזמן שהשער התאום `PHONE_LINE_SURCHARGE` מחזיק
 * את שני הסדרים עם כל ארבעת הטריגרים. שני הסדרים חיים בקטלוג:
 * id 124 (`ראווטר בעלות 20 שח לחודש`), id 85
 * (`נתב פייבר בהשכרה בתוספת 25 ₪ לחודש`) ו-id 123
 * (`לאחר מכן תוספת של 15 ₪ (למי שלא לקח ראוטר)` — הסדר ההפוך עצמו).
 * ההרחבה הנאיבית היא באג גרוע יותר, ולכן הסכום **נלכד ומושווה**
 * ל-`price`/`priceAfterPromo`, כמו ב-`monthlySurchargePerLine`:
 * `בעלות` הוא גם הנוסח שבו הקטלוג מציג את מחיר החבילה עצמו
 * (id 157 — `סלקום TV בעלות של 149 ש"ח`).
 *
 * **אפס תזוזה במספרים**, נמדד לפני ואחרי על 120 צירופי מסלול × 1..10
 * קווים × שישה סכומים: הבריכה נשארת 11 סלולר
 * (25,30,35,65,66,90,91,93,116,117,121) / 2 בית (3,157), הבחירה בכל
 * מסלול וכמות זהה (121 בקו בודד, 117 מ-2 קווים, 157 בבית), וגם שתי
 * הקבוצות שהשערים תופסים אינן זזות: `routerPricedSeparately` נשארת
 * {85,92,102,104,107,108,109,114,124,158} ו-`addonFreeThenPaid` נשארת
 * {53,54,70,83,104,123,158}. שלוש צורות העוגן ושלוש מילות החיוב
 * בסדר ההפוך אינן חיות בקטלוג היום — שער לרענון הבא, בכיוון הפסילה.
 */
import assert from "node:assert/strict";
import { test } from "node:test";

const { basePackages } = await import("../src/app/lp/catalog/catalog.ts");
const sv = await import("../src/app/lp/catalog/savings.ts");

const PKGS = basePackages();
const byId = (id) => PKGS.find((p) => String(p.id) === String(id));
const ids = (f) =>
  PKGS.filter(f)
    .map((p) => String(p.id))
    .sort((a, b) => Number(a) - Number(b));

/** id 70 עם המשפט החי שלה, כשרק מילת העוגן מוחלפת. */
const anchored = (anchor) => ({
  ...structuredClone(byId(70)),
  id: "t",
  name: "סיב 1000/100 כולל NEXT TV",
  benefits: null,
  priceAfterPromoNote: null,
  description: `2 חודשים 12 ערוצי דרמות חינם ${anchor} 49.9`,
});

/** id 157 — הנבחרת בבית — עם משפט ציוד שמוצמד לה. */
const withSentence = (sentence) => ({
  ...structuredClone(byId(157)),
  id: "t",
  benefits: null,
  priceAfterPromoNote: null,
  description: `סלקום TV ${sentence}`,
});

test("`LATER_ANCHOR` מכיר את שלוש צורות הזמן ש-`RISE_IN_TEXT` כבר מכיר", () => {
  /*
   * לפני התיקון שלושתן החזירו `false`, id 70 נכנסה לבריכת הבית
   * ונעשתה הנבחרת (135 מול 149 של id 157), והכותרת על חשבון של ₪350
   * עלתה מ-₪2,412 בשנה ל-₪2,580 — ₪168 שנבנים על מחיר שהרשומה מגבילה
   * לחודשיים. `declaresRiseInText` אינה גיבוי: `isComparable` קוראת
   * אותה רק כש-`priceAfterPromo === null`, ול-id 70 יש 135.
   */
  for (const anchor of ["לאחר תום ההטבה", "לאחר תקופת ההטבה", "אחרי תקופת ההטבה", "מחיר רגיל"]) {
    const pkg = anchored(anchor);
    assert.equal(sv.addonFreeThenPaid(pkg), true, anchor);
    assert.equal(sv.isComparable(pkg, "home"), false, anchor);
  }
  // והעוגנים שהשער הכיר מאז ומתמיד — אותה תוצאה.
  assert.equal(sv.addonFreeThenPaid(anchored("לאחר מכן")), true);
  assert.equal(sv.addonFreeThenPaid(anchored("בתום ההטבה")), true);
});

test("שלוש הצורות קיימות ב-`RISE_IN_TEXT`, כלומר זה היה פער בעותק ולא הכרעה", () => {
  // `declaresRiseInText` הוא הקורא של הלקסיקון התאום; שלושתן מצהירות שם.
  for (const anchor of ["לאחר תום ההטבה 49.9", "לאחר תקופת ההטבה 49.9", "מחיר רגיל 49.9"]) {
    const pkg = { ...anchored("אח״כ"), description: `החבילה ב-39.9 ${anchor}` };
    assert.equal(sv.declaresRiseInText(pkg), true, anchor);
  }
});

test("שער הנתב קורא את סדר המילים ההפוך גם ב-`בעלות` וב-`בתשלום`", () => {
  /*
   * לפני התיקון שלושת המשפטים האלה **עברו** את השער: השיבוט נשאר
   * בבריכת הבית, נעשה הנבחרת, והכותרת על חשבון ₪350 יצאה ₪2,412 בשנה
   * על חבילה שהרשומה עצמה מעמידה על ₪169 בחודש (149 + 20). אותם
   * משפטים בסדר הישר נפסלו תמיד — זו הייתה אסימטריה בתוך אותו שער.
   */
  for (const sentence of [
    'בעלות של 20 ש"ח לחודש עבור הנתב',
    'בתשלום של 20 ש"ח לחודש עבור הנתב',
    "בעלות 20 שח לחודש עבור הראווטר",
    'תמורת 20 ש"ח לחודש עבור הנתב',
  ]) {
    const pkg = withSentence(sentence);
    assert.equal(sv.routerPricedSeparately(pkg), true, sentence);
    assert.equal(sv.isComparable(pkg, "home"), false, sentence);
  }
  // הסדר הישר, שנקרא כבר קודם.
  assert.equal(sv.routerPricedSeparately(withSentence('נתב בעלות 20 ש"ח לחודש')), true);
});

test("סכום ששווה למחיר החבילה הוא החשבון ולא תוספת עליו", () => {
  /*
   * ההרחבה הנאיבית — `ב?עלות` בלי השוואת סכום — הייתה מדליקה את השער
   * על id 157 **עצמה**: `סלקום TV בעלות של 149 ש"ח ש"ח נתב כלול
   * במחיר`. הטריפל האמיתי היה יוצא מהבריכה והכותרת הייתה יורדת
   * מ-₪2,412 ל-₪1,452.
   */
  assert.equal(sv.routerPricedSeparately(withSentence('בעלות של 149 ש"ח לחודש עבור הנתב')), false);
  assert.equal(sv.routerPricedSeparately(byId(157)), false, "id 157 החיה אינה נפסלת");
  assert.equal(sv.isComparable(byId(157), "home"), true);
  assert.match(byId(157).benefits ?? "", /בעלות של 149/);
});

test("החלון אינו חוצה סוגריים: הנתב כתנאי זכאות אינו הצהרת חיוב", () => {
  /*
   * אותו נימוק מילה במילה שההערה על החלופה עם `ב?תוספת` מנמקת בו את
   * ההחרגה — id 123: `מגדיל טווח לנחושת – 4 חודשים חינם, לאחר מכן
   * תוספת של 15 ₪ (למי שלא לקח ראוטר)`. שם ₪15 הם של מגדיל הטווח,
   * והנתב הוא תנאי זכאות בתוך סוגר.
   */
  assert.equal(
    sv.routerPricedSeparately(withSentence('לאחר מכן בעלות של 15 ש"ח (למי שלא לקח ראוטר)')),
    false,
  );
});

test("שתי מילות החיוב ושני הסדרים חיים בקטלוג", () => {
  assert.match(byId(124).description ?? "", /ראווטר בעלות 20/);
  assert.match(byId(85).description ?? "", /בתוספת 25/);
  assert.match(byId(123).description ?? "", /תוספת של 15/);
});

test("אפס תזוזה: שתי הקבוצות, הבריכה והבחירה", () => {
  assert.deepEqual(ids((p) => sv.routerPricedSeparately(p)), [
    "85",
    "92",
    "102",
    "104",
    "107",
    "108",
    "109",
    "114",
    "124",
    "158",
  ]);
  assert.deepEqual(ids((p) => sv.addonFreeThenPaid(p)), ["53", "54", "70", "83", "104", "123", "158"]);
  assert.deepEqual(ids((p) => sv.isComparable(p, "cellular")), [
    "25",
    "30",
    "35",
    "65",
    "66",
    "90",
    "91",
    "93",
    "116",
    "117",
    "121",
  ]);
  assert.deepEqual(ids((p) => sv.isComparable(p, "home")), ["3", "157"]);

  for (let lines = 1; lines <= sv.MAX_LINES; lines++) {
    assert.equal(String(sv.computeSaving(PKGS, "cellular", lines, 400).pick?.id), lines === 1 ? "121" : "117");
    assert.equal(String(sv.computeSaving(PKGS, "home", lines, 400).pick?.id), "157");
  }
});
