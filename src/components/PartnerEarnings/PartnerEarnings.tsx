import { DINING_RATES, type CommunityId, type DiningTier, type NonAirResult, type NonAirSpend } from '../../engine';
import NumberInput from '../shared/NumberInput';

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
            <p className="font-display text-base font-semibold text-midnight">{label}</p>
            <p className="text-xs text-slate-soft/80">{description}</p>
          </div>
        </div>
        <div className={`text-right text-xs shrink-0 ${active ? '' : 'invisible'}`}>
          <p>
            <span className="font-semibold text-points">{points.toLocaleString()}</span> <span className="text-slate-soft/80">pts</span>
          </p>
          <p>
            <span className="font-semibold text-status">{statusPoints.toLocaleString()}</span> <span className="text-slate-soft/80">SP</span>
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

  return (
    <div className="flex flex-col gap-3">
      <Category icon="🏨" label="Hotels" description="1 pt + 1 status pt per $1 when booked through Alaska/Hawaiian Vacations" points={c.hotels.points} statusPoints={c.hotels.statusPoints}>
        <NumberInput label="Stays booked via Alaska / Hawaiian" prefix="$" value={spend.hotelViaAlaskaDollars} onChange={set('hotelViaAlaskaDollars')} hint="Hotels, VRBO & vacation rentals" />
        <NumberInput label="Aspen Hotels (booked direct)" prefix="$" value={spend.aspenDollars} onChange={set('aspenDollars')} hint="5 pts/$ + your elite bonus, 1 SP/$" />
        <NumberInput label="Points from other hotel partners" integer value={spend.otherHotelPoints} onChange={set('otherHotelPoints')} hint="Marriott, Choice, IHG, Rocketmiles… — no status points" />
      </Category>

      <Category icon="🚢" label="Alaska Hawaiian Cruises" description="1 pt + 1 status pt per $1" points={c.cruises.points} statusPoints={c.cruises.statusPoints}>
        <NumberInput label="Cruise spend" prefix="$" value={spend.cruiseDollars} onChange={set('cruiseDollars')} />
      </Category>

      <Category
        icon="🚗"
        label="Avis / Budget car rentals"
        description={`${carRentalPointsPerRental.toLocaleString()} pts per rental at your status. Status points only when booked through Alaska/Hawaiian Car Rentals.`}
        points={c.carRentals.points}
        statusPoints={c.carRentals.statusPoints}
      >
        <NumberInput label="Rentals booked via Alaska Car Rentals" integer value={spend.carRentalsViaAlaska} onChange={set('carRentalsViaAlaska')} />
        <NumberInput label="Spend on those rentals" prefix="$" value={spend.carRentalViaAlaskaDollars} onChange={set('carRentalViaAlaskaDollars')} hint="1 status pt per $1" />
        <NumberInput label="Rentals booked direct with Avis/Budget" integer value={spend.carRentalsDirect} onChange={set('carRentalsDirect')} hint="Points only, no status points" />
      </Category>

      <Category icon="🚕" label="Lyft" description="2 pts/$ everyday, 3 pts/$ airport & elevated, 1 status pt/$ (base fare only)" points={c.lyft.points} statusPoints={c.lyft.statusPoints}>
        <NumberInput label="Everyday rides" prefix="$" value={spend.lyftStandardDollars} onChange={set('lyftStandardDollars')} />
        <NumberInput label="Airport & elevated rides" prefix="$" value={spend.lyftAirportDollars} onChange={set('lyftAirportDollars')} />
      </Category>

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

      <Category icon="🛍️" label="Atmos Rewards Shopping" description="Rate varies by store · 1 status pt per 3 base points" points={c.shopping.points} statusPoints={c.shopping.statusPoints}>
        <NumberInput label="Portal spend" prefix="$" value={spend.shoppingDollars} onChange={set('shoppingDollars')} />
        <NumberInput label="Points per $1" step={0.5} value={spend.shoppingPointsPerDollar} onChange={set('shoppingPointsPerDollar')} />
      </Category>

      <Category icon="💐" label="1-800-Flowers & family" description="25 pts/$ with code AKA4 · 1 status pt per 3 base points" points={c.flowers.points} statusPoints={c.flowers.statusPoints}>
        <NumberInput label="Spend" prefix="$" value={spend.flowersDollars} onChange={set('flowersDollars')} />
      </Category>

      <Category icon="📡" label="GCI (Alaska)" description="1 pt per $1 on enrolled plans · 1 status pt per 3 pts" points={c.gci.points} statusPoints={c.gci.statusPoints}>
        <NumberInput label="Annual GCI bills" prefix="$" value={spend.gciDollars} onChange={set('gciDollars')} />
      </Category>

      <Category icon="🛒" label="Grocery partners" description="Foodland (Hawaiʻi) and Carrs/Safeway (Alaska) redemptions · 1 status pt per 3 base points" points={c.foodland.points + c.carrs.points} statusPoints={c.foodland.statusPoints + c.carrs.statusPoints}>
        <NumberInput
          label="Foodland Maikaʻi points redeemed"
          integer
          step={250}
          value={spend.maikaiRedeemed}
          onChange={set('maikaiRedeemed')}
          hint={community === 'huakai' ? 'Huakaʻi: 3× (up to 3,000 bonus pts/yr)' : '1,000 → 1,000 pts · 250 → 200 pts'}
        />
        <NumberInput label="Foodland $100+ transactions" integer value={spend.foodlandBigTransactions} onChange={set('foodlandBigTransactions')} hint="+300 bonus pts each" />
        <NumberInput label="Atmos points from Carrs/Safeway for U™" integer value={spend.carrsPoints} onChange={set('carrsPoints')} />
      </Category>

      <Category icon="🌱" label="Sustainable Aviation Fuel" description="1 status pt per $1 contributed · no redeemable points" points={c.saf.points} statusPoints={c.saf.statusPoints}>
        <NumberInput label="SAF contributions" prefix="$" value={spend.safDollars} onChange={set('safDollars')} />
      </Category>

      <Category
        icon="🔁"
        label="Points transfers"
        description={community === 'globalLocals' ? 'Global Locals: 1 status pt per 25 points transferred in' : 'Bilt, Marriott and other transfers add points but no status points'}
        points={c.transfers.points}
        statusPoints={c.transfers.statusPoints}
      >
        <NumberInput label="Points transferred in" integer step={1000} value={spend.transferredPoints} onChange={set('transferredPoints')} hint="Exclude promotional transfer bonuses" />
      </Category>
    </div>
  );
}
