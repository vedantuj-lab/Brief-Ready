import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  FileText,
  HelpCircle,
  AlertCircle,
  ListChecks,
  MessageSquareText,
  Sparkles,
} from 'lucide-react';
import { useScrollReveal } from '../hooks/useScrollReveal';

interface HowItWorksSectionProps {
  onOpenWorkspace: () => void;
}

interface WorkflowStage {
  number: string;
  title: string;
  description: string;
  accentBg: string;
  accentText: string;
  badgeLabel: string;
  previewMeta: string;
}

const WORKFLOW_STAGES: WorkflowStage[] = [
  {
    number: '01',
    title: 'Paste a client request',
    description:
      'Bring in raw project messages from email threads, discovery call notes, or chat messages without reformatting anything first.',
    accentBg: 'bg-[#F4F2EA] text-[#115E4B]',
    accentText: 'text-[#168B70]',
    badgeLabel: 'Raw Intake',
    previewMeta: 'Original request preserved verbatim',
  },
  {
    number: '02',
    title: 'Extract project requirements',
    description:
      'Isolate every functional deliverable, constraint, stakeholder expectation, and dependency hidden inside conversational prose.',
    accentBg: 'bg-[#D6F36A] text-[#133A2E]',
    accentText: 'text-[#133A2E]',
    badgeLabel: 'Structured Extraction',
    previewMeta: '5 discrete statements isolated',
  },
  {
    number: '03',
    title: 'Classify requirements',
    description:
      'Separate verified scope from assumptions: Specified requirements, ambiguous subjective wording, and decisions not provided.',
    accentBg: 'bg-[#B9A7F5] text-[#221A40]',
    accentText: 'text-[#221A40]',
    badgeLabel: '3-Tier Triage',
    previewMeta: 'Specified / Needs Clarification / Not Provided',
  },
  {
    number: '04',
    title: 'Detect ambiguity and unspecified information',
    description:
      'Flag loaded phrases and silent technical gaps, then map them directly into client-ready clarification questions.',
    accentBg: 'bg-[#D6F36A] text-[#133A2E]',
    accentText: 'text-[#133A2E]',
    badgeLabel: 'Gap & Ambiguity Audit',
    previewMeta: 'Prioritised questions generated',
  },
  {
    number: '05',
    title: 'Generate an actionable project brief',
    description:
      'Assemble verified scope, explicit "To be specified" boundaries, and open questions into an editable brief ready for sign-off.',
    accentBg: 'bg-[#F4F2EA] text-[#115E4B]',
    accentText: 'text-[#115E4B]',
    badgeLabel: 'Sign-Off Brief',
    previewMeta: 'Editable sections · Export ready',
  },
];

export const HowItWorksSection: React.FC<HowItWorksSectionProps> = ({
  onOpenWorkspace,
}) => {
  const [selectedStepIndex, setSelectedStepIndex] = useState(0);
  const { ref, visible } = useScrollReveal<HTMLElement>();
  const activeStage = WORKFLOW_STAGES[selectedStepIndex];
  const progressRatio = (selectedStepIndex / (WORKFLOW_STAGES.length - 1)) * 100;

  return (
    <section
      ref={ref}
      id="how-it-works"
      className="relative overflow-hidden bg-[#168B70] text-[#F4F2EA] py-24 lg:py-32"
    >
      {/* Top gradient blend from Plum section */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-20"
        style={{
          background:
            'linear-gradient(180deg, rgba(69, 33, 63, 0.24) 0%, rgba(22, 139, 112, 0) 100%)',
        }}
      />

      {/* Ambient Lime & Lavender Tech Glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-20 right-10 w-80 h-80 rounded-full opacity-20 blur-3xl"
        style={{ background: '#D6F36A' }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 left-12 w-96 h-96 rounded-full opacity-22 blur-3xl"
        style={{ background: '#B9A7F5' }}
      />

      <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 lg:px-10">
        {/* Header */}
        <div
          className={`max-w-3xl mb-12 lg:mb-14 landing-reveal ${
            visible ? 'is-visible' : ''
          }`}
        >
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#D6F36A] mb-3.5">
            HOW IT WORKS
          </p>
          <h2 className="landing-heading text-[clamp(2.15rem,4vw,3.35rem)] font-bold tracking-[-0.025em] leading-[1.08] text-[#F4F2EA] text-balance">
            Five structured steps from raw message to{' '}
            <span className="text-[#D6F36A]">signed-off brief.</span>
          </h2>
          <p className="landing-body mt-4 text-base sm:text-[17px] text-[#F4F2EA]/88 leading-relaxed max-w-2xl">
            Inspect each stage of the BriefReady workflow to see how ambiguous client text
            becomes verified scope.
          </p>
        </div>

        {/* Interactive Two-Column Workflow */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          {/* Left: Selectable Steps with Vertical Connecting Progress Line */}
          <div
            className={`lg:col-span-5 relative landing-reveal ${
              visible ? 'is-visible' : ''
            }`}
            style={{ transitionDelay: '100ms' }}
          >
            {/* Vertical progress connector track on desktop/tablet */}
            <div
              aria-hidden="true"
              className="hidden sm:block absolute left-[26px] top-8 bottom-8 w-[2px] bg-[#F4F2EA]/22 rounded-full"
            >
              <div
                className="w-full bg-[#D6F36A] rounded-full transition-all duration-300 ease-out"
                style={{ height: `${progressRatio}%` }}
              />
            </div>

            <div className="space-y-3">
              {WORKFLOW_STAGES.map((stage, index) => {
                const isSelected = index === selectedStepIndex;
                const isPast = index < selectedStepIndex;

                return (
                  <button
                    key={stage.number}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setSelectedStepIndex(index)}
                    className={`relative w-full text-left p-4 sm:p-5 rounded-2xl border transition-all duration-200 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D6F36A] ${
                      isSelected
                        ? `${stage.accentBg} border-transparent shadow-[0_18px_40px_-18px_rgba(9,45,36,0.65)] translate-x-1`
                        : 'bg-[#106B55]/65 border-[#F4F2EA]/16 text-[#F4F2EA] hover:bg-[#0E5E4B]/85 hover:border-[#D6F36A]/45'
                    }`}
                  >
                    <div className="flex items-start gap-3.5 sm:gap-4">
                      <span
                        className={`relative z-10 w-8 h-8 rounded-full text-xs font-mono font-bold tabular-nums flex items-center justify-center shrink-0 transition-colors ${
                          isSelected
                            ? 'bg-[#123D35] text-[#D6F36A]'
                            : isPast
                            ? 'bg-[#D6F36A] text-[#123D35]'
                            : 'bg-[#0C5544] text-[#F4F2EA] border border-[#F4F2EA]/25'
                        }`}
                      >
                        {stage.number}
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="landing-heading text-base font-bold leading-snug">
                            {stage.title}
                          </h3>
                        </div>
                        <p
                          className={`landing-body mt-1.5 text-xs sm:text-sm leading-relaxed ${
                            isSelected ? 'opacity-90' : 'text-[#F4F2EA]/78'
                          }`}
                        >
                          {stage.description}
                        </p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Live Interactive Stage Preview Panel */}
          <div
            className={`lg:col-span-7 flex flex-col landing-reveal ${
              visible ? 'is-visible' : ''
            }`}
            style={{ transitionDelay: '180ms' }}
          >
            <div className="bg-[#F4F2EA] text-[#18211F] rounded-3xl border border-[#0E5B49]/25 shadow-[0_26px_60px_-24px_rgba(7,37,29,0.55)] overflow-hidden flex flex-col justify-between h-full">
              {/* Top Lavender + Lime Ribbon */}
              <div className="px-6 py-4 bg-[#B9A7F5] text-[#1C1635] flex flex-wrap items-center justify-between gap-3 border-b border-[#1C1635]/10">
                <div className="flex items-center gap-3">
                  <span className="text-xs font-mono font-bold tabular-nums text-[#1C1635]">
                    STEP {activeStage.number} / 05
                  </span>
                  <span aria-hidden="true" className="text-[#1C1635]/40">
                    ·
                  </span>
                  <span className="text-sm font-bold tracking-tight">
                    {activeStage.badgeLabel}
                  </span>
                </div>
                <span className="text-xs font-medium text-[#1C1635]/80">
                  {activeStage.previewMeta}
                </span>
              </div>

              {/* Animated Dynamic Preview Body */}
              <div key={activeStage.number} className="p-6 sm:p-8 flex-1 briefready-panel-enter">
                {selectedStepIndex === 0 && (
                  <div className="space-y-5">
                    <div className="flex items-center gap-2.5 text-xs font-semibold uppercase tracking-wider text-[#168B70]">
                      <MessageSquareText className="w-4 h-4" />
                      <span>Illustrative Client Message · Clinic Booking Website</span>
                    </div>

                    <div className="rounded-2xl bg-white border border-[#18211F]/10 p-5 sm:p-6">
                      <div className="text-xs text-[#18211F]/55 mb-2 font-mono">
                        From: Clinic Manager · Raw Intake Text
                      </div>
                      <p className="landing-body text-base sm:text-lg leading-relaxed text-[#18211F]">
                        “Hey team — we want to rebuild our{' '}
                        <mark className="bg-[#D6F36A]/65 text-[#18211F] px-1 rounded">
                          clinic booking website
                        </mark>{' '}
                        so patients{' '}
                        <mark className="bg-[#B9A7F5]/55 text-[#18211F] px-1 rounded">
                          feel confident
                        </mark>{' '}
                        booking online. Needs to{' '}
                        <mark className="bg-[#D6F36A]/65 text-[#18211F] px-1 rounded">
                          work smoothly on phones
                        </mark>{' '}
                        and{' '}
                        <mark className="bg-[#B9A7F5]/55 text-[#18211F] px-1 rounded">
                          connect with our calendar
                        </mark>
                        .”
                      </p>
                    </div>

                    <div className="rounded-xl bg-[#168B70]/10 border border-[#168B70]/25 px-4 py-3 text-xs sm:text-sm text-[#115E4B] font-medium">
                      BriefReady preserves the client’s exact words verbatim so every downstream finding remains auditable.
                    </div>
                  </div>
                )}

                {selectedStepIndex === 1 && (
                  <div className="space-y-5">
                    <div className="flex items-center gap-2.5 text-xs font-semibold uppercase tracking-wider text-[#168B70]">
                      <Sparkles className="w-4 h-4" />
                      <span>Isolated Requirement Statements</span>
                    </div>

                    <div className="space-y-2.5">
                      {[
                        { id: 'R1', text: 'Rebuild clinic booking website', tag: 'Core Deliverable' },
                        { id: 'R2', text: 'Online patient appointment booking flow', tag: 'User Flow' },
                        { id: 'R3', text: 'Mobile-friendly phone experience', tag: 'Viewport Expectation' },
                        { id: 'R4', text: 'Calendar system connection', tag: 'Integration Mention' },
                        { id: 'R5', text: 'Patients "feel confident" UX tone', tag: 'Subjective Term' },
                      ].map((row) => (
                        <div
                          key={row.id}
                          className="rounded-xl bg-white border border-[#18211F]/10 px-4 py-3 flex flex-wrap items-center justify-between gap-2"
                        >
                          <div className="flex items-center gap-3">
                            <span className="text-xs font-mono font-bold text-[#168B70]">
                              {row.id}
                            </span>
                            <span className="text-sm font-semibold text-[#18211F]">
                              {row.text}
                            </span>
                          </div>
                          <span className="text-xs font-medium text-[#18211F]/60">
                            {row.tag}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {selectedStepIndex === 2 && (
                  <div className="space-y-4">
                    <div className="flex items-center gap-2.5 text-xs font-semibold uppercase tracking-wider text-[#168B70]">
                      <ListChecks className="w-4 h-4" />
                      <span>Specified, Needs Clarification &amp; Not Provided Classification</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                      <div className="rounded-2xl bg-[#D6F36A]/45 border border-[#168B70]/25 p-4 space-y-2">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-[#115E4B]">
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                          <span>SPECIFIED</span>
                        </div>
                        <div className="text-sm font-bold text-[#18211F]">
                          Online Booking &amp; Mobile Support
                        </div>
                        <p className="text-xs font-mono text-[#18211F]/70">
                          Evidence: &ldquo;clinic booking website&rdquo;
                        </p>
                      </div>

                      <div className="rounded-2xl bg-[#B9A7F5]/35 border border-[#522B8A]/20 p-4 space-y-2">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-[#3D2473]">
                          <HelpCircle className="w-4 h-4 shrink-0" />
                          <span>NEEDS CLARIFICATION</span>
                        </div>
                        <div className="text-sm font-bold text-[#18211F]">
                          &ldquo;Our calendar&rdquo; &amp; &ldquo;feel confident&rdquo;
                        </div>
                        <p className="text-xs font-mono text-[#18211F]/70">
                          Calendar vendor &amp; visual trust cues undefined
                        </p>
                      </div>

                      <div className="rounded-2xl bg-white border border-[#F06435]/40 p-4 space-y-2">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-[#C2451C]">
                          <AlertCircle className="w-4 h-4 shrink-0" />
                          <span>NOT PROVIDED</span>
                        </div>
                        <div className="text-sm font-bold text-[#18211F]">
                          Launch Date &amp; Patient Intake Fields
                        </div>
                        <p className="text-xs font-mono text-[#18211F]/70">
                          Absent from original client message
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {selectedStepIndex === 3 && (
                  <div className="space-y-4">
                    <div className="flex items-center gap-2.5 text-xs font-semibold uppercase tracking-wider text-[#168B70]">
                      <HelpCircle className="w-4 h-4" />
                      <span>Ambiguity &amp; Gap Questions Ready for the Client</span>
                    </div>

                    <div className="space-y-3">
                      {[
                        {
                          priority: 'CRITICAL',
                          question: 'Which calendar or practice platform does your clinic use (e.g., Google Calendar, Jane, SimplePractice)?',
                          reason: 'Resolves phrase needing clarification: "connect with our calendar"',
                        },
                        {
                          priority: 'CRITICAL',
                          question: 'Do patients pay a deposit or upload insurance details while booking?',
                          reason: 'Resolves compliance & payment workflow that was not provided',
                        },
                        {
                          priority: 'IMPORTANT',
                          question: 'What target launch date and page list (services, clinician bios, FAQ) are needed?',
                          reason: 'Establishes timeline and information architecture',
                        },
                      ].map((q) => (
                        <div
                          key={q.question}
                          className="rounded-xl bg-white border border-[#18211F]/10 p-4"
                        >
                          <div className="text-[11px] font-mono font-bold text-[#168B70] mb-1">
                            {q.priority}
                          </div>
                          <div className="text-sm font-semibold text-[#18211F]">
                            {q.question}
                          </div>
                          <div className="text-xs text-[#18211F]/65 mt-1">{q.reason}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {selectedStepIndex === 4 && (
                  <div className="space-y-4">
                    <div className="flex items-center gap-2.5 text-xs font-semibold uppercase tracking-wider text-[#168B70]">
                      <FileText className="w-4 h-4" />
                      <span>Editable Project Brief Output</span>
                    </div>

                    <div className="rounded-2xl bg-white border border-[#18211F]/12 p-5 space-y-3.5">
                      <div>
                        <div className="text-[11px] font-mono font-bold uppercase text-[#168B70]">
                          Specified Features
                        </div>
                        <p className="text-sm text-[#18211F] mt-1">
                          • Clinic booking website rebuild with online patient scheduling and mobile layout
                        </p>
                      </div>
                      <div className="pt-3 border-t border-[#18211F]/10">
                        <div className="text-[11px] font-mono font-bold uppercase text-[#522B8A]">
                          Unresolved Decisions (Marked Explicitly)
                        </div>
                        <p className="text-sm text-[#18211F]/80 mt-1">
                          • Calendar provider: <span className="font-semibold">To be specified</span>
                          <br />• Launch deadline &amp; payment policy:{' '}
                          <span className="font-semibold">To be specified</span>
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Bottom Action Bar */}
              <div className="px-6 py-4 bg-white/75 border-t border-[#18211F]/10 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-2 text-xs font-medium text-[#18211F]/70">
                  <span>Interactive Stage Preview</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    0{selectedStepIndex + 1} of 0{WORKFLOW_STAGES.length}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={onOpenWorkspace}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-semibold text-[#133A2E] bg-[#D6F36A] hover:bg-[#C6EA46] transition-all duration-200 hover:scale-[1.02] whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#168B70]"
                >
                  <span>Analyse a Project Request</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
