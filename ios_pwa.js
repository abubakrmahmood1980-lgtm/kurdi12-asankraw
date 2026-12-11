/* ==========================================================================
   iOS & iPadOS PWA INTEGRATION: Service Worker + Safari Install Guide + Dial
   ========================================================================== */
(function () {
  "use strict";

  // 1. Register 100% Offline Service Worker (works on HTTPS GitHub Pages)
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").then((reg) => {
        reg.addEventListener("updatefound", () => {
          const nw = reg.installing;
          if (!nw) return;
          nw.addEventListener("statechange", () => {
            if (nw.state === "installed" && navigator.serviceWorker.controller) {
              const t = document.getElementById("toast");
              if (t) {
                t.textContent = "✨ وەشانی نوێ ئامادەیە و بەبێ ئینتەرنێت خەزن کرا!";
                t.classList.add("show");
                setTimeout(() => t.classList.remove("show"), 3200);
              }
            }
          });
        });
      }).catch(() => {});
    });
  }

  // 2. Detect Standalone Home Screen Mode vs Regular Browser
  const isStandalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    window.navigator.standalone === true;

  const ua = navigator.userAgent || "";
  const isAppleTouch = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const banner = document.getElementById("iosInstallBanner");
  const dismissBtn = document.getElementById("dismissIosBanner");
  const DISMISS_KEY = "kurdi12_ios_install_dismissed_v1";

  // Show Safari Add-to-Home-Screen guide when opened in browser (not yet added to Home Screen)
  const forcePreview = location.hash && location.hash.includes("showguide=1");
  if (banner && !isStandalone) {
    let dismissed = false;
    try { dismissed = sessionStorage.getItem(DISMISS_KEY) === "1"; } catch {}
    if ((!dismissed && (isAppleTouch || window.innerWidth <= 1024)) || forcePreview) {
      banner.style.display = "block";
    }
  }
  if (dismissBtn && banner) {
    dismissBtn.addEventListener("click", () => {
      banner.style.display = "none";
      try { sessionStorage.setItem(DISMISS_KEY, "1"); } catch {}
    });
  }

  // 3. On iPhone, tapping the golden phone badge invokes Apple's native Call sheet too
  const phoneBtn = document.getElementById("copyPhoneBtn");
  if (phoneBtn && isAppleTouch) {
    phoneBtn.addEventListener("click", () => {
      setTimeout(() => { window.location.href = "tel:07504466708"; }, 180);
    });
  }

  // 4. Enhance Anki CSV button with Apple Native Share Sheet (iOS 15+ Safari) when available
  document.addEventListener("click", (e) => {
    const btn = e.target.closest("#exportAnkiBtn");
    if (!btn || !isAppleTouch || !navigator.canShare) return;
    // Wait a tick: if browser supports File sharing, provide native iOS Share Sheet
    try {
      const D = window.KURDI_DATA;
      if (!D || !D.FLASHCARD_DECKS) return;
      const lines = ["Front,Back,Deck"];
      D.FLASHCARD_DECKS.forEach(dk => {
        dk.cards.forEach(c => {
          const f = '"' + c.front.replace(/"/g, '""').replace(/\n/g, "<br>") + '"';
          const b = '"' + c.back.replace(/"/g, '""').replace(/\n/g, "<br>") + '"';
          const d = '"' + dk.title.replace(/"/g, '""') + '"';
          lines.push(`${f},${b},${d}`);
        });
      });
      const file = new File(["\uFEFF" + lines.join("\r\n")], "Kurdi12_Anki_Flashcards.csv", { type: "text/csv" });
      if (navigator.canShare({ files: [file] })) {
        navigator.share({
          files: [file],
          title: "کارتی Anki — زمان و ئەدەبی کوردی 12ی ئاسانکراو"
        }).catch(() => {});
      }
    } catch {}
  }, true);
})();
