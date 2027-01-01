# Handover — festival dashboard (project 4)

Written by the previous task agent before expiry, 1 Jan 2027. Everything below is either not in the repo or easy to lose.

## Live site

Public repo (free GitHub Pages needs it public): `https://github.com/mahmoudabdalhamid10-alt/camel-festival-dashboard`, served from `main` root.

| page | url | what it is |
|---|---|---|
| index.html | /index.html | executive overview: portfolio KPI band, bundle KPI band (265,500 / 39,825 / 305,325 / 38 items), section-subtotal bars, projects-by-type bars, 33-project table |
| project.html | /project.html?p=1..33 | per-project dashboard. Only p=4 has data; the other 32 show honest empty states |
| map.html | /map.html | 38 items of project 4 pinned on the client's plan, confidence per pin, panel on tap |
| item.html | /item.html?p=4&i=1..38 | one card per item |
| projects.html | /projects.html | filterable index of the 33 projects (the transcription of the client's table) |
| pin.html | /pin.html | redirect to map.html (kept so old links work) |

Assets: `styles.css` (design system), `fonts.css` + `tajawal-400/500/700/800.woff2` and `-latin` variants (self-hosted Arabic font), `map.jpg` (plan crop 1985x3575), `satellite.jpg` (original photo, no longer referenced), `satellite-v2.jpg` (colour-corrected photo, used by the map's satellite layer), `pins4.json` (item -> position + confidence + reason).

## Deploying

No GitHub integration with write access. Use the cloud browser on github.com (signed in, config-h):
- **Existing file**: open `/edit/main/<file>`, `form-input` the whole file into the CodeMirror textbox with `--value-file /workspace/demo/site/<file>`, click "Commit changes...", then fill the modal's commit message and click "Commit changes".
- **New file**: `/upload/main`, `upload-file` into the "Choose your files" ref (one call per file), then commit. **Uploading a name that already exists creates `name (2).ext`** — it does not overwrite. Delete the stray afterwards via `/delete/main/<path>`.
- Pages serves a cached copy for about a minute. Verify with `?v=<random>` and never report a build you have not seen.

## Data provenance (do not invent anything here)

- 33-project table: transcribed from a phone screenshot of the client's table. Column 3 is **dossier status** (تم إعداد الكراسة / لم يتم / تم تمديد المشروع), not progress. 7 rows carry a `*` because one word was unreadable.
- Project 4 items: from the client's xlsx model (Drive id `1ZbWuXaY2kRFgay6z5HIlyyO7feS4faaj`), 38 line items in 4 sections. Totals as printed in his model: 265,500 before VAT, 39,825 VAT 15%, 305,325 incl.
- **The price column is a line amount, not a unit price**: the sum of the price column is exactly 265,500 = his stated total. (Price x qty gives 317,500, which is why the question was asked; the arithmetic settles it.)
- Section subtotals: الخيام الاوروبية بنظام الايجار 7 items / 160,500; صيانة الخيام الأوروبية 5 / 33,000; تركيب الخيام القبيبية 22 / 44,000; بيوت الشعر بنظام الإيجار 4 / 28,000.
- Contractor: الشعاع للخيام (client's wording). It is shown as the executor inside the works table, **not** as a separate "المسؤول" field — the client explicitly removed that field.
- Client's final field list: no dates, no per-item execution status (the works table says مكتمل because he said the project is complete), comparison with the previous edition is **bundle-level only**.
- Still owed by the client: last edition's total, actual cost, spent. All show "بانتظار بيانات العميل".

## Pins (map.html)

Positions come from the client's own plan legend (58 numbered areas), not from the satellite photo.

- 23 مؤكد (name matches a legend entry), 13 تقريبي (inferred from the name/section), 2 غير محدد and left unplaced: item 6 (خيمة اللجنة الإدارية) and item 17 (الهجيج – قهوجية). Each item's reason is in `pins4.json` under `why`.
- The satellite photo **cannot be georeferenced** to the plan: no shared control points, and the photo does not cover the whole site. Attempts (PCA on the track ovals, FFT cross-correlation, chamfer matching on the road mask) each produced a different transform, so no pins were placed on the photo. To put pins on the photo, ask the client for 3 reference points ("this building is X").
- Legend ids 1-58 with pixel coordinates on the 1985x3575 plan crop:

| # | area | x | y |
|---|---|---|---|
| 1 | مدخل البوابة الملكية | 592 | 3546 |
| 2 | مدخل الخدمات | 1002 | 3549 |
| 3 | مدخل الفويليق | 174 | 3549 |
| 4 | مدخل بوابة شارع الدهناء | 1939 | 3541 |
| 5 | بوابة الصالة الملكية رقم 1 | 539 | 2873 |
| 6 | بوابة الخدمات رقم 2 | 955 | 2869 |
| 7 | بوابة الفويليق رقم 3 | 171 | 2873 |
| 8 | بوابة درب الدوريات رقم 4 | 1388 | 2370 |
| 9 | بوابات دخول الهجن 1-2 | 1481 | 2093 |
| 10 | بوابة طويق 5 | 1567 | 1402 |
| 11 | بوابة مدخل الإبل 1 | 1653 | 378 |
| 12 | بوابة مدخل الإبل 2 (ريبات) | 1089 | 239 |
| 13 | بوابة مدخل الإبل 3 | 508 | 412 |
| 14 | بوابة تظمن | 1686 | 497 |
| 15 | دوار بيرق المؤسس | 1844 | 2135 |
| 16 | دوار نخبة النخبة | 1843 | 1417 |
| 17 | دوار سيف الملك | 1555 | 1515 |
| 18 | دوار شلفا | 1898 | 484 |
| 19 | مقر إدارة المهرجان | 827 | 3220 |
| 20 | مركز فحص العبث بالدهناء | 1860 | 3495 |
| 21 | معرض وزارة الداخلية | 1967 | 3392 |
| 22 | مركز المجاهدين | 1961 | 2793 |
| 23 | معرض الهجانة السلطانية | 1862 | 2675 |
| 24 | مكتب تسجيل الهجن | 1868 | 2243 |
| 25 | معرض أمن الدولة | 1957 | 2320 |
| 26 | الخدمات المشتركة | 1840 | 603 |
| 27 | مقر الزراعة | 1791 | 537 |
| 28 | فحص الوبر والتوثيق | 462 | 476 |
| 29 | التحكيم المبدئي | 1060 | 750 |
| 30 | المبيت الأول | 1156 | 818 |
| 31 | التعزيز | 1311 | 750 |
| 32 | المبيت الثاني | 1248 | 1098 |
| 33 | مختبر فحص العبث | 1104 | 1070 |
| 34 | سكن النادي VIP | 905 | 945 |
| 35 | مخيم سكن رئيس التحكيم | 841 | 963 |
| 36 | مخيم سكن نائب رئيس التحكيم | 743 | 953 |
| 37 | مضمار الهجن 8 كم | 181 | 1983 |
| 38 | مضمار الهجن 5 كم | 659 | 2006 |
| 39 | مخيم اللجنة الإشرافية | 1298 | 1964 |
| 40 | مقر اللجنة القانونية | 1339 | 2456 |
| 41 | المنصة الملكية | 558 | 2365 |
| 42 | مواقف الزوار | 679 | 2471 |
| 43 | مقر اللجنة الإعلامية | 640 | 2362 |
| 44 | المستشفى العسكري | 708 | 2606 |
| 45 | منطقة سكن الفويليق | 244 | 2663 |
| 46 | مهبط طائرات | 1800 | 330 |
| 47 | التحكيم النهائي | 600 | 2290 |
| 48 | منطقة الجان الأمنية | 850 | 2474 |
| 49 | منطقة السكن المدني A-B-C-D-L-M-K | 843 | 2354 |
| 50 | المستودعات المركزية | 1007 | 2610 |
| 51 | سكن العمال والمطبخ الرئيسي | 908 | 2612 |
| 52 | المحمية | 72 | 2439 |
| 53 | مخيم اتحاد الهجن | 367 | 2562 |
| 54 | مخيم رئيس مجلس الإدارة | 223 | 1320 |
| 55 | المبيت النهائي | 677 | 2292 |
| 56 | مختبر فحص الهجن | 588 | 2209 |
| 57 | بث التلفزيوني للهجن | 519 | 2224 |
| 58 | المخيم الثقافي | 758 | 2686 |

## Design state

Pass 1 is live: shared `styles.css`, self-hosted Tajawal, navy/sand/gold, KPI band, bar charts, consistent tables, RTL alignment, mobile layouts checked at 390x844.

**Pass 2 is not started.** The client asked for a consultancy-grade redesign ("اظبط أكتر الدشبورد"), so the next agent should do:
1. A cover strip on every page: festival name, edition (النسخة الحادية عشر), official project name, contractor.
2. Real chart components: an SVG donut for the section split and bars with a value axis, instead of the plain track bars.
3. A consistent icon set for KPI cards and nav (inline SVG, no emoji, no stock images).
4. The map as the centrepiece of the project page (large, embedded), not a preview card.
5. Item cards laid out like a report page.

Keep every figure as it is, keep the empty states honest, and keep the official project name verbatim:

> مشروع أعمال تركيب الخيام الأوروبية المملوكة لنادي وتوريد وفك بنظام الإيجار خيام أوربية وبيوت شعر بموقع المهرجان

Short label "فك واستئجار الخيام الأوروبية" only in table rows that need brevity.

## Local working files (not in the repo)

In the workspace box under `/workspace/demo/`: `build.py` (the 58-area legend table above, as AREAS_RAW), `map_crop.png` (the plan crop the coordinates refer to), `badges.json` (50 detected printed badges), `site/` (the current copy of every deployed page plus `index_revert.html`, the old sample dashboard, and `demo.html`, obsolete). `/workspace/geo/` holds the georeferencing scripts if anyone wants to retry it.
