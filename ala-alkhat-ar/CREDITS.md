# حقوق الأصول — «على الخط — سواق مصر»

كل الأصول الخارجية المستخدمة مرخصة **CC0** (ملكية عامة) من **Poly Haven**،
وتم التحقق من الترخيص من الصفحة الرسمية: https://polyhaven.com/license
(CC0 = استخدام حر، حتى تجاريًا، دون إذن أو نسب إلزامي — والنسب هنا للتوثيق).
الملفات نُزّلت من واجهة Poly Haven الرسمية (api.polyhaven.com / dl.polyhaven.org)
بدقة 1k ثم ضُغطت محليًا (WebP ≤1024) و/أو بُسّطت شبكيًا للموبايل دون تغيير جوهرها.

## خامات PBR (diffuse + normal + roughness)
| الأصل | الرابط الرسمي | الاستخدام |
|---|---|---|
| Asphalt 02 | https://polyhaven.com/a/asphalt_02 | طريق الميكروباص والتقاطعات |
| Concrete Pavement 02 | https://polyhaven.com/a/concrete_pavement_02 | الأرصفة وجسم الرصيف |
| Concrete Tiles 02 | https://polyhaven.com/a/concrete_tiles_02 | سطح رصيف المحطة |
| Gravel | https://polyhaven.com/a/gravel | زلط السكة والجسر الترابي |
| Corrugated Iron 02 | https://polyhaven.com/a/corrugated_iron_02 | مظلة المحطة |
| Brown Planks 05 | https://polyhaven.com/a/brown_planks_05 | الفلنكات والخشب |
| Clay Plaster | https://polyhaven.com/a/clay_plaster | بروز واجهات المباني وانعكاس الماء (normal/roughness) |
| Rusty Metal 02 | https://polyhaven.com/a/rusty_metal_02 | الكباري الحديدية وبروز معدن المركبات |
| Coast Sand 01 | https://polyhaven.com/a/coast_sand_01 | الأرضية الرملية |

## مجسمات glTF
| الأصل | الرابط الرسمي | الاستخدام |
|---|---|---|
| Street Lamp 01 | https://polyhaven.com/a/street_lamp_01 | أعمدة إنارة الشارع والمحطة |
| Painted Wooden Bench | https://polyhaven.com/a/painted_wooden_bench | مقاعد المحطة والأرصفة |
| Wooden Crate 01 | https://polyhaven.com/a/wooden_crate_01 | صناديق المحطة والأرصفة |
| Barrel 03 | https://polyhaven.com/a/barrel_03 | براميل المحطة والأرصفة |

## إضاءة بيئية HDRI
| الأصل | الرابط الرسمي | الاستخدام |
|---|---|---|
| Bloem Train Track Clear | https://polyhaven.com/a/bloem_train_track_clear | انعكاس بيئي فعلي عبر PMREM (مشتق مضغوط من الـHDRI الأصلي) |

## شخصيات متحركة
| الأصل | الرابط الرسمي | الاستخدام |
|---|---|---|
| Low Poly Characters: 55 Rigged & Animated 3D People (crowd_*) — kkyqr (Kayque Rotondo) | https://kkyqr.itch.io/low-poly-characters-rigged-animated | ركاب المحطة والمزلقان والصاعدون ومشاة الأرصفة والسائقون والبائع — ستات ورجالة وكبار ومحجبة (مشي/تلويح/جلوس/تشجيع) |

ترخيص الحزمة **CC0 1.0** (ملكية عامة، استخدام حر حتى تجاريًا دون نسب إلزامي — والنسب هنا للتوثيق).
النماذج المستخدمة في `crowd-people/` كما هي دون تعديل على الوش أو الشعر.

## برمجيات
- Three.js r160 — ترخيص MIT — https://threejs.org

باقي العالم (المباني بيافطاتها العربية، القطار والميكروباص، السماء،
اللعب والواجهة) إجرائي من عندنا. لا أصول محمية ولا نسخ من أي منافس.

## مشهد المزلقان 3D (`crossing.html` — v10)
- **الجدة** (`meshy-people/grandma.glb` — v14): مجسم مولّد بـ **Meshy AI**
  (https://www.meshy.ai) من صورة أصلية من عندنا بلغة تصميم استوديو
  الأنيميشن الموحد، بترخيص **CC BY 4.0** — الإسناد: «Grandma character
  model generated with Meshy AI (meshy.ai), CC BY 4.0». حركات Idle/Walk
  بهيكل Mixamo. حلت محل جدة Blender المحذوفة من الجذر.
- **الفلاح والست وعامل المزلقان** (`meshy-people/farmer|woman|keeper.glb` — v16):
  مجسمات مولّدة بـ **Meshy AI** (https://www.meshy.ai) من صور أصلية من
  عندنا بلغة تصميم استوديو الأنيميشن الموحد، بترخيص **CC BY 4.0** —
  الإسناد: «Farmer, woman and crossing keeper character models generated
  with Meshy AI (meshy.ai), CC BY 4.0». خُففت وهيكلت وحُركت
  (Idle/Walk/Wave) محليًا عندنا. حلت محل نسخ Blender المحذوفة من الجذر.
- **البائع والمنتظرون الإضافيون** (`crowd-people/worker|headscarf|pink|beard.glb`):
  شخصيات جاهزة من حزمة «Low Poly Characters: 55 Rigged & Animated 3D
  People» لـ kkyqr بترخيص **CC0 1.0** — حلت محل البائع البدائي
  المحذوف من الجذر.
- **المباني الثلاثة والكشك والقطار** (`gate-assets/building-*.glb`,
  `kiosk.glb`, `train.glb`): أصول أصلية مولّدة محليًا بمصنع أصولنا
  (هندسة + خامات مرسومة بالكود)، لا نسخ من أي منافس.
- **النخلة والشجرة** (`gate-assets/palm.glb`, `tree.glb`): Kenney
  Nature Kit بترخيص **CC0** — https://kenney.nl (تم التحقق من
  License.txt داخل الحزمة الرسمية).
- **خامات أرض المشهد** (أسفلت/زلط/رمل/رصيف/ألواح): نفس خامات
  Poly Haven CC0 الموثقة أعلاه، مشتركة مع اللعبة في `assets/`.
- **Three.js r160 (module) + GLTFLoader + BufferGeometryUtils**
  (`gate-assets/`): ترخيص MIT — https://threejs.org
- خط Noto Kufi Arabic المستخدم في رسم اللافتات: SIL OFL.

## عربة مترو الخط الأول (`blender-metro/metro-car.glb` — v11)
- أصل أصلي من عندنا، منحوت في Blender (`blender-metro/build_metro.py`)
  بخامات مرسومة محليًا ولافتات عربية — لا نسخ من أي منافس ولا أصول محمية.

## مجسمات Meshy — مبنى وميكروباص ومحطة (`meshy-props/` — v15)
- **المبنى** (`building.glb`) و**الميكروباص** (`microbus.glb`) و**محطة
  وادي حوف** (`station.glb`): مجسمات مولّدة بـ **Meshy AI**
  (https://www.meshy.ai) من صور مرجعية أصلية من عندنا (حل كلود:
  رسم مرجعي نظيف ثم تحويل 3D واستخدام المجسم كما هو)، بترخيص
  **CC BY 4.0** — الإسناد: «Building, microbus and station models
  generated with Meshy AI (meshy.ai), CC BY 4.0». خُففت محليًا
  للموبايل دون تغيير الهوية، وأُزيل شعار الشركة من الميكروباص.
  حلت محل المباني والكشك الإجرائيين في المزلقان والمحطات والميكروباص
  البدائي في وضع الميكروباص.
