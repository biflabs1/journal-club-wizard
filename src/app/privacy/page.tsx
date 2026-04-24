import Link from "next/link";
import { BookOpen } from "lucide-react";

const EFFECTIVE_DATE = "April 1, 2026";

export const metadata = {
  title: "Privacy Policy | Journal Club Wizard",
};

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-background py-16 px-4">
      <article className="prose prose-slate dark:prose-invert max-w-3xl mx-auto">
        {/* Header */}
        <div className="flex items-center gap-2 mb-2 not-prose">
          <BookOpen className="size-5 text-primary" />
          <span className="font-semibold text-sm text-muted-foreground">Journal Club Wizard</span>
        </div>

        <h1>Privacy Policy</h1>
        <p className="lead">
          Effective date: <strong>{EFFECTIVE_DATE}</strong>
        </p>
        <p>
          This Privacy Policy describes how <strong>Journal Club Wizard</strong> (&ldquo;Company,&rdquo;
          &ldquo;we,&rdquo; &ldquo;us,&rdquo; or &ldquo;our&rdquo;) collects, uses, and shares information about you when
          you use the Journal Club Wizard platform (&ldquo;Service&rdquo;). By using the Service, you
          agree to this policy.
        </p>

        {/* ── 1. INFORMATION WE COLLECT ────────────────────────────────── */}
        <h2>1. Information We Collect</h2>

        <h3>Account Information</h3>
        <p>
          When you create an account, we collect your <strong>email address</strong> and a
          hashed password. Email addresses are used exclusively for authentication, account
          recovery, and transactional communications (e.g., email confirmation). We do not
          sell, rent, or share your email address with third-party marketers.
        </p>

        <h3>Profile Information</h3>
        <p>
          We store your display name, role (individual professional, program director, or admin), and, if
          applicable, your institution/organization affiliation. This information is used to
          personalize your experience and to enable program directors to review
          appraisals within their program.
        </p>

        <h3>Uploaded Documents</h3>
        <p>
          You may upload PDF files or paste text from medical journal articles. This content is
          sent to <strong>OpenAI&apos;s API</strong> solely for the purpose of generating structured
          critical-appraisal summaries and Socratic coaching feedback (collectively,
          &ldquo;educational summaries&rdquo;). Uploaded documents are:
        </p>
        <ul>
          <li>Processed transiently — they are not stored on Journal Club Wizard servers after processing.</li>
          <li>Not used to train OpenAI models (pursuant to OpenAI&apos;s API data usage policies).</li>
          <li>Not sold, licensed, or disclosed to any third party for any purpose other than generating your educational summary.</li>
        </ul>
        <p>
          <strong>Do not upload documents containing personally identifiable patient
          information (PHI/PII).</strong> The Service is not designed or certified for
          HIPAA compliance.
        </p>

        <h3>Appraisal Data</h3>
        <p>
          Completed appraisal sessions — including your written responses, AI feedback, and
          generated slide content — are stored in our database and associated with your account.
          If you belong to an organization, your program director may view your appraisals
          through the program dashboard as part of the educational oversight features of the
          Service.
        </p>

        <h3>Usage Data</h3>
        <p>
          We collect standard server logs including IP addresses, browser type, and pages
          visited. We may use third-party analytics tools (e.g., Google Analytics, Vercel
          Analytics) to understand aggregate usage patterns. These tools may set cookies on
          your device.
        </p>

        {/* ── 2. HOW WE USE YOUR INFORMATION ───────────────────────────── */}
        <h2>2. How We Use Your Information</h2>
        <p>We use the information we collect to:</p>
        <ul>
          <li>Provide, maintain, and improve the Service.</li>
          <li>Authenticate your identity and manage your account.</li>
          <li>Generate AI-powered educational summaries from your uploaded content.</li>
          <li>Enable program director oversight features within your institution.</li>
          <li>Send transactional emails (account confirmation, password reset, billing receipts).</li>
          <li>Comply with legal obligations and enforce our Terms of Service.</li>
        </ul>

        {/* ── 3. THIRD-PARTY SERVICES ──────────────────────────────────── */}
        <h2>3. Third-Party Services</h2>
        <p>
          The Service relies on the following third-party processors. By using the Service, you
          acknowledge and consent to the processing described:
        </p>
        <ul>
          <li>
            <strong>OpenAI (openai.com)</strong> — Article text and your written responses are
            sent to the OpenAI API to generate educational summaries and coaching feedback.
            OpenAI processes this data in accordance with their{" "}
            <a href="https://openai.com/policies/api-data-usage-policies" target="_blank" rel="noopener noreferrer">
              API Data Usage Policy
            </a>
            .
          </li>
          <li>
            <strong>Supabase (supabase.com)</strong> — Authentication and database services.
            Your account credentials and appraisal data are stored on Supabase-managed
            infrastructure.
          </li>
          <li>
            <strong>Stripe (stripe.com)</strong> — Payment processing for paid subscriptions.
            We do not store full payment card details; Stripe handles this in accordance with
            PCI-DSS standards.
          </li>
          <li>
            <strong>Vercel (vercel.com)</strong> — Hosting and edge infrastructure.
          </li>
        </ul>

        {/* ── 4. DATA RETENTION ────────────────────────────────────────── */}
        <h2>4. Data Retention</h2>
        <p>
          We retain your account and appraisal data for as long as your account is active. If
          you delete your account, we will delete your personal data within 30 days, except
          where retention is required by law. Uploaded document content is not retained on our
          servers after API processing is complete.
        </p>

        {/* ── 5. YOUR RIGHTS ───────────────────────────────────────────── */}
        <h2>5. Your Rights</h2>
        <p>
          Depending on your jurisdiction, you may have the right to access, correct, or delete
          your personal data, or to object to certain processing. To exercise these rights,
          contact us at{" "}
          <a href="mailto:privacy@journalclubwizard.com">privacy@journalclubwizard.com</a>. We will respond
          within 30 days.
        </p>

        {/* ── 6. COOKIES ───────────────────────────────────────────────── */}
        <h2>6. Cookies</h2>
        <p>
          We use strictly necessary cookies to maintain your authenticated session. We may use
          analytics cookies to measure aggregate usage. You can disable cookies in your browser
          settings; however, doing so may impair the functionality of the Service.
        </p>

        {/* ── 7. CHILDREN ──────────────────────────────────────────────── */}
        <h2>7. Children&apos;s Privacy</h2>
        <p>
          The Service is not directed at children under 18 years of age. We do not knowingly
          collect personal information from children. If you believe we have inadvertently
          collected such information, please contact us immediately.
        </p>

        {/* ── 8. SECURITY ──────────────────────────────────────────────── */}
        <h2>8. Security</h2>
        <p>
          We implement industry-standard security measures, including TLS encryption in transit
          and encryption at rest for sensitive database fields. However, no system is completely
          secure. We cannot guarantee the absolute security of your information.
        </p>

        {/* ── 9. CHANGES ───────────────────────────────────────────────── */}
        <h2>9. Changes to This Policy</h2>
        <p>
          We may update this Privacy Policy periodically. We will notify you of material
          changes by email or in-app notice at least 14 days before the changes take effect.
          Your continued use of the Service after the effective date constitutes acceptance of
          the updated policy.
        </p>

        {/* ── 10. CONTACT ──────────────────────────────────────────────── */}
        <h2>10. Contact</h2>
        <p>
          Privacy questions or requests? Contact us at{" "}
          <a href="mailto:privacy@journalclubwizard.com">privacy@journalclubwizard.com</a>.
        </p>
        <p>
          Journal Club Wizard<br />
          Delaware, United States
        </p>

        <hr />
        <p className="not-prose text-sm text-muted-foreground">
          <Link href="/terms" className="underline hover:text-foreground transition-colors">
            Terms of Service
          </Link>{" "}
          &middot;{" "}
          <Link href="/" className="underline hover:text-foreground transition-colors">
            Back to home
          </Link>
        </p>
      </article>
    </div>
  );
}
