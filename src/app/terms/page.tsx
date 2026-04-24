import Link from "next/link";
import { BookOpen } from "lucide-react";

const EFFECTIVE_DATE = "April 1, 2026";

export const metadata = {
  title: "Terms of Service | Journal Club Wizard",
};

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-background py-16 px-4">
      <article className="prose prose-slate dark:prose-invert max-w-3xl mx-auto">
        {/* Header */}
        <div className="flex items-center gap-2 mb-2 not-prose">
          <BookOpen className="size-5 text-primary" />
          <span className="font-semibold text-sm text-muted-foreground">Journal Club Wizard</span>
        </div>

        <h1>Terms of Service</h1>
        <p className="lead">
          Effective date: <strong>{EFFECTIVE_DATE}</strong>
        </p>
        <p>
          These Terms of Service (&ldquo;Terms&rdquo;) govern your access to and use of the Journal Club
          Wizard platform (&ldquo;Service&rdquo;), operated by <strong>Journal Club Wizard</strong>
          (&ldquo;Company,&rdquo; &ldquo;we,&rdquo; &ldquo;us,&rdquo; or &ldquo;our&rdquo;). By accessing or using the Service, you
          agree to be bound by these Terms. If you do not agree, do not use the Service.
        </p>

        {/* ── 1. MEDICAL DISCLAIMER ─────────────────────────────────────── */}
        <h2>1. Medical Disclaimer — Educational Use Only</h2>
        <p>
          <strong>
            THE SERVICE IS PROVIDED STRICTLY FOR EDUCATIONAL AND TRAINING PURPOSES. IT DOES NOT
            CONSTITUTE MEDICAL ADVICE, CLINICAL GUIDANCE, OR A SUBSTITUTE FOR THE JUDGMENT OF A
            LICENSED HEALTHCARE PROFESSIONAL.
          </strong>
        </p>
        <p>
          The AI-generated feedback, summaries, critical appraisals, and slide content produced
          by the Service are intended solely to assist learners in developing skills for
          interpreting medical literature. They are <em>not</em> intended to be used in the
          diagnosis, treatment, cure, or prevention of any disease or medical condition, and
          they should never be used to inform clinical decisions for individual patients.
        </p>
        <p>
          Journal Club Wizard, its officers, directors, employees, contractors, and agents expressly
          disclaim all liability for any clinical decisions, patient outcomes, or other
          consequences—whether direct, indirect, incidental, or consequential—arising from the
          use of or reliance upon the Service or its outputs. Users assume full responsibility
          for any use of the Service&apos;s outputs in a clinical or professional setting.
        </p>
        <p>
          Numerical results (effect sizes, confidence intervals, p-values, etc.) reproduced by
          the AI are derived from the document you upload. Journal Club Wizard does not verify the
          accuracy of source documents and accepts no liability for errors contained therein.
        </p>

        {/* ── 2. ELIGIBILITY ────────────────────────────────────────────── */}
        <h2>2. Eligibility</h2>
        <p>
          You must be at least 18 years of age to use the Service. By using the Service, you
          represent and warrant that you meet this requirement and that you have the legal
          capacity to enter into a binding agreement.
        </p>

        {/* ── 3. ACCOUNTS ──────────────────────────────────────────────── */}
        <h2>3. Accounts</h2>
        <p>
          You are responsible for maintaining the confidentiality of your account credentials
          and for all activities that occur under your account. You agree to notify us
          immediately at{" "}
          <a href="mailto:support@journalclubwizard.com">support@journalclubwizard.com</a> of any
          unauthorized use of your account.
        </p>
        <p>
          We reserve the right to suspend or terminate accounts that violate these Terms, are
          used for unauthorized commercial purposes, or engage in any form of abuse or
          misrepresentation.
        </p>

        {/* ── 4. ACCEPTABLE USE ────────────────────────────────────────── */}
        <h2>4. Acceptable Use</h2>
        <p>You agree not to:</p>
        <ul>
          <li>Upload content that infringes any third-party intellectual property rights, including copyrighted journal articles where redistribution is prohibited.</li>
          <li>Attempt to reverse-engineer, scrape, or systematically extract data from the Service.</li>
          <li>Use the Service to generate content for commercial redistribution without written permission.</li>
          <li>Impersonate any person or entity or misrepresent your affiliation with any institution.</li>
          <li>Upload documents containing personally identifiable patient information (PHI/PII). The Service is not HIPAA-compliant.</li>
        </ul>

        {/* ── 5. INTELLECTUAL PROPERTY ─────────────────────────────────── */}
        <h2>5. Intellectual Property</h2>
        <p>
          The Service, including its software, design, and AI models, is the property of
          Journal Club Wizard and is protected by applicable intellectual property laws. You retain
          ownership of documents you upload. You grant Journal Club Wizard a limited, non-exclusive
          license to process your uploaded content solely for the purpose of providing the
          Service to you.
        </p>

        {/* ── 6. SUBSCRIPTION & BILLING ────────────────────────────────── */}
        <h2>6. Subscription and Billing</h2>
        <p>
          Certain features of the Service require a paid subscription. Subscription fees are
          billed in advance on a recurring basis (monthly or annually, depending on your plan).
          All fees are non-refundable except where required by applicable law. We reserve the
          right to modify pricing with at least 30 days&apos; notice.
        </p>

        {/* ── 7. DISCLAIMERS ───────────────────────────────────────────── */}
        <h2>7. Disclaimers of Warranties</h2>
        <p>
          THE SERVICE IS PROVIDED &ldquo;AS IS&rdquo; AND &ldquo;AS AVAILABLE&rdquo; WITHOUT WARRANTIES OF ANY KIND,
          EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO WARRANTIES OF MERCHANTABILITY,
          FITNESS FOR A PARTICULAR PURPOSE, ACCURACY, OR NON-INFRINGEMENT. WE DO NOT WARRANT
          THAT THE SERVICE WILL BE UNINTERRUPTED, ERROR-FREE, OR FREE OF HARMFUL COMPONENTS.
        </p>

        {/* ── 8. LIMITATION OF LIABILITY ───────────────────────────────── */}
        <h2>8. Limitation of Liability</h2>
        <p>
          TO THE MAXIMUM EXTENT PERMITTED BY APPLICABLE LAW, JOURNAL CLUB WIZARD SHALL NOT BE LIABLE
          FOR ANY INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES, INCLUDING
          LOSS OF PROFITS, DATA, OR GOODWILL, ARISING OUT OF OR IN CONNECTION WITH YOUR USE OF
          THE SERVICE, EVEN IF JOURNAL CLUB WIZARD HAS BEEN ADVISED OF THE POSSIBILITY OF SUCH DAMAGES.
          IN NO EVENT SHALL OUR AGGREGATE LIABILITY EXCEED THE AMOUNT YOU PAID US IN THE 12
          MONTHS PRECEDING THE CLAIM.
        </p>

        {/* ── 9. GOVERNING LAW ─────────────────────────────────────────── */}
        <h2>9. Governing Law</h2>
        <p>
          These Terms are governed by the laws of the State of Delaware, without regard to its
          conflict of law principles. Any disputes shall be resolved exclusively in the state
          or federal courts located in Delaware.
        </p>

        {/* ── 10. CHANGES ──────────────────────────────────────────────── */}
        <h2>10. Changes to These Terms</h2>
        <p>
          We may update these Terms from time to time. We will notify registered users by
          email or via an in-app notice at least 14 days before material changes take effect.
          Continued use of the Service after the effective date constitutes acceptance of the
          revised Terms.
        </p>

        {/* ── 11. CONTACT ──────────────────────────────────────────────── */}
        <h2>11. Contact</h2>
        <p>
          Questions about these Terms? Contact us at{" "}
          <a href="mailto:legal@journalclubwizard.com">legal@journalclubwizard.com</a>.
        </p>

        <hr />
        <p className="not-prose text-sm text-muted-foreground">
          <Link href="/privacy" className="underline hover:text-foreground transition-colors">
            Privacy Policy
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
