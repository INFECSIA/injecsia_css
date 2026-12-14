/* ==========================================================================
   !NJECS!A documentation behaviour.
   Vanilla JS only: theme switching, tabs, dialogs, animation gallery,
   clipboard helpers and a few attribute-state demos.
   ========================================================================== */
(() => {
  'use strict';

  const THEME_KEY = 'injecsia-theme';
  const THEMES = new Set(['auto', 'light', 'dark', 'hc', 'sepia']);

  /* --- Theme ------------------------------------------------------------- */
  function initTheme() {
    const select = document.querySelector('[data-theme-select]');
    if (!select) return;

    let stored = 'auto';
    try {
      stored = localStorage.getItem(THEME_KEY) || 'auto';
    } catch {
      stored = 'auto';
    }
    if (!THEMES.has(stored)) stored = 'auto';

    const apply = (value) => {
      if (!THEMES.has(value)) value = 'auto';
      if (value === 'auto') {
        document.documentElement.removeAttribute('data-theme');
      } else {
        document.documentElement.setAttribute('data-theme', value);
      }
      select.value = value;
      try {
        localStorage.setItem(THEME_KEY, value);
      } catch {
        /* storage may be unavailable (file://, private mode) */
      }
    };

    apply(stored);
    select.addEventListener('change', () => apply(select.value));

    document.querySelectorAll('[data-theme-set]').forEach((button) => {
      button.addEventListener('click', () => apply(button.getAttribute('data-theme-set')));
    });
  }

  /* --- Tabs -------------------------------------------------------------- */
  function initTabs() {
    document.querySelectorAll('.inj-tabs').forEach((root) => {
      const list = root.querySelector('[role="tablist"]');
      if (!list) return;
      const tabs = Array.from(list.querySelectorAll('[role="tab"]'));
      if (tabs.length === 0) return;

      const select = (tab, focus = true) => {
        tabs.forEach((item) => {
          const selected = item === tab;
          item.setAttribute('aria-selected', String(selected));
          item.tabIndex = selected ? 0 : -1;
          const panel = document.getElementById(item.getAttribute('aria-controls'));
          if (panel) panel.hidden = !selected;
        });
        if (focus) tab.focus();
      };

      tabs.forEach((tab, index) => {
        tab.addEventListener('click', () => select(tab, false));
        tab.addEventListener('keydown', (event) => {
          let next = null;
          const rtl = getComputedStyle(list).direction === 'rtl';
          if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
            const step = event.key === 'ArrowRight' ? 1 : -1;
            const offset = rtl ? -step : step;
            next = tabs[(index + offset + tabs.length) % tabs.length];
          } else if (event.key === 'Home') {
            next = tabs[0];
          } else if (event.key === 'End') {
            next = tabs[tabs.length - 1];
          }
          if (next) {
            event.preventDefault();
            select(next);
          }
        });
      });

      const initial =
        tabs.find((tab) => tab.getAttribute('aria-selected') === 'true') || tabs[0];
      select(initial, false);
    });
  }

  /* --- Dialogs ----------------------------------------------------------- */
  function initDialogs() {
    document.querySelectorAll('[data-dialog-open]').forEach((trigger) => {
      trigger.addEventListener('click', () => {
        const dialog = document.getElementById(trigger.getAttribute('data-dialog-open'));
        if (dialog && typeof dialog.showModal === 'function') dialog.showModal();
      });
    });

    document.querySelectorAll('dialog').forEach((dialog) => {
      dialog.addEventListener('click', (event) => {
        if (event.target === dialog) dialog.close();
      });
      dialog.querySelectorAll('[data-dialog-close]').forEach((button) => {
        button.addEventListener('click', () => dialog.close());
      });
    });
  }

  /* --- Animation gallery ------------------------------------------------- */
  function initGallery() {
    const gallery = document.querySelector('[data-anim-gallery]');
    if (!gallery) return;

    const names = (window.INJECSIA_ANIMATIONS || []).filter(
      (name) => !name.startsWith('scroll-')
    );
    const search = document.querySelector('[data-anim-search]');
    const count = document.querySelector('[data-anim-count]');
    const fragment = document.createDocumentFragment();
    const cards = [];

    names.forEach((name) => {
      const card = document.createElement('article');
      card.className = 'demo-anim-card';
      card.dataset.name = name;

      const stage = document.createElement('div');
      stage.className = 'demo-anim-stage';

      const box = document.createElement('div');
      box.className = 'demo-anim-box';
      box.dataset.animBox = '';
      stage.append(box);

      const meta = document.createElement('div');
      meta.className = 'demo-anim-meta';

      const label = document.createElement('code');
      label.className = 'demo-anim-name';
      label.textContent = `inj-anim-${name}`;

      const replay = document.createElement('button');
      replay.type = 'button';
      replay.className = 'inj-btn';
      replay.dataset.variant = 'secondary';
      replay.dataset.size = 'sm';
      replay.textContent = 'Yenidən';
      replay.setAttribute('aria-label', `Animasiyanı yenidən oynat: ${name}`);
      replay.addEventListener('click', () => play(box, name));

      meta.append(label, replay);
      card.append(stage, meta);
      fragment.append(card);
      cards.push({ card, box, name, played: false });
    });

    gallery.append(fragment);

    const play = (box, name) => {
      box.classList.remove(`inj-anim-${name}`);
      // Force a reflow so the animation can restart.
      void box.offsetWidth;
      box.classList.add(`inj-anim-${name}`);
    };

    const reveal = (entry) => {
      const item = cards.find(({ card }) => card === entry.target);
      if (!item || item.played) return;
      item.played = true;
      play(item.box, item.name);
    };

    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(
        (entries) => entries.forEach(reveal),
        { rootMargin: '0px 0px -10% 0px', threshold: 0.2 }
      );
      cards.forEach(({ card }) => observer.observe(card));
    } else {
      cards.forEach(({ box, name }) => play(box, name));
    }

    if (search) {
      const empty = document.createElement('p');
      empty.className = 'demo-note';
      empty.textContent = 'Uyğun animasiya tapılmadı. Başqa ad yazın.';
      empty.hidden = true;
      gallery.after(empty);

      search.addEventListener('input', () => {
        const query = search.value.trim().toLowerCase();
        let visible = 0;
        cards.forEach(({ card, name }) => {
          const match = name.includes(query);
          card.hidden = !match;
          if (match) visible += 1;
        });
        empty.hidden = visible !== 0;
        if (count) count.textContent = `${visible} / ${names.length} animasiya`;
      });
    }

    if (count) count.textContent = `${names.length} animasiya`;
  }

  /* --- Clipboard --------------------------------------------------------- */
  function initCopy() {
    document.querySelectorAll('[data-copy]').forEach((button) => {
      button.addEventListener('click', async () => {
        const scope = button.closest('.demo-code') || document;
        const target = scope.querySelector('pre, code');
        if (!target) return;
        const text = target.textContent.trim();
        try {
          await navigator.clipboard.writeText(text);
        } catch {
          const area = document.createElement('textarea');
          area.value = text;
          area.setAttribute('readonly', '');
          area.style.position = 'fixed';
          area.style.opacity = '0';
          document.body.append(area);
          area.select();
          document.execCommand('copy');
          area.remove();
        }
        const original = button.textContent;
        button.textContent = 'Kopyalandı ✓';
        setTimeout(() => {
          button.textContent = original;
        }, 1500);
      });
    });
  }

  /* --- Attribute demos --------------------------------------------------- */
  function initStateDemos() {
    document.querySelectorAll('[data-busy-toggle]').forEach((button) => {
      button.addEventListener('click', () => {
        const target = document.getElementById(button.getAttribute('data-busy-toggle'));
        if (!target) return;
        const busy = target.getAttribute('aria-busy') === 'true';
        target.setAttribute('aria-busy', String(!busy));
        button.textContent = busy ? 'Yükləməni göstər' : 'Yükləməni dayandır';
      });
    });

    document.querySelectorAll('[data-pressed-toggle]').forEach((button) => {
      button.addEventListener('click', () => {
        const pressed = button.getAttribute('aria-pressed') === 'true';
        button.setAttribute('aria-pressed', String(!pressed));
      });
    });
  }

  /* --- Navigation -------------------------------------------------------- */
  function initNav() {
    const current = location.pathname.split('/').pop() || 'index.html';
    let active = null;

    document.querySelectorAll('.demo-header .inj-nav a').forEach((link) => {
      const target = link.getAttribute('href');
      if (target === current) {
        link.setAttribute('aria-current', 'page');
        active = link;
      }
    });

    // On narrow screens the nav is a horizontal scroller. Bring the current
    // page into view instead of leaving it clipped outside the viewport.
    if (active) {
      const scroller = active.closest('nav');
      if (scroller && scroller.scrollWidth > scroller.clientWidth + 1) {
        const offset =
          active.getBoundingClientRect().left -
          scroller.getBoundingClientRect().left +
          scroller.scrollLeft;
        scroller.scrollLeft = Math.max(0, offset - 16);
      }
    }
  }

  /* --- Attributes & Element page helpers --------------------------------- */
  function initHiddenToggle() {
    const toggle = document.getElementById('toggle-hidden');
    const target = document.getElementById('hidden-target');
    if (toggle && target) {
      toggle.addEventListener('click', () => {
        target.hidden = !target.hidden;
        toggle.setAttribute('aria-expanded', String(!target.hidden));
      });
    }
  }

  function initElementDemos() {
    const template = document.getElementById('demo-card-template');
    if (template && !customElements.get('demo-card')) {
      class DemoCard extends HTMLElement {
        constructor() {
          super();
          this.attachShadow({ mode: 'open' }).append(template.content.cloneNode(true));
        }
      }
      customElements.define('demo-card', DemoCard);
    }

    const canvas = document.getElementById('demo-canvas');
    if (canvas) {
      const context = canvas.getContext('2d');
      const gradient = context.createLinearGradient(0, 0, 400, 160);
      gradient.addColorStop(0, '#4f46e5');
      gradient.addColorStop(1, '#10b981');
      context.fillStyle = gradient;
      context.fillRect(0, 0, 400, 160);
      context.fillStyle = '#ffffff';
      context.font = '600 22px system-ui, sans-serif';
      context.textAlign = 'center';
      context.fillText('canvas', 200, 90);
    }
  }

  function init() {
    initTheme();
    initTabs();
    initDialogs();
    initGallery();
    initCopy();
    initStateDemos();
    initHiddenToggle();
    initElementDemos();
    initNav();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
