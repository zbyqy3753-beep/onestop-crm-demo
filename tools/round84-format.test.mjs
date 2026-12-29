/**
 * סבב 84 — שתי הצהרות שהקטלוג כותב **במילה**, ו-`format.ts` דרש ספרה.
 *
 * 1. `oneTimeFeeInProse` דרש ספרה אחרי התווית, ושמונה רשומות סלולר
 *    כותבות את אותה עובדה במילה: `סים חינם` (id 42), `סים ללא עלות`
 *    (ids 45, 46, 110), `ללא עלות סים` (ids 90, 116, 117, 121) — ו-id
 *    110 גם `דמי חיבור ללא עלות`, כלומר הפער חל גם על התווית המלאה.
 *    זה בדיוק מה ש-`buildingInstallation` נבנה בשבילו ("id 82 כותבת
 *    `בבנין **חינם** שח` ושתי אחיותיה כותבות `בבנין 0שח`"), ואותו
 *    תיקון לא הוחל על העותק הזה. סימן החינם הוצא לקבוע אחד
 *    (`FREE_MARK`), כמו `SHEKEL_UNIT`.
 *
 * 2. `TIER_UNIT` מנה ארבע צורות בלי `מנווים`, בזמן שההנמקה של `של`
 *    כשיבוש של `ש״ח` נשענת במפורש על "אותה סובלנות לשיבושי הקטלוג
 *    שהקובץ כבר מפעיל בשמה (`מנווים` לצד `מנויים`)" — ההנמקה תיארה את
 *    `savings.ts`, שאכן נושא אותה בשלושת קוראי כמות-הקווים שלו.
 *
 * **אפס תזוזה**, נמדד על כל 109 הרשומות: תשע שורות המדרגות זהות
 * (129, 48, 57×2, 68×2, 2, 11, 36×2, 37×2, 1), ושלוש שורות החיוב
 * החד-פעמי זהות בכל טבלת השוואה אפשרית. בכל שמונה רשומות ה-SIM
 * `spec.simCost` הוא `0` ולכן ה-`??` אינו מגיע לפרוזה בכלל, והמופע החי
 * היחיד של `מנווים` (id 53) נשאר חסום ב-`TIER_TIME_CLAIM` — ההכרעה
 * המתועדת של סבב 81. שני השערים הם לרענון שישמיט את השדה.
 */
import assert from "node:assert/strict";
import { test } from "node:test";

const { basePackages } = await import("../src/app/lp/catalog/catalog.ts");
const fmt = await import("../src/app/lp/catalog/format.ts");

const PKGS = basePackages();
const byId = (id) => PKGS.find((p) => String(p.id) === String(id));

/** כל שורות העלות החד-פעמית של רשומה, מול שותפת השוואה קבועה. */
const feeRows = (id) => {
  const rows = fmt.compareRows([byId(id), byId("23")]);
  return Object.fromEntries(
    rows
      .filter((r) => ["עלות SIM", "דמי חיבור", "דמי מעבר"].includes(r.label))
      .map((r) => [r.label, (r.values ?? r.cells)[0]]),
  );
};

test("שמונה הרשומות שכותבות את ה-SIM במילה מדפיסות `ללא עלות`", () => {
  for (const id of ["42", "45", "46", "90", "110", "116", "117", "121"]) {
    assert.equal(feeRows(id)["עלות SIM"], "ללא עלות", `id ${id}`);
  }
  // id 110 כותבת גם את דמי החיבור במילה.
  assert.equal(feeRows("110")["דמי חיבור"], "ללא עלות");
});

test("אפס תזוזה: שורות העלות החד-פעמית של ארבע רשומות גולן", () => {
  // ids 24 ו-35 נושאות ₪1 ב-SIM, ids 25 ו-30 אפס — כפי שסבב קודם מדד.
  assert.equal(feeRows("24")["עלות SIM"], "₪1");
  assert.equal(feeRows("35")["עלות SIM"], "₪1");
  assert.equal(feeRows("25")["עלות SIM"], "ללא עלות");
  assert.equal(feeRows("30")["עלות SIM"], "ללא עלות");
  for (const id of ["24", "25", "30", "35"]) {
    assert.equal(feeRows(id)["דמי חיבור"], "ללא עלות", `id ${id}`);
  }
});

test("`מנווים` נקרא כיחידת מדרגה, ובאפס תזוזה", () => {
  const tiers = Object.fromEntries(
    PKGS.map((p) => [String(p.id), fmt.usableLineTiers(p)]).filter(([, t]) => t && t.length),
  );
  // ⚠️ id 42 נוספה בסבב 92 (`PROSE_TIER[4]`, ה-boilerplate של HOT שהסכום
  // והכמות שלו בשתי פסקאות), בעקבות הכרעה מפורשת של בעל
  // המערכת (29.12.2026). הלקסיקון של הבדיקה הזו (`מנווים`) לא
  // נגע — החלופה החדשה משתמשת באותו `TIER_UNIT` בלי להרחיבו.
  assert.deepEqual(Object.keys(tiers).sort((a, b) => Number(a) - Number(b)), [
    "1", "2", "11", "36", "37", "42", "48", "57", "68", "129",
  ]);
  assert.deepEqual(tiers["57"], [
    { lines: 3, price: 33 },
    { lines: 4, price: 30 },
  ]);
  // המופע החי של `מנווים` נשאר חסום בשער התקופה — הכרעת סבב 81.
  assert.equal(fmt.usableLineTiers(byId("53")).length, 0);
});
