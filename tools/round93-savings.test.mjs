import assert from "node:assert/strict";
import { test } from "node:test";

import { basePackages, listable } from "../src/app/lp/catalog/catalog.ts";
import { computeSaving, isComparable, routerPricedSeparately } from "../src/app/lp/catalog/savings.ts";

/*
 * ⚠️ סבב 93 — הנקודה העשרונית שכיבתה את שער הנתב.
 *
 * שתי החלופות היחידות ב-`routerPricedSeparately` שבהן הפער חייב
 * לחצות את **הסכום עצמו** (`ב?תוספת … נתב` ו-`ROUTER_SURCHARGE_REVERSED`)
 * כתבו את הפער כ-`[^.•()\n]`. הנקודה יושבת שם כגבול משפט — אבל
 * בקטלוג הזה היא כמעט תמיד מפריד עשרוני: כל מחיר נתב ומגדיל טווח
 * שהקטלוג כותב הוא עשרוני (4.9, 29.9, 34.9, 14.90, 24.90, 11.90,
 * 19.90). כלומר דווקא הצורה שהחלופה נוספה בשבילה — "לאחר מכן תוספת
 * של 15 ₪ לחודש עבור הראוטר" — נתפסה רק בסכום עגול.
 *
 * ⚠️ אפס תזוזה במספרים: ארבע הרשומות החיות שכותבות את הנוסח העשרוני
 * (ids 102, 107, 108, 109) נפסלות ממילא דרך משפט שכן באותה רשומה.
 * זה שער לרענון הבא — ברגע שהמחלץ יכתוב את שורת הנתב כשורה יחידה,
 * כפי שהוא עושה לרשומות אחרות, השער לא היה נפתח בכלל.
 */

const P = basePackages();
const live = listable(P);
/*
 * ⚠️ רשומה מסונתזת ולא שיבוט של חבילה חיה: `gateText` אוסף גם את
 * `typeText`/`logicName`, ולכן שיבוט של id 157 מדליק את השער מטקסט
 * שאינו בשדה הנבדק — כלומר כל תשובה שלילית הייתה בלתי ניתנת למדידה.
 */
const clone = (text) => ({
  name: "אינטרנט 1000/100",
  description: text,
  benefits: null,
  priceAfterPromoNote: null,
  priceModel: "monthly",
  price: 99,
  priceAfterPromo: null,
});

test("סבב 93: הסכום העשרוני אינו מכבה את שער הנתב", () => {
  const pairs = [
    ["בתוספת 25 ₪ לחודש עבור הנתב", "בתוספת 24.90 ₪ לחודש עבור הנתב"],
    ["לאחר מכן תוספת של 15 ₪ לחודש עבור הראוטר", "לאחר מכן תוספת של 14.90 ₪ לחודש עבור הראוטר"],
    ['בעלות של 139 ש"ח + 30 ש"ח נתב', 'בעלות של 139 ש"ח + 29.9 ש"ח נתב'],
  ];
  for (const [round, decimal] of pairs) {
    assert.equal(routerPricedSeparately(clone(round)), true, `הצורה העגולה נשברה: ${round}`);
    assert.equal(
      routerPricedSeparately(clone(decimal)),
      true,
      `הנקודה העשרונית מכבה את השער: ${decimal}`,
    );
  }
});

test("סבב 93: הנקודה כגבול משפט נשמרה — נקודה שאחריה רווח עדיין עוצרת", () => {
  assert.equal(
    routerPricedSeparately(clone("בתוספת 24.90 ₪ לחודש. החבילה כוללת נתב")),
    false,
    "החלון חצה סוף משפט אמיתי",
  );
  assert.equal(
    routerPricedSeparately(clone("בתוספת 24.90 ₪ לחודש\nהחבילה כוללת נתב")),
    false,
    "החלון חצה שבירת שורה",
  );
});

test("סבב 93: הקבוצה, הבריכה והבחירות לא זזו", () => {
  assert.deepEqual(
    P.filter((p) => routerPricedSeparately(p))
      .map((p) => String(p.id))
      .sort(),
    ["158", "104", "92", "109", "114", "124", "102", "108", "107", "85"].sort(),
    "קבוצת routerPricedSeparately זזה",
  );

  const pools = {
    cellular: live.filter((p) => isComparable(p, "cellular")).map((p) => String(p.id)),
    home: live.filter((p) => isComparable(p, "home")).map((p) => String(p.id)),
  };
  assert.deepEqual(pools.cellular, ["91", "65", "66", "90", "93", "116", "117", "121", "25", "30", "35"]);
  assert.deepEqual(pools.home, ["157", "3"]);

  // הנבחרת בכל מסלול וכמות — המספרים שעל המסך.
  for (const [track, lines, id] of [
    ["cellular", 1, "121"],
    ["cellular", 2, "117"],
    ["cellular", 5, "117"],
    ["cellular", 10, "117"],
    ["home", 1, "157"],
  ]) {
    const s = computeSaving(P, track, lines, 400);
    assert.equal(String(s.pick?.id), id, `${track} ב-${lines} קווים: הבחירה זזה`);
  }
});
