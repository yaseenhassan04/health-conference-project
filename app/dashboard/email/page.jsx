"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useAuth } from "../layout";

/* ─── ألوان ثابتة ─── */
const NAVY = "#1B365D";
const GOLD = "#D4AF37";
const RED  = "#C8102E";
const BG   = "#F0F4F8";

/* ─── حالة الحملة الافتراضية ─── */
const DEFAULT_CAMPAIGN = {
  name: "",
  subject: "",
  senderName: "المؤتمر الثاني عشر للأمراض الباطنة",
  replyTo: "",
  htmlBody: "",
  audienceType: "ALL",
  workshopNames: [],
  filters: {},
  attachmentIds: [],
};

/* ─── مساعد: الحصول على التوكن ─── */
function getToken() {
  return typeof window !== "undefined" ? localStorage.getItem("auth_token") || "" : "";
}

function authHeaders(extra = {}) {
  return { Authorization: `Bearer ${getToken()}`, ...extra };
}

/* ─── Toast ─── */
function Toast({ toasts }) {
  return (
    <div style={{ position: "fixed", bottom: 24, left: 24, zIndex: 9999, display: "flex", flexDirection: "column", gap: 8 }}>
      {toasts.map(t => (
        <div key={t.id} style={{
          padding: "12px 20px", borderRadius: 10, fontFamily: "'Cairo',sans-serif",
          background: t.type === "success" ? "#065F46" : t.type === "error" ? "#7F1D1D" : NAVY,
          color: "#fff", fontSize: 14, fontWeight: 600,
          boxShadow: "0 4px 16px rgba(0,0,0,0.25)", direction: "rtl",
        }}>{t.message}</div>
      ))}
    </div>
  );
}

function useToast() {
  const [toasts, setToasts] = useState([]);
  const show = useCallback((message, type = "info") => {
    const id = Date.now();
    setToasts(p => [...p, { id, message, type }]);
    setTimeout(() => setToasts(p => p.filter(t => t.id !== id)), 4000);
  }, []);
  return { toasts, show };
}

/* ─── Badge الحالة ─── */
function StatusBadge({ status }) {
  const map = {
    DRAFT:                  { label: "مسودة",              bg: "#64748b" },
    PENDING:                { label: "في الانتظار",         bg: "#0369a1" },
    SENDING:                { label: "جاري الإرسال",       bg: "#0891b2" },
    COMPLETED:              { label: "مكتملة",             bg: "#16a34a" },
    COMPLETED_WITH_ERRORS:  { label: "مكتملة مع أخطاء",   bg: "#d97706" },
    FAILED:                 { label: "فشلت",               bg: RED       },
    CANCELLED:              { label: "ملغاة",              bg: "#6b7280" },
  };
  const s = map[status] || { label: status, bg: "#64748b" };
  return (
    <span style={{
      display: "inline-block", padding: "3px 12px", borderRadius: 999,
      background: s.bg, color: "#fff", fontSize: 12, fontWeight: 700,
    }}>{s.label}</span>
  );
}

/* ─── Rich Text Editor بسيط ─── */
function RichEditor({ value, onChange }) {
  const editorRef = useRef(null);

  useEffect(() => {
    if (editorRef.current && editorRef.current.innerHTML !== value) {
      editorRef.current.innerHTML = value || "";
    }
  }, []);

  const exec = (cmd, val = null) => {
    document.execCommand(cmd, false, val);
    editorRef.current?.focus();
    onChange(editorRef.current?.innerHTML || "");
  };

  const insertToken = (token) => {
    editorRef.current?.focus();
    document.execCommand("insertText", false, token);
    onChange(editorRef.current?.innerHTML || "");
  };

  const btnStyle = (active = false) => ({
    padding: "4px 10px", borderRadius: 6, border: "1px solid #ddd",
    background: active ? NAVY : "#fff", color: active ? "#fff" : "#333",
    cursor: "pointer", fontSize: 13, fontFamily: "'Cairo',sans-serif",
  });

  return (
    <div style={{ border: `1px solid #ddd`, borderRadius: 12, overflow: "hidden" }}>
      {/* Toolbar */}
      <div style={{
        display: "flex", flexWrap: "wrap", gap: 4, padding: "8px 10px",
        background: "#f8fafc", borderBottom: "1px solid #ddd", direction: "ltr",
      }}>
        <button style={btnStyle()} onClick={() => exec("bold")}><b>B</b></button>
        <button style={btnStyle()} onClick={() => exec("italic")}><i>I</i></button>
        <button style={btnStyle()} onClick={() => exec("underline")}><u>U</u></button>
        <button style={btnStyle()} onClick={() => exec("formatBlock", "h2")}>H2</button>
        <button style={btnStyle()} onClick={() => exec("formatBlock", "h3")}>H3</button>
        <button style={btnStyle()} onClick={() => exec("justifyRight")}>⇒</button>
        <button style={btnStyle()} onClick={() => exec("justifyCenter")}>≡</button>
        <button style={btnStyle()} onClick={() => exec("justifyLeft")}>⇐</button>
        <button style={btnStyle()} onClick={() => exec("insertUnorderedList")}>•</button>
        <button style={btnStyle()} onClick={() => exec("insertOrderedList")}>1.</button>
        <button style={btnStyle()} onClick={() => exec("removeFormat")}>✕</button>
      </div>

      {/* Editor */}
      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        dir="rtl"
        onInput={() => onChange(editorRef.current?.innerHTML || "")}
        style={{
          minHeight: 220, padding: "14px 16px",
          fontFamily: "'Cairo',sans-serif", fontSize: 15, lineHeight: 1.8,
          outline: "none", direction: "rtl", textAlign: "right",
        }}
        placeholder="اكتب محتوى البريد الإلكتروني هنا..."
      />

      {/* Tokens */}
      <div style={{
        padding: "8px 12px", background: "#f8fafc",
        borderTop: "1px solid #ddd", display: "flex", gap: 8, flexWrap: "wrap",
        direction: "rtl",
      }}>
        <span style={{ fontSize: 12, color: "#64748b", alignSelf: "center" }}>إدراج:</span>
        {["{{fullName}}", "{{email}}", "{{registrationNumber}}"].map(token => (
          <button key={token} onClick={() => insertToken(token)} style={{
            padding: "2px 10px", borderRadius: 20, border: `1px solid ${GOLD}`,
            background: "transparent", color: NAVY, fontSize: 12,
            cursor: "pointer", fontFamily: "monospace",
          }}>{token}</button>
        ))}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════
   TAB 1: الكومبوزر
═══════════════════════════════════════════════ */
function ComposerTab({ campaign, setCampaign, toast }) {
  const [senderEmail, setSenderEmail] = useState("");
  const [uploading, setUploading]     = useState(false);
  const [attachments, setAttachments] = useState([]);
  const [saving, setSaving]           = useState(false);
  const fileRef = useRef(null);

  useEffect(() => {
    fetch("/api/email-campaigns/stats", { headers: authHeaders() })
      .then(r => r.json())
      .then(d => setSenderEmail(d.senderEmail || ""))
      .catch(() => {});
  }, []);

  const handleFileUpload = async (files) => {
    setUploading(true);
    for (const file of files) {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("campaignId", "0");
      try {
        const res = await fetch("/api/email-campaigns/attachments", {
          method: "POST", headers: authHeaders(), body: fd,
        });
        const data = await res.json();
        if (res.ok) {
          setAttachments(p => [...p, data.attachment]);
          setCampaign(p => ({ ...p, attachmentIds: [...p.attachmentIds, data.attachment.id] }));
          toast.show(`تم رفع ${file.name}`, "success");
        } else {
          toast.show(data.error || "فشل الرفع", "error");
        }
      } catch {
        toast.show("خطأ في رفع الملف", "error");
      }
    }
    setUploading(false);
  };

  const removeAttachment = (id) => {
    setAttachments(p => p.filter(a => a.id !== id));
    setCampaign(p => ({ ...p, attachmentIds: p.attachmentIds.filter(x => x !== id) }));
  };

  const handleSaveDraft = async () => {
    if (!campaign.subject || !campaign.htmlBody) {
      toast.show("الموضوع والمحتوى مطلوبان", "error"); return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/email-campaigns", {
        method: "POST",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify(campaign),
      });
      const data = await res.json();
      if (res.ok) {
        setCampaign(p => ({ ...p, _id: data.campaign.id }));
        toast.show("تم حفظ المسودة ✓", "success");
      } else {
        toast.show(data.error || "خطأ", "error");
      }
    } catch {
      toast.show("خطأ في الاتصال", "error");
    }
    setSaving(false);
  };

const field = ({ label, value, onChange, placeholder = "" }) => (
      <div style={{ marginBottom: 16 }}>
      <label style={{ display: "block", fontSize: 13, fontWeight: 700, color: NAVY, marginBottom: 6 }}>
        {label}
      </label>
      <input
        value={value} onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        style={{
          width: "100%", padding: "10px 14px", borderRadius: 10,
          border: "1px solid #ddd", fontSize: 14, fontFamily: "'Cairo',sans-serif",
          direction: "rtl", boxSizing: "border-box",
        }}
      />
    </div>
  );

  return (
    <div>
      {/* معلومات المُرسِل */}
      <div style={{ background: "#fff", borderRadius: 16, padding: 24, marginBottom: 20, border: "1px solid #e2e8f0" }}>
        <h3 style={{ margin: "0 0 16px", color: NAVY, fontSize: 16 }}>معلومات المُرسِل</h3>

        {field({ label: "اسم المُرسِل", value: campaign.senderName,
          onChange: v => setCampaign(p => ({ ...p, senderName: v })) })}

        <div style={{ marginBottom: 16 }}>
          <label style={{ display: "block", fontSize: 13, fontWeight: 700, color: NAVY, marginBottom: 6 }}>
            البريد المُرسِل (ثابت)
          </label>
          <div style={{
            padding: "10px 14px", borderRadius: 10, background: "#f1f5f9",
            border: "1px solid #cbd5e1", fontSize: 14, color: "#64748b", direction: "ltr",
          }}>
            🔒 {senderEmail || "جاري التحميل..."}
          </div>
        </div>

        {field({ label: "Reply-To (اختياري)", value: campaign.replyTo,
          onChange: v => setCampaign(p => ({ ...p, replyTo: v })),
          placeholder: "conference@example.com" })}
      </div>

      {/* محتوى البريد */}
      <div style={{ background: "#fff", borderRadius: 16, padding: 24, marginBottom: 20, border: "1px solid #e2e8f0" }}>
        <h3 style={{ margin: "0 0 16px", color: NAVY, fontSize: 16 }}>محتوى البريد الإلكتروني</h3>

        {field({ label: "اسم الحملة (للأرشفة)", value: campaign.name,
          onChange: v => setCampaign(p => ({ ...p, name: v })),
          placeholder: "مثال: دعوة حضور المؤتمر" })}

        {field({ label: "موضوع البريد *", value: campaign.subject,
          onChange: v => setCampaign(p => ({ ...p, subject: v })),
          placeholder: "أدخل موضوع البريد الإلكتروني" })}

        <label style={{ display: "block", fontSize: 13, fontWeight: 700, color: NAVY, marginBottom: 8 }}>
          محتوى البريد *
        </label>
        <RichEditor
          value={campaign.htmlBody}
          onChange={v => setCampaign(p => ({ ...p, htmlBody: v }))}
        />
      </div>

      {/* المرفقات */}
      <div style={{ background: "#fff", borderRadius: 16, padding: 24, marginBottom: 20, border: "1px solid #e2e8f0" }}>
        <h3 style={{ margin: "0 0 16px", color: NAVY, fontSize: 16 }}>المرفقات</h3>

        <div
          onClick={() => fileRef.current?.click()}
          onDragOver={e => e.preventDefault()}
          onDrop={e => { e.preventDefault(); handleFileUpload([...e.dataTransfer.files]); }}
          style={{
            border: `2px dashed ${GOLD}`, borderRadius: 12, padding: "32px 20px",
            textAlign: "center", cursor: "pointer", background: "#fffbeb",
            marginBottom: 16,
          }}
        >
          <div style={{ fontSize: 32, marginBottom: 8 }}>📎</div>
          <div style={{ color: NAVY, fontWeight: 700 }}>
            {uploading ? "جاري الرفع..." : "اسحب الملفات هنا أو انقر للاختيار"}
          </div>
          <div style={{ color: "#94a3b8", fontSize: 12, marginTop: 4 }}>
            PDF, DOC, DOCX, JPG, PNG, XLS, XLSX — حد أقصى 10 MB للملف
          </div>
        </div>

        <input
          ref={fileRef} type="file" multiple style={{ display: "none" }}
          accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.xls,.xlsx"
          onChange={e => handleFileUpload([...e.target.files])}
        />

        {attachments.map(a => (
          <div key={a.id} style={{
            display: "flex", alignItems: "center", justifyContent: "space-between",
            padding: "10px 14px", borderRadius: 10, background: "#f8fafc",
            border: "1px solid #e2e8f0", marginBottom: 8,
          }}>
            <span style={{ fontSize: 13 }}>
              📄 {a.filename}
              <span style={{ color: "#94a3b8", marginRight: 8, fontSize: 12 }}>
                ({(a.sizeBytes / 1024).toFixed(0)} KB)
              </span>
            </span>
            <button onClick={() => removeAttachment(a.id)} style={{
              background: "none", border: "none", color: RED, cursor: "pointer", fontSize: 18,
            }}>×</button>
          </div>
        ))}
      </div>

      <button onClick={handleSaveDraft} disabled={saving} style={{
        padding: "12px 32px", borderRadius: 12, background: NAVY,
        color: "#fff", border: "none", fontSize: 15, fontWeight: 700,
        cursor: saving ? "not-allowed" : "pointer", fontFamily: "'Cairo',sans-serif",
      }}>
        {saving ? "جاري الحفظ..." : "💾 حفظ كمسودة"}
      </button>
    </div>
  );
}

/* ═══════════════════════════════════════════════
   TAB 2: المستلمون
═══════════════════════════════════════════════ */
function RecipientsTab({ campaign, setCampaign, toast }) {
  const [workshops, setWorkshops]       = useState([]);
  const [preview, setPreview]           = useState(null);
  const [loadingPreview, setLoadingPreview] = useState(false);

  useEffect(() => {
    fetch("/api/email-campaigns/workshops", { headers: authHeaders() })
      .then(r => r.json())
      .then(d => setWorkshops(d.workshops || []))
      .catch(() => {});
  }, []);

  const fetchPreview = useCallback(async (aud, wn, fil) => {
    setLoadingPreview(true);
    try {
      const res = await fetch("/api/email-campaigns/recipients-preview", {
        method: "POST",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({ audienceType: aud, workshopNames: wn, filters: fil }),
      });
      const data = await res.json();
      setPreview(data);
    } catch { setPreview(null); }
    setLoadingPreview(false);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchPreview(campaign.audienceType, campaign.workshopNames, campaign.filters);
    }, 500);
    return () => clearTimeout(timer);
  }, [campaign.audienceType, campaign.workshopNames, campaign.filters, fetchPreview]);

  const toggleWorkshop = (name) => {
    const updated = campaign.workshopNames.includes(name)
      ? campaign.workshopNames.filter(w => w !== name)
      : [...campaign.workshopNames, name];
    setCampaign(p => ({ ...p, workshopNames: updated }));
  };

  const AUDIENCE_OPTIONS = [
    { key: "ALL",        label: "جميع المسجلين",                   icon: "👥" },
    { key: "CONFERENCE", label: "المسجلين في المؤتمر فقط",         icon: "🎓" },
    { key: "WORKSHOP",   label: "المشاركين في ورشات العمل",        icon: "📝" },
  ];

  return (
    <div>
      {/* نوع الجمهور */}
      <div style={{ background: "#fff", borderRadius: 16, padding: 24, marginBottom: 20, border: "1px solid #e2e8f0" }}>
        <h3 style={{ margin: "0 0 16px", color: NAVY, fontSize: 16 }}>اختر الجمهور المستهدف</h3>

        {AUDIENCE_OPTIONS.map(opt => (
          <label key={opt.key} style={{
            display: "flex", alignItems: "center", gap: 12, padding: "14px 16px",
            borderRadius: 12, marginBottom: 10, cursor: "pointer",
            border: `2px solid ${campaign.audienceType === opt.key ? GOLD : "#e2e8f0"}`,
            background: campaign.audienceType === opt.key ? "#fffbeb" : "#fff",
          }}>
            <input
              type="radio" name="audience" value={opt.key}
              checked={campaign.audienceType === opt.key}
              onChange={() => setCampaign(p => ({ ...p, audienceType: opt.key, workshopNames: [] }))}
              style={{ accentColor: GOLD }}
            />
            <span style={{ fontSize: 20 }}>{opt.icon}</span>
            <span style={{ fontWeight: 700, color: NAVY }}>{opt.label}</span>
          </label>
        ))}

        {/* فلتر الحالة للمؤتمر */}
        {(campaign.audienceType === "CONFERENCE" || campaign.audienceType === "ALL") && (
          <div style={{ marginTop: 16, padding: "14px 16px", background: "#f8fafc", borderRadius: 12 }}>
            <div style={{ fontWeight: 700, color: NAVY, marginBottom: 10, fontSize: 14 }}>
              فلترة حسب الحالة:
            </div>
            {["", "APPROVED", "PENDING", "REJECTED"].map(s => (
              <label key={s} style={{ marginLeft: 20, cursor: "pointer", fontSize: 14 }}>
                <input
                  type="radio" name="confStatus"
                  checked={(campaign.filters.status || "") === s}
                  onChange={() => setCampaign(p => ({ ...p, filters: s ? { status: s } : {} }))}
                  style={{ marginLeft: 6 }}
                />
                {s || "الكل"}
              </label>
            ))}
          </div>
        )}
      </div>

      {/* اختيار الورشات */}
      {campaign.audienceType === "WORKSHOP" && (
        <div style={{ background: "#fff", borderRadius: 16, padding: 24, marginBottom: 20, border: "1px solid #e2e8f0" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <h3 style={{ margin: 0, color: NAVY, fontSize: 16 }}>اختر الورشات</h3>
            <div style={{ display: "flex", gap: 8 }}>
              <button onClick={() => setCampaign(p => ({ ...p, workshopNames: [...workshops] }))} style={{
                padding: "4px 12px", borderRadius: 8, border: `1px solid ${GOLD}`,
                background: "transparent", color: NAVY, cursor: "pointer", fontSize: 12,
              }}>تحديد الكل</button>
              <button onClick={() => setCampaign(p => ({ ...p, workshopNames: [] }))} style={{
                padding: "4px 12px", borderRadius: 8, border: "1px solid #cbd5e1",
                background: "transparent", color: "#64748b", cursor: "pointer", fontSize: 12,
              }}>إلغاء الكل</button>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 10 }}>
            {workshops.map(w => (
              <label key={w} style={{
                display: "flex", alignItems: "center", gap: 10, padding: "10px 14px",
                borderRadius: 10, cursor: "pointer",
                border: `1px solid ${campaign.workshopNames.includes(w) ? GOLD : "#e2e8f0"}`,
                background: campaign.workshopNames.includes(w) ? "#fffbeb" : "#fff",
              }}>
                <input
                  type="checkbox" checked={campaign.workshopNames.includes(w)}
                  onChange={() => toggleWorkshop(w)} style={{ accentColor: GOLD }}
                />
                <span style={{ fontSize: 13, color: NAVY }}>{w}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      {/* بار المعاينة */}
      <div style={{
        padding: "16px 20px", borderRadius: 14,
        background: loadingPreview ? "#f1f5f9" : preview ? "#ecfdf5" : "#f1f5f9",
        border: `1px solid ${preview ? "#6ee7b7" : "#e2e8f0"}`,
        display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap",
      }}>
        {loadingPreview ? (
          <span style={{ color: "#64748b" }}>🔄 جاري حساب المستلمين...</span>
        ) : preview ? (
          <>
            <span style={{ fontWeight: 700, color: "#065F46" }}>
              📧 المستلمون الفريدون: <strong>{preview.total}</strong>
            </span>
            <span style={{ color: "#059669" }}>✓ صالح: {preview.valid}</span>
            {preview.invalid > 0 && (
              <span style={{ color: RED }}>✗ غير صالح: {preview.invalid}</span>
            )}
          </>
        ) : (
          <span style={{ color: "#94a3b8" }}>اختر جمهوراً لرؤية عدد المستلمين</span>
        )}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════
   TAB 3: معاينة وإرسال
═══════════════════════════════════════════════ */
function PreviewTab({ campaign, toast, onSent }) {
  const [step, setStep]           = useState(1);
  const [testEmail, setTestEmail] = useState("");
  const [sending, setSending]     = useState(false);
  const [launching, setLaunching] = useState(false);
  const [preview, setPreview]     = useState(null);

  useEffect(() => {
    if (step === 3 && campaign.audienceType) {
      fetch("/api/email-campaigns/recipients-preview", {
        method: "POST",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({
          audienceType: campaign.audienceType,
          workshopNames: campaign.workshopNames,
          filters: campaign.filters,
        }),
      }).then(r => r.json()).then(setPreview).catch(() => {});
    }
  }, [step]);

  const handleTestSend = async () => {
    if (!testEmail) { toast.show("أدخل بريد الاختبار", "error"); return; }
    setSending(true);
    try {
      const res = await fetch("/api/email-campaigns/test-send", {
        method: "POST",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({
          testEmail,
          subject: campaign.subject,
          htmlBody: campaign.htmlBody,
          senderName: campaign.senderName,
        }),
      });
      const data = await res.json();
      if (res.ok) toast.show("تم إرسال الاختبار ✓", "success");
      else toast.show(data.error || "فشل الإرسال", "error");
    } catch { toast.show("خطأ في الاتصال", "error"); }
    setSending(false);
  };

  const handleLaunch = async () => {
    if (!campaign._id) {
      toast.show("احفظ الحملة كمسودة أولاً من تبويب الكومبوزر", "error"); return;
    }
    setLaunching(true);
    try {
      const res = await fetch(`/api/email-campaigns/${campaign._id}/send`, {
        method: "POST", headers: authHeaders(),
      });
      const data = await res.json();
      if (res.ok) {
        toast.show(`✅ تم إطلاق الحملة — ${data.totalRecipients} مستلم`, "success");
        onSent();
      } else {
        toast.show(data.error || "فشل الإطلاق", "error");
      }
    } catch { toast.show("خطأ في الاتصال", "error"); }
    setLaunching(false);
  };

  const steps = ["معاينة البريد", "إرسال اختباري", "التأكيد والإطلاق"];

  return (
    <div>
      {/* Stepper */}
      <div style={{ display: "flex", alignItems: "center", marginBottom: 24, gap: 0 }}>
        {steps.map((s, i) => (
          <div key={i} style={{ display: "flex", alignItems: "center", flex: i < steps.length - 1 ? 1 : "unset" }}>
            <div
              onClick={() => setStep(i + 1)}
              style={{
                width: 36, height: 36, borderRadius: "50%", cursor: "pointer",
                background: step === i + 1 ? GOLD : step > i + 1 ? "#16a34a" : "#e2e8f0",
                color: step >= i + 1 ? "#fff" : "#94a3b8",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontWeight: 900, fontSize: 14, flexShrink: 0,
              }}
            >
              {step > i + 1 ? "✓" : i + 1}
            </div>
            <span style={{
              fontSize: 12, fontWeight: step === i + 1 ? 700 : 400,
              color: step === i + 1 ? NAVY : "#94a3b8", marginRight: 8, marginLeft: 8, whiteSpace: "nowrap",
            }}>{s}</span>
            {i < steps.length - 1 && (
              <div style={{ flex: 1, height: 2, background: step > i + 1 ? "#16a34a" : "#e2e8f0", marginLeft: 8 }} />
            )}
          </div>
        ))}
      </div>

      {/* Step 1: معاينة */}
      {step === 1 && (
        <div>
          <div style={{ background: "#fff", borderRadius: 16, padding: 24, border: "1px solid #e2e8f0", marginBottom: 16 }}>
            <h3 style={{ margin: "0 0 16px", color: NAVY }}>معاينة البريد الإلكتروني</h3>
            {campaign.htmlBody ? (
              <iframe
                srcDoc={campaign.htmlBody}
                style={{ width: "100%", height: 500, border: "1px solid #e2e8f0", borderRadius: 10 }}
                title="email-preview"
              />
            ) : (
              <div style={{ textAlign: "center", color: "#94a3b8", padding: 60 }}>
                أضف محتوى البريد في تبويب "الكومبوزر" أولاً
              </div>
            )}
          </div>
          <button onClick={() => setStep(2)} style={{
            padding: "12px 28px", borderRadius: 12, background: NAVY,
            color: "#fff", border: "none", fontSize: 14, fontWeight: 700,
            cursor: "pointer", fontFamily: "'Cairo',sans-serif",
          }}>التالي →</button>
        </div>
      )}

      {/* Step 2: اختبار */}
      {step === 2 && (
        <div style={{ background: "#fff", borderRadius: 16, padding: 24, border: "1px solid #e2e8f0" }}>
          <h3 style={{ margin: "0 0 16px", color: NAVY }}>إرسال نسخة اختبارية</h3>
          <div style={{ display: "flex", gap: 12, marginBottom: 16 }}>
            <input
              value={testEmail} onChange={e => setTestEmail(e.target.value)}
              placeholder="أدخل بريد الاختبار"
              style={{
                flex: 1, padding: "10px 14px", borderRadius: 10,
                border: "1px solid #ddd", fontSize: 14, fontFamily: "'Cairo',sans-serif", direction: "rtl",
              }}
            />
            <button onClick={handleTestSend} disabled={sending} style={{
              padding: "10px 24px", borderRadius: 10, background: GOLD,
              color: NAVY, border: "none", fontSize: 14, fontWeight: 700,
              cursor: sending ? "not-allowed" : "pointer", fontFamily: "'Cairo',sans-serif",
            }}>
              {sending ? "جاري الإرسال..." : "📨 إرسال اختبار"}
            </button>
          </div>
          <div style={{ display: "flex", gap: 12 }}>
            <button onClick={() => setStep(1)} style={{
              padding: "10px 24px", borderRadius: 10, background: "#f1f5f9",
              color: NAVY, border: "none", cursor: "pointer", fontFamily: "'Cairo',sans-serif",
            }}>← رجوع</button>
            <button onClick={() => setStep(3)} style={{
              padding: "10px 24px", borderRadius: 10, background: NAVY,
              color: "#fff", border: "none", cursor: "pointer", fontFamily: "'Cairo',sans-serif", fontWeight: 700,
            }}>التالي →</button>
          </div>
        </div>
      )}

      {/* Step 3: تأكيد */}
      {step === 3 && (
        <div style={{ background: "#fff", borderRadius: 16, padding: 24, border: "1px solid #e2e8f0" }}>
          <h3 style={{ margin: "0 0 20px", color: NAVY }}>تأكيد الإطلاق</h3>
          <div style={{ display: "grid", gap: 12, marginBottom: 24 }}>
            {[
              ["الموضوع",         campaign.subject],
              ["المُرسِل",        campaign.senderName],
              ["نوع الجمهور",    { ALL: "الكل", CONFERENCE: "المؤتمر", WORKSHOP: "الورشات" }[campaign.audienceType]],
              ["الورشات المختارة", campaign.workshopNames.join("، ") || "—"],
              ["إجمالي المستلمين", preview ? `${preview.total} مستلم` : "جاري الحساب..."],
            ].map(([k, v]) => (
              <div key={k} style={{
                display: "flex", gap: 12, padding: "10px 16px",
                background: "#f8fafc", borderRadius: 10,
              }}>
                <span style={{ color: "#64748b", fontSize: 14, minWidth: 140 }}>{k}:</span>
                <span style={{ color: NAVY, fontWeight: 700, fontSize: 14 }}>{v || "—"}</span>
              </div>
            ))}
          </div>

          <div style={{ display: "flex", gap: 12 }}>
            <button onClick={() => setStep(2)} style={{
              padding: "12px 28px", borderRadius: 12, background: "#f1f5f9",
              color: NAVY, border: "none", cursor: "pointer", fontFamily: "'Cairo',sans-serif",
            }}>← رجوع</button>
            <button onClick={handleLaunch} disabled={launching} style={{
              padding: "12px 32px", borderRadius: 12,
              background: launching ? "#94a3b8" : RED,
              color: "#fff", border: "none", fontSize: 15, fontWeight: 700,
              cursor: launching ? "not-allowed" : "pointer", fontFamily: "'Cairo',sans-serif",
            }}>
              {launching ? "جاري الإطلاق..." : "🚀 إطلاق الحملة"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════
   TAB 4: سجل الحملات
═══════════════════════════════════════════════ */
function HistoryTab({ toast }) {
  const [campaigns, setCampaigns]   = useState([]);
  const [total, setTotal]           = useState(0);
  const [page, setPage]             = useState(1);
  const [loading, setLoading]       = useState(false);
  const [selected, setSelected]     = useState(null);
  const [recipients, setRecipients] = useState([]);
  const [recLoading, setRecLoading] = useState(false);

  const load = useCallback(async (p = 1) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/email-campaigns?page=${p}&limit=15`, { headers: authHeaders() });
      const data = await res.json();
      setCampaigns(data.campaigns || []);
      setTotal(data.total || 0);
      setPage(p);
    } catch { toast.show("خطأ في تحميل الحملات", "error"); }
    setLoading(false);
  }, [toast]);

  useEffect(() => { load(); }, [load]);

  const openDetail = async (c) => {
    setSelected(c);
    setRecLoading(true);
    const res = await fetch(`/api/email-campaigns/${c.id}/recipients?limit=100`, { headers: authHeaders() });
    const data = await res.json();
    setRecipients(data.recipients || []);
    setRecLoading(false);
  };

  const handleRetry = async (id) => {
    const res = await fetch(`/api/email-campaigns/${id}/retry`, { method: "POST", headers: authHeaders() });
    const data = await res.json();
    if (res.ok) { toast.show("تمت إعادة الإرسال ✓", "success"); load(); }
    else toast.show(data.error || "خطأ", "error");
  };

  const handleDuplicate = async (id) => {
    const res = await fetch(`/api/email-campaigns/${id}/duplicate`, { method: "POST", headers: authHeaders() });
    const data = await res.json();
    if (res.ok) { toast.show("تم نسخ الحملة ✓", "success"); load(); }
    else toast.show(data.error || "خطأ", "error");
  };

  return (
    <div style={{ display: "flex", gap: 20 }}>
      {/* قائمة الحملات */}
      <div style={{ flex: 1 }}>
        <div style={{ background: "#fff", borderRadius: 16, border: "1px solid #e2e8f0", overflow: "hidden" }}>
          <div style={{ padding: "16px 20px", borderBottom: "1px solid #e2e8f0", display: "flex", justifyContent: "space-between" }}>
            <span style={{ fontWeight: 700, color: NAVY }}>سجل الحملات ({total})</span>
            <button onClick={() => load()} style={{
              padding: "4px 12px", borderRadius: 8, border: `1px solid ${NAVY}`,
              background: "transparent", color: NAVY, cursor: "pointer", fontSize: 13,
            }}>🔄 تحديث</button>
          </div>

          {loading ? (
            <div style={{ padding: 40, textAlign: "center", color: "#94a3b8" }}>جاري التحميل...</div>
          ) : campaigns.length === 0 ? (
            <div style={{ padding: 40, textAlign: "center", color: "#94a3b8" }}>لا توجد حملات بعد</div>
          ) : (
            campaigns.map(c => (
              <div
                key={c.id}
                onClick={() => openDetail(c)}
                style={{
                  padding: "14px 20px", borderBottom: "1px solid #f1f5f9",
                  cursor: "pointer", display: "flex", justifyContent: "space-between",
                  alignItems: "center",
                  background: selected?.id === c.id ? "#fffbeb" : "#fff",
                }}
              >
                <div>
                  <div style={{ fontWeight: 700, color: NAVY, fontSize: 14 }}>{c.name || c.subject}</div>
                  <div style={{ fontSize: 12, color: "#94a3b8", marginTop: 4 }}>
                    {new Date(c.createdAt).toLocaleDateString("ar-SA")}
                    {" · "}✓ {c.sentCount} · ✗ {c.failedCount}
                  </div>
                </div>
                <StatusBadge status={c.status} />
              </div>
            ))
          )}
        </div>

        {/* Pagination */}
        {total > 15 && (
          <div style={{ display: "flex", justifyContent: "center", gap: 8, marginTop: 16 }}>
            <button onClick={() => load(page - 1)} disabled={page === 1} style={{
              padding: "6px 16px", borderRadius: 8, border: "1px solid #e2e8f0",
              background: "#fff", cursor: page === 1 ? "not-allowed" : "pointer",
            }}>السابق</button>
            <span style={{ padding: "6px 16px", fontSize: 14 }}>صفحة {page}</span>
            <button onClick={() => load(page + 1)} disabled={page * 15 >= total} style={{
              padding: "6px 16px", borderRadius: 8, border: "1px solid #e2e8f0",
              background: "#fff", cursor: page * 15 >= total ? "not-allowed" : "pointer",
            }}>التالي</button>
          </div>
        )}
      </div>

      {/* تفاصيل الحملة */}
      {selected && (
        <div style={{ width: 380, background: "#fff", borderRadius: 16, border: "1px solid #e2e8f0", overflow: "hidden", alignSelf: "flex-start" }}>
          <div style={{ padding: "16px 20px", background: NAVY, display: "flex", justifyContent: "space-between" }}>
            <span style={{ color: "#fff", fontWeight: 700, fontSize: 15 }}>تفاصيل الحملة</span>
            <button onClick={() => setSelected(null)} style={{
              background: "none", border: "none", color: "#fff", cursor: "pointer", fontSize: 20,
            }}>×</button>
          </div>

          <div style={{ padding: 20 }}>
            <StatusBadge status={selected.status} />
            <div style={{ marginTop: 16, fontSize: 14 }}>
              <div style={{ color: "#94a3b8" }}>الموضوع</div>
              <div style={{ color: NAVY, fontWeight: 700, marginTop: 4 }}>{selected.subject}</div>
            </div>
            <div style={{ display: "flex", gap: 12, marginTop: 16 }}>
              {[["مُرسَل", selected.sentCount, "#16a34a"],
                ["فاشل", selected.failedCount, RED],
                ["إجمالي", selected.totalRecipients, NAVY]].map(([l, v, c]) => (
                <div key={l} style={{ flex: 1, background: "#f8fafc", borderRadius: 10, padding: "10px", textAlign: "center" }}>
                  <div style={{ color: c, fontWeight: 900, fontSize: 20 }}>{v}</div>
                  <div style={{ color: "#64748b", fontSize: 12 }}>{l}</div>
                </div>
              ))}
            </div>

            <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
              {selected.failedCount > 0 && (
                <button onClick={() => handleRetry(selected.id)} style={{
                  flex: 1, padding: "8px", borderRadius: 10, border: "none",
                  background: GOLD, color: NAVY, fontWeight: 700, cursor: "pointer",
                  fontFamily: "'Cairo',sans-serif", fontSize: 13,
                }}>🔄 إعادة الفاشلين</button>
              )}
              <button onClick={() => handleDuplicate(selected.id)} style={{
                flex: 1, padding: "8px", borderRadius: 10, border: `1px solid ${NAVY}`,
                background: "transparent", color: NAVY, fontWeight: 700, cursor: "pointer",
                fontFamily: "'Cairo',sans-serif", fontSize: 13,
              }}>📋 نسخ</button>
            </div>

            {/* جدول المستلمين */}
            <div style={{ marginTop: 20 }}>
              <div style={{ fontWeight: 700, color: NAVY, marginBottom: 10, fontSize: 14 }}>
                المستلمون ({recipients.length})
              </div>
              {recLoading ? (
                <div style={{ color: "#94a3b8", textAlign: "center", padding: 20 }}>جاري التحميل...</div>
              ) : (
                <div style={{ maxHeight: 300, overflowY: "auto" }}>
                  {recipients.map(r => (
                    <div key={r.id} style={{
                      display: "flex", justifyContent: "space-between", alignItems: "center",
                      padding: "8px 10px", borderBottom: "1px solid #f1f5f9", fontSize: 13,
                    }}>
                      <div>
                        <div style={{ color: NAVY, fontWeight: 600 }}>{r.fullName || r.email}</div>
                        <div style={{ color: "#94a3b8", fontSize: 11 }}>{r.email}</div>
                      </div>
                      <span style={{
                        fontSize: 11, padding: "2px 8px", borderRadius: 999, fontWeight: 700,
                        background: r.status === "SENT" ? "#dcfce7" : r.status === "FAILED" ? "#fee2e2" : "#f1f5f9",
                        color: r.status === "SENT" ? "#16a34a" : r.status === "FAILED" ? RED : "#64748b",
                      }}>{r.status}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════
   TAB 5: الإحصائيات
═══════════════════════════════════════════════ */
function StatsTab() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    fetch("/api/email-campaigns/stats", { headers: authHeaders() })
      .then(r => r.json())
      .then(setStats)
      .catch(() => {});
  }, []);

  if (!stats) return <div style={{ textAlign: "center", padding: 60, color: "#94a3b8" }}>جاري التحميل...</div>;

  const cards = [
    { label: "إجمالي الحملات",    value: stats.totalCampaigns,  icon: "📊", color: NAVY  },
    { label: "إجمالي المُرسَل",   value: stats.totalRecipients, icon: "📧", color: "#0369a1" },
    { label: "ناجح",              value: stats.totalSent,        icon: "✅", color: "#16a34a" },
    { label: "فاشل",              value: stats.totalFailed,      icon: "❌", color: RED   },
  ];

  return (
    <div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 16, marginBottom: 24 }}>
        {cards.map(c => (
          <div key={c.label} style={{
            background: "#fff", borderRadius: 16, padding: "24px 20px",
            border: "1px solid #e2e8f0", textAlign: "center",
          }}>
            <div style={{ fontSize: 32, marginBottom: 8 }}>{c.icon}</div>
            <div style={{ fontSize: 32, fontWeight: 900, color: c.color }}>{c.value.toLocaleString()}</div>
            <div style={{ color: "#64748b", fontSize: 14, marginTop: 4 }}>{c.label}</div>
          </div>
        ))}
      </div>

      <div style={{ background: "#fff", borderRadius: 16, border: "1px solid #e2e8f0", overflow: "hidden" }}>
        <div style={{ padding: "16px 20px", borderBottom: "1px solid #e2e8f0" }}>
          <span style={{ fontWeight: 700, color: NAVY }}>آخر 5 حملات</span>
        </div>
        {stats.recentCampaigns.length === 0 ? (
          <div style={{ padding: 40, textAlign: "center", color: "#94a3b8" }}>لا توجد حملات بعد</div>
        ) : (
          stats.recentCampaigns.map(c => (
            <div key={c.id} style={{
              padding: "14px 20px", borderBottom: "1px solid #f1f5f9",
              display: "flex", justifyContent: "space-between", alignItems: "center",
            }}>
              <div>
                <div style={{ fontWeight: 700, color: NAVY, fontSize: 14 }}>{c.name}</div>
                <div style={{ fontSize: 12, color: "#94a3b8" }}>
                  {new Date(c.createdAt).toLocaleDateString("ar-SA")}
                  {" · "}✓ {c.sentCount} · ✗ {c.failedCount}
                </div>
              </div>
              <StatusBadge status={c.status} />
            </div>
          ))
        )}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════
   الصفحة الرئيسية
═══════════════════════════════════════════════ */
export default function EmailCenterPage() {
  const auth = useAuth();
  const [activeTab, setActiveTab]   = useState("compose");
  const [campaign, setCampaign]     = useState(DEFAULT_CAMPAIGN);
  const toast = useToast();

  if (auth?.role !== "admin") {
    return (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "80vh" }}>
        <div style={{ textAlign: "center" }}>
          <div style={{ fontSize: 56 }}>🔒</div>
          <div style={{ color: NAVY, fontWeight: 900, fontSize: 20, marginTop: 16 }}>غير مصرح بالوصول</div>
        </div>
      </div>
    );
  }

  const TABS = [
    { key: "compose",    label: "إنشاء حملة",    icon: "✏️"  },
    { key: "recipients", label: "المستلمون",      icon: "👥"  },
    { key: "preview",    label: "معاينة وإرسال",  icon: "🚀"  },
    { key: "history",    label: "سجل الحملات",    icon: "📋"  },
    { key: "stats",      label: "الإحصائيات",     icon: "📊"  },
  ];

  const resetCampaign = () => {
    setCampaign(DEFAULT_CAMPAIGN);
    setActiveTab("compose");
  };

  return (
    <div style={{ padding: "24px 28px", fontFamily: "'Cairo',sans-serif", direction: "rtl", minHeight: "100vh", background: BG }}>
      <Toast toasts={toast.toasts} />

      {/* Header */}
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ margin: 0, fontSize: 24, fontWeight: 900, color: NAVY }}>
          📧 مركز البريد الإلكتروني
        </h1>
        <p style={{ margin: "4px 0 0", color: "#64748b", fontSize: 14 }}>
          إدارة وإرسال الحملات البريدية للمسجلين في المؤتمر
        </p>
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: 4, marginBottom: 24, background: "#fff", padding: 6, borderRadius: 14, border: "1px solid #e2e8f0" }}>
        {TABS.map(t => (
          <button key={t.key} onClick={() => setActiveTab(t.key)} style={{
            flex: 1, padding: "10px 8px", borderRadius: 10, border: "none",
            background: activeTab === t.key ? NAVY : "transparent",
            color: activeTab === t.key ? "#fff" : "#64748b",
            fontWeight: activeTab === t.key ? 700 : 500,
            cursor: "pointer", fontFamily: "'Cairo',sans-serif", fontSize: 13,
            display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
            transition: "all .15s",
          }}>
            <span>{t.icon}</span>
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {/* محتوى التبويب */}
      {activeTab === "compose"    && <ComposerTab   campaign={campaign} setCampaign={setCampaign} toast={toast} />}
      {activeTab === "recipients" && <RecipientsTab campaign={campaign} setCampaign={setCampaign} toast={toast} />}
      {activeTab === "preview"    && <PreviewTab    campaign={campaign} toast={toast} onSent={resetCampaign} />}
      {activeTab === "history"    && <HistoryTab    toast={toast} />}
      {activeTab === "stats"      && <StatsTab />}
    </div>
  );
}