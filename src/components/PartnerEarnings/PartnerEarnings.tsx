import { DINING_RATES, type CommunityId, type DiningTier, type NonAirResult, type NonAirSpend } from '../../engine';
import NumberInput from '../shared/NumberInput';
import { newNonAirSpend } from '../../engine';
import { useLocalStorage } from '../../hooks/useLocalStorage';

/** Partner categories: chip label and the inputs each one owns (cleared when un-selected). */
const PARTNERS: { id: string; label: string; fields: (keyof NonAirSpend)[] }[] = [
  { id: 'hotels', label: 'Hotels', fields: ['hotelViaAlaskaDollars', 'aspenDollars', 'otherHotelPoints'] },
  { id: 'cars', label: 'Car rentals', fields: ['carRentalsViaAlaska', 'carRentalViaAlaskaDollars', 'carRentalsDirect'] },
  { id: 'lyft', label: 'Lyft', fields: ['lyftStandardDollars', 'lyftAirportDollars'] },
  { id: 'dining', label: 'Dining', fields: ['diningDollars', 'diningSignupBonus', 'diningTier', 'diningCustomRate'] },
  { id: 'shopping', label: 'Shopping portal', fields: ['shoppingDollars', 'shoppingPointsPerDollar'] },
  { id: 'cruises', label: 'Cruises', fields: ['cruiseDollars'] },
  { id: 'grocery', label: 'Grocery', fields: ['maikaiRedeemed', 'foodlandBigTransactions', 'carrsPoints'] },
  { id: 'flowers', label: 'Flowers & gifts', fields: ['flowersDollars'] },
  { id: 'gci', label: 'GCI', fields: ['gciDollars'] },
  { id: 'saf', label: 'Sustainable fuel', fields: ['safDollars'] },
  { id: 'transfers', label: 'Points transfers', fields: ['transferredPoints'] },
];

/** A category "has values" if any of its inputs differs from the empty default. */
function hasValues(spend: NonAirSpend, fields: (keyof NonAirSpend)[], defaults: NonAirSpend): boolean {
  return fields.some((f) => {
    const v = spend[f];
    if (typeof v === 'number') return v > 0 && !(f === 'shoppingPointsPerDollar' || f === 'diningCustomRate');
    if (typeof v === 'boolean') return v;
    return v !== defaults[f] && f !== 'diningTier';
  });
}

interface Props {
  spend: NonAirSpend;
  result: NonAirResult;
  carRentalPointsPerRental: number;
  community: CommunityId;
  onChange: (spend: NonAirSpend) => void;
}

interface CategoryProps {
  icon: string;
  label: string;
  description: string;
  points: number;
  statusPoints: number;
  children: React.ReactNode;
}

function Category({ icon, label, description, points, statusPoints, children }: CategoryProps) {
  const active = points > 0 || statusPoints > 0;
  return (
    <div className="subcard">
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-start gap-2">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-mist text-lg">{icon}</span>
          <div>
            <p className="font-display text-base font-semibold text-heading">{label}</p>
            <p className="text-xs text-slate-soft">{description}</p>
          </div>
        </div>
        <div className={`text-right text-xs shrink-0 ${active ? '' : 'invisible'}`}>
          <p>
            <span className="font-semibold text-points">{points.toLocaleString()}</span> <span className="text-slate-soft">pts</span>
          </p>
          <p>
            <span className="font-semibold text-status">{statusPoints.toLocaleString()}</span> <span className="text-slate-soft">SP</span>
          </p>
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">{children}</div>
    </div>
  );
}

const DINING_LABELS: Record<DiningTier, string> = {
  basic: 'Opted out of emails — 1 pt per $2',
  select: 'Opted in to emails — 3 pts per $1',
  vip: 'VIP (earned in 2026) — 5 pts per $1 through June 2027',
  custom: 'Custom rate (activity-based, mid-2027)',
};

export default function PartnerEarnings({ spend, result, carRentalPointsPerRental, community, onChange }: Props) {
  const c = result.byCategory;
  const set = <K extends keyof NonAirSpend>(key: K) => (v: NonAirSpend[K]) => onChange({ ...spend, [key]: v });
  const defaults = newNonAirSpend();
  const [chosen, setChosen] = useLocalStorage<string[]>('partnerCategories', []);
  // Shown = chosen chips + any category that already has values (so nothing counted is hidden).
  const shown = new Set([...chosen, ...PARTNERS.filter((p) => hasValues(spend, p.fields, defaults)).map((p) => p.id)]);
  const on = (id: string) => shown.has(id);

  function toggle(id: string) {
    if (shown.has(id)) {
      // Un-selecting clears the category so hidden spending never counts.
      const fields = PARTNERS.find((p) => p.id === id)!.fields;
      const cleared = { ...spend };
      for (const f of fields) (cleared as Record<string, unknown>)[f] = defaults[f];
      onChange(cleared);
      setChosen(chosen.filter((x) => x !== id));
    } else {
      setChosen([...chosen, id]);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div>
        <p className="mb-2 text-sm font-semibold text-ink">Which partners do you use?</p>
        <div className="flex flex-wrap gap-2">
          {PARTNERS.map((p) => (
            <button
              key={p.id}
              onClick={() => toggle(p.id)}
              aria-pressed={on(p.id)}
              className={`rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors cursor-pointer ${
                on(p.id) ? 'bg-primary border-primary text-white' : 'bg-field border-line/15 text-ink hover:border-lagoon/60'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
        {shown.size === 0 && <p className="mt-3 text-sm text-slate-soft">Pick any you use — or skip this step if none apply.</p>}
      </div>
      {on('hotels') && (
        <Category icon="🏨" label="Hotels" description="1 pt + 1 status pt per $1 booked through Alaska/Hawaiian" points={c.hotels.points} statusPoints={c.hotels.statusPoints}>
          <NumberInput label="Stays booked via Alaska / Hawaiian" prefix="$" value={spend.hotelViaAlaskaDollars} onChange={set('hotelViaAlaskaDollars')} />
          <NumberInput label="Aspen Hotels (booked direct)" prefix="$" value={spend.aspenDollars} onChange={set('aspenDollars')} hint="5 pts per $1 plus your status bonus, and 1 status point per $1" />
          <NumberInput label="Points from other hotel partners" integer value={spend.otherHotelPoints} onChange={set('otherHotelPoints')} />
        </Category>
      )}

      {on('cruises') && (
        <Category icon="🚢" label="Alaska Hawaiian Cruises" description="1 pt + 1 status pt per $1" points={c.cruises.points} statusPoints={c.cruises.statusPoints}>
          <NumberInput label="Cruise spend" prefix="$" value={spend.cruiseDollars} onChange={set('cruiseDollars')} />
        </Category>
      )}

      {on('cars') && (
        <Category
          icon="🚗"
          label="Avis / Budget car rentals"
          description={`${carRentalPointsPerRental.toLocaleString()} pts per rental at your status. Status points only when booked through Alaska/Hawaiian Car Rentals.`}
          points={c.carRentals.points}
          statusPoints={c.carRentals.statusPoints}
        >
          <NumberInput label="Rentals booked via Alaska Car Rentals" integer value={spend.carRentalsViaAlaska} onChange={set('carRentalsViaAlaska')} />
          <NumberInput label="Spend on those rentals" prefix="$" value={spend.carRentalViaAlaskaDollars} onChange={set('carRentalViaAlaskaDollars')} />
          <NumberInput label="Rentals booked direct with Avis/Budget" integer value={spend.carRentalsDirect} onChange={set('carRentalsDirect')} />
        </Category>
      )}

      {on('lyft') && (
        <Category icon="🚕" label="Lyft" description="2 pts/$ everyday, 3 pts/$ airport · 1 status pt/$" points={c.lyft.points} statusPoints={c.lyft.statusPoints}>
          <NumberInput label="Everyday rides" prefix="$" value={spend.lyftStandardDollars} onChange={set('lyftStandardDollars')} />
          <NumberInput label="Airport & elevated rides" prefix="$" value={spend.lyftAirportDollars} onChange={set('lyftAirportDollars')} />
        </Category>
      )}

      {on('dining') && (
        <Category icon="🍽️" label="Atmos Rewards Dining" description="1 status pt per 3 base points" points={c.dining.points} statusPoints={c.dining.statusPoints}>
          <NumberInput label="Dining spend (incl. tax & tip)" prefix="$" value={spend.diningDollars} onChange={set('diningDollars')} />
          <div>
            <label className="field-label">Your dining level</label>
            <select
              value={spend.diningTier}
              onChange={(e) => set('diningTier')(e.target.value as DiningTier)}
              className="field"
            >
              {(Object.keys(DINING_LABELS) as DiningTier[]).map((t) => (
                <option key={t} value={t}>
                  {DINING_LABELS[t]}
                </option>
              ))}
            </select>
          </div>
          {spend.diningTier === 'custom' && (
            <NumberInput label="Points per $1" step={0.5} value={spend.diningCustomRate} onChange={set('diningCustomRate')} hint={`Standard rates: ${DINING_RATES.basic} / ${DINING_RATES.select} / ${DINING_RATES.vip}`} />
          )}
          <label className="flex items-center gap-2 text-xs text-slate-soft cursor-pointer select-none self-end pb-2">
            <input type="checkbox" checked={spend.diningSignupBonus} onChange={(e) => set('diningSignupBonus')(e.target.checked)} className="w-3.5 h-3.5 accent-lagoon" />
            New member: +500 bonus after $30 in 30 days
          </label>
        </Category>
      )}

      {on('shopping') && (
        <Category icon="🛍️" label="Atmos Rewards Shopping" description="Rate varies by store · 1 status pt per 3 base points" points={c.shopping.points} statusPoints={c.shopping.statusPoints}>
          <NumberInput label="Portal spend" prefix="$" value={spend.shoppingDollars} onChange={set('shoppingDollars')} />
          <NumberInput label="Points per $1" step={0.5} value={spend.shoppingPointsPerDollar} onChange={set('shoppingPointsPerDollar')} />
        </Category>
      )}

      {on('flowers') && (
        <Category icon="💐" label="1-800-Flowers & family" description="25 pts/$ with code AKA4 · 1 status pt per 3 base points" points={c.flowers.points} statusPoints={c.flowers.statusPoints}>
          <NumberInput label="Spend" prefix="$" value={spend.flowersDollars} onChange={set('flowersDollars')} />
        </Category>
      )}

      {on('gci') && (
        <Category icon="📡" label="GCI (Alaska)" description="1 pt per $1 on enrolled plans · 1 status pt per 3 pts" points={c.gci.points} statusPoints={c.gci.statusPoints}>
          <NumberInput label="Annual GCI bills" prefix="$" value={spend.gciDollars} onChange={set('gciDollars')} />
        </Category>
      )}

      {on('grocery') && (
        <Category icon="🛒" label="Grocery partners" description="Foodland and Carrs/Safeway redemptions" points={c.foodland.points + c.carrs.points} statusPoints={c.foodland.statusPoints + c.carrs.statusPoints}>
          <NumberInput
            label="Foodland Maikaʻi points redeemed"
            integer
            step={250}
            value={spend.maikaiRedeemed}
            onChange={set('maikaiRedeemed')}
            hint={community === 'huakai' ? 'Huakaʻi: 3× (up to 3,000 bonus pts/yr)' : '1,000 → 1,000 pts · 250 → 200 pts'}
          />
          <NumberInput label="Foodland $100+ transactions" integer value={spend.foodlandBigTransactions} onChange={set('foodlandBigTransactions')} />
          <NumberInput label="Atmos points from Carrs/Safeway for U™" integer value={spend.carrsPoints} onChange={set('carrsPoints')} />
        </Category>
      )}

      {on('saf') && (
        <Category icon="🌱" label="Sustainable Aviation Fuel" description="1 status pt per $1 contributed · no redeemable points" points={c.saf.points} statusPoints={c.saf.statusPoints}>
          <NumberInput label="SAF contributions" prefix="$" value={spend.safDollars} onChange={set('safDollars')} />
        </Category>
      )}

      {on('transfers') && (
        <Category
          icon="🔁"
          label="Points transfers"
          description={community === 'globalLocals' ? 'Global Locals: 1 status pt per 25 points transferred in' : 'Bilt, Marriott and other transfers add points but no status points'}
          points={c.transfers.points}
          statusPoints={c.transfers.statusPoints}
        >
          <NumberInput label="Points transferred in" integer step={1000} value={spend.transferredPoints} onChange={set('transferredPoints')} />
        </Category>
      )}
    </div>
  );
}
