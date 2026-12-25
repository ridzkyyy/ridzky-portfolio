import type { AnchorHTMLAttributes, MouseEvent } from 'react';
import { carry } from '../lib';
import { caseHref, openCase } from '../routing/useHashRoute';

interface Props extends AnchorHTMLAttributes<HTMLAnchorElement> {
  id: string;
  pictureSelector?: string;
}

export function CaseLink({ id, pictureSelector, ...rest }: Props) {
  const go = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault();
    void carry(pictureSelector ? e.currentTarget.querySelector<HTMLElement>(pictureSelector) : null, () => openCase(id), () => document.querySelector<HTMLElement>('.case-shot'));
  };
  return <a {...rest} href={caseHref(id)} onClick={go} />;
}
