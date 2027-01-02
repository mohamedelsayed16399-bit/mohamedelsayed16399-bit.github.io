# الأصول والتراخيص — رزق البحر

أصول الخامات والعربيات ومشاة إسكندرية مرخّصة **CC0 1.0**، وبطل Meshy بترخيص **CC BY 4.0** مع الإسناد أدناه.
وتم التحقق من الترخيص من صفحات المصدر الرسمية بتاريخ 2026-12-29.
النسب غير مطلوب قانونًا بموجب CC0، لكنه مذكور هنا وفي شاشة بداية اللعبة تقديرًا للمبدعين.

## Poly Haven — https://polyhaven.com (ترخيص CC0: https://polyhaven.com/license)

خامات PBR (diffuse + normal + roughness، نسخة 1K من الـAPI الرسمي api.polyhaven.com،
أعيد ضغطها محليًا: diffuse ≤1024، normal/roughness ≤512):

| الأصل | الصفحة الرسمية | المؤلفون | الاستخدام |
|---|---|---|---|
| Asphalt 01 | https://polyhaven.com/a/asphalt_01 | Dario Barresi, Charlotte Baglioni | طريق الكورنيش والشوارع الجانبية وفرشة الترام |
| Brick Pavement | https://polyhaven.com/a/brick_pavement | Charlotte Baglioni | الرصيف والكورنيش وأرض المدينة |
| Beige Wall 001 | https://polyhaven.com/a/beige_wall_001 | Dimitrios Savva, Rico Cilliers | واجهات المباني والمعالم والمكتب |
| Coast Sand 01 | https://polyhaven.com/a/coast_sand_01 | Rob Tuytel | شريط الشاطئ |
| Painted Metal Shutter | https://polyhaven.com/a/painted_metal_shutter | Dario Barresi, Rico Cilliers, Charlotte Baglioni | واجهات المحلات المعدنية وأسقف أكشاك السوق وباب المكتب |

سماء HDRI:

| الأصل | الصفحة الرسمية | المؤلفون | الاستخدام |
|---|---|---|---|
| Kloofendal 48d Partly Cloudy (Pure Sky) | https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky | Greg Zaal, Jarod Guest | خلفية السماء + إضاءة/انعكاس بيئي PMREM (حُوّلت نسخة 1K HDR إلى JPG ‏1024×512 مضغوطة للموبايل) |

## Kenney — https://kenney.nl (ترخيص CC0 داخل كل حزمة: License.txt)

| الحزمة | الصفحة الرسمية | المجسمات المستخدمة (GLB) | الاستخدام |
|---|---|---|---|
| Car Kit 3.1 | https://kenney.nl/assets/car-kit | taxi, sedan, suv, van, delivery, hatchback-sports, police + colormap | تاكسي اللاعب والشرطة وعربيات المرور |
| Nature Kit | https://kenney.nl/assets/nature-kit | tree_palmTall, tree_palmBend, plant_bushLarge | نخيل الكورنيش والشجيرات |
| City Kit (Roads) | https://kenney.nl/assets/city-kit-roads | light-curved, construction-cone + colormap | أعمدة إنارة الكورنيش والأقماع |

تحويل تقني للموبايل: هندسة مجسمات Kenney حُوّلت من GLB إلى ملفات `.bin` مدمجة
(تكميم int16 للمواضع وint8 للنورمال وuint16 للـUV وحذف التانجنت) دون تغيير الشكل،
وتُقرأ بمحمّل صغير داخل اللعبة. الخامات والألوان الأصلية كما هي.

## Meshy — https://www.meshy.ai (ترخيص CC BY 4.0)

الشخصيات الأربع (جدة، فلاح، ست، عامل مزلقان): رُسمت مرجعًا نظيفًا
(جسم كامل، A-pose، خلفية بيضاء) ثم حُوّلت مجسمات 3D على Meshy
(Image to 3D) وتُستخدم كما هي دون نحت بالكود ودون طبقات وجه/شعر
ملزوقة. هيكل الحركة للجدة Mixamo، وللباقين مركب محليًا.
الترخيص CC BY 4.0: https://creativecommons.org/licenses/by/4.0/
الإسناد: Meshy AI — نماذج مولدة بحساب المالك، 2026-12-30.
التخصيص داخل اللعبة يعيد تلوين خامة المجسم نفسه (بشرة/شعر/هدوم).

## مكتبات

- Three.js r160 — ترخيص MIT (الملف three.min.js محلي).
- باقي الرسوم (الموتوسيكل والتوك توك والباص والترام والمعالم) رسم كود أصلي للمشروع.

## شخصيات جاهزة — crowd pack (CC0 1.0)
مشاة وركاب إسكندرية (كورنيش/أكشاك/مقاعد/سوق) من حزمة
«Low Poly Characters: 55 Rigged & Animated 3D People» لـ
kkyqr (Kayque Rotondo) — https://kkyqr.itch.io/low-poly-characters-rigged-animated
بترخيص **CC0 1.0**. النماذج في `crowd-people/` كما هي.
البطل يفضل مجسم Meshy القابل للتخصيص كما هو أعلاه.
