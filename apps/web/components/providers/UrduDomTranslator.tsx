'use client';

import { useEffect } from 'react';
import { useApp } from '@/lib/app-context';
import { UR_EXACT_MAP, UR_PHRASE_RULES } from '@/lib/urdu-ui-map';

const ORIGINAL_TEXT = new WeakMap<Text, string>();
const ORIGINAL_PLACEHOLDER = new WeakMap<HTMLInputElement | HTMLTextAreaElement, string>();

function hasArabicOrUrdu(str: string): boolean {
  return /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/.test(str);
}

function translateString(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 96) return null;
  // Never touch pure numbers/times or strings already containing Arabic/Urdu letters
  if (hasArabicOrUrdu(trimmed)) return null;
  if (!/[A-Za-z]/.test(trimmed)) return null;

  const exact = UR_EXACT_MAP[trimmed.toLowerCase()];
  if (exact) {
    const lead = raw.match(/^\s*/)?.[0] || '';
    const trail = raw.match(/\s*$/)?.[0] || '';
    return `${lead}${exact}${trail}`;
  }
  for (const [re, rep] of UR_PHRASE_RULES) {
    if (re.test(trimmed)) {
      const lead = raw.match(/^\s*/)?.[0] || '';
      const trail = raw.match(/\s*$/)?.[0] || '';
      return `${lead}${trimmed.replace(re, rep)}${trail}`;
    }
  }
  return null;
}

function processSubtree(root: Node, toUrdu: boolean) {
  if (typeof document === 'undefined') return;

  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const parent = node.parentElement;
      if (!parent) return NodeFilter.FILTER_REJECT;
      const tag = parent.tagName;
      if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'CODE' || tag === 'PRE') {
        return NodeFilter.FILTER_REJECT;
      }
      if (parent.closest('[data-no-ur-translate], .font-arabic-script, .font-arabic')) {
        return NodeFilter.FILTER_REJECT;
      }
      return NodeFilter.FILTER_ACCEPT;
    },
  });

  let cur: Node | null;
  while ((cur = walker.nextNode())) {
    const textNode = cur as Text;
    if (toUrdu) {
      const orig = ORIGINAL_TEXT.get(textNode) ?? textNode.nodeValue ?? '';
      const mapped = translateString(orig);
      if (mapped && mapped !== textNode.nodeValue) {
        if (!ORIGINAL_TEXT.has(textNode)) ORIGINAL_TEXT.set(textNode, orig);
        textNode.nodeValue = mapped;
      }
    } else if (ORIGINAL_TEXT.has(textNode)) {
      const orig = ORIGINAL_TEXT.get(textNode)!;
      if (textNode.nodeValue !== orig) textNode.nodeValue = orig;
      ORIGINAL_TEXT.delete(textNode);
    }
  }

  if (root instanceof HTMLElement || root === document.body) {
    const fields = (root as HTMLElement).querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
      'input[placeholder], textarea[placeholder]'
    );
    fields.forEach((el) => {
      if (toUrdu) {
        const orig = ORIGINAL_PLACEHOLDER.get(el) ?? el.placeholder;
        const mapped = translateString(orig);
        if (mapped && mapped !== el.placeholder) {
          if (!ORIGINAL_PLACEHOLDER.has(el)) ORIGINAL_PLACEHOLDER.set(el, orig);
          el.placeholder = mapped;
        }
      } else if (ORIGINAL_PLACEHOLDER.has(el)) {
        el.placeholder = ORIGINAL_PLACEHOLDER.get(el)!;
        ORIGINAL_PLACEHOLDER.delete(el);
      }
    });
  }
}

/**
 * Zero-overhead when in English mode (no MutationObserver running!).
 * In Urdu mode, cleanly translates remaining UI chrome text nodes & placeholders
 * across all 19 pages without ever altering Arabic scripture, user input, or citations.
 */
export function UrduDomTranslator() {
  const { mounted, settings } = useApp();
  const isUr = mounted && settings.language === 'ur';

  useEffect(() => {
    if (!mounted || typeof document === 'undefined') return;
    if (!isUr) {
      processSubtree(document.body, false);
      return;
    }

    processSubtree(document.body, true);

    let rafId = 0;
    const pending = new Set<Node>();
    const flush = () => {
      rafId = 0;
      pending.forEach((n) => {
        if (document.body.contains(n)) processSubtree(n, true);
      });
      pending.clear();
    };

    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.type === 'childList') {
          m.addedNodes.forEach((n) => pending.add(n));
        } else if (m.type === 'characterData' && m.target) {
          const tn = m.target as Text;
          if (!ORIGINAL_TEXT.has(tn)) {
            const mapped = translateString(tn.nodeValue || '');
            if (mapped && mapped !== tn.nodeValue) {
              ORIGINAL_TEXT.set(tn, tn.nodeValue || '');
              tn.nodeValue = mapped;
            }
          }
        }
      }
      if (pending.size > 0 && !rafId) {
        rafId = window.requestAnimationFrame(flush);
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
    });

    return () => {
      observer.disconnect();
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [mounted, isUr]);

  return null;
}
