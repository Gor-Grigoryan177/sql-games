# SQL խաղեր

Երեք բրաուզերային խաղ MySQL սովորելու համար՝ հեշտից դժվար։ Ստեղծված է ԵԻՊՔ-ի «Մոդուլ 1»-ի դասերի հիման վրա (1.3–1.18)։

**Խաղալ առցանց՝ https://sqlgames-am.vercel.app/**

Ուսուցչի վահանակ՝ https://sqlgames-am.vercel.app/teacher/

| Խաղ | Բարդություն | Առաջադրանքներ | Բազա |
| --- | --- | --- | --- |
| [Yerevan Food](yerevan-food/) | ★☆☆ հեշտ | 14 | `yerevan_food` (MySQL) |
| [CineYerevan](cinema/) | ★★☆ միջին | 14 | `cinema` (MySQL) |
| [SQL դետեկտիվ. Կասկադի կտավը](detective/) | ★★★ դժվար | 10 | `sql_detective` (SQLite կամ MySQL) |

## Ինչպես խաղալ

1. Բացիր խաղը և վերևում ընտրիր քո ծրագիրը՝ **DBeaver** կամ **SQLyog**։ Խաղը ցույց կտա ճիշտ կոճակները և ճիշտ ֆայլը։
2. Ներբեռնիր բազայի ֆայլը և գործարկիր այն քո ծրագրում։
3. Կարդա առաջադրանքը, գրիր SQL հարցումը, իսկ արդյունքը (թիվ, անուն, բառ) մուտքագրիր խաղում։
4. Վերջում ստանում ես վկայական՝ միավորներով, աստղերով և ժամանակով։

Ամեն առաջադրանք ունի երեք հուշում՝ **գաղափար** (անսահմանափակ), **կիսատ կոդ** և **պատրաստի պատասխան** (սահմանափակ քանակով ամբողջ խաղի համար)։

## Բազաների ֆայլերը

| Ֆայլ | Ծրագիր | Ինչպես գործարկել |
| --- | --- | --- |
| [`db/yerevan_food_dbeaver.sql`](db/yerevan_food_dbeaver.sql) | DBeaver | File → Open File, ընտրել MySQL կապը, Alt + X |
| [`db/yerevan_food_sqlyog.sql`](db/yerevan_food_sqlyog.sql) | SQLyog | File → Open SQL Script, ▶▶ Execute All Queries |
| [`db/cinema_dbeaver.sql`](db/cinema_dbeaver.sql) | DBeaver | File → Open File, ընտրել MySQL կապը, Alt + X |
| [`db/cinema_sqlyog.sql`](db/cinema_sqlyog.sql) | SQLyog | File → Open SQL Script, ▶▶ Execute All Queries |
| [`db/sql_detective.db`](db/sql_detective.db) | DBeaver | New Database Connection → SQLite → ընտրել ֆայլը |
| [`db/sql_detective_sqlyog.sql`](db/sql_detective_sqlyog.sql) | SQLyog | File → Open SQL Script, ▶▶ Execute All Queries |

Ֆայլը կրկին գործարկելը բազան վերադարձնում է սկզբնական վիճակին։

## Թեմաներն ըստ դասերի

| Դաս | Թեմա | Yerevan Food | CineYerevan | Դետեկտիվ |
| --- | --- | :-: | :-: | :-: |
| 1.3 | JOIN, LEFT JOIN, self-join | ✓ | ✓ | ✓ |
| 1.4 | GROUP BY, COUNT, SUM, AVG, HAVING | ✓ | ✓ | ✓ |
| 1.5 | Ենթահարցումներ | ✓ | ✓ | ✓ |
| 1.6 | EXISTS, NOT EXISTS | ✓ | ✓ | ✓ |
| 1.7 | CASE, NULL, COALESCE | ✓ | ✓ | ✓ |
| 1.8 | UNION, UNION ALL | ✓ | ✓ | — |
| 1.9 | Ամսաթվեր և ժամանակ | ✓ | ✓ | — |
| 1.10 | VIEW | ✓ | ✓ | — |
| 1.11 | Window ֆունկցիաներ | ✓ | ✓ | ✓ |
| 1.12 | CTE (WITH) | — | ✓ | ✓ |
| 1.13 | Stored Procedures | ✓ | ✓ | — |
| 1.14 | Triggers | ✓ | ✓ | — |
| 1.15 | Transactions, SAVEPOINT | ✓ | ✓ | — |
| 1.16 | Ինդեքսներ, EXPLAIN | ✓ | ✓ | — |
| 1.18 | Users & Privileges | ✓ | ✓ | — |

## Ինչպես է պատրաստված

- Էջերը՝ HTML, CSS և JavaScript, առանց սերվերի (GitHub Pages)։
- Բոլոր խաղերը օգտագործում են մեկ ընդհանուր շարժիչ՝ [`assets/engine.js`](assets/engine.js)։
- Պատասխանները էջում պահված են հեշ (hash) տեսքով, որ հնարավոր չլինի դրանք տեսնել կոդում։
- Բոլոր պատասխանները ստուգված են իրական MySQL (MariaDB) սերվերի վրա, դետեկտիվը՝ նաև SQLite-ում։

Հեղինակ՝ Գոռ Գրիգորյան, ԵԻՊՔ։ Ստեղծված է Claude AI-ի օգնությամբ։
