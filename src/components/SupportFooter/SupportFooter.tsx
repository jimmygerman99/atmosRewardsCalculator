import { useState } from 'react';

const VENMO_USER = 'Jimmy-German-1';
const PAYPAL_USER = 'jimmygerman99';
const NOTE = 'Atmos Rewards Calculator ☕';

const AMOUNTS = [
  { value: 5, label: 'Iced latte' },
  { value: 7, label: 'Boba tea' },
  { value: 10, label: 'Poke bowl' },
];

/** One plain link each — venmo.com opens the Venmo app on phones, so no app-then-web double open. */
function venmoUrl(amount: number) {
  const q = new URLSearchParams({ txn: 'pay', amount: String(amount), note: NOTE });
  return `https://venmo.com/${VENMO_USER}?${q.toString()}`;
}
function paypalUrl(amount: number) {
  return `https://paypal.me/${PAYPAL_USER}/${amount}USD`;
}

function VenmoIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
      <path d="M19.01 1.81c.45.74.65 1.5.65 2.48 0 3.1-2.64 7.13-4.79 9.96H10.2L8.27 2.96l4.64-.44 1.01 8.11c.95-1.55 2.12-3.99 2.12-5.66 0-.91-.16-1.53-.41-2.04l3.38-.92z" />
    </svg>
  );
}

function PayPalIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
      <path d="M7.02 21.97L7.7 17.9H5.75l1.04-6.57h3.92c1.47 0 2.54.31 3.2.92.66.6.86 1.5.6 2.7-.16.74-.45 1.36-.88 1.86-.43.5-.97.87-1.62 1.1-.65.24-1.4.36-2.25.36H8.7l-.45 2.83-1.23 1.87zM9.8 4.03h3.91c1.82 0 3.16.38 4.01 1.13.85.75 1.12 1.85.81 3.29-.2.92-.57 1.7-1.11 2.34-.54.64-1.23 1.11-2.06 1.4-.83.3-1.79.44-2.88.44H10.4L9.8 4.03z" />
    </svg>
  );
}

function CupIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 9h12v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V9Z" />
      <path d="M16 10h1.5a2.5 2.5 0 0 1 0 5H16" />
      <path d="M8 3c0 1 1 1.5 1 2.5S8 7 8 7M12 3c0 1 1 1.5 1 2.5S12 7 12 7" />
    </svg>
  );
}

export default function SupportFooter() {
  const [amount, setAmount] = useState(5);

  return (
    <footer className="flex flex-col gap-4">
      <div className="card p-6 sm:p-7">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-plumeria/25 text-sunset">
            <CupIcon />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-xl font-semibold text-heading">Enjoy the calculator?</h2>
            <p className="mt-1.5 max-w-prose text-[15px] leading-relaxed text-ink/80">
              I’m a recent college grad who built this in my spare time. If it helped you plan a trip, I’d really appreciate a
              coffee or a drink. Tell me what to order in the note!
            </p>

            <fieldset className="mt-5">
              <legend className="field-label">Pick an amount</legend>
              <div className="grid grid-cols-3 gap-2 sm:max-w-md">
                {AMOUNTS.map((a) => {
                  const selected = amount === a.value;
                  return (
                    <button
                      key={a.value}
                      type="button"
                      onClick={() => setAmount(a.value)}
                      aria-pressed={selected}
                      className={`rounded-xl border px-3 py-2.5 text-center transition-colors cursor-pointer ${
                        selected ? 'border-primary bg-primary text-white' : 'border-line/15 bg-field text-ink hover:border-lagoon/50'
                      }`}
                    >
                      <span className="block font-display text-lg font-semibold leading-tight">${a.value}</span>
                      <span className={`block text-[11px] ${selected ? 'text-white/70' : 'text-slate-soft'}`}>{a.label}</span>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <div className="mt-4 grid gap-2 sm:max-w-md sm:grid-cols-2">
              <a
                href={venmoUrl(amount)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 rounded-xl bg-[#3d95ce] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#3384b8]"
              >
                <VenmoIcon />
                Send ${amount} on Venmo
              </a>
              <a
                href={paypalUrl(amount)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 rounded-xl border border-line/15 bg-field px-4 py-3 text-sm font-semibold text-[#003087] dark:text-sky-200 transition-colors hover:bg-paper-2"
              >
                <PayPalIcon />
                Send ${amount} on PayPal
              </a>
            </div>
          </div>
        </div>
      </div>

      <p className="mx-auto max-w-lg text-center text-[11px] leading-relaxed text-slate-soft">
        Results are estimates only — always verify earnings with{' '}
        <a href="https://www.alaskaair.com/atmosrewards" target="_blank" rel="noopener noreferrer" className="underline hover:text-ink">
          alaskaair.com
        </a>{' '}
        before making travel decisions. This is an independent, unofficial tool not affiliated with, endorsed by, or sponsored by Atmos
        Rewards, Alaska Airlines, or Hawaiian Airlines. Program details are based on publicly available information and may not reflect
        the most current terms.
      </p>
    </footer>
  );
}
