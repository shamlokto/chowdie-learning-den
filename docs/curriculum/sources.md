# Curriculum sources

The P1 (Willis) and P3 (Megan) deck lists for 2027, checked against MOE syllabuses on 2026-12-08.
`levels.json` uses the corrected lists below. The plan's deck tables (Tasks 4–11) should be updated from this file.

## Documents read

All read on 2026-12-08. Every PDF was linked from the MOE syllabus page and downloaded from moe.gov.sg.

| Subject | Document | URL | Applies to 2027 P1 / P3? |
|---|---|---|---|
| All | MOE Primary Syllabuses page | https://www.moe.gov.sg/primary/curriculum/syllabus | Index only |
| Maths | 2021 Mathematics Syllabus (Primary 1 to 6), "Updated: Oct 2025". Read the Content by Level for P1, P2, P3 and P4 (pp. 30–37). | https://www.moe.gov.sg/media/files/primary/92bff26d-b2b4-4535-b868-b8415c744b91.pdf | Yes: P1–P6 from 2026 |
| Science | 2023 Science Syllabus Primary (Primary Three to Six, 2023 P3 cohort). Read Table 2 (topics by level) and the P3 learning outcomes. | https://www.moe.gov.sg/media/files/primary/syllabus/ba3562d3-5b31-4459-8693-45cde7b97273.pdf | Yes |
| English | English Language Syllabus 2020 Primary. Read the progression of skills (P1–P6), the pedagogy notes and the glossary. | https://www.moe.gov.sg/media/files/primary/b8eb0437-67fb-4042-a26c-64fef2af12df.pdf | Yes |
| Chinese | 小学华文课程标准2024 (Chinese Language Syllabus Primary 2024, 2024 P1 cohort). Read 第四章 分项目标 and 第五章 实施建议. | https://www.moe.gov.sg/media/files/primary/syllabus/f41062a6-3a90-4ed1-bf93-2f1aaabeec43.pdf | Yes: it reaches P1 in 2024 and P3 in 2026 |
| Chinese | 2015 Chinese Language Syllabus (Primary). Read only to compare the 汉语拼音 goals. | https://www.moe.gov.sg/media/files/primary/cfafc1ab-b80f-4c19-8735-cd1755d4b3e8.pdf | No: replaced by the 2024 syllabus |
| Chinese | 《欢乐伙伴2.0》小学华文生字表 (2024 Character List, Primary One to Three Chinese). Lists the characters in each lesson, 一上 to 三下. | https://www.moe.gov.sg/media/files/primary/syllabus/99b31d48-7f90-420a-a748-f64167c45746.pdf | Yes |
| Chinese | 2024 Character List (Primary One to Three Higher Chinese) | https://www.moe.gov.sg/media/files/primary/syllabus/701b25fd-b254-4821-b384-e011bfe191af.pdf | Yes: downloaded and not used for any change |

Secondary sources, used only for which topics schools teach first:
- Primary 1 Maths term order, from a web-search summary of school P1 briefings: Westspring Primary "2025 Curriculum Briefing P1 Maths" and Tampines North Primary "2023 P1 Math SOW Outline". Both gave Term 1 as Numbers to 10 (with number bonds), Addition and Subtraction within 10, Shapes, and Ordinal Numbers. Both PDFs returned 404 when fetched directly, so I could not read them. This evidence is weaker than the MOE documents.
- The textbook name 《欢乐伙伴2.0》 comes from the MOE MTLS sharing page (https://mtls.moe.edu.sg/sharing-and-workshops/sharing-sessions/chinese-sessions/cl7/) and the character list above.

## Findings that change the plan's assumptions

1. **P1 length is in cm.** The 2021 maths syllabus (Oct 2025 update), P1 Measurement, says: "1.1 measuring length in centimetres; 1.2 use of abbreviation cm; 1.3 comparing and ordering lengths in cm; 1.4 measuring and drawing a line segment to the nearest cm". The PDF never mentions non-standard units. The claim that "P1 uses non-standard units and cm is P2" comes from the old 2013 syllabus. Deck 09 keeps cm.
2. **The Chinese syllabus is the 2024 one, taught with 《欢乐伙伴2.0》.** Both children are in the 2024-syllabus cohorts, so neither uses the 2015 《欢乐伙伴》.
3. **Plant parts and functions is P4 science** (2023 syllabus, Table 2: "Plant system (Plant parts and functions)" is P4). Germination is P5.
4. **The English syllabus does not assign grammar items to single years.** It sets goals for Lower Primary (P1–2) and Middle Primary (P3–4). The P1 and P3 English lists could only be checked against those bands, not item by item.

## Changes to the deck lists

### P1 Maths (Tasks 4 and 8)

| Path | Change | New title / must teach | Reason (2021 syllabus, P1 unless stated) |
|---|---|---|---|
| `maths/p1-deck05.html` | Changed | **Shapes and Figures**: rectangle, square, triangle, circle, half circle, quarter circle; make figures from shapes; find the shapes inside a figure; copy figures on a dot grid or square grid | P1 Geometry 1.1–1.4 includes half and quarter circles and the grid work. "Repeating patterns" is dropped: making and completing patterns with 2D shapes is P2 Geometry 1.1. |
| `maths/p1-deck06.html` | Changed | First, Second, Third: ordinal numbers first to tenth and the symbols 1st, 2nd, 3rd …; left/right, before/after | P1 Whole Numbers 1.7 names the symbols. |
| `maths/p1-deck08.html` | Changed | Adding and subtracting within 20: make ten; subtract from ten; **add three 1-digit numbers**; mental calculation within 20 | P1 Addition and Subtraction 2.4 and 2.7. |
| `maths/p1-deck09.html` | Changed | **Length in Centimetres**: longer/shorter/taller; measure and draw lines to the nearest cm; compare and order lengths in cm (a short lead-in with non-standard units is fine but is not syllabus content) | P1 Measurement 1.1–1.4. See finding 1. |
| `maths/p1-deck11.html` | Changed | Adding and subtracting within 100: without and with regrouping (column method); mental calculation of a 2-digit number with ones (no renaming) and with tens | P1 Addition and Subtraction 2.5–2.7. |
| `maths/p1-deck12.html` | Changed | Groups and sharing: equal groups and the × sign, multiply within 40; share and group equally within 20 (no ÷ sign) | P1 Multiplication and Division 3.1–3.4. The ÷ sign is P2 3.2. |
| `maths/p1-deck13.html` | Changed (split) | **Telling Time**: tell time to 5 minutes; am and pm; h and min; durations of one hour and half an hour | P1 Time 2.1–2.4. "O'clock and half past" falls short of P1, and time and money together is too much for one P1 deck. |
| `maths/p1-deck15.html` | **Added** (next free number) | **Money**: count coins in cents up to $1; count notes in dollars up to $100 | P1 Money 1.1. Split from deck 13. |
| `maths/boss-p1-maths.html` | Changed | 8 lies from decks 01–15 | Covers the new deck 15. |

Unchanged: 01 Numbers to 10, 02 Number bonds, 03 Adding within 10, 04 Subtracting within 10, 07 Numbers to 20, 10 Numbers to 100, 14 Picture graphs. These match P1 Whole Numbers 1.1–1.6, Addition and Subtraction 2.1–2.3, and Statistics 1.1.
Term 1 (01–04): this matches the school P1 term order above, where number bonds are taught with numbers to 10.
Missing check: every P1 content item in the syllabus now has a deck.

### P3 Maths (Tasks 5 and 9)

| Path | Change | New must teach | Reason (2021 syllabus, P3 unless stated) |
|---|---|---|---|
| `maths/p3-deck02.html` | Changed | Column method up to 4 digits with regrouping; **check with the inverse operation**; mental addition and subtraction of two 2-digit numbers | Dropped "estimate to check": rounding and ≈ are P4 Whole Numbers 1.5–1.6. Mental calculation is P3 Addition and Subtraction 2.2. |
| `maths/p3-deck03.html` | Changed | Times tables 6–9 built from known tables; commutative pairs; mental × and ÷ within the tables | P3 Multiplication and Division 3.1, 3.2 and 3.5. |
| `maths/p3-deck08.html` | Changed | km and mℓ; length, mass and volume in compound units; convert km↔m, m↔cm, kg↔g, ℓ↔mℓ | P3 Measurement 1.1–1.3. |
| `maths/p3-deck09.html` | Changed | **Time and the 24-Hour Clock**: seconds; find the start time, end time or duration; **24-hour clock** | P3 Time 2.1–2.3. The 24-hour clock was missing. |
| `maths/p3-deck14.html` | Changed | Area and perimeter: area in square units, cm² and m² (no conversion between them); perimeter of rectilinear figures, rectangles and squares; area of rectangles and squares | P3 Area and Perimeter 1.1–1.4. |
| `maths/p3-deck15.html` | Changed | Bar graphs: read and interpret; different scales on the axis; solve problems | P3 Statistics 1.1–1.2. |

Unchanged: 01, 04, 05, 06, 07, 10, 11, 12, 13 and the boss. Each matches a P3 content item. Deck 06 (two-step word problems) is problem-solving practice, not its own syllabus item, and is kept.
Term 1 (01–04): the syllabus order is whole numbers first, so these fit. No school P3 scheme of work was read.
Missing check: every P3 content item now has a deck.

### P3 Science (Tasks 7 and 11)

| Path | Change | New must teach | Reason (2023 syllabus) |
|---|---|---|---|
| `science/p3-sci02.html` | Changed | Plants: flowering and non-flowering; classify plants by features you can see. **Parts and functions removed.** | Plant parts and functions is P4 (Table 2). |
| `science/p3-sci03.html` | Changed | Animals: the six groups (amphibians, birds, fish, insects, mammals, reptiles), classified by features you can see (body covering, legs, wings, fins) | P3 Diversity outcome. The syllabus note says recalling characteristics such as "give birth to young alive" is not required, so reproduction is no longer a classifying key. |
| `science/p3-sci04.html` | Changed | Fungi (mould, mushroom, yeast) and bacteria as groups of living things. "Helpful and harmful" stays only as a short extra. | The P3 outcome lists these groups. Helpful and harmful microbes are not a P3 learning outcome. |
| `science/p3-sci05.html` | Changed | Materials: wood, metal, ceramic, rubber, glass, plastic, fabric; strength, flexibility, floats or sinks, waterproof, lets light through; link each property to its use. Do not use the words transparent, translucent or opaque. | Diversity of Materials (P3) and its notes. |
| `science/p3-sci06.html` | Changed | 3-stage and 4-stage cycles, using the syllabus animals: chicken, cockroach, frog, grasshopper, beetle, butterfly, mosquito | Cycles (Life Cycles) P3. |
| `science/p3-sci07.html` | Changed | Life cycles of plants: seed, young plant, adult plant; grow a plant from seed and record it. **"What seeds need" removed.** | Germination is P5 (Life Cycles P3 note). |

Unchanged: 01 Living and non-living things, 08 Magnets, 09 Making and using magnets (stroke and electrical methods match the syllabus), and 10 Answering science questions (a skills deck).
Term 1 (01–03): Diversity is listed first among the P3 topics, so these fit.
Missing check: all four P3 topics are covered (Diversity of living and non-living things, Diversity of materials, Life cycles, Magnets). The digestive system, matter, light and heat are P4.

### P3 Chinese (Tasks 7 and 11)

| Path | Change | New must teach | Reason |
|---|---|---|---|
| `chinese/p3cn03.html` | Changed | 句型一: 因为…所以…, 一边…一边…, 先…再… | 虽 is first taught to read and write in 三下 第十三课 of the 《欢乐伙伴2.0》 character list, so 虽然…但是… is not a Term 1 pattern. 先 and 再 are P1 characters (一下 第十三课 and 第十八课). |
| `chinese/p3cn04.html` | Changed | 句型二: 把字句, 被字句, 不但…而且…, **虽然…但是…** | Moved here from 03 (later in the year). |

Unchanged: 01, 02, 05–08, 高华 1–3 and the boss. The 2024 syllabus asks pupils to recognise 偏旁、部首, use 标点符号, read aloud, find specific information in a text, and write complete sentences and narratives. It gives no year-by-year grammar list, so these were checked only against those goals.

### P1 Hanyu Pinyin

No change. The 2024 syllabus asks pupils to recognise and read 声母, 韵母, 声调 and 音节, and the 2.0 materials teach oral language first, then pinyin, then characters. py01–py02 fit Term 1 and Term 2.

### P1 and P3 English

No change. The 2020 syllabus asks for "phonemic awareness, phonics and early literacy skills at the start of Primary 1", which supports p1-eng01 Letter sounds as the first deck. It assigns no grammar items to single years: grammar is set at word, phrase and sentence level for P1–4, with text-level cohesion from Middle Primary (P3–4). This supports p3-eng07 Joining ideas. The lists fit those bands.
