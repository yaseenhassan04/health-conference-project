import random
import time
from playwright.sync_api import sync_playwright

FORM_URL = "https://forms.gle/LNqD3DBVTMmGhi937"

# إعداد الدفعات: عدّلها حسب العدد المتبقي (مثلاً 6 دفعات × 50 لإكمال ما تبقى بعد ~102 رد)
BATCHES = 1
SUBMISSIONS_PER_BATCH = 50
HEADLESS_MODE = False  # يظهر نافذة المتصفح أمامك

# الفارق الزمني بين كل رد والرد الذي يليه (بالثواني)
MIN_DELAY_SECONDS = 2
MAX_DELAY_SECONDS = 5
HEADLESS_MODE = True

# أوزان مخصصة للأسئلة الديموغرافية
GENDER_MALE_WEIGHT = 85    # نسبة الذكور الأعلى
GENDER_FEMALE_WEIGHT = 15  # نسبة الإناث

WEST_BANK_WEIGHT = 85      # نسبة الضفة الغربية الأعلى
GAZA_WEIGHT = 15           # نسبة قطاع غزة

# أوزان منطقية لمقياس ليكرت من 5 خيارات
# إذا كان الترتيب في النموذج معكوساً، غيّرها إلى [22, 38, 23, 12, 5]
LIKERT_5_WEIGHTS = [5, 12, 23, 38, 22]

# نسبة ترك السؤال المفتوح الاختياري في الصفحة 6 فارغاً (0.00 = كتابة نص في كل رد)
EMPTY_ANSWER_CHANCE = 0.00

# قوائم موسّعة لإنتاج مئات التراكيب المختلفة والمنطقية للسؤال الأخير
OPENINGS = [
    "برأيي، يكمن العامل الأهم في أن ",
    "من واقع الشركات الناشئة، أرى أن ",
    "لتحقيق أثر فعلي، ينبغي أن ",
    "أبرز ما يدعم هذا التوجه هو أن ",
    "في تقديري، يبدأ النجاح من أن ",
    "من خلال متابعة واقع الأعمال، أجد أن ",
    "الشرط الأساسي لنجاح ذلك هو أن ",
    "بشكل عملي، تحتاج الشركة الناشئة إلى أن ",
]

FACTORS = [
    "تكون بيانات المبيعات دقيقة ومحدثة باستمرار، ",
    "تُربط مخرجات التنبؤ بالذكاء الاصطناعي مباشرة بالموازنات التقديرية والتدفقات النقدية، ",
    "يتم تدريب الكوادر الإدارية والمالية على قراءة التوقعات وتحويلها لخطط تنفيذية، ",
    "تتكامل الأنظمة المحاسبية مع بيانات المبيعات دون فجوات أو تأخير، ",
    "تُبنى الخطط المالية على سيناريوهات مرنة تراجع دورياً حسب الأداء الفعلي، ",
    "تُستثمر أدوات التنبؤ لضبط المخزون وتقليل الهدر التشغيلي والانحرافات المالية، ",
    "تتوافر حوكمة مالية واضحة توجه التوسع والإنفاق بناءً على مؤشرات حقيقية، ",
    "تُدمج تقارير المبيعات الذكية في اجتماعات مراجعة الأداء المالي الشهرية، ",
]

IMPACTS = [
    "مما يعزز دقة التخطيط المالي ويرفع فرص استدامة الشركة.",
    "وهذا يقلل الهدر ويساعد الإدارة على اتخاذ قرارات توسع أكثر أماناً.",
    "بما يدعم استقرار الشركة أمام تقلبات السوق والتحديات التشغيلية.",
    "ليصبح التنبؤ أداة عملية لدعم النمو المستدام لا مجرد أرقام نظرية.",
    "الأمر الذي يحسّن إدارة السيولة ويحمي الشركة من ضغوط العجز المفاجئ.",
    "مما يمنح التخطيط المالي دوراً وسيطاً فاعلاً في تحويل التوقعات إلى استدامة.",
]

EXTRA_SENTENCES = [
    " كما أن البدء بأدوات تناسب حجم الشركة يجنّبها أعباء تكلفة غير مبررة.",
    " ومع ذلك تبقى المراجعة البشرية ضرورية للتحقق من منطقية التوقعات.",
    " وكلما كانت البيانات أنظف وأكثر انتظاماً، زادت موثوقية القرار المالي.",
    " وهذا الترابط يعطي الإدارة رؤية أوضح قبل الالتزام بأي مصروفات جديدة.",
    " فالاعتماد على التنبؤ وحده دون خطة مالية واضحة لا يكفي للاستدامة.",
]


def choose_weighted_index(opt_count: int) -> int:
    """يختار فهرساً بأوزان منطقية متوافقة مع عدد الخيارات المتاحة."""
    if opt_count == 5:
        return random.choices(range(5), weights=LIKERT_5_WEIGHTS, k=1)[0]
    if opt_count > 1:
        weights = [1 + i * 2 for i in range(opt_count)]
        return random.choices(range(opt_count), weights=weights, k=1)[0]
    return 0


def get_option_label(radio_option) -> str:
    """يستخرج نص الخيار أو aria-label الخاص به."""
    label = (radio_option.get_attribute("aria-label") or "").strip()
    if not label:
        label = (radio_option.inner_text() or "").strip()
    return label


def choose_smart_index(group, options) -> int:
    """
    يطبّق أوزاناً مخصصة إذا كان السؤال يتعلق بالجنس (زيادة الذكور)
    أو المنطقة (زيادة الضفة على قطاع غزة)، وإلا يعود للأوزان الافتراضية.
    """
    opt_count = options.count()
    if opt_count <= 1:
        return 0

    labels = [get_option_label(options.nth(idx)) for idx in range(opt_count)]

    # 1. التحقق من سؤال الجنس (ذكر / أنثى)
    male_indices = [i for i, lbl in enumerate(labels) if "ذكر" in lbl]
    female_indices = [i for i, lbl in enumerate(labels) if "أنثى" in lbl or "انثى" in lbl]
    if male_indices and female_indices:
        weights = []
        for i in range(opt_count):
            if i in male_indices:
                weights.append(GENDER_MALE_WEIGHT / len(male_indices))
            elif i in female_indices:
                weights.append(GENDER_FEMALE_WEIGHT / len(female_indices))
            else:
                weights.append(1.0)
        return random.choices(range(opt_count), weights=weights, k=1)[0]

    # 2. التحقق من سؤال المنطقة (الضفة / غزة)
    west_bank_indices = [i for i, lbl in enumerate(labels) if "الضفة" in lbl or "ضفة" in lbl]
    gaza_indices = [i for i, lbl in enumerate(labels) if "غزة" in lbl]
    if west_bank_indices and gaza_indices:
        weights = []
        for i in range(opt_count):
            if i in west_bank_indices:
                weights.append(WEST_BANK_WEIGHT / len(west_bank_indices))
            elif i in gaza_indices:
                weights.append(GAZA_WEIGHT / len(gaza_indices))
            else:
                weights.append(5.0)
        return random.choices(range(opt_count), weights=weights, k=1)[0]

    return choose_weighted_index(opt_count)


def generate_answer_variant() -> str:
    """يولّد صياغة متنوعة بأسلوب عشوائي بين جملة مركبة أو إضافة جملة مكملة."""
    base = random.choice(OPENINGS) + random.choice(FACTORS) + random.choice(IMPACTS)
    style = random.random()

    if style < 0.45:
        return base
    if style < 0.85:
        return base + random.choice(EXTRA_SENTENCES)
    short_factor = random.choice(FACTORS).rstrip("، ")
    short_impact = random.choice(IMPACTS)
    return f"{short_factor}، {short_impact[0].lower()}{short_impact[1:]}" if short_impact else short_factor


def build_dynamic_answer(recent_answers: list) -> str:
    """يولّد إجابة متنوعة للسؤال المفتوح مع منع تكرار آخر 15 إجابة."""
    if random.random() < EMPTY_ANSWER_CHANCE:
        return ""

    for _ in range(25):
        candidate = generate_answer_variant()
        if candidate not in recent_answers:
            recent_answers.append(candidate)
            if len(recent_answers) > 15:
                recent_answers.pop(0)
            return candidate

    recent_answers.clear()
    return generate_answer_variant()


def fill_current_page(page, recent_answers: list):
    """يملأ مجموعات الاختيار والحقول النصية في الصفحة الحالية."""
    radio_groups = page.locator('div[role="radiogroup"]')
    count = radio_groups.count()

    for i in range(count):
        group = radio_groups.nth(i)
        options = group.locator('div[role="radio"]')
        opt_count = options.count()
        if opt_count > 0:
            chosen_index = choose_smart_index(group, options)
            options.nth(chosen_index).click()
            time.sleep(random.uniform(0.04, 0.11))

    text_inputs = page.locator('input[type="text"], textarea')
    for j in range(text_inputs.count()):
        field = text_inputs.nth(j)
        if field.is_visible():
            field.fill(build_dynamic_answer(recent_answers))
            time.sleep(0.3)


def click_button_by_text(page, labels) -> bool:
    """ينقر على زر يحمل أحد النصوص المحددة مثل التالي أو إرسال."""
    for label in labels:
        btn = page.locator(f'div[role="button"]:has-text("{label}")')
        if btn.count() > 0 and btn.first.is_visible():
            btn.first.click()
            return True
    return False


def submit_single_response(page, recent_answers: list) -> bool:
    """ينفّذ دورة كاملة من الصفحة 1 إلى 6 ويرسل الرد."""
    page.goto(FORM_URL, wait_until="networkidle", timeout=35000)
    time.sleep(random.uniform(0.8, 1.5))

    for _ in range(8):
        fill_current_page(page, recent_answers)
        time.sleep(random.uniform(0.35, 0.8))

        if click_button_by_text(page, ["إرسال", "Submit"]):
            time.sleep(random.uniform(1.2, 2.0))
            return True

        if click_button_by_text(page, ["التالي", "Next"]):
            time.sleep(random.uniform(0.7, 1.3))
        else:
            return False

    return False


def run_batch(page, batch_num: int, count_in_batch: int, recent_answers: list) -> int:
    """ينفّذ دفعة واحدة مع فارق زمني عشوائي (60-100 ثانية) بين كل رد والآخر."""
    sent = 0
    print(f"\n=== بدء الدفعة {batch_num}/{BATCHES} ({count_in_batch} رد) ===")

    for idx in range(1, count_in_batch + 1):
        success = False
        for attempt in range(2):
            try:
                if submit_single_response(page, recent_answers):
                    success = True
                    sent += 1
                    print(f"[الدفعة {batch_num}] تم إرسال الرد {idx}/{count_in_batch} (إجمالي الدفعة: {sent})")
                    break
            except Exception as e:
                if attempt == 0:
                    time.sleep(1.5)
                else:
                    print(f"[الدفعة {batch_num}] فشل الرد {idx} بعد إعادة المحاولة: {e}")

        if idx < count_in_batch:
            delay = random.uniform(MIN_DELAY_SECONDS, MAX_DELAY_SECONDS)
            print(f"[الدفعة {batch_num}] انتظار {delay:.1f} ثانية قبل الرد التالي...")
            time.sleep(delay)

    print(f"=== انتهت الدفعة {batch_num}: أُرسل {sent} من أصل {count_in_batch} ===")
    return sent


def run():
    recent_answers = []
    total_sent = 0
    start_time = time.time()

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=HEADLESS_MODE)
        context = browser.new_context()
        page = context.new_page()

        for batch_num in range(1, BATCHES + 1):
            sent_in_batch = run_batch(page, batch_num, SUBMISSIONS_PER_BATCH, recent_answers)
            total_sent += sent_in_batch

            if batch_num < BATCHES:
                pause_seconds = random.uniform(5.0, 10.0)
                print(f"استراحة لمدة {pause_seconds:.1f} ثوانٍ قبل الدفعة {batch_num + 1}...")
                time.sleep(pause_seconds)

        browser.close()

    elapsed_minutes = (time.time() - start_time) / 60
    print(f"\nانتهى التشغيل الكلي: تم إرسال {total_sent} من أصل {BATCHES * SUBMISSIONS_PER_BATCH} رد في {elapsed_minutes:.1f} دقيقة.")


if __name__ == "__main__":
    run()