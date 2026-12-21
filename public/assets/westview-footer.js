/* Westview Partners footer content adapter.
   Updates only text/links in the existing WordPress footer/off-canvas structure.
   Preserves grid, colors, scroll animations, and the rest of the site. */
(() => {
  'use strict';
  const cfg = window.__WV_FOOTER;
  if (!cfg || typeof cfg !== 'object') return;

  function heading(panel, name) {
    return Array.from(panel.querySelectorAll('h5'))
      .find(h => h.textContent.trim().toLowerCase() === name.toLowerCase());
  }
  function text(element, value) {
    if (element && element.textContent !== String(value ?? '')) element.textContent = String(value ?? '');
  }
  function updateLink(a, label, href) {
    if (!a) return;
    a.textContent = String(label ?? '');
    a.setAttribute('href', String(href || '#'));
  }
  function officeTitle(panel, before, after) {
    const h = heading(panel, before) || heading(panel, after);
    if (h) text(h, after);
    return h;
  }
  function apply() {
    const panel = document.getElementById('slide-out-widget-area');
    if (!panel) return;

    // Existing brand logo in the same footer, without changing its dimensions or wrapper.
    const logoSrc = window.__WV_FOOTER_BRAND?.logo || '/assets/westview-logo.svg';
    panel.querySelectorAll('.ft img.img-with-animation').forEach(img => {
      img.setAttribute('src', logoSrc);
      img.setAttribute('data-nectar-img-src', logoSrc);
      img.removeAttribute('srcset');
      img.alt = 'Westview Partners';
    });

    // Site nav appears in the native off-canvas footer. Replace links only.
    const siteH = officeTitle(panel, 'Site', cfg.siteTitle || 'Site');
    const siteColumn = siteH?.closest('.wpb_column');
    const siteList = siteColumn?.querySelector('.vc_wp_custommenu ul.menu');
    if (siteList && !siteList.dataset.wvFooterManaged) {
      siteList.replaceChildren();
      for (const entry of (cfg.links || [])) {
        if (!String(entry.label || '').trim()) continue;
        const li = document.createElement('li');
        li.className = 'menu-item';
        const anchor = document.createElement('a');
        updateLink(anchor, entry.label, entry.href);
        li.appendChild(anchor);
        siteList.appendChild(li);
      }
      siteList.dataset.wvFooterManaged = '1';
    }

    // Seoul and Shanghai are in one native two-office WordPress column.
    const seoulH = officeTitle(panel, 'Seoul', cfg.seoul?.title || 'Seoul');
    const officeCol = seoulH?.closest('.wpb_column');
    if (officeCol) {
      const ko = officeCol.querySelector('.nectar-cta.addkor .text');
      const en = officeCol.querySelector('.nectar-cta.addeng .text');
      text(ko, cfg.seoul?.addressKo ?? '');
      text(en, cfg.seoul?.addressEn ?? '');
      for (const el of [ko, en]) if (el) el.style.whiteSpace = 'pre-line';
      const contacts = Array.from(officeCol.querySelectorAll('.nectar-cta a.link_text'))
        .filter(a => !a.closest('.addkor,.addeng') && !a.closest('h6'));
      const phone = contacts[0], mail = contacts[1];
      if (phone) updateLink(phone, cfg.seoul?.phone, 'tel:' + String(cfg.seoul?.phone || '').replace(/[^+0-9]/g, ''));
      if (mail) {
        const email = String(cfg.seoul?.email || '').trim();
        updateLink(mail, email, email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? 'mailto:' + email : '#');
      }
      const shanghaiH = officeTitle(panel, 'Shanghai', cfg.shanghai?.title || 'Shanghai');
      const localCol = shanghaiH?.closest('.wpb_column') || officeCol;
      const address = Array.from(localCol.querySelectorAll('.nectar-cta h6 .text'))
        .find(el => el.textContent.includes('Shanghai') || el.closest('.nectar-cta'));
      text(address, cfg.shanghai?.address ?? '');
      if (address) address.style.whiteSpace = 'pre-line';
    }

    // Native lower copyright row; leave all borders and spacing unchanged.
    const copy = panel.querySelector('.ft .copy .nectar-responsive-text p')
      || panel.querySelector('.ft .copy p');
    text(copy, cfg.copyright ?? '');

    const lang = panel.querySelector('.ft .vc_col-sm-6.menu .vc_wp_custommenu a')
      || panel.querySelector('.ft .menu-saas-pull-right-container a');
    if (lang) {
      const label = String(cfg.language?.label ?? '');
      lang.href = String(cfg.language?.href || '#');
      lang.style.display = label ? '' : 'none';
      const icon = lang.querySelector('i');
      if (!lang.dataset.wvFooterManaged) {
        lang.replaceChildren();
        if (icon) lang.appendChild(icon);
        lang.appendChild(document.createTextNode((icon ? ' ' : '') + label));
        lang.dataset.wvFooterManaged = '1';
      }
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', apply, {once:true});
  else apply();
})();