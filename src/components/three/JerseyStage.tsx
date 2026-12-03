import { Component, Suspense, lazy, useState, type ReactNode } from 'react';
import { Minus, Pause, Play, Plus, RotateCcw } from 'lucide-react';
import type { Product, Sleeve } from '../../types';
import type { PrintSpec } from '../art/jerseyArt';
import { ProductArt } from '../art/ProductArt';
import { hasWebGL, prefersReducedMotion, simpleViewForced } from '../../lib/capabilities';
import { cn } from '../../lib/format';
import type { ViewPreset } from './ViewerScene';

const ViewerScene = lazy(() => import('./ViewerScene'));

/** Any WebGL/runtime failure falls back to the 2D view instead of breaking the page. */
export class ThreeBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(e: unknown) { console.warn('[3D] falling back to 2D:', e); }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

interface Props {
  product: Product;
  sleeve: Sleeve;
  print?: PrintSpec;
  showPrintZone?: boolean;
  /** Controlled view (customizer turns the jersey to the back while typing). */
  view?: ViewPreset;
  onViewChange?: (v: ViewPreset) => void;
  viewKey?: number;
  className?: string;
  autoRotateDefault?: boolean;
  dark?: boolean;
}

export const use3D = () => hasWebGL() && !simpleViewForced();

export const JerseyStage = ({ product, sleeve, print, showPrintZone, view: viewProp, onViewChange, viewKey: viewKeyProp, className, autoRotateDefault = false, dark = true }: Props) => {
  const [viewLocal, setViewLocal] = useState<ViewPreset>('front');
  const [keyLocal, setKeyLocal] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [auto, setAuto] = useState(autoRotateDefault);
  const view = viewProp ?? viewLocal;
  const viewKey = (viewKeyProp ?? 0) + keyLocal;
  const still = prefersReducedMotion();
  const can3D = use3D() && !!product.jersey;

  const setView = (v: ViewPreset) => {
    setAuto(false);
    setViewLocal(v);
    onViewChange?.(v);
    setKeyLocal((k) => k + 1);
  };

  const fallback = (
    <div className="flex h-full items-center justify-center gap-4 p-6">
      <div className={cn('h-full max-h-[420px] w-full max-w-[420px] transition-opacity', view === 'back' ? 'hidden md:block md:opacity-60' : '')}>
        <ProductArt product={product} sleeve={sleeve} side="front" size={720} />
      </div>
      <div className={cn('h-full max-h-[420px] w-full max-w-[420px]', view !== 'back' ? 'hidden md:block md:opacity-60' : '')}>
        <ProductArt product={product} sleeve={sleeve} side="back" print={print} size={720} />
      </div>
    </div>
  );

  const btn = 'inline-flex h-10 items-center justify-center rounded-full px-3.5 text-sm font-bold transition';
  const btnTone = dark ? 'bg-white/10 text-white hover:bg-white/20' : 'bg-fg/5 text-fg hover:bg-fg/10';
  const onTone = 'bg-lime text-navy hover:bg-lime';

  return (
    <div className={cn('relative flex flex-col', className)}>
      <div className="relative min-h-0 flex-1" onKeyDown={(e) => {
        if (!can3D) return;
        if (e.key === '+' || e.key === '=') setZoom((z) => Math.min(1.8, z + 0.2));
        if (e.key === '-') setZoom((z) => Math.max(0.7, z - 0.2));
      }}>
        {can3D ? (
          <ThreeBoundary fallback={fallback}>
            <Suspense fallback={<div className="grid h-full place-items-center"><div className="h-full max-h-[420px] w-full max-w-[420px] animate-pulse opacity-70"><ProductArt product={product} sleeve={sleeve} side={view === 'back' ? 'back' : 'front'} print={print} size={720} /></div></div>}>
              <div className="absolute inset-0 cursor-grab touch-none active:cursor-grabbing" role="img" aria-label={`Interactive 3D preview of ${product.name}. Drag to rotate, use the buttons to change view.`} tabIndex={0}>
                <ViewerScene design={product.jersey!} sleeve={sleeve} print={print} showPrintZone={showPrintZone} view={view} viewKey={viewKey} zoom={zoom} autoRotate={auto} still={still} dark={dark} />
              </div>
            </Suspense>
          </ThreeBoundary>
        ) : (
          fallback
        )}
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2 p-3" role="toolbar" aria-label="Jersey view controls">
        {(['front', 'back', 'side'] as ViewPreset[]).filter((v) => can3D || v !== 'side').map((v) => (
          <button key={v} className={cn(btn, view === v ? onTone : btnTone)} aria-pressed={view === v} onClick={() => setView(v)}>
            {v[0].toUpperCase() + v.slice(1)}
          </button>
        ))}
        {can3D && (
          <>
            <span className={cn('mx-1 h-6 w-px', dark ? 'bg-white/20' : 'bg-line')} aria-hidden />
            <button className={cn(btn, btnTone, 'w-10 px-0')} onClick={() => setZoom((z) => Math.max(0.7, z - 0.2))} aria-label="Zoom out"><Minus className="h-4 w-4" /></button>
            <button className={cn(btn, btnTone, 'w-10 px-0')} onClick={() => setZoom((z) => Math.min(1.8, z + 0.2))} aria-label="Zoom in"><Plus className="h-4 w-4" /></button>
            {!still && (
              <button className={cn(btn, btnTone, 'w-10 px-0')} onClick={() => setAuto((a) => !a)} aria-label={auto ? 'Pause rotation' : 'Auto-rotate'} aria-pressed={auto}>
                {auto ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              </button>
            )}
            <button className={cn(btn, btnTone, 'w-10 px-0')} onClick={() => { setZoom(1); setView('front'); }} aria-label="Reset view"><RotateCcw className="h-4 w-4" /></button>
          </>
        )}
      </div>
      {!can3D && product.jersey && (
        <p className={cn('px-4 pb-3 text-center text-[12px]', dark ? 'text-white/60' : 'text-muted')}>Showing the 2D preview (3D is off or not supported on this device).</p>
      )}
    </div>
  );
};
