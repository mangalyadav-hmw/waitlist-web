import type { FeatureScreen } from '../../data/whibeFeatures';

/**
 * App screen inside an iPhone 17 Pro Max style frame (Deep Blue) (rim, side buttons, black bezel, Dynamic Island).
 * Eager-loaded with fixed width/height so the frame never shows an empty placeholder while scrolling.
 */
export function FeaturePhoneFrame({ src, alt, width, height }: FeatureScreen) {
  return (
    // Low-res exports (chat, verification) are capped so they aren't blown up into a blur.
    <figure className="feature-phone" style={{ maxWidth: Math.min(260, Math.round(width * 1.6)) }}>
      <div className="iphone">
        <span className="iphone__btn iphone__btn--action" aria-hidden />
        <span className="iphone__btn iphone__btn--vol-up" aria-hidden />
        <span className="iphone__btn iphone__btn--vol-down" aria-hidden />
        <span className="iphone__btn iphone__btn--power" aria-hidden />
        <span className="iphone__btn iphone__btn--camera" aria-hidden />
        <div className="iphone__bezel">
          <div className="iphone__screen">
            <span className="iphone__island" aria-hidden />
            <img src={src} alt={alt} width={width} height={height} loading="eager" decoding="async" />
          </div>
        </div>
      </div>
    </figure>
  );
}
