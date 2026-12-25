import { TALL } from '../work';

interface Props {
  name: string;
  alt: string;
  sizes: string;
  phoneSizes?: string;
  phone?: string;
  eager?: boolean;
}

export function Picture({ name, alt, sizes, phoneSizes, phone = name, eager }: Props) {
  const url = `/work/${name}`;
  const img = <img src={`${url}.webp`} srcSet={`${url}-s.webp 672w, ${url}.webp 1260w, ${url}-l.webp 2016w`} sizes={sizes} alt={alt} width={1260} height={750} loading={eager ? 'eager' : 'lazy'} decoding="async" draggable={false} />;
  if (!phoneSizes || !TALL.has(phone)) return img;
  return (
    <picture className="screen">
      <source media="(max-width: 700px)" srcSet={`/work/${phone}-ps.webp 420w, /work/${phone}-p.webp 900w`} sizes={phoneSizes} width={900} height={1800} />
      {img}
    </picture>
  );
}
