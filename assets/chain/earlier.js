/* A line on the archived pages: this is the earlier version, here is the present one. Loaded by every page under <site>/earlier/. */
(() => {
  const now = location.pathname.replace(/\/earlier(?=\/|$)/, '') + location.search;
  class Earlier extends HTMLElement {
    connectedCallback() {
      this.attachShadow({ mode: 'open' }).innerHTML = `<style>
        :host{all:initial;position:fixed;z-index:2147483000;left:12px;bottom:12px;max-width:calc(100vw - 24px)}
        p{margin:0;display:flex;flex-wrap:wrap;align-items:center;gap:4px 14px;padding:10px 12px 10px 16px;background:#0d1116;color:#fff;font:16px/1.4 system-ui,sans-serif;border-radius:4px;box-shadow:0 2px 14px rgb(0 0 0/.35)}
        a{color:#fff;font-weight:700;display:inline-flex;align-items:center;min-height:36px;text-underline-offset:.2em}
        button{all:unset;cursor:pointer;width:40px;height:40px;text-align:center;font-size:22px;line-height:40px}
        a:focus-visible,button:focus-visible{outline:3px solid #4a8cf2;outline-offset:2px}
        @media print{:host{display:none}}</style>
        <p role="note">Earlier version of this site, December 2026. <a>Open the present page</a><button type="button" aria-label="Hide this note">×</button></p>`;
      this.shadowRoot.querySelector('a').href = now; this.shadowRoot.querySelector('button').onclick = () => this.remove();
    }
  }
  customElements.define('earlier-note', Earlier);
  const put = () => setTimeout(() => document.body.append(document.createElement('earlier-note')), 300);
  document.readyState === 'complete' ? put() : addEventListener('load', put);
})();
