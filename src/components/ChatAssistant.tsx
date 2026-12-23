"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { business } from "@/config/business";
import {
  answerQuestion,
  estimateSummary,
  faqAnswers,
  type ChatAction,
  type FaqId,
} from "@/lib/chat";
import {
  addonTiers,
  emptyAddons,
  formatUsd,
  packageById,
  packages,
  restorationIncludes,
  vehicleSizes,
  type AddonSelection,
  type PackageId,
  type PetHairTier,
  type StainTier,
  type VehicleSizeId,
} from "@/lib/catalog";
import {
  CHAT_STATE_EVENT,
  CHAT_TOGGLE_EVENT,
  saveQuotePrefill,
} from "@/lib/quote-prefill";

type Message = {
  id: number;
  from: "bot" | "user";
  text: string;
  contact?: boolean;
};

type Step = "menu" | "faq" | "size" | "package" | "addons" | "pet" | "stain" | "result" | "answer";

const faqButtons: { id: FaqId; label: string }[] = [
  { id: "time", label: "How long does it take?" },
  { id: "travel", label: "Where do you travel?" },
  { id: "water", label: "Do you need water or power?" },
  { id: "headlights", label: "Headlight Restoration details" },
  { id: "contact", label: "Call or Email Us" },
];

export function ChatAssistant() {
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<Step>("menu");
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 1,
      from: "bot",
      text: "Hi, I am Turbo. I can find a package price, answer common questions, or help you reach the quote form.",
    },
  ]);
  const [actions, setActions] = useState<{ label: string; action: ChatAction }[]>([]);
  const [size, setSize] = useState<VehicleSizeId | null>(null);
  const [packageId, setPackageId] = useState<PackageId | null>(null);
  const [addons, setAddons] = useState<AddonSelection>(emptyAddons);
  const nextId = useRef(2);
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" });
  }, [messages, step, open]);

  useEffect(() => {
    function toggleChat() {
      setOpen((value) => !value);
    }
    window.addEventListener(CHAT_TOGGLE_EVENT, toggleChat);
    return () => window.removeEventListener(CHAT_TOGGLE_EVENT, toggleChat);
  }, []);

  useEffect(() => {
    window.dispatchEvent(new CustomEvent(CHAT_STATE_EVENT, { detail: open }));
  }, [open]);

  function push(from: Message["from"], text: string, contact = false) {
    const id = nextId.current;
    nextId.current += 1;
    setMessages((current) => [...current, { id, from, text, contact }]);
  }

  function startOver() {
    setStep("menu");
    setActions([]);
    setSize(null);
    setPackageId(null);
    setAddons(emptyAddons);
    push("bot", "Back at the main menu. Choose a path, or type a question.");
  }

  function showFaqMenu() {
    setStep("faq");
    setActions([]);
    push("bot", "Pick a question, or type your own.");
  }

  function beginFind(nextSize?: VehicleSizeId) {
    setAddons(emptyAddons);
    setPackageId(null);
    if (nextSize) {
      setSize(nextSize);
      setStep("package");
      push("bot", `Vehicle size set to ${vehicleSizes.find((item) => item.id === nextSize)?.label}. Which package should I price?`);
      return;
    }
    setSize(null);
    setStep("size");
    push("bot", "What size is the vehicle?");
  }

  function showFaq(id: FaqId) {
    setStep("answer");
    if (id === "contact") {
      push("bot", faqAnswers.contact, true);
    } else {
      push("bot", faqAnswers[id]);
    }
    setActions([
      { label: "Find My Package & Price", action: { type: "find" } },
      { label: "Start Over", action: { type: "menu" } },
    ]);
  }

  function runAction(action: ChatAction) {
    if (action.type === "menu") {
      startOver();
      return;
    }
    if (action.type === "find") {
      beginFind(action.size);
      return;
    }
    if (action.type === "faq") {
      showFaq(action.id);
      return;
    }
    if (action.type === "contact") {
      showFaq("contact");
      return;
    }
    sendToQuote(false);
  }

  function chooseSize(next: VehicleSizeId) {
    setSize(next);
    setStep("package");
    push("user", vehicleSizes.find((item) => item.id === next)?.label ?? next);
    push("bot", "Which package should I price?");
  }

  function choosePackage(next: PackageId) {
    setPackageId(next);
    setStep("addons");
    const pkg = packageById(next);
    push("user", pkg.name);
    push(
      "bot",
      restorationIncludes(next)
        ? "Deep Restoration already includes pet hair removal, stain extraction, and trim restoration. Add headlights or an engine bay detail if you want them, then see the estimate."
        : "Add any extras, or skip ahead to the estimate.",
    );
  }

  function toggleAddon(key: "headlights" | "engine" | "trim") {
    setAddons((current) => ({ ...current, [key]: !current[key] }));
  }

  function continueFromAddons() {
    if (addons.petHair === null && step === "addons") {
      setStep("pet");
      push("bot", "Do you want Pet Hair Removal? Choose a level, or skip it.");
      return;
    }
    if (addons.stain === null && (step === "addons" || step === "pet")) {
      setStep("stain");
      push("bot", "Do you want Heavy Stain and Odor Extraction? Choose a level, or skip it.");
      return;
    }
    showResult();
  }

  function choosePet(tier: PetHairTier | null) {
    const next = { ...addons, petHair: tier };
    setAddons(next);
    push("user", tier ? `Pet hair: ${tier}` : "No pet hair removal");
    setStep("stain");
    push("bot", "Do you want Heavy Stain and Odor Extraction? Choose a level, or skip it.");
  }

  function chooseStain(tier: StainTier | null) {
    const next = { ...addons, stain: tier };
    setAddons(next);
    push("user", tier ? `Stain extraction: ${tier}` : "No stain extraction");
    showResult(next);
  }

  function showResult(nextAddons = addons) {
    if (!size || !packageId) return;
    setStep("result");
    push("bot", estimateSummary(size, packageId, nextAddons));
  }

  function sendToQuote(requireSelection: boolean) {
    if (requireSelection && (!size || !packageId)) return;
    if (size && packageId) {
      saveQuotePrefill({ size, packageId, addons });
    }
    setOpen(false);
    if (window.location.pathname !== "/") {
      router.push("/#quote");
      return;
    }
    document.getElementById("quote")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function submitQuestion(event: FormEvent) {
    event.preventDefault();
    const question = draft.trim();
    if (!question) return;
    setDraft("");
    push("user", question);
    const reply = answerQuestion(question);
    push("bot", reply.text, /448|gmail/.test(reply.text));
    setStep("answer");
    setActions(reply.actions);
  }

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-50 md:inset-auto md:right-5 md:bottom-5">
      {open ? (
        <section
          className="pointer-events-auto mx-3 mb-24 flex max-h-[min(34rem,calc(100vh-8.5rem))] flex-col overflow-hidden rounded-[1.4rem] border border-white/15 bg-navy-deep shadow-2xl md:mx-0 md:mb-3 md:w-[24rem]"
          aria-label="Turbo chat assistant"
        >
          <header className="flex items-center justify-between gap-3 border-b border-white/10 bg-navy px-4 py-3">
            <div>
              <p className="font-display text-base text-white">Turbo</p>
              <p className="text-xs text-muted">Package prices, timing, and booking help</p>
            </div>
            <div className="flex items-center gap-2">
              <button type="button" className="text-xs font-semibold text-brand-soft" onClick={startOver}>
                Start Over
              </button>
              <button
                type="button"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 text-white"
                aria-label="Close chat"
                onClick={() => setOpen(false)}
              >
                ×
              </button>
            </div>
          </header>

          <div ref={scroller} className="flex-1 space-y-3 overflow-y-auto px-4 py-3">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`max-w-[92%] rounded-2xl px-3 py-2 text-sm leading-6 ${
                  message.from === "bot" ? "bg-navy-card text-white" : "ml-auto bg-brand text-white"
                }`}
              >
                <p>{message.text}</p>
                {message.contact ? (
                  <p className="mt-2">
                    <a className="font-semibold underline" href={business.phoneHref}>
                      {business.phoneDisplay}
                    </a>
                    <span> · </span>
                    <a className="font-semibold underline" href={`mailto:${business.email}`}>
                      {business.email}
                    </a>
                  </p>
                ) : null}
              </div>
            ))}

            {step === "menu" ? (
              <div className="grid gap-2">
                <button type="button" className="chat-choice" onClick={() => beginFind()}>
                  Find My Package & Price
                </button>
                <button type="button" className="chat-choice" onClick={showFaqMenu}>
                  Quick Answers
                </button>
              </div>
            ) : null}

            {step === "faq" ? (
              <div className="grid gap-2">
                {faqButtons.map((item) => (
                  <button key={item.id} type="button" className="chat-choice" onClick={() => showFaq(item.id)}>
                    {item.label}
                  </button>
                ))}
                <button type="button" className="chat-choice" onClick={startOver}>
                  Start Over
                </button>
              </div>
            ) : null}

            {step === "size" ? (
              <div className="grid gap-2">
                {vehicleSizes.map((item) => (
                  <button key={item.id} type="button" className="chat-choice" onClick={() => chooseSize(item.id)}>
                    {item.label}
                  </button>
                ))}
              </div>
            ) : null}

            {step === "package" ? (
              <div className="grid gap-2">
                {packages.map((item) => (
                  <button key={item.id} type="button" className="chat-choice" onClick={() => choosePackage(item.id)}>
                    {item.name}: {item.duration}
                  </button>
                ))}
              </div>
            ) : null}

            {step === "addons" ? (
              <div className="grid gap-2">
                <button type="button" className="chat-choice" onClick={() => toggleAddon("headlights")}>
                  {addons.headlights ? "Added: " : ""}Headlight Restoration, {formatUsd(79)}
                </button>
                <button type="button" className="chat-choice" onClick={() => toggleAddon("engine")}>
                  {addons.engine ? "Added: " : ""}Engine Bay Detail, {formatUsd(50)}
                </button>
                <button type="button" className="chat-choice" onClick={() => toggleAddon("trim")}>
                  {addons.trim ? "Added: " : ""}
                  {packageId && restorationIncludes(packageId)
                    ? "Exterior Trim Restoration, included"
                    : `Exterior Trim Restoration, ${formatUsd(45)}`}
                </button>
                <button type="button" className="btn-primary" onClick={continueFromAddons}>
                  Continue
                </button>
              </div>
            ) : null}

            {step === "pet" ? (
              <div className="grid gap-2">
                {addonTiers.petHair.map((tier) => (
                  <button key={tier.id} type="button" className="chat-choice" onClick={() => choosePet(tier.id)}>
                    {tier.label}, {formatUsd(tier.price)}
                  </button>
                ))}
                <button type="button" className="chat-choice" onClick={() => choosePet(null)}>
                  Skip pet hair
                </button>
              </div>
            ) : null}

            {step === "stain" ? (
              <div className="grid gap-2">
                {addonTiers.stain.map((tier) => (
                  <button key={tier.id} type="button" className="chat-choice" onClick={() => chooseStain(tier.id)}>
                    {tier.label}, {formatUsd(tier.price)}
                  </button>
                ))}
                <button type="button" className="chat-choice" onClick={() => chooseStain(null)}>
                  Skip stain extraction
                </button>
              </div>
            ) : null}

            {step === "result" ? (
              <div className="grid gap-2">
                <button type="button" className="btn-primary" onClick={() => sendToQuote(true)}>
                  Send to Quote Form
                </button>
                <button type="button" className="chat-choice" onClick={startOver}>
                  Start Over
                </button>
              </div>
            ) : null}

            {step === "answer" ? (
              <div className="grid gap-2">
                {actions.map((item) => (
                  <button key={item.label} type="button" className="chat-choice" onClick={() => runAction(item.action)}>
                    {item.label}
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          <form className="flex gap-2 border-t border-white/10 p-3" onSubmit={submitQuestion}>
            <label className="sr-only" htmlFor="chat-question">
              Type a question
            </label>
            <input
              id="chat-question"
              className="field min-w-0 flex-1"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Ask a question"
            />
            <button type="submit" className="btn-primary shrink-0">
              Send
            </button>
          </form>
        </section>
      ) : null}

      <div
        className={`pointer-events-auto mb-24 flex justify-end px-3 md:mb-0 md:px-0 ${
          pathname === "/" ? "max-md:hidden" : ""
        } ${open ? "max-md:hidden" : ""}`}
      >
        <button
          type="button"
          className="btn-primary shadow-lg"
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
        >
          {open ? "Close chat" : "Chat with Turbo"}
        </button>
      </div>
    </div>
  );
}
