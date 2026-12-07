'use client';
// One hint for the whole page, added after load so the HTML stays plain sentences for anything that reads it without
// running scripts. A rule link shows its rule in one sentence (the link still opens the whole rule); anything with
// data-tip shows that text at once, which is how the record's dots answer a pointer. Mouse hover and keyboard focus
// only: on touch a tap follows the link. Visual only (aria-hidden): every target already names itself.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { RULE_SUMMARY, type RuleId } from '@/lib/rules';

interface Tip {
  text: string;
  rule: boolean;
  el: Element;
}

const TARGET = 'a.rule[data-rule], [data-tip]';

export function Tips() {
  const [tip, setTip] = useState<Tip | null>(null);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let timer: number | undefined;
    const find = (t: EventTarget | null) => (t instanceof Element ? t.closest(TARGET) : null);
    const read = (el: Element): Tip | null => {
      const rule = el.getAttribute('data-rule') as RuleId | null;
      if (rule && RULE_SUMMARY[rule]) return { text: RULE_SUMMARY[rule], rule: true, el };
      const text = el.getAttribute('data-tip');
      return text ? { text, rule: false, el } : null;
    };
    const show = (el: Element, delay: number) => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setTip(read(el)), delay);
    };
    const hide = () => {
      window.clearTimeout(timer);
      setTip(null);
    };
    const over = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const el = find(e.target);
      if (el) show(el, el.hasAttribute('data-tip') ? 0 : 350);
    };
    const out = (e: PointerEvent) => {
      const el = find(e.target);
      if (el && !(e.relatedTarget instanceof Node && el.contains(e.relatedTarget))) hide();
    };
    const focus = (e: FocusEvent) => {
      const el = find(e.target);
      if (el && e.target instanceof Element && e.target.matches(':focus-visible')) show(el, 0);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') hide();
    };
    document.addEventListener('pointerover', over);
    document.addEventListener('pointerout', out);
    document.addEventListener('focusin', focus);
    document.addEventListener('focusout', hide);
    document.addEventListener('keydown', key);
    window.addEventListener('scroll', hide, { passive: true });
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('pointerover', over);
      document.removeEventListener('pointerout', out);
      document.removeEventListener('focusin', focus);
      document.removeEventListener('focusout', hide);
      document.removeEventListener('keydown', key);
      window.removeEventListener('scroll', hide);
    };
  }, []);

  // Above the target, so it never covers what the label names (a label sits over its value); below when there's no
  // room above. Never past the viewport's sides.
  useLayoutEffect(() => {
    const b = box.current;
    if (!tip || !b) return;
    const r = tip.el.getBoundingClientRect();
    const w = b.offsetWidth, h = b.offsetHeight, m = 8;
    const above = r.top - m - h >= m;
    const top = above ? r.top - m - h : r.bottom + m;
    const left = Math.min(Math.max(m, r.left + r.width / 2 - w / 2), window.innerWidth - w - m);
    b.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
    b.dataset.on = '';
  }, [tip]);

  if (!tip) return null;
  return (
    <div ref={box} className="tip" aria-hidden="true">
      {tip.text}
      {tip.rule && <span>Opens the rule on the method page.</span>}
    </div>
  );
}
