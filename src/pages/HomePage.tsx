import type { ReactNode } from 'react';
import { Hero } from '../sections/Hero';
import { CustomizerTeaser, EditionCompare, KitAndOffers, NewArrivals, ShopBySport, Showcase, TeamRail, TrustStrip } from '../sections/HomeSections';
import { useDocumentTitle } from '../lib/hooks';
import { SHOP } from '../lib/shopData';

/** Home sections the owner can reorder or hide in the admin (Storefront editor > Home page). */
const SECTIONS: Record<string, () => ReactNode> = {
  lookbook: () => <Showcase />,
  'new-arrivals': () => <NewArrivals />,
  teams: () => <TeamRail />,
  customizer: () => <CustomizerTeaser />,
  editions: () => <EditionCompare />,
  trust: () => <><KitAndOffers /><TrustStrip /></>,
};
const DEFAULT_ORDER = ['teams', 'new-arrivals', 'lookbook', 'editions', 'customizer', 'trust'];

export const HomePage = () => {
  useDocumentTitle('');
  const order = SHOP.site?.home.sections.filter((s) => s.id !== 'hero' && s.visible).map((s) => s.id) ?? DEFAULT_ORDER;
  return (
    <>
      <Hero />
      <ShopBySport />
      {order.map((id) => SECTIONS[id] && <div key={id} className="contents">{SECTIONS[id]()}</div>)}
    </>
  );
};
