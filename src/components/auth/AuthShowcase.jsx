import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { MessageSquare, ShieldCheck, SlidersHorizontal, Wrench, CheckCircle2 } from 'lucide-react';

/**
 * Right-hand panel on auth screens: one request walking the path to a verified close.
 * Illustrative only, and labelled "Example" so it is never read as live data.
 */
const STEPS = [
  { icon: MessageSquare, title: 'Request arrives', detail: 'Slack · “locked out of my account”' },
  { icon: ShieldCheck, title: 'Identity verified', detail: 'Checked before any directory action' },
  { icon: SlidersHorizontal, title: 'Policy decides', detail: 'Supervised: a technician approves' },
  { icon: Wrench, title: 'Fix applied, then checked', detail: 'Account unlocked · post-check passed' },
  { icon: CheckCircle2, title: 'Requester confirms', detail: 'Recorded in the ledger as confirmed', done: true },
];

const PROOF = ['Supervised by default', 'Kill switch for every action', 'Every outcome on the record'];

const AuthShowcase = () => {
  const reduce = useReducedMotion();
  const appear = (i) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 8 },
          animate: { opacity: 1, y: 0 },
          transition: { delay: 0.25 + i * 0.22, duration: 0.45, ease: [0.22, 1, 0.36, 1] },
        };

  return (
    <div className="relative flex h-full flex-col justify-between overflow-hidden bg-surface-dark px-12 py-12 text-[#F4F5F7] xl:px-16">
      <div aria-hidden className="pointer-events-none absolute inset-0 opacity-[0.07] [background-image:linear-gradient(to_right,#fff_1px,transparent_1px),linear-gradient(to_bottom,#fff_1px,transparent_1px)] [background-size:40px_40px]" />
      <div aria-hidden className="pointer-events-none absolute -right-40 -top-40 h-[28rem] w-[28rem] rounded-full bg-cobalt/30 blur-[120px]" />

      <div className="relative">
        <p className="font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-[#9DA7B5]">How a request closes</p>
        <h2 className="mt-4 max-w-md font-display text-[2.25rem] font-semibold leading-[1.02] tracking-[-0.04em]">
          A fix only counts when the requester says it worked.
        </h2>
      </div>

      <div className="relative my-10 rounded-2xl border border-white/10 bg-white/[0.04] p-5 backdrop-blur-sm">
        <div className="mb-4 flex items-center justify-between">
          <span className="font-mono text-xs text-[#9DA7B5]">REQ-2048 · Password reset</span>
          <span className="rounded-full border border-white/15 px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.06em] text-[#9DA7B5]">
            Example
          </span>
        </div>
        <ol className="space-y-1">
          {STEPS.map((step, i) => {
            const Icon = step.icon;
            return (
              <motion.li key={step.title} {...appear(i)} className="relative flex gap-3 rounded-lg px-2 py-2.5">
                {i < STEPS.length - 1 && (
                  <span aria-hidden className="absolute left-[21px] top-10 h-[calc(100%-1.75rem)] w-px bg-white/10" />
                )}
                <span
                  className={
                    step.done
                      ? 'flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-400/15 text-emerald-300'
                      : 'flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/[0.06] text-[#C9D4FF]'
                  }
                >
                  <Icon className="h-3.5 w-3.5" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-medium text-white">{step.title}</span>
                  <span className="block text-[13px] text-[#9DA7B5]">{step.detail}</span>
                </span>
              </motion.li>
            );
          })}
        </ol>
      </div>

      <ul className="relative flex flex-wrap gap-x-6 gap-y-2 text-[13px] text-[#9DA7B5]">
        {PROOF.map((item) => (
          <li key={item} className="flex items-center gap-2">
            <span aria-hidden className="h-1 w-1 rounded-full bg-cobalt-soft" />
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
};

export default AuthShowcase;
