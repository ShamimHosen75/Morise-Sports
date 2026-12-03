import { Hero } from '../sections/Hero';
import { CustomizerTeaser, EditionCompare, KitAndOffers, NewArrivals, ShopBySport, Showcase, TeamRail, TrustStrip } from '../sections/HomeSections';
import { useDocumentTitle } from '../lib/hooks';

export const HomePage = () => {
  useDocumentTitle('');
  return (
    <>
      <Hero />
      <ShopBySport />
      <TeamRail />
      <NewArrivals />
      <Showcase />
      <EditionCompare />
      <CustomizerTeaser />
      <KitAndOffers />
      <TrustStrip />
    </>
  );
};
