import SEO from "../Components/SEO";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import toast, { Toaster } from "react-hot-toast";
import { QRCodeSVG } from "qrcode.react";
import { Calendar, Clock, Users, Award, AlertCircle, XCircle, CheckCircle, Upload, ChevronRight, ChevronLeft, Sparkles, ShieldCheck } from "lucide-react";
import { useAdminAuth } from "../context/AdminAuthContext";

const BACKEND_URL = import.meta.env.VITE_API_BASE_URL;
const CLOUDINARY_CLOUD = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || 'dtc2xaeaf';
const CLOUDINARY_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || 'rctcet_unsigned';

const TCET_YEARS = ["FE", "SE", "TE", "BE"];
const EXTERNAL_YEARS = ["1st Year", "2nd Year", "3rd Year", "4th Year", "Postgraduate", "Working Professional / Other"];

const formatEventDescription = (raw) => {
  if (!raw) return "";
  return String(raw)
    .replace(/\r\n/g, "\n")
    // Convert WhatsApp single-asterisk *bold* to Markdown **bold**
    .replace(/(^|[\s(>])\*([^*\n]+)\*(?=[\s).,!?:;<]|$)/g, "$1**$2**")
    // Put inline bullet points onto their own markdown list lines
    .replace(/\s*•\s+/g, "\n- ")
    // Add clean line breaks before common event metadata labels
    .replace(/\s+(?=(?:Location|Venue|Date|Time|Deadline|Team Size|Time Limit|Submission|Fees?|Entry Fee|Prize|Note)\s*:)/gi, "\n\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
};

const EventRegistration = () => {
  const { eventId } = useParams();
  const navigate = useNavigate();
  const { admin, getToken } = useAdminAuth();
  const [memberPrefilled, setMemberPrefilled] = useState(null);
  const [editingMemberDetails, setEditingMemberDetails] = useState(false);
  const [rosterSearchResults, setRosterSearchResults] = useState({});
  const [rosterSearchQuery, setRosterSearchQuery] = useState({});

  const [eventData, setEventData] = useState(null);
  const [loadingEvent, setLoadingEvent] = useState(true);
  const [eventStatus, setEventStatus] = useState("open"); // open | closed | full | inactive

  // Participant State
  const [isFromTcet, setIsFromTcet] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [paymentReceipt, setPaymentReceipt] = useState(null);
  const [uploadingReceipt, setUploadingReceipt] = useState(false);

  const [formData, setFormData] = useState({
    name: "", email: "", phone: "",
    branch: "", collegeName: "TCET", yearOfStudy: "",
    division: "", rollNumber: "",
    isMember: "No",
  });
  const [customFieldData, setCustomFieldData] = useState({});

  // Registration options
  const [wantsMembershipUpgrade, setWantsMembershipUpgrade] = useState(false);

  // Team Event State
  const [teamMembersCount, setTeamMembersCount] = useState(0);
  const [teamMembersData, setTeamMembersData] = useState([]);

  // Pagination / Conditional Routing
  const [formSections, setFormSections] = useState([]);
  const [navigationHistory, setNavigationHistory] = useState(['root']); // Stack for going back

  const currentSectionId = navigationHistory[navigationHistory.length - 1];
  const isPaymentStep = currentSectionId === 'submit';
  const currentSection = formSections.find(s => s.id === currentSectionId) || formSections[0];

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch(`${BACKEND_URL}/api/events/${encodeURIComponent(eventId)}`);
        const data = await res.json();
        if (data.error) { setEventStatus("inactive"); return; }

        setEventData(data);

        // Parse Sections
        const sections = [];

        // 1. Root Section
        const rootSection = { id: 'root', title: 'Participant Details', description: '', nextSection: '', fields: [] };
        sections.push(rootSection);

        // 2. Team Section (if applicable)
        if (data.isTeamEvent && data.maxTeamSize > 1) {
          sections.push({ id: 'team', title: 'Team Details', description: 'Please provide details of your additional team members.', nextSection: '', fields: [] });
          // Initialize minimum required team members
          const minAdditional = Math.max(0, data.minTeamSize - 1);
          setTeamMembersCount(minAdditional);
          setTeamMembersData(
            Array.from({ length: minAdditional }, () => ({
              name: '',
              phone: '',
              rotaractor: 'Non-Rotaractor',
              college: '',
              wantsUpgrade: false
            }))
          );
        }

        // 3. Custom Fields Sections
        let currentCustomSection = null;
        let hasCustomSections = false;

        (data.formFields || []).forEach((field, index) => {
          if (field.type === 'section') {
            if (currentCustomSection) sections.push(currentCustomSection);
            currentCustomSection = {
              id: field.id,
              title: field.label,
              description: field.optionInput,
              nextSection: field.nextSection,
              fields: []
            };
            hasCustomSections = true;
          } else {
            if (!currentCustomSection) {
              currentCustomSection = { id: 'custom_1', title: 'Additional Details', description: '', nextSection: '', fields: [] };
            }
            currentCustomSection.fields.push(field);
          }
        });
        if (currentCustomSection) sections.push(currentCustomSection);

        // 4. Link sequential sections if they don't have explicit routing
        for (let i = 0; i < sections.length - 1; i++) {
          if (!sections[i].nextSection) {
            sections[i].nextSection = sections[i + 1].id;
          }
        }

        setFormSections(sections);

        // Determine status
        if (!data.isActive) { setEventStatus("inactive"); return; }

        const now = new Date();
        if (data.registrationDeadline && now > new Date(data.registrationDeadline)) {
          setEventStatus("closed"); return;
        }
        if (data.registrationLimit && data.registrationCount >= parseInt(data.registrationLimit)) {
          setEventStatus("full"); return;
        }

        setEventStatus("open");
      } catch {
        setEventStatus("inactive");
      } finally {
        setLoadingEvent(false);
      }
    };

    load();
  }, [eventId]);

  useEffect(() => {
    let active = true;
    const loadMemberPrefill = async () => {
      if (!admin?.isActiveMember) {
        setMemberPrefilled(null);
        return;
      }
      try {
        const token = await getToken();
        if (!token) return;
        const res = await fetch(`${BACKEND_URL}/api/member/dashboard`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) return;
        const data = await res.json();
        if (!active || !data?.member) return;
        const m = data.member;
        setMemberPrefilled(m);
        setIsFromTcet(true);
        setFormData((prev) => ({
          ...prev,
          name: m.name || prev.name,
          email: m.email || prev.email,
          phone: m.phone || prev.phone,
          branch: m.department || prev.branch,
          collegeName: "TCET",
          yearOfStudy: m.yearOfStudy || m.year || prev.yearOfStudy,
          division: m.division || prev.division,
          rollNumber: m.rollNumber || prev.rollNumber,
          isMember: "Yes",
        }));
      } catch {
        // Non-blocking: member can still submit manually if prefill fails
      }
    };
    loadMemberPrefill();
    return () => {
      active = false;
    };
  }, [admin, getToken]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleCustomChange = (label, value) => {
    setCustomFieldData(prev => ({ ...prev, [label]: value }));
  };

  const handleTeamMemberChange = (index, field, value) => {
    setTeamMembersData(prev => {
      const copy = [...prev];
      if (!copy[index]) copy[index] = { name: '', phone: '', rotaractor: 'Non-Rotaractor', college: '', wantsUpgrade: false };
      copy[index] = { ...copy[index], [field]: value };
      return copy;
    });
  };

  const uploadFileToCloudinary = async (file) => {
    const allowedMimeTypes = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
    if (file.size > 5 * 1024 * 1024) {
      throw new Error("Attachment must be 5 MB or smaller.");
    }
    if (file.type && !allowedMimeTypes.includes(file.type)) {
      throw new Error("Only JPG, PNG, WEBP, or PDF files are allowed.");
    }
    const data = new FormData();
    data.append("file", file);
    data.append("upload_preset", CLOUDINARY_PRESET);
    const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD}/image/upload`, { method: "POST", body: data });
    const json = await res.json();
    return json.secure_url || "";
  };

  // Pricing Logic
  let calculatedTotal = 0;
  let isPaid = false;
  let upiLink = null;
  let pricingBreakdown = "";

  const hasMembershipUpgrade = eventData?.enableMembershipUpgrade && Boolean(eventData?.membershipUpgradePrice);

  if (eventData) {
    const parsePrice = (p) => {
      if (p === undefined || p === null) return 0;
      if (typeof p === 'number') return p;
      if (typeof p === 'string' && p.toLowerCase() === "free") return 0;
      const parsed = parseInt(String(p).replace(/[^0-9]/g, ''));
      return isNaN(parsed) ? 0 : parsed;
    };

    const getPriceForPerson = (isRotaractor, isTCET) => {
      if (isRotaractor) {
        return isTCET ? parsePrice(eventData.memberPrice) : parsePrice(eventData.otherCollegePrice || eventData.nonMemberPrice);
      }
      return parsePrice(eventData.nonMemberPrice);
    };

    if (eventData.isTeamEvent) {
      // Leader
      let tcetMemberCount = 0;
      let nonTcetMemberCount = 0;
      let nonMemberCount = 0;
      let upgradeCount = 0;

      if (formData.isMember === "Yes") {
        if (isFromTcet) {
          tcetMemberCount++;
          calculatedTotal += parsePrice(eventData.memberPrice);
        } else {
          nonTcetMemberCount++;
          calculatedTotal += parsePrice(eventData.otherCollegePrice || eventData.nonMemberPrice);
        }
      } else if (hasMembershipUpgrade && wantsMembershipUpgrade) {
        upgradeCount++;
        calculatedTotal += parsePrice(eventData.membershipUpgradePrice);
      } else {
        nonMemberCount++;
        calculatedTotal += parsePrice(eventData.nonMemberPrice);
      }

      // Team members
      for (let i = 0; i < teamMembersCount; i++) {
        const m = teamMembersData[i];
        if (m) {
          if (m.rotaractor === "TCET Rotaractor" || m.rotaractor === "Yes") {
            tcetMemberCount++;
            calculatedTotal += parsePrice(eventData.memberPrice);
          } else if (m.rotaractor === "Non-TCET Rotaractor") {
            nonTcetMemberCount++;
            calculatedTotal += parsePrice(eventData.otherCollegePrice || eventData.nonMemberPrice);
          } else if (m.wantsUpgrade && hasMembershipUpgrade) {
            upgradeCount++;
            calculatedTotal += parsePrice(eventData.membershipUpgradePrice);
          } else {
            nonMemberCount++;
            calculatedTotal += parsePrice(eventData.nonMemberPrice);
          }
        }
      }

      const totalPeople = tcetMemberCount + nonTcetMemberCount + nonMemberCount + upgradeCount;
      const isFullTeam = totalPeople === eventData.maxTeamSize;
      const allNonMembers = (nonMemberCount + upgradeCount) === eventData.maxTeamSize && upgradeCount === 0;

      const bulkPrice = parsePrice(eventData.bulkTeamPrice);
      if (bulkPrice > 0 && isFullTeam && allNonMembers) {
        calculatedTotal = bulkPrice;
        pricingBreakdown = `Full Team Non-Member Bulk Discount Applied (₹${bulkPrice})`;
      } else {
        const parts = [];
        if (tcetMemberCount > 0) parts.push(`${tcetMemberCount}x TCET Member`);
        if (nonTcetMemberCount > 0) parts.push(`${nonTcetMemberCount}x Non-TCET Rotaractor`);
        if (upgradeCount > 0) parts.push(`${upgradeCount}x Member Upgrade Combo`);
        if (nonMemberCount > 0) parts.push(`${nonMemberCount}x Non-Member`);
        pricingBreakdown = parts.join(", ");
      }
    } else {
      // Solo
      if (formData.isMember === "Yes") {
        calculatedTotal = getPriceForPerson(true, isFromTcet);
        pricingBreakdown = isFromTcet ? "TCET Member Price" : "Non-TCET Rotaractor Price";
      } else if (hasMembershipUpgrade && wantsMembershipUpgrade) {
        calculatedTotal = parsePrice(eventData.membershipUpgradePrice);
        pricingBreakdown = `Event + Membership Combo Applied (₹${calculatedTotal})`;
      } else {
        calculatedTotal = getPriceForPerson(false, isFromTcet);
        pricingBreakdown = "Non-Member Price";
      }
    }

    isPaid = calculatedTotal > 0;
    if (isPaid && eventData.upiId) {
      upiLink = `upi://pay?pa=${eventData.upiId}&pn=Rotaract+Club+TCET&am=${calculatedTotal}&cu=INR&tn=${encodeURIComponent(eventData.eventName)}`;
    }
  }

  const navigateNext = (e) => {
    e.preventDefault();
    if (isPaymentStep) return handleSubmit(e);

    // Form validation check
    const form = e.target.closest('form');
    if (form && !form.checkValidity()) {
      form.reportValidity();
      return;
    }

    // Determine next section ID
    let target = 'submit';

    // Check conditional routing on fields first (last matched field wins)
    let routingFound = null;
    currentSection.fields.forEach(field => {
      if (['radio', 'dropdown'].includes(field.type) && field.conditionalRouting) {
        const val = customFieldData[field.label];
        if (val && field.conditionalRouting[val]) {
          routingFound = field.conditionalRouting[val];
        }
      }
    });

    if (routingFound) {
      target = routingFound;
    } else if (currentSection.nextSection) {
      target = currentSection.nextSection;
    } else {
      const idx = formSections.findIndex(s => s.id === currentSection.id);
      if (idx !== -1 && idx < formSections.length - 1) {
        target = formSections[idx + 1].id;
      }
    }

    setNavigationHistory(prev => [...prev, target]);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateBack = () => {
    setNavigationHistory(prev => prev.slice(0, -1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Only validate if it's not the payment step, or if it is the payment step, ensure receipt is provided if needed
    if (isPaid && !paymentReceipt) {
      toast.error("Please upload a payment receipt.");
      return;
    }

    setIsSubmitting(true);

    try {
      let receiptUrl = "";
      if (isPaid && paymentReceipt) {
        toast.loading("Uploading receipt...", { id: "receipt" });
        setUploadingReceipt(true);
        receiptUrl = await uploadFileToCloudinary(paymentReceipt);
        setUploadingReceipt(false);
        toast.dismiss("receipt");
      }

      const payload = {
        action: "submit",
        id: eventId,
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        isFromTcet: eventData.externalAllowed ? (isFromTcet ? "Yes" : "No") : "Yes",
        branch: isFromTcet ? formData.branch : "",
        collegeName: !isFromTcet ? formData.collegeName : "TCET",
        yearOfStudy: formData.yearOfStudy,
        division: isFromTcet ? formData.division : "",
        rollNumber: isFromTcet ? formData.rollNumber : "",
        isMember: formData.isMember,
        membershipUpgrade: (formData.isMember !== "Yes" && wantsMembershipUpgrade && hasMembershipUpgrade) ? "Yes" : "No",
        "Membership Upgrade?": (formData.isMember !== "Yes" && wantsMembershipUpgrade && hasMembershipUpgrade) ? "Yes" : "No",
        receiptUrl,
      };

      if (eventData?.isTeamEvent) {
        for (let i = 0; i < teamMembersCount; i++) {
          const member = teamMembersData[i] || { name: '', phone: '', rotaractor: 'Non-Rotaractor', college: '', wantsUpgrade: false };
          payload[`Member ${i + 1} Rotaractor?`] = member.rotaractor;
          if (member.rotaractor === 'TCET Rotaractor' && member.memberId) {
            payload[`Member ${i + 1} MemberId`] = member.memberId;
          } else {
            payload[`Member ${i + 1} Name`] = member.name;
            payload[`Member ${i + 1} Phone`] = member.phone;
          }
          if (member.college) {
            payload[`Member ${i + 1} College / Club`] = member.college;
          }
          if (member.rotaractor === 'Non-Rotaractor' && member.wantsUpgrade && hasMembershipUpgrade) {
            payload[`Member ${i + 1} Membership Upgrade?`] = "Yes";
          }
        }
      }

      // Handle custom fields (including files)
      for (const section of formSections) {
        for (const field of section.fields) {
          const val = customFieldData[field.label];

          if (field.type === 'file' && val instanceof File) {
            toast.loading(`Uploading ${field.label}...`, { id: `upload-${field.label}` });
            payload[field.label] = await uploadFileToCloudinary(val);
            toast.dismiss(`upload-${field.label}`);
          } else {
            payload[field.label] = val || "";
          }
        }
      }

      const authToken = admin ? await getToken() : null;
      const headers = {
        "Content-Type": "application/json",
        "Idempotency-Key": `${eventId}-${formData.email.trim().toLowerCase()}-${teamMembersCount}`,
      };
      if (authToken) {
        headers.Authorization = `Bearer ${authToken}`;
      }

      const res = await fetch(`${BACKEND_URL}/api/events/${encodeURIComponent(eventId)}/register`, {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
      });
      const result = await res.json();

      if (result.success) {
        toast.success("Registration submitted successfully!");
        setEventStatus("success");
      } else if (result.reason === "FORM_FULL") {
        setEventStatus("full");
        toast.error("Registrations are now full!");
      } else {
        throw new Error(result.error || "Unknown error");
      }
    } catch (err) {
      toast.error("Submission failed. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // ── Loading ──
  if (loadingEvent) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // ── Closed / Full / Inactive banners ──
  const statusScreens = {
    inactive: { icon: XCircle, color: "text-danger", bg: "bg-danger/10 border-danger/20", title: "Event Not Found", desc: "This event is no longer available." },
    closed: { icon: AlertCircle, color: "text-warning", bg: "bg-warning/10 border-warning/20", title: "Registration Closed", desc: `The registration deadline for ${eventData?.eventName} has passed.` },
    full: { icon: Users, color: "text-warning", bg: "bg-warning/10 border-warning/20", title: "Registrations Full", desc: `All ${eventData?.registrationLimit} spots for ${eventData?.eventName} have been filled.` },
    success: { icon: CheckCircle, color: "text-primary", bg: "bg-primary/10 border-primary/20", title: "Registration Successful", desc: eventData?.submitMessage || "Thank you for registering! We have received your details." },
  };

  if (eventStatus !== "open") {
    const s = statusScreens[eventStatus] || statusScreens.inactive;
    const Icon = s.icon;
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background px-4 text-center">
        <SEO title={s.title} />
        <div className={`inline-flex flex-col items-center gap-4 p-10 rounded-3xl border ${s.bg} backdrop-blur-xl`}>
          <Icon className={s.color} size={56} />
          <h2 className="text-2xl font-black text-foreground">{s.title}</h2>
          {eventStatus === "success" ? (
            <div className="text-foreground/80 max-w-md text-left text-sm leading-relaxed">
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                  a: ({ node, ...props }) => <a className="text-primary hover:underline font-bold" {...props} target="_blank" rel="noopener noreferrer" />,
                  p: ({ node, ...props }) => <p className="mb-3 last:mb-0" {...props} />,
                  h1: ({ node, ...props }) => <h1 className="text-xl font-bold mt-4 mb-2 text-foreground" {...props} />,
                  h2: ({ node, ...props }) => <h2 className="text-lg font-bold mt-3 mb-2 text-foreground" {...props} />,
                  h3: ({ node, ...props }) => <h3 className="text-base font-bold mt-2 mb-1 text-foreground" {...props} />,
                  ul: ({ node, ...props }) => <ul className="list-disc pl-5 mb-3" {...props} />,
                  ol: ({ node, ...props }) => <ol className="list-decimal pl-5 mb-3" {...props} />,
                  strong: ({ node, ...props }) => <strong className="font-bold text-foreground" {...props} />,
                  blockquote: ({ node, ...props }) => <blockquote className="border-l-4 border-primary/50 pl-3 italic text-foreground/70 my-3" {...props} />,
                }}
              >
                {s.desc}
              </ReactMarkdown>
            </div>
          ) : (
            <p className="text-foreground/60 max-w-xs">{s.desc}</p>
          )}
          <Link to="/events" className="mt-4 px-6 py-2 bg-primary/20 text-primary font-bold hover:bg-primary/30 transition-colors rounded-full">← Browse all events</Link>
        </div>
      </div>
    );
  }

  const handleRosterSearch = async (idx, q) => {
    setRosterSearchQuery((prev) => ({ ...prev, [idx]: q }));
    if (!admin?.isActiveMember || String(q || "").trim().length < 2) {
      setRosterSearchResults((prev) => ({ ...prev, [idx]: [] }));
      return;
    }
    try {
      const token = await getToken();
      if (!token) return;
      const res = await fetch(`${BACKEND_URL}/api/member/roster-search?q=${encodeURIComponent(q.trim())}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const data = await res.json();
      setRosterSearchResults((prev) => ({ ...prev, [idx]: Array.isArray(data.members) ? data.members : [] }));
    } catch {
      // Ignore transient search errors
    }
  };

  const yearOptions = isFromTcet ? TCET_YEARS : EXTERNAL_YEARS;

  const nonSectionCustomFields = (eventData?.formFields || []).filter((f) => f.type !== "section");
  const isOneClickEligible = Boolean(
    admin?.isActiveMember &&
      eventData &&
      !eventData.isTeamEvent &&
      nonSectionCustomFields.length === 0
  );

  const quickMemberPrice = (() => {
    const raw = String(eventData?.memberPrice ?? "0").trim();
    if (!raw || raw.toLowerCase() === "free") return 0;
    const n = Number(raw);
    return Number.isFinite(n) && n > 0 ? n : 0;
  })();
  const quickIsPaid = quickMemberPrice > 0;
  const quickUpiLink =
    quickIsPaid && eventData?.upiId
      ? `upi://pay?pa=${eventData.upiId}&pn=Rotaract+Club+TCET&am=${quickMemberPrice}&cu=INR&tn=${encodeURIComponent(eventData.eventName)}`
      : "";

  const handleQuickRegister = async (e) => {
    e.preventDefault();
    if (!admin?.isActiveMember || !eventData) return;
    if (quickIsPaid && !paymentReceipt) {
      toast.error("Please upload payment receipt first.");
      return;
    }

    setIsSubmitting(true);
    try {
      let receiptUrl = "";
      if (quickIsPaid && paymentReceipt) {
        toast.loading("Uploading receipt...", { id: "quick-receipt" });
        setUploadingReceipt(true);
        receiptUrl = await uploadFileToCloudinary(paymentReceipt);
        setUploadingReceipt(false);
        toast.dismiss("quick-receipt");
      }

      const token = await getToken();
      if (!token) throw new Error("Please sign in again.");

      const res = await fetch(`${BACKEND_URL}/api/events/${encodeURIComponent(eventId)}/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
          "Idempotency-Key": `${eventId}-${(admin.email || "").trim().toLowerCase()}-quick`,
        },
        body: JSON.stringify({
          action: "submit",
          id: eventId,
          quickRegister: true,
          receiptUrl,
        }),
      });
      const result = await res.json();
      if (result.success) {
        toast.success("1-Click Member Registration confirmed!");
        setEventStatus("success");
      } else if (result.reason === "FORM_FULL") {
        setEventStatus("full");
        toast.error("Registrations are now full!");
      } else {
        throw new Error(result.error || "Unknown error");
      }
    } catch (err) {
      toast.error(err.message || "Quick registration failed. Please use the full form below.");
    } finally {
      setIsSubmitting(false);
      setUploadingReceipt(false);
    }
  };

  return (
    <div className="min-h-screen bg-background transition-colors py-12 px-4 flex justify-center pt-24 pb-20">
      <SEO title={`Register — ${eventData.eventName}`} description={eventData.eventDescription} />
      <Toaster />

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-5 gap-8"
      >
        {/* ── Left: Event Details ── */}
        <div className="md:col-span-2">
          <div className="sticky top-24 bg-white/10 dark:bg-black/30 backdrop-blur-2xl rounded-3xl overflow-hidden shadow-2xl border border-white/20 dark:border-white/10">
            {eventData.eventImage && <img src={eventData.eventImage} alt={eventData.eventName} className="w-full h-48 object-cover" />}
            <div className="p-6 flex flex-col gap-3">
              <span className="inline-block bg-primary/10 text-primary px-3 py-1 border border-primary/20 rounded-full text-xs font-bold uppercase tracking-wider w-fit">
                {eventData.avenue}
              </span>
              <h2 className="text-xl font-black text-foreground">{eventData.eventName}</h2>
              <div className="text-foreground/75 text-sm leading-relaxed space-y-2">
                <ReactMarkdown
                  remarkPlugins={[remarkGfm]}
                  components={{
                    p: ({ ...props }) => <p className="mb-2 last:mb-0" {...props} />,
                    ul: ({ ...props }) => <ul className="list-disc pl-4 space-y-1 my-1.5" {...props} />,
                    ol: ({ ...props }) => <ol className="list-decimal pl-4 space-y-1 my-1.5" {...props} />,
                    strong: ({ ...props }) => <strong className="font-bold text-foreground" {...props} />,
                    a: ({ ...props }) => <a className="text-primary hover:underline font-semibold" {...props} target="_blank" rel="noopener noreferrer" />,
                  }}
                >
                  {formatEventDescription(eventData.eventDescription)}
                </ReactMarkdown>
              </div>

              <div className="border-t border-white/10 dark:border-white/5 pt-3 flex flex-col gap-2 text-sm text-foreground/60">
                <div className="flex items-center gap-2"><Calendar size={13} />{eventData.date}</div>
                <div className="flex items-center gap-2"><Clock size={13} />{eventData.startTime} – {eventData.endTime}</div>
                {eventData.hours && <div className="flex items-center gap-2"><Award size={13} />{eventData.hours} AICTE hrs</div>}
              </div>

              <div className="border-t border-white/10 dark:border-white/5 pt-3">
                <div className="flex justify-between text-sm">
                  <span className="text-foreground/60">TCET Member Fee</span>
                  <span className="font-bold text-primary">{eventData.memberPrice === "Free" ? "Free" : `₹${eventData.memberPrice}`}</span>
                </div>
                {(eventData.externalAllowed || eventData.otherCollegePrice) && (
                  <div className="flex justify-between text-sm mt-1">
                    <span className="text-foreground/60">Non-TCET Rotaractor Fee</span>
                    <span className="font-bold text-primary">{(!eventData.otherCollegePrice || eventData.otherCollegePrice === "Free") ? (eventData.nonMemberPrice === "Free" ? "Free" : `₹${eventData.nonMemberPrice}`) : `₹${eventData.otherCollegePrice}`}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm mt-1">
                  <span className="text-foreground/60">Non-Member Fee</span>
                  <span className="font-bold text-primary">{eventData.nonMemberPrice === "Free" ? "Free" : `₹${eventData.nonMemberPrice}`}</span>
                </div>
                {hasMembershipUpgrade && (
                  <div className="flex justify-between text-sm mt-1">
                    <span className="text-foreground/60">Member Upgrade Combo</span>
                    <span className="font-bold text-primary">{eventData.membershipUpgradePrice === "Free" ? "Free" : `₹${eventData.membershipUpgradePrice}`}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* ── Right: Form ── */}
        <div className="md:col-span-3 space-y-5">
          {/* Member Identity Banner */}
          {admin?.isActiveMember ? (
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <ShieldCheck size={18} className="text-emerald-500 shrink-0" />
                <div>
                  <p className="text-sm font-bold text-foreground">
                    Signed in as Verified Member: {memberPrefilled?.name || admin.name || admin.email}
                  </p>
                  <p className="text-xs text-foreground/65">
                    Verified RCTCET Member pricing enabled.
                  </p>
                </div>
              </div>
              <Link to="/member" className="text-xs font-bold text-primary hover:underline">
                Member Portal →
              </Link>
            </div>
          ) : (
            <div className="rounded-2xl border border-primary/25 bg-primary/10 p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-foreground">
                  Are you an official RCTCET Member?
                </p>
                <p className="text-xs text-foreground/65">
                  Sign in for 1-click registration &amp; verified member pricing, or continue below as a Guest.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Link
                  to={`/login?returnTo=${encodeURIComponent(`/event/${eventId}`)}`}
                  className="px-3.5 py-1.5 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary/90 transition-colors"
                >
                  Member Sign In
                </Link>
                <Link
                  to={`/login?tab=activate&returnTo=${encodeURIComponent(`/event/${eventId}`)}`}
                  className="px-3 py-1.5 rounded-xl border border-primary/30 text-foreground text-xs font-semibold hover:bg-primary/10 transition-colors"
                >
                  Activate
                </Link>
              </div>
            </div>
          )}

          {/* Instant 1-Click Registration Card for Eligible Active Members */}
          {isOneClickEligible && (
            <form
              onSubmit={handleQuickRegister}
              className="rounded-3xl border border-primary/30 bg-white/15 dark:bg-black/35 backdrop-blur-2xl p-6 shadow-xl space-y-4"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Sparkles size={18} className="text-primary" />
                  <h3 className="text-base sm:text-lg font-black text-foreground">
                    1-Click Member Registration
                  </h3>
                </div>
                <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-primary text-white">
                  {quickIsPaid ? `₹${quickMemberPrice}` : "Free"}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs bg-white/10 dark:bg-black/25 rounded-2xl p-3.5 border border-white/10">
                <div>
                  <span className="text-foreground/50 block">Registering As</span>
                  <span className="font-bold text-foreground">{formData.name || "—"}</span>
                </div>
                <div>
                  <span className="text-foreground/50 block">Account Email</span>
                  <span className="font-bold text-foreground truncate block">{formData.email || "—"}</span>
                </div>
              </div>

              {quickIsPaid && (
                <div className="p-4 rounded-2xl border border-white/20 bg-white/10 dark:bg-black/20 space-y-3">
                  <p className="text-xs font-semibold text-foreground">
                    Verified Member Fee: ₹{quickMemberPrice} — Scan UPI QR &amp; attach receipt to complete 1-Click Registration:
                  </p>
                  {quickUpiLink && (
                    <div className="bg-white p-2.5 rounded-xl w-fit shadow">
                      <QRCodeSVG value={quickUpiLink} size={120} />
                    </div>
                  )}
                  <input
                    type="file"
                    accept="image/*,.pdf"
                    required
                    disabled={uploadingReceipt || isSubmitting}
                    onChange={(e) => setPaymentReceipt(e.target.files[0])}
                    className={`${inputCls} file:mr-3 file:py-1.5 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-bold file:bg-primary file:text-white`}
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting || uploadingReceipt}
                className="w-full bg-primary hover:bg-primary/90 disabled:opacity-60 text-white font-black py-3.5 rounded-xl transition-all shadow-lg shadow-primary/20 uppercase tracking-wider text-sm"
              >
                {isSubmitting ? "Submitting 1-Click Registration..." : "1-Click Register as Member"}
              </button>
            </form>
          )}

          {!isOneClickEligible && (
          <form onSubmit={navigateNext} className="bg-white/10 dark:bg-black/30 backdrop-blur-2xl rounded-3xl p-6 sm:p-8 shadow-2xl border border-white/20 dark:border-white/10">
            <AnimatePresence mode="wait">

              {/* PAYMENT STEP */}
              {isPaymentStep && (
                <motion.div
                  key="payment"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="flex flex-col gap-4"
                >
                  <h3 className="text-xl font-black text-foreground mb-2 border-b border-white/10 pb-4 uppercase tracking-wider">Final Step</h3>

                  {isPaid ? (
                    <div className="p-5 rounded-2xl border border-white/20 dark:border-white/10 bg-white/10 dark:bg-black/20">
                      <h4 className="font-black text-foreground mb-1">Payment — ₹{calculatedTotal}</h4>
                      {pricingBreakdown && <p className="text-sm font-semibold text-primary mb-1">{pricingBreakdown}</p>}
                      <p className="text-sm text-foreground/50 mb-4">Scan the QR code below to pay via UPI</p>
                      {upiLink && (
                        <div className="bg-white p-3 rounded-xl w-fit mx-auto mb-4 shadow-md">
                          <QRCodeSVG value={upiLink} size={160} />
                        </div>
                      )}
                      <p className="text-xs text-center text-foreground/40 mb-4">Works with GPay, PhonePe, Paytm & all UPI apps</p>
                      <label className={labelCls}>Upload Payment Receipt *</label>
                      <input
                        type="file"
                        accept="image/*,.pdf"
                        required
                        disabled={uploadingReceipt || isSubmitting}
                        onChange={e => setPaymentReceipt(e.target.files[0])}
                        className={`${inputCls} file:mr-3 file:py-1.5 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-bold file:bg-primary file:text-white hover:file:bg-primary/90`}
                      />
                    </div>
                  ) : (
                    <div className="p-8 text-center bg-primary/10 border border-primary/20 rounded-2xl">
                      <CheckCircle className="mx-auto text-primary mb-4" size={48} />
                      <h4 className="text-xl font-bold text-foreground">You're all set!</h4>
                      <p className="text-foreground/60 text-sm mt-2">This event is completely free. Click submit below to confirm your registration.</p>
                    </div>
                  )}

                  <div className="flex gap-3 mt-6">
                    <button type="button" onClick={navigateBack} className="px-5 py-4 border border-white/20 rounded-xl text-sm font-bold text-foreground hover:bg-white/5 transition-colors flex items-center justify-center flex-1">
                      <ChevronLeft size={16} className="mr-1" /> Back
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmitting || uploadingReceipt}
                      className="bg-primary hover:bg-primary/90 disabled:opacity-60 disabled:cursor-not-allowed text-white font-black py-4 px-5 rounded-xl transition-all shadow-lg shadow-primary/20 uppercase tracking-widest text-sm flex items-center justify-center flex-[2]"
                    >
                      {isSubmitting ? (
                        <span className="flex items-center gap-2"><span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Submitting...</span>
                      ) : "Confirm & Register"}
                    </button>
                  </div>
                </motion.div>
              )}

              {/* REGULAR STEP */}
              {!isPaymentStep && currentSection && (
                <motion.div
                  key={currentSection.id}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="flex flex-col gap-4"
                >
                  <h3 className="text-xl font-black text-foreground border-b border-white/10 pb-4 tracking-wider">
                    {currentSection.title}
                  </h3>
                  {currentSection.description && (
                    <p className="text-sm text-foreground/60 mb-2">{currentSection.description}</p>
                  )}

                  {/* Standard Form Fields only on root section */}
                  {currentSection.id === 'root' && (
                    <>
                      {admin?.isActiveMember && memberPrefilled && !editingMemberDetails && formData.name && formData.email && formData.phone && formData.branch && formData.yearOfStudy ? (
                        <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/5 p-4 space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                              Member Profile Auto-Filled
                            </span>
                            <button
                              type="button"
                              onClick={() => setEditingMemberDetails(true)}
                              className="text-xs font-semibold text-primary hover:underline"
                            >
                              Edit details
                            </button>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                            <div>
                              <span className="text-foreground/50 block">Registering As</span>
                              <span className="font-semibold text-foreground">{formData.name}</span>
                            </div>
                            <div>
                              <span className="text-foreground/50 block">Account Email</span>
                              <span className="font-semibold text-foreground truncate block">{formData.email}</span>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <>
                          {admin?.isActiveMember && editingMemberDetails && (
                            <div className="flex justify-end">
                              <button
                                type="button"
                                onClick={() => setEditingMemberDetails(false)}
                                className="text-xs font-semibold text-primary hover:underline"
                              >
                                Collapse pre-filled profile
                              </button>
                            </div>
                          )}

                          {/* External toggle */}
                          {!admin?.isActiveMember && eventData.externalAllowed && (
                            <div className="flex gap-3 p-4 rounded-2xl border border-white/20 dark:border-white/10 bg-white/10 dark:bg-black/20 mb-2">
                              <span className="text-sm font-semibold text-foreground/70 mr-1">Are you from TCET?</span>
                              {["Yes", "No"].map(v => (
                                <button
                                  key={v}
                                  type="button"
                                  onClick={() => { setIsFromTcet(v === "Yes"); setFormData(p => ({ ...p, yearOfStudy: "", collegeName: v === "Yes" ? "TCET" : "" })); }}
                                  className={`px-4 py-1.5 rounded-full text-sm font-bold border transition-all ${isFromTcet === (v === "Yes") ? "bg-primary text-white border-primary" : "bg-transparent text-foreground/60 border-white/20"}`}
                                >
                                  {v}
                                </button>
                              ))}
                            </div>
                          )}

                          <div className="relative flex flex-col mb-2">
                            <label className={labelCls}>
                              Full Name *
                            </label>
                            <input
                              type="text"
                              name="name"
                              value={formData.name}
                              onChange={handleChange}
                              className={inputCls}
                              required
                              autoComplete="name"
                            />
                          </div>

                          <Input label="Email Address *" name="email" type="email" value={formData.email} onChange={handleChange} required />
                          <Input label="Phone Number *" name="phone" type="tel" value={formData.phone} onChange={handleChange} required />

                          {isFromTcet
                            ? <Input label="Branch / Department *" name="branch" value={formData.branch} onChange={handleChange} required />
                            : <Input label="College / Organization Name *" name="collegeName" value={formData.collegeName} onChange={handleChange} placeholder="e.g. TCET, TCS, or Freelance" required />
                          }

                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <label className={labelCls}>Year of Study *</label>
                              <select name="yearOfStudy" value={formData.yearOfStudy} onChange={handleChange} required className={inputCls}>
                                <option value="">Select Year</option>
                                {yearOptions.map(y => <option key={y} value={y}>{y}</option>)}
                              </select>
                            </div>
                            {isFromTcet && <Input label="Division" name="division" value={formData.division} onChange={handleChange} />}
                          </div>

                          {isFromTcet && <Input label="Roll Number" name="rollNumber" value={formData.rollNumber} onChange={handleChange} />}

                          <div>
                            <label className={labelCls}>Rotaract Member? *</label>
                            {admin?.isActiveMember ? (
                              <div className="p-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-xs font-bold text-foreground">
                                Verified Active RCTCET Member (Applied automatically)
                              </div>
                            ) : isFromTcet ? (
                              <div className="p-3 rounded-xl border border-white/15 bg-white/5 text-xs text-foreground/75">
                                Guest / Non-Member Pricing (RCTCET members must{' '}
                                <Link to={`/login?returnTo=${encodeURIComponent(`/event/${eventId}`)}`} className="text-primary font-bold underline">
                                  sign in
                                </Link>{' '}
                                for verified member discounts.)
                              </div>
                            ) : (
                              <select name="isMember" value={formData.isMember} onChange={handleChange} required className={inputCls}>
                                <option value="No">Not a member</option>
                                <option value="Yes">Yes, I am a Non-TCET Rotaract member</option>
                              </select>
                            )}
                          </div>
                        </>
                      )}

                      {!admin?.isActiveMember && formData.isMember === "No" && hasMembershipUpgrade && (
                        <div className="p-4 rounded-2xl border border-primary/30 bg-primary/10 flex flex-col gap-2.5 shadow-sm mt-1">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <h4 className="text-sm font-bold text-foreground flex items-center gap-1.5">
                                ✨ Become an Official Rotaract Member with this event!
                              </h4>
                              <p className="text-xs text-foreground/70 mt-1">
                                Get event entry PLUS official RC TCET annual membership, member discounts on all future events, official badge, certificates & AICTE activity points!
                              </p>
                            </div>
                            <span className="bg-primary text-white text-xs font-black px-2.5 py-1 rounded-full whitespace-nowrap shadow-sm">
                              ₹{eventData.membershipUpgradePrice} Combo
                            </span>
                          </div>
                          <label className="flex items-center gap-2.5 mt-1 cursor-pointer bg-white/20 dark:bg-black/20 p-2.5 rounded-xl border border-white/20 hover:bg-white/30 transition-all">
                            <input
                              type="checkbox"
                              checked={wantsMembershipUpgrade}
                              onChange={(e) => setWantsMembershipUpgrade(e.target.checked)}
                              className="w-4 h-4 accent-primary rounded cursor-pointer"
                            />
                            <span className="text-xs font-bold text-foreground">
                              Yes! Upgrade me to Member + Event Combo for ₹{eventData.membershipUpgradePrice}
                            </span>
                          </label>
                        </div>
                      )}
                    </>
                  )}

                  {/* Team Members Section */}
                  {currentSection.id === 'team' && eventData && (
                    <div className="flex flex-col gap-6">
                      <div className="p-4 rounded-2xl border border-primary/20 bg-primary/5">
                        <label className={labelCls}>How many additional team members are you registering? (Excluding yourself)</label>
                        <select
                          className={inputCls}
                          value={teamMembersCount}
                          onChange={(e) => {
                            const count = parseInt(e.target.value) || 0;
                            setTeamMembersCount(count);
                            setTeamMembersData(prev => {
                              const newData = [...prev];
                              while (newData.length < count) {
                                newData.push({ name: '', phone: '', rotaractor: 'Non-Rotaractor', college: '', wantsUpgrade: false });
                              }
                              return newData.slice(0, count);
                            });
                          }}
                        >
                          {Array.from(
                            { length: (eventData.maxTeamSize - 1) - Math.max(0, eventData.minTeamSize - 1) + 1 },
                            (_, i) => i + Math.max(0, eventData.minTeamSize - 1)
                          ).map(num => (
                            <option key={num} value={num}>{num} {num === 1 ? 'Member' : 'Members'}</option>
                          ))}
                        </select>
                        <p className="text-xs text-foreground/50 mt-2">
                          Min required: {Math.max(0, eventData.minTeamSize - 1)} | Max allowed: {eventData.maxTeamSize - 1}
                        </p>
                      </div>

                      {teamMembersData.slice(0, teamMembersCount).map((member, idx) => (
                        <div key={idx} className="p-5 rounded-2xl border border-white/10 bg-white/5 dark:bg-black/20 flex flex-col gap-4">
                          <h4 className="font-bold text-primary tracking-wide">Team Member {idx + 1}</h4>
                          <div>
                            <label className={labelCls}>Member {idx + 1} Membership Status *</label>
                            <select
                              name={`member_${idx}_rotaractor`}
                              value={member.rotaractor || "Non-Rotaractor"}
                              onChange={(e) => {
                                handleTeamMemberChange(idx, 'rotaractor', e.target.value);
                                handleTeamMemberChange(idx, 'memberId', '');
                              }}
                              required
                              className={inputCls}
                            >
                              <option value="Non-Rotaractor">Non-Rotaractor</option>
                              <option value="TCET Rotaractor">TCET Rotaractor</option>
                              <option value="Non-TCET Rotaractor">Non-TCET Rotaractor</option>
                            </select>
                          </div>

                          {admin?.isActiveMember && member.rotaractor === 'TCET Rotaractor' ? (
                            member.memberId ? (
                              <div className="p-3.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 flex items-center justify-between gap-2 text-xs">
                                <div>
                                  <p className="font-bold text-foreground">{member.name}</p>
                                  <p className="text-foreground/70">
                                    {[member.branch, member.rollNumber ? `Roll ${member.rollNumber}` : ''].filter(Boolean).join(' · ') || 'Verified RCTCET Member'}
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    handleTeamMemberChange(idx, 'memberId', '');
                                    handleTeamMemberChange(idx, 'name', '');
                                  }}
                                  className="text-primary font-semibold hover:underline"
                                >
                                  Change
                                </button>
                              </div>
                            ) : (
                              <div className="space-y-2">
                                <label className={labelCls}>Search RCTCET Member (Name or Roll No) *</label>
                                <input
                                  type="text"
                                  value={rosterSearchQuery[idx] || ''}
                                  onChange={(e) => handleRosterSearch(idx, e.target.value)}
                                  placeholder="Type at least 2 letters..."
                                  className={inputCls}
                                />
                                {(rosterSearchQuery[idx] || '').trim().length >= 2 && (rosterSearchResults[idx] || []).length > 0 && (
                                  <div className="rounded-xl border border-white/15 bg-background/95 divide-y divide-white/10 max-h-48 overflow-y-auto">
                                    {rosterSearchResults[idx].map((m) => (
                                      <button
                                        key={m.memberId}
                                        type="button"
                                        onClick={() => {
                                          handleTeamMemberChange(idx, 'memberId', m.memberId);
                                          handleTeamMemberChange(idx, 'name', m.name);
                                          handleTeamMemberChange(idx, 'branch', m.branch);
                                          handleTeamMemberChange(idx, 'rollNumber', m.rollNumber);
                                          setRosterSearchResults((prev) => ({ ...prev, [idx]: [] }));
                                          setRosterSearchQuery((prev) => ({ ...prev, [idx]: '' }));
                                        }}
                                        className="w-full text-left px-3.5 py-2.5 text-xs hover:bg-primary/10 transition-colors"
                                      >
                                        <span className="font-bold text-foreground block">{m.name}</span>
                                        <span className="text-foreground/60">
                                          {[m.branch || 'TCET', m.rollNumber ? `Roll ${m.rollNumber}` : ''].filter(Boolean).join(' · ')}
                                        </span>
                                      </button>
                                    ))}
                                  </div>
                                )}
                              </div>
                            )
                          ) : (
                            <>
                              <Input
                                label={`Member ${idx + 1} Full Name *`}
                                name={`member_${idx}_name`}
                                value={member.name}
                                onChange={(e) => handleTeamMemberChange(idx, 'name', e.target.value)}
                                required
                              />
                              <Input
                                label={`Member ${idx + 1} Phone Number *`}
                                name={`member_${idx}_phone`}
                                type="tel"
                                value={member.phone}
                                onChange={(e) => handleTeamMemberChange(idx, 'phone', e.target.value)}
                                required
                              />
                            </>
                          )}
                          {member.rotaractor === 'Non-TCET Rotaractor' && (
                            <Input
                              label={`Member ${idx + 1} College / Club / Organization Name`}
                              name={`member_${idx}_college`}
                              value={member.college || ''}
                              onChange={(e) => handleTeamMemberChange(idx, 'college', e.target.value)}
                              placeholder="e.g. RC Mumbai / College / Company Name"
                            />
                          )}
                          {member.rotaractor === 'Non-Rotaractor' && hasMembershipUpgrade && (
                            <label className="flex items-center gap-2.5 p-3 rounded-xl bg-primary/10 border border-primary/20 cursor-pointer hover:bg-primary/15 transition-all">
                              <input
                                type="checkbox"
                                checked={member.wantsUpgrade || false}
                                onChange={(e) => handleTeamMemberChange(idx, 'wantsUpgrade', e.target.checked)}
                                className="w-3.5 h-3.5 accent-primary rounded cursor-pointer"
                              />
                              <span className="text-xs font-bold text-foreground">
                                Upgrade Member {idx + 1} to Member + Event Combo (₹{eventData.membershipUpgradePrice})
                              </span>
                            </label>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Custom Fields for current section */}
                  {currentSection.fields.map(field => (
                    <div key={field.label} className="mt-2">
                      <label className={labelCls}>{field.label}{field.required ? " *" : ""}</label>
                      {field.type === "text" && <input type="text" required={field.required} value={customFieldData[field.label] || ''} onChange={e => handleCustomChange(field.label, e.target.value)} className={inputCls} />}
                      {field.type === "textarea" && <textarea rows={3} required={field.required} value={customFieldData[field.label] || ''} onChange={e => handleCustomChange(field.label, e.target.value)} className={inputCls} />}
                      {field.type === "number" && <input type="number" required={field.required} value={customFieldData[field.label] || ''} onChange={e => handleCustomChange(field.label, e.target.value)} className={inputCls} />}
                      {field.type === "dropdown" && (
                        <select required={field.required} value={customFieldData[field.label] || ''} onChange={e => handleCustomChange(field.label, e.target.value)} className={inputCls}>
                          <option value="">Select...</option>
                          {field.options?.map(o => <option key={o} value={o}>{o}</option>)}
                        </select>
                      )}
                      {field.type === "radio" && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-1.5">
                          {field.options?.map(o => (
                            <label key={o} className="flex items-center gap-3 p-3.5 rounded-xl border border-white/10 bg-white/10 dark:bg-black/20 hover:bg-white/20 dark:hover:bg-black/30 transition-colors cursor-pointer shadow-sm">
                              <input type="radio" name={field.label} value={o} required={field.required} checked={customFieldData[field.label] === o} onChange={() => handleCustomChange(field.label, o)} className="w-4 h-4 accent-primary flex-shrink-0" />
                              <span className="text-sm font-semibold text-foreground/80">{o}</span>
                            </label>
                          ))}
                        </div>
                      )}
                      {field.type === "checkbox" && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-1.5">
                          {field.options?.map(o => (
                            <label key={o} className="flex items-center gap-3 p-3.5 rounded-xl border border-white/10 bg-white/10 dark:bg-black/20 hover:bg-white/20 dark:hover:bg-black/30 transition-colors cursor-pointer shadow-sm">
                              <input
                                type="checkbox"
                                value={o}
                                checked={(customFieldData[field.label] || "").split(",").includes(o)}
                                onChange={e => {
                                  const prev = (customFieldData[field.label] || "").split(",").filter(Boolean);
                                  const next = e.target.checked ? [...prev, o] : prev.filter(x => x !== o);
                                  handleCustomChange(field.label, next.join(","));
                                }}
                                className="w-4 h-4 accent-primary rounded flex-shrink-0"
                              />
                              <span className="text-sm font-semibold text-foreground/80">{o}</span>
                            </label>
                          ))}
                        </div>
                      )}
                      {field.type === "file" && (
                        <input
                          type="file"
                          required={field.required && !customFieldData[field.label]}
                          disabled={uploadingReceipt}
                          onChange={e => handleCustomChange(field.label, e.target.files[0])}
                          className={`${inputCls} file:mr-3 file:py-1.5 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-bold file:bg-primary file:text-white hover:file:bg-primary/90`}
                        />
                      )}
                    </div>
                  ))}

                  <div className="flex justify-between mt-6 pt-4 border-t border-white/10">
                    {navigationHistory.length > 1 ? (
                      <button type="button" onClick={navigateBack} className="px-5 py-3 border border-white/20 rounded-xl text-sm font-bold text-foreground hover:bg-white/5 transition-colors flex items-center gap-1">
                        <ChevronLeft size={16} /> Back
                      </button>
                    ) : <div />}
                    <button type="submit" className="px-6 py-3 bg-primary text-white rounded-xl text-sm font-bold hover:bg-primary/90 transition-colors shadow-lg shadow-primary/20 flex items-center gap-1">
                      Next <ChevronRight size={16} />
                    </button>
                  </div>
                </motion.div>
              )}

            </AnimatePresence>
          </form>
          )}
        </div>
      </motion.div>
    </div>
  );
};

// Helpers
const inputCls = "w-full p-3 rounded-xl border border-white/20 dark:border-white/10 bg-white/40 dark:bg-black/40 text-foreground focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/30 transition-all text-sm placeholder:text-foreground/30";
const labelCls = "block text-sm font-semibold text-foreground/70 mb-2";

const Input = ({ label, name, type = "text", value, onChange, required }) => (
  <div className="mb-2">
    <label className={labelCls}>{label}</label>
    <input type={type} name={name} value={value} onChange={onChange} required={required} className={inputCls} />
  </div>
);

export default EventRegistration;
