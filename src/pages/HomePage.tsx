import { Hero } from '../sections/Hero';
import { Lookbook } from '../sections/Lookbook';
import { CustomizerTeaser, EditionCompare, KitAndOffers, NewArrivals, ShopBySport, Showcase, TeamRail, TrustStrip } from '../sections/HomeSections';
import { useDocumentTitle } from '../lib/hooks';

export const HomePage = () => {
  useDocumentTitle('');
  return (
    <>
      <Hero />
      <Lookbook />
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
