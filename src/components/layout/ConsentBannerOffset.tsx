"use client";

import { useEffect } from "react";

/**
 * DubixGuard onay (çerez) bandı mobilde ekranın altına sabitleniyor ve alttaki
 * sabit "Hemen Ara / WhatsApp" çubuğunu örtüyordu. Bu bileşen bandın görünür
 * yüksekliğini ölçüp `--dg-consent-offset` CSS değişkenine yazar; StickyCallBar
 * bu değer kadar yukarı kayar. Bant kapanınca değişken sıfırlanır.
 */
const CONSENT_SELECTOR = 'div[role="dialog"][aria-live="polite"]';
const VAR_NAME = "--dg-consent-offset";

function isConsentBanner(el: Element): el is HTMLElement {
  if (!(el instanceof HTMLElement)) return false;
  if (getComputedStyle(el).position !== "fixed") return false;
  return /tıklama koruması|kişiselleştirme/i.test(el.textContent ?? "");
}

export function ConsentBannerOffset() {
  useEffect(() => {
    const root = document.documentElement;
    let frame = 0;
    let observed: HTMLElement | null = null;
    let resizeObserver: ResizeObserver | null = null;

    const measure = () => {
      frame = 0;
      const banner = Array.from(document.querySelectorAll(CONSENT_SELECTOR)).find(
        isConsentBanner
      );
      let offset = 0;
      if (banner) {
        const rect = banner.getBoundingClientRect();
        const visible = rect.height > 0 && rect.bottom > 0 && rect.top < window.innerHeight;
        if (visible) {
          offset = Math.max(0, Math.round(window.innerHeight - rect.top));
        }
        if (banner !== observed) {
          resizeObserver?.disconnect();
          observed = banner;
          if (typeof ResizeObserver !== "undefined") {
            resizeObserver = new ResizeObserver(schedule);
            resizeObserver.observe(banner);
          }
        }
      } else {
        observed = null;
        resizeObserver?.disconnect();
        resizeObserver = null;
      }
      root.style.setProperty(VAR_NAME, `${offset}px`);
    };

    function schedule() {
      if (frame) return;
      frame = window.requestAnimationFrame(measure);
    }

    measure();
    const mutationObserver = new MutationObserver(schedule);
    mutationObserver.observe(document.body, {
      childList: true,
      subtree: false,
      attributes: true,
      attributeFilter: ["style", "class"],
    });
    window.addEventListener("resize", schedule);
    window.addEventListener("orientationchange", schedule);

    return () => {
      mutationObserver.disconnect();
      resizeObserver?.disconnect();
      window.removeEventListener("resize", schedule);
      window.removeEventListener("orientationchange", schedule);
      if (frame) window.cancelAnimationFrame(frame);
      root.style.removeProperty(VAR_NAME);
    };
  }, []);

  return null;
}
