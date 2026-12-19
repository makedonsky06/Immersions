(() => {
  const URL = 'https://jnuaryyzulxwlknjifva.supabase.co';
  const KEY = 'sb_publishable_G9rK1ls_IgXOzATCPyUIaw_WL9mnWXJ';
  const client = window.supabase.createClient(URL, KEY);
  let design = { elements: {} };
  const pathFor = (el, d) => {
    if (el === d.body) return 'body';
    const parts = [];
    while (el && el !== d.body) {
      let part = el.tagName.toLowerCase();
      if (el.id) {
        part += '#' + CSS.escape(el.id);
        parts.unshift(part);
        break;
      }
      let sibling = el, index = 1;
      while ((sibling = sibling.previousElementSibling)) {
        if (sibling.tagName === el.tagName) index++;
      }
      part += ':nth-of-type(' + index + ')';
      parts.unshift(part);
      el = el.parentElement;
    }
    return 'body>' + parts.join('>');
  };
  function apply(root) {
    if (!root || root.nodeType !== 1) return;
    const d = root.ownerDocument;
    const nodes = [root, ...root.querySelectorAll('*')];
    for (const el of nodes) {
      const styles = design.elements[pathFor(el, d)];
      if (!styles) continue;
      if (styles.hidden) { el.style.display = 'none'; continue; }
      el.style.display = '';
      if (styles.background) el.style.backgroundColor = styles.background;
      if (styles.color) el.style.color = styles.color;
      if (styles.fontSize) el.style.fontSize = styles.fontSize + 'px';
      if (styles.radius) el.style.borderRadius = styles.radius + 'px';
      if (styles.width) el.style.width = styles.width + '%';
      if (styles.opacity !== undefined && styles.opacity !== '') el.style.opacity = String(Number(styles.opacity) / 100);
      if (styles.padding) el.style.padding = styles.padding + 'px';
      if (styles.x || styles.y) el.style.transform = 'translate(' + Number(styles.x || 0) + 'px,' + Number(styles.y || 0) + 'px';
    }
  }
  async function load() {
    const { data } = await client.from('site_design').select('published_config').eq('id', 1).maybeSingle();
    if (data && data.published_config && typeof data.published_config === 'object') {
      design = data.published_config;
      if (!design.elements) design.elements = {};
      apply(document.body);
    }
  }
  const observer = new MutationObserver(records => {
    for (const record of records) {
      record.addedNodes.forEach(node => apply(node));
    }
  });
  observer.observe(document.body, { childList: true, subtree: true });
  load();
})();