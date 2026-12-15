import type { ReactNode } from 'react';

interface Props {
  alt: string;
  src: string;
  caption?: ReactNode;
}

export function FeaturePhoneFrame({ alt, src, caption }: Props) {
  return (
    <figure className="feature-phone">
      <div className="feature-phone__bezel">
        <img src={src} alt={alt} className="feature-phone__screen" loading="lazy" decoding="async" />
      </div>
      {caption ? <figcaption className="sr-only">{caption}</figcaption> : null}
    </figure>
  );
}