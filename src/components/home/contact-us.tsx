"use client";

import { useState, type FormEvent } from "react";

import {
  Mail,
  Phone,
  MapPin,
  MessageCircle,
  Send,
  Info,
} from "lucide-react";

const CONTACT_EMAIL =
  process.env.NEXT_PUBLIC_CONTACT_EMAIL ||
  "support@lifedrop.example";

const CONTACT_PHONE =
  process.env.NEXT_PUBLIC_CONTACT_PHONE ||
  "+880 1XXX-XXXXXX";

const isDemoContact =
  CONTACT_EMAIL.endsWith(".example");

const initialForm = {
  name: "",
  email: "",
  subject: "",
  message: "",
};

const inputStyles =
  "h-12 w-full rounded-[6px] border border-[#EADAD7] bg-white px-4 text-sm text-[#1F2937] outline-none transition-colors placeholder:text-[#94A3B8] focus:border-[#B91C1C] focus:ring-2 focus:ring-[#B91C1C]/10";

const labelStyles =
  "mb-2 block text-sm font-semibold text-[#1F2937]";

const contactDetails = [
  {
    icon: Phone,
    label: "Contact Number",
    value: CONTACT_PHONE,
  },
  {
    icon: Mail,
    label: "Email Address",
    value: CONTACT_EMAIL,
  },
  {
    icon: MapPin,
    label: "Location",
    value: "Bangladesh",
  },
];

export default function ContactUs() {
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  function updateField(
    field: keyof typeof initialForm,
    value: string
  ) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));

    setError("");
    setNotice("");
  }

  function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setError("");
    setNotice("");

    const name = form.name.trim();
    const email = form.email.trim();
    const subject = form.subject.trim();
    const message = form.message.trim();

    if (!name || !email || !subject || !message) {
      setError("Please fill in all required fields.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (isDemoContact) {
      setNotice(
        "Your message is ready. Email delivery is disabled because LifeDrop is using demo contact information."
      );
      return;
    }

    const body = [
      `Name: ${name}`,
      `Email: ${email}`,
      "",
      message,
    ].join("\n");

    const mailto =
      `mailto:${CONTACT_EMAIL}` +
      `?subject=${encodeURIComponent(subject)}` +
      `&body=${encodeURIComponent(body)}`;

    window.location.href = mailto;

    setNotice(
      "Continue in your email application to send your message."
    );
  }

  return (
    <section
      id="contact"
      aria-labelledby="contact-heading"
      className="scroll-mt-24 border-t border-[#EADAD7] bg-white py-16 md:py-24"
    >
      <div className="lifedrop-container">
        {/* Section Heading */}
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-2 rounded-[5px] border border-[#F1CBC7] bg-[#FFF7F5] px-4 py-2 text-xs font-bold tracking-wide text-[#B91C1C]">
            <MessageCircle className="size-4" />
            GET IN TOUCH
          </span>

          <h2
            id="contact-heading"
            className="mt-5 text-3xl font-extrabold tracking-tight text-[#1F2937] sm:text-4xl"
          >
            Contact{" "}
            <span className="text-[#B91C1C]">
              Us.
            </span>
          </h2>

          <p className="mt-4 text-sm leading-7 text-[#64748B] sm:text-base">
            Have a question about LifeDrop, blood donation,
            or getting involved? We would love to hear
            from you.
          </p>
        </div>

        <div className="mt-12 grid gap-8 lg:grid-cols-[0.85fr_1.15fr]">
          {/* Contact Information */}
          <div className="flex flex-col justify-between rounded-[10px] border border-[#EADAD7] bg-[#FFF7F5] p-6 sm:p-9">
            <div>
              <h3 className="text-xl font-extrabold text-[#1F2937] sm:text-2xl">
                Let's Stay Connected.
              </h3>

              <p className="mt-4 text-sm leading-7 text-[#64748B]">
                Reach out for general questions, feedback,
                or assistance with the LifeDrop platform.
              </p>

              <div className="mt-8 space-y-4">
                {contactDetails.map((item) => {
                  const Icon = item.icon;

                  return (
                    <div
                      key={item.label}
                      className="flex items-center gap-4 rounded-[8px] border border-[#EADAD7] bg-white p-4"
                    >
                      <span className="flex size-12 shrink-0 items-center justify-center rounded-[6px] bg-[#FFF0EE]">
                        <Icon className="size-5 text-[#B91C1C]" />
                      </span>

                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#64748B]">
                          {item.label}
                        </p>

                        <p className="mt-1 break-all text-sm font-bold text-[#1F2937]">
                          {item.value}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {isDemoContact && (
                <p className="mt-4 text-xs leading-6 text-[#64748B]">
                  Contact details are provided for
                  demonstration purposes.
                </p>
              )}
            </div>

            <div className="mt-8 flex items-start gap-3 rounded-[8px] border border-[#F1CBC7] bg-white p-4">
              <Info className="mt-0.5 size-5 shrink-0 text-[#B91C1C]" />

              <div>
                <p className="text-sm font-bold text-[#1F2937]">
                  Medical Emergencies
                </p>

                <p className="mt-2 text-xs leading-6 text-[#64748B]">
                  LifeDrop is not an emergency medical
                  service. For urgent medical assistance,
                  contact your nearest hospital or local
                  emergency services.
                </p>
              </div>
            </div>
          </div>

          {/* Contact Form */}
          <div className="rounded-[10px] border border-[#EADAD7] bg-white p-6 shadow-[0_12px_40px_rgba(31,41,55,0.04)] sm:p-9">
            <h3 className="text-xl font-extrabold text-[#1F2937] sm:text-2xl">
              Send Us a Message.
            </h3>

            <p className="mt-3 text-sm leading-7 text-[#64748B]">
              Fill in the form below to get in touch.
            </p>

            <form
              onSubmit={handleSubmit}
              className="mt-7 space-y-5"
            >
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="contact-name"
                    className={labelStyles}
                  >
                    Full Name
                  </label>

                  <input
                    id="contact-name"
                    type="text"
                    autoComplete="name"
                    required
                    maxLength={100}
                    placeholder="Your full name"
                    value={form.name}
                    onChange={(event) =>
                      updateField("name", event.target.value)
                    }
                    className={inputStyles}
                  />
                </div>

                <div>
                  <label
                    htmlFor="contact-email"
                    className={labelStyles}
                  >
                    Email Address
                  </label>

                  <input
                    id="contact-email"
                    type="email"
                    autoComplete="email"
                    required
                    maxLength={254}
                    placeholder="Your email address"
                    value={form.email}
                    onChange={(event) =>
                      updateField("email", event.target.value)
                    }
                    className={inputStyles}
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="contact-subject"
                  className={labelStyles}
                >
                  Subject
                </label>

                <input
                  id="contact-subject"
                  type="text"
                  required
                  maxLength={150}
                  placeholder="What is your message about?"
                  value={form.subject}
                  onChange={(event) =>
                    updateField("subject", event.target.value)
                  }
                  className={inputStyles}
                />
              </div>

              <div>
                <label
                  htmlFor="contact-message"
                  className={labelStyles}
                >
                  Message
                </label>

                <textarea
                  id="contact-message"
                  required
                  rows={5}
                  maxLength={2000}
                  placeholder="Write your message here..."
                  value={form.message}
                  onChange={(event) =>
                    updateField("message", event.target.value)
                  }
                  className={`${inputStyles} h-auto min-h-32 resize-y py-3`}
                />

                <p className="mt-2 text-right text-xs text-[#64748B]">
                  {form.message.length}/2000
                </p>
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-[6px] border border-[#F1CBC7] bg-[#FFF7F5] px-4 py-3 text-sm text-[#B91C1C]"
                >
                  {error}
                </div>
              )}

              {notice && (
                <div
                  role="status"
                  className="rounded-[6px] border border-[#EADAD7] bg-[#FFF7F5] px-4 py-3 text-sm leading-6 text-[#64748B]"
                >
                  {notice}
                </div>
              )}

              <button
                type="submit"
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-[5px] bg-[#B91C1C] px-7 text-sm font-bold text-white transition-colors hover:bg-[#991B1B] sm:w-auto"
              >
                <Send className="size-4" />
                {isDemoContact
                  ? "Prepare Message"
                  : "Send via Email"}
              </button>

              <p className="text-xs leading-6 text-[#64748B]">
                {isDemoContact
                  ? "Demo mode: messages are not delivered."
                  : "This form opens your email application to send the message."}
                {" "}Please do not include sensitive medical
                or personal information.
              </p>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}