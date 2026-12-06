// بيانات المنصة — لإضافة مشروع جديد: ضيف سطر واحد هنا بس
// cat: games = ألعاب | worlds = عوالم ومحاكاة | tools = أدوات إبداعية
// isNew: true = شارة «جديد» على الكارت (اختياري)
const CATEGORIES = {
  games:  { label: "ألعاب",          icon: "🎮" },
  worlds: { label: "عوالم ومحاكاة",  icon: "🌍" },
  tools:  { label: "أدوات إبداعية",  icon: "🛠️" },
};

const SITE = {
  brand: "منصّة محمد",
  tagline: "كل ألعابي وتطبيقاتي في مكان واحد — مجانًا ومن المتصفح",
  owner: "محمد السيد",
};

const PROJECTS = [
  { id: "living-city",    name: "المدينة الحية",   desc: "مدينة 3D بتعيش وتتحرك: سكان، عربيات، محلات، وقراراتك بتغيّرها.",            cat: "worlds", url: "https://mohamedelsayed16399-bit.github.io/living-city-3d/",                shot: "living-city",    featured: true,  tags: "مدينة محاكاة سيم 3d عالم" },
  { id: "galaxy-runner",  name: "عدّاء المجرة",    desc: "حرب سفن فضاء عبر عوالم وحُفر، سرعة وبوسات أسطورية.",                        cat: "games",  url: "https://mohamedelsayed16399-bit.github.io/galaxy-runner-3d/",               shot: "galaxy-runner",  featured: false, tags: "فضاء لعبة اكشن سباق" },
  { id: "playhub",        name: "ملعب",            desc: "منصة فيها أكتر من 50 لعبة جاهزة تلعبها فورًا، مجانًا.",                      cat: "games",  url: "https://mohamedelsayed16399-bit.github.io/playhub-ar/",                     shot: "playhub",        featured: false, isNew: true, tags: "العاب منصة تجميعة" },
  { id: "nile",           name: "حضارة النيل",     desc: "ابنِ حضارتك من قرية صغيرة لإمبراطورية عظيمة على ضفاف النيل.",                cat: "games",  url: "https://mohamedelsayed16399-bit.github.io/nile-civilization-ar/",             shot: "nile",           featured: false, isNew: true, tags: "استراتيجية بناء حضارة فراعنة مصر" },
  { id: "pharaoh-world",  name: "عالم الفراعنة",   desc: "عالم مفتوح في مصر القديمة: قصور، معابد، أهرامات، ومغامرات.",                 cat: "worlds", url: "https://mohamedelsayed16399-bit.github.io/pharaoh-world-3d/",               shot: "pharaoh-world",  featured: false, tags: "عالم مفتوح فراعنة مصر مغامرات 3d" },
  { id: "life-sim",       name: "عِش حياتك",       desc: "محاكي حياة كامل: ادرس، اشتغل، كوّن علاقات، وخد قراراتك.",                   cat: "worlds", url: "https://mohamedelsayed16399-bit.github.io/rule-flip-ar/life-sim/",           shot: "life-sim",       featured: false, tags: "محاكي حياة سيم قرارات" },
  { id: "econ",           name: "اقتصاد حي",       desc: "محاكي أسواق واقتصاد بيتحرك لحظة بلحظة: بيع، اشتري، واستثمر.",                cat: "worlds", url: "https://mohamedelsayed16399-bit.github.io/econ-world-sim/",                 shot: "econ",           featured: false, tags: "اقتصاد اسواق فلوس استثمار محاكاة" },
  { id: "game-maker",     name: "صانع الألعاب",    desc: "اعمل لعبتك بنفسك بالسحب والإفلات وشاركها مع صحابك بلينك.",                   cat: "tools",  url: "https://mohamedelsayed16399-bit.github.io/game-maker-ar/",                   shot: "game-maker",     featured: false, tags: "اصنع لعبة تطوير برمجة" },
  { id: "game-engine",    name: "محرك الألعاب 3D", desc: "محرك ألعاب ثلاثي الأبعاد كامل شغال في المتصفح من غير تنزيل.",                cat: "tools",  url: "https://mohamedelsayed16399-bit.github.io/game-engine-3d-ar/",               shot: "game-engine",    featured: false, tags: "محرك العاب تطوير 3d برمجة" },
  { id: "cinema-studio",  name: "استوديو السينما", desc: "اصنع فيلمك القصير: مشاهد 3D، ممثلين، ومونتاج كامل من المتصفح.",              cat: "tools",  url: "https://mohamedelsayed16399-bit.github.io/cinema-studio-3d/",               shot: "cinema-studio",  featured: false, tags: "فيلم سينما مونتاج فيديو" },
  { id: "barmej",         name: "برمِج",           desc: "لغة برمجة عربية وبيئة تطوير كاملة بتشتغل في المتصفح.",                       cat: "tools",  url: "https://mohamedelsayed16399-bit.github.io/arabic-snake-game/barmej-lang/",   shot: "barmej",         featured: false, isNew: true, tags: "برمجة كود لغة عربية تعلم" },
];
