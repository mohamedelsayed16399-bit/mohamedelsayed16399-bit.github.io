// محاكاة ترم دراسي مضغوط كامل (٤ أسابيع) في DOM وهمي — تشغيل: node test.mjs
import fs from "node:fs";
import vm from "node:vm";
import path from "node:path";
import { fileURLToPath } from "node:url";

const dir = path.dirname(fileURLToPath(import.meta.url));
const html = fs.readFileSync(path.join(dir, "index.html"), "utf8");
const script = html.match(/<script>([\s\S]*)<\/script>/)[1];

// DOM وهمي: getElementById يعيد null فتعمل طبقة المنطق فقط
const store = new Map();
const fakeStorage = {
  getItem: k => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: k => store.delete(k),
};
const sandbox = {
  console, Date, Math, JSON,
  window: {},
  document: { getElementById: () => null, referrer: "" },
  localStorage: fakeStorage,
};
vm.createContext(sandbox);
vm.runInContext(script, sandbox);
const HSL = sandbox.window.HSL;

let passed = 0, failed = 0;
function ok(cond, name) {
  if (cond) { passed++; }
  else { failed++; console.log("  ✗ FAIL:", name); }
}
function eq(a, b, name) { ok(a === b, `${name} (got ${a}, want ${b})`); }

/* ===== المحتوى والبنية ===== */
console.log("== المحتوى ==");
eq(Object.keys(HSL.SUBJECTS).length, 9, "٩ مواد");
Object.entries(HSL.QUESTIONS).forEach(([k, qs]) => {
  ok(qs.length >= 9, `أسئلة ${k} >= 6`);
  qs.forEach((q, i) => ok(q.c.length === 3 && q.a >= 0 && q.a < 3 && q.why, `سؤال ${k}#${i} سليم`));
});
eq(HSL.SCHEDULE.length, 5, "٥ أيام دراسية");
HSL.SCHEDULE.forEach((d, i) => eq(d.length, 4, `يوم ${i} فيه ٤ حصص`));
eq(Object.keys(HSL.PLACES).length, 11, "١١ مكانًا");
eq(HSL.TERM_WEEKS,4,"ترم ٤ أسابيع");
ok(JSON.stringify(HSL.scheduleFor(0,0))!==JSON.stringify(HSL.scheduleFor(1,0)),"الجدول يتغير كل أسبوع");
ok(HSL.WEATHERS.length===4 && HSL.SHOP.length===6 && Object.keys(HSL.INTERACTIONS).length===11,"طقس ومتجر وتفاعلات داخلية");
eq(Object.keys(HSL.CLUBS).length, 6, "٦ نوادٍ");
eq(HSL.CLASSMATES.length, 10, "١٠ زملاء بمهام");
eq(Object.keys(HSL.TEACHERS).length, 9, "٩ معلمين");
ok(HSL.EVENTS.length >= 16, "أحداث يومية >= 5");
HSL.EVENTS.forEach(ev => ok(ev.choices.some(c => c.good), `حدث ${ev.id} فيه اختيار طيب`));
ok(HSL.ACHIEVEMENTS.length >= 20, "إنجازات >= 10");
ok(HSL.CAFETERIA.length >= 5, "أصناف كافتيريا >= 5");

/* ===== كل الأزرار موجودة ومربوطة ===== */
console.log("== الأزرار والواجهة ==");
HSL.UI_BUTTONS.forEach(id => ok(html.includes(`id="${id}"`), `زر/عنصر #${id} موجود`));
["navSchedule","navPlaces","navHomework","navClubs","navFriends","navAchieve","navTerm","navHelp",
 "startBtn","continueBtn","soundBtn","saveBtn","homeBtn","nextBtn","interactBtn","soundBtnStart"]
  .forEach(id => ok(html.includes(`$("` + id + `").onclick`), `#${id} مربوط بمعالج`));
["travel","buy","joinClub","clubAct","study","rest","play","hw","projTopic","projWork",
 "projPresent","talk","acceptQuest","resetSave","newWeek","closePanel","placeAction","buyShop","compete","trip","music","goTrip"]
  .forEach(act => ok(html.includes(`act==="${act}"`), `فعل اللوحة ${act} معالَج`));
ok(html.includes('href="apk/high-school-life-ar.apk"'), "زر APK يشير إلى apk/high-school-life-ar.apk");
ok(html.includes("display-mode: standalone") && html.includes("android-app://"), "زر APK يختفي داخل التطبيق/TWA");
ok(!/(src|href)="https?:\/\//.test(html), "لا CDN/روابط خارجية");
ok(html.includes("localStorage") && html.includes("AudioContext"), "حفظ محلي + صوت WebAudio");
ok(html.includes("joy") && html.includes("ArrowLeft") && html.includes("interactBtn") && html.includes("tapTarget"), "جويستيك + نقر للتحرك + لوحة مفاتيح + زر تفاعل");
for (const f of ["sw.js","manifest.webmanifest","icon.svg","icon-192.png","icon-512.png"])
  ok(fs.existsSync(path.join(dir, f)), `ملف ${f} موجود`);
const manifest = JSON.parse(fs.readFileSync(path.join(dir, "manifest.webmanifest"), "utf8"));
eq(manifest.display, "standalone", "manifest standalone");
ok(fs.readFileSync(path.join(dir, "sw.js"), "utf8").includes("caches"), "service worker للتخزين أوفلاين");

/* ===== لعب ترم كامل ===== */
console.log("== ترم كامل ==");
HSL.setSeed(42);
let s = HSL.newGame({ name: "نور", gender: "girl", outfit: "skirt", uniform: "#ec4899", hair: "hijab", hairColor: "#2563eb" });
eq(s.player.name, "نور", "التخصيص: الاسم");
eq(s.player.hair, "hijab", "التخصيص: الشعر");
eq(s.money, 40, "مصروف البداية");
ok(!HSL.buy("sandwich").ok, "الشراء خارج الكافتيريا/الفترة مرفوض");
ok(!HSL.submitLesson([0,0,0,0]).ok, "حصة خارج وقتها مرفوضة");

// زيارة كل الأماكن + قبول كل المهام + الانضمام لنادٍ
Object.keys(HSL.PLACES).forEach(p => ok(HSL.travel(p).ok, `زيارة ${p}`));
HSL.CLASSMATES.forEach(m => {
  HSL.travel(m.place);
  const t = HSL.talk(m.id);
  ok(t.ok && t.questOffer, `حوار ومهمة ${m.name}`);
  ok(HSL.acceptQuest(m.id).ok, `قبول مهمة ${m.name}`);
});
ok(HSL.joinClub("science").ok, "الانضمام للنادي العلمي");
HSL.travel("courtyard");

function doLesson(correctAll = true) {
  eq(s.phase, "lesson", "المرحلة حصة");
  const qs = HSL.lessonQuestions();
  eq(qs.length, 4, "٤ أسئلة في الحصة");
  const answers = qs.map(q => correctAll ? q.a : (q.a + 1) % 3);
  const r = HSL.submitLesson(answers, qs);
  ok(r.ok && r.correct === (correctAll ? 4 : 0), `نتيجة حصة ${r.subject}`);
  return r;
}
function completeReadyQuests() {
  HSL.CLASSMATES.forEach(m => {
    if (s.quests[m.id] === "active" && s.questFlags[m.quest.need]) {
      HSL.travel(m.place);
      const t = HSL.talk(m.id);
      ok(t.kind === "questDone", `إكمال مهمة ${m.name}`);
    }
  });
}

for (let week = 0; week < 4; week++) {
 eq(s.week, week, `الأسبوع ${week}`);
 for (let day = 0; day < 5; day++) {
  eq(s.day, day, `اليوم ${day}`);
  eq(s.phase, "event", "يبدأ اليوم بحدث");
  const ev = HSL.currentEvent();
  const goodIdx = ev.choices.findIndex(c => c.good);
  ok(HSL.chooseEvent(goodIdx).ok, `قرار طيب يوم ${day}`);
  doLesson(true); doLesson(day !== 2);           // حصتان (واحدة خاطئة عمدًا يوم الثلاثاء للتنوع)
  eq(s.phase, "break", "فسحة بعد حصتين");
  if (day === 0) {
    HSL.travel("shop"); ok(HSL.placeAction().ok, "تفاعل داخلي متجر");
    HSL.travel("cafeteria");
    const before = s.money;
    ok(HSL.buy("sandwich").ok && s.money === before - 15, "شراء من الكافتيريا بالمصروف");
    HSL.travel("library"); ok(HSL.study().ok, "مذاكرة في المكتبة");
  } else if (day === 1) {
    HSL.travel("cafeteria"); ok(HSL.buy("juice").ok, "شراء عصير");
    HSL.travel("shop"); const shopItem = ["umbrella","notebook","bottle","artkit"][week];
    const bs = HSL.buyShop(shopItem); ok(bs.ok || s.inventory.includes(shopItem), `شراء من المتجر ${shopItem}: ${bs.msg}`);
    HSL.travel("garden"); ok(HSL.placeAction().ok, "تفاعل الحديقة");
  } else if (day === 2) {
    HSL.travel("bus"); const tr = HSL.takeTrip(); ok(tr.ok, `رحلة أسبوع ${week}: ${tr.msg}`);
    ok(HSL.rest().ok, "استراحة بعد الرحلة");
  } else {
    ok(HSL.rest().ok, "استراحة فسحة");
    HSL.travel("cafeteria"); ok(HSL.buy("fruit").ok, "شراء فاكهة");
    HSL.travel("playground"); ok(HSL.playWithFriends().ok, "لعب في الملعب");
  }
  completeReadyQuests();
  ok(HSL.nextPhase().ok, "الانتقال للحصص بعد الفسحة");
  doLesson(true); doLesson(true);                // حصتان
  eq(s.phase, "club", "وقت النوادي");
  HSL.travel(HSL.CLUBS[s.club.id].place);
  ok(HSL.clubActivity(day % 5).ok, `نشاط نادٍ يوم ${day}`);
  if (day === 3) { const c = HSL.compete(); ok(c.ok, `بطولة نادٍ أسبوع ${week}: ${c.msg}`); }
  completeReadyQuests();
  ok(HSL.nextPhase().ok, "الانتقال للمساء");
  eq(s.phase, "evening", "المساء");
  // الواجبات + المشروع
  if (day === 0) ok(HSL.chooseProject(["حديقة المدرسة الذكية","لعبة أسئلة برمجية","مسرحية قصيرة عن التعاون","محطة طقس صغيرة"][week]).ok, "اختيار مشروع الأسبوع");
  s.homework.filter(h => !h.done).slice(0, 2).forEach(hw =>
    ok(HSL.doHomework(hw.id).ok, `واجب ${hw.subject}`));
  if (s.project.progress < 3) {
    HSL.travel("library");
    ok(HSL.workProject().ok, `مرحلة مشروع ${s.project.progress}`);
  } else if (!s.project.presented) {
    HSL.travel("theater");
    ok(HSL.presentProject().ok, "تقديم المشروع في المسرح");
  }
  completeReadyQuests();
  // حفظ واستكمال في منتصف الترم
  if (week === 1 && day === 2) {
    ok(HSL.save(fakeStorage), "حفظ منتصف الترم");
    const xpBefore = s.xp, dayBefore = s.day;
    HSL.newGame({ name: "آخر" });
    ok(HSL.load(fakeStorage), "استكمال الحفظ");
    s = HSL.state;
    eq(s.xp, xpBefore, "الخبرة محفوظة");
    eq(s.day, dayBefore, "اليوم محفوظ"); eq(s.week, 1, "الأسبوع محفوظ");
    eq(s.player.name, "نور", "الشخصية محفوظة");
  }
  const moneyBefore = s.money;
  ok(HSL.nextPhase().ok, day < 4 ? "نوم وبداية يوم جديد" : "نهاية الأسبوع");
  if (day < 4) eq(s.money, moneyBefore + 30, "المصروف اليومي +٣٠");
 }
 eq(s.phase, "exam", `اختبار نهاية الأسبوع ${week}`);
 const examQs = HSL.examQuestions();
 eq(examQs.length, 12, "١٢ سؤال اختبار");
 const exam = HSL.submitExam(examQs.map(q => q.a), examQs);
 ok(exam.ok && exam.correct === 12, "اجتياز الاختبار بعلامة كاملة");
 if (week < 3) { eq(s.week, week + 1, "انتقل للأسبوع التالي"); eq(s.phase, "event", "أسبوع جديد يبدأ بحدث"); }
}
eq(s.lessonsDone, 80, "٨٠ حصة في الترم");
eq(s.exams.length, 4, "٤ اختبارات أسبوعية");
ok(s.trips >= 4, "رحلة كل أسبوع");
ok(s.inventory.length >= 3, "أدوات من المتجر");
eq(s.phase, "ended", "انتهى الترم");
ok(s.ending && ["excellence","friendship","activities","balanced","champion","explorer","star"].includes(s.ending.id),
   `نهاية صالحة: ${s.ending && s.ending.title}`);
console.log("  النهاية المحققة:", s.ending.icon, s.ending.title, JSON.stringify(s.ending.scores));
console.log("  إنجازات:", s.achievements.length, "/", HSL.ACHIEVEMENTS.length, "• مستوى:", HSL.level(),
            "• مهام منجزة:", Object.values(s.quests).filter(q => q === "done").length, "/10");
ok(Object.values(s.quests).filter(q => q === "done").length >= 6, "أغلب مهام الأصدقاء منجزة");
ok(s.achievements.length >= 12, "إنجازات كثيرة محققة");
ok(s.project.presented, "المشروع قُدّم");
ok(s.stats.energy >= 0 && s.stats.full >= 0 && s.stats.mood >= 0, "الإحصائيات ضمن الحدود");
ok(HSL.save(fakeStorage) && HSL.load(fakeStorage) && HSL.state.ending, "حفظ النهاية واستكمالها");

/* ===== النهايات الأربع كلها قابلة للوصول ===== */
console.log("== النهايات ==");
function endingScenario(setup) {
  HSL.setSeed(7);
  const st = HSL.newGame({ name: "بطل" });
  setup(st);
  return HSL.computeEnding().id;
}
eq(endingScenario(st => { // تفوق: درجات كاملة وواجبات كاملة، اجتماعي/أنشطة منخفضان
  Object.keys(st.grades).forEach(k => st.grades[k] = { correct: 10, total: 10 });
  st.homework.forEach(h => h.done = true);
}), "excellence", "نهاية التفوق");
eq(endingScenario(st => { // صداقة: صداقات وشعبية قصوى
  Object.keys(st.friendship).forEach(k => st.friendship[k] = 100);
  st.stats.pop = 100;
}), "friendship", "نهاية الصداقة");
eq(endingScenario(st => { // أنشطة: نقاط نادٍ ومشروع
  st.club = { id: "sport", points: 90, activities: 5 };
  st.project.presented = true;
}), "activities", "نهاية الأنشطة");
eq(endingScenario(st => { // متوازن: كل شيء جيد ومتقارب
  Object.keys(st.grades).forEach(k => st.grades[k] = { correct: 5, total: 10 });
  st.homework.forEach(h => h.done = true);
  Object.keys(st.friendship).forEach(k => st.friendship[k] = 65);
  st.stats.pop = 60;
  st.club = { id: "art", points: 45, activities: 3 };
  st.project.presented = true;
}), "balanced", "نهاية التوازن");
eq(endingScenario(st => { st.trophies = 3; st.club = { id: "sport", points: 90, activities: 8 }; st.project.presented = true; }), "champion", "نهاية البطل");
eq(endingScenario(st => { st.trips = 4; Object.keys(st.friendship).forEach(k => st.friendship[k] = 80); st.stats.pop = 70; }), "explorer", "نهاية الرحالة");
eq(endingScenario(st => {
  Object.keys(st.grades).forEach(k => st.grades[k] = { correct: 10, total: 10 });
  st.homework.forEach(h => h.done = true);
  Object.keys(st.friendship).forEach(k => st.friendship[k] = 80); st.stats.pop = 80;
  st.club = { id: "art", points: 80, activities: 8 }; st.project.presented = true;
}), "star", "نهاية نجم الترم");

/* ===== ترحيل حفظ النسخة الأولى ===== */
console.log("== ترحيل الحفظ القديم ==");
HSL.setSeed(11);
const old = HSL.newGame({ name: "قديم" });
const oldSave = JSON.parse(HSL.serialize());
delete oldSave.week; delete oldSave.inventory; delete oldSave.trophies; delete oldSave.trips;
delete oldSave.tripWeek; delete oldSave.competitions; delete oldSave.interactions; delete oldSave.exams; delete oldSave.termDone;
delete oldSave.player.accessory; delete oldSave.player.skin;
["geo","comp"].forEach(k => delete oldSave.grades[k]);
["mariam","karim2","huda","tamer"].forEach(k => { delete oldSave.friendship[k]; delete oldSave.quests[k]; });
oldSave.phase = "ended"; oldSave.exam = { done: true, score: 9, total: 10 }; oldSave.xp = 250; oldSave.money = 77;
ok(HSL.deserialize(JSON.stringify(oldSave)), "حفظ قديم يُقرأ");
eq(HSL.state.week, 1, "الحفظ المنتهي قديمًا يفتح على الأسبوع الثاني");
eq(HSL.state.xp, 250, "خبرة الحفظ القديم محفوظة");
ok(HSL.state.money >= 77, "مال الحفظ القديم محفوظ + مكافأة");
ok(HSL.state.grades.geo && HSL.state.friendship.mariam !== undefined, "مواد وزملاء جدد أُضيفوا للحفظ");
eq(HSL.state.phase, "event", "يستكمل اللعب لا محبوس في نهاية");

/* ===== حالات حدّية ===== */
console.log("== حالات حدّية ==");
HSL.setSeed(3);
const st2 = HSL.newGame({ name: "  ", gender: "boy" });
eq(st2.player.name, "نور", "اسم فارغ يأخذ الافتراضي");
ok(!HSL.travel("mars").ok, "مكان غير موجود مرفوض");
ok(!HSL.talk("ghost").ok, "شخص غير موجود مرفوض");
ok(!HSL.nextPhase().ok, "لا تخطي لحدث الصباح");
HSL.chooseEvent(0);
ok(!HSL.nextPhase().ok, "لا تخطي للحصة");
ok(!HSL.clubActivity(0).ok, "نشاط نادٍ بلا انضمام/وقت مرفوض");
ok(!HSL.deserialize("{broken"), "حفظ تالف مرفوض بأمان");
ok(HSL.objective().length > 5, "هدف حالي معروض دائمًا");

console.log(`\nالنتيجة: ${passed} ناجح، ${failed} فاشل`);
process.exit(failed ? 1 : 0);
