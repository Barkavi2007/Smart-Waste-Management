import { Leaf, Recycle, Sparkles, Truck } from 'lucide-react';

export default function EcoVisual({ variant = 'earth', className = '' }) {
  const isRecycling = variant === 'recycle';

  return (
    <div className={`eco-visual eco-visual--${variant} ${className}`} aria-hidden="true">
      <span className="eco-visual-orbit eco-visual-orbit--one" />
      <span className="eco-visual-orbit eco-visual-orbit--two" />
      {isRecycling ? (
        <div className="eco-bin-model">
          <span className="eco-bin-lid" />
          <div className="eco-bin-body"><Recycle size={31} /></div>
          <span className="eco-bin-foot" />
        </div>
      ) : (
        <div className="eco-planet">
          <span className="eco-land eco-land--one" />
          <span className="eco-land eco-land--two" />
          <span className="eco-land eco-land--three" />
          <span className="eco-planet-shine" />
        </div>
      )}
      <span className="eco-visual-leaf eco-visual-leaf--one"><Leaf size={24} /></span>
      <span className="eco-visual-leaf eco-visual-leaf--two"><Leaf size={17} /></span>
      {variant === 'contact' && <span className="eco-visual-token"><Recycle size={18} /></span>}
      {variant === 'contact' && <span className="eco-visual-truck"><Truck size={30} /></span>}
      {variant === 'recycle' && <span className="eco-visual-token"><Sparkles size={18} /></span>}
    </div>
  );
}
