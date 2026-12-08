import { BtnLink, Empty } from '../components/ui';

export const NotFoundAdmin = () => (
  <Empty>
    <p className="font-bold text-fg">This admin page doesn't exist.</p>
    <BtnLink to="/admin">Go to the dashboard</BtnLink>
  </Empty>
);
