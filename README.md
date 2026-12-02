# Golden Nemo 2026 · הסקר של נמוס

סקר סוף שנה + הצבעת Golden Nemo לקבוצת השחייה Nemos TLV.
עמוד סטטי (GitHub Pages) ששומר ל-Google Sheet דרך Apps Script, עם קריאה חוזרת לאימות לפני האישור.

```
טלפון ──POST──▶ Apps Script (Code.gs) ──▶ "5 · מאגר תשובות" ──▶ טאבי דשבורד 1–4 (נוסחאות)
        ◀─ אישור רק אחרי read-back ─┘          ▲
                                   "רשימת שחיינים" (מסונכרן מ-Arbox, כולל שחייני עבר)
```

## מה בפנים
| קובץ | תפקיד |
|---|---|
| `index.html`, `styles.css`, `app.js` | הסקר: 3 שכבות (אני → הקבוצה → התחרות), 12 פרסים, 2 ערכות נושא, כוכבים/אימוג׳י/מספרים |
| `config.js` | כתובת ה-Web App. ריק = מצב הדגמה (לא שומר) |
| `apps-script/Code.gs` | שרת: רשימת מצביעים, אימות מייל מול הרשימה, upsert לפי שחיין, read-back, מייל עם קישור עריכה, מלאי מארז |
| `tests/e2e.py` | בדיקת קצה-לקצה ב-3 מסכים (Fold סגור, טלפון, Fold פתוח) |

**פרטיות:** אין בריפו שמות או מיילים. הרשימה יושבת בגיליון הפרטי ומוגשת רק עם קוד גישה, ורק שמות תצוגה של מועמדים.

## השקה (פעם אחת, ~10 דק׳)
1. פותחים את הגיליון **Golden Nemo 2026 – תשובות ודשבורד** › Extensions › Apps Script.
2. מדביקים את `apps-script/Code.gs` › שומרים › מריצים `selfTest` (מאשרים הרשאות) › בלוג: `SELF TEST OK`.
3. Deploy › New deployment › Web app · Execute as: **Me** · Who has access: **Anyone** › מעתיקים את ה-URL.
4. מדביקים את ה-URL ב-`config.js` › commit.
5. Triggers › Add trigger › `releaseExpired` · Time-driven · Every hour (משחרר הזמנות מארז שלא שולמו).
6. בטאב **הגדרות**: קוד גישה, תאריך סגירת עריכה, קישור PayBox, מיקום האירוע. בטאב **מלאי מארז**: כמויות.
7. הקישור לוואטסאפ: `https://thisisaviram.github.io/golden-nemo-2026/?k=<ACCESS_CODE>`

## עדכון קוד השרת
אחרי שינוי ב-`Code.gs`: Deploy › Manage deployments › ✎ › Version: New version (כך ה-URL לא משתנה).

## בדיקה מקומית
```bash
pip install playwright && playwright install chromium
python3 tests/e2e.py
```
