/** Tiny DOM helpers — no framework, just typed element creation. */
export function el(tag, attrs = {}, children = []) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
        if (v == null)
            continue;
        if (k === 'class')
            node.className = v;
        else if (k === 'html')
            node.innerHTML = v;
        else if (k === 'text')
            node.textContent = v;
        else
            node.setAttribute(k, v);
    }
    for (const c of children)
        node.append(c);
    return node;
}
export function clear(node) { while (node.firstChild)
    node.removeChild(node.firstChild); }
//# sourceMappingURL=dom.js.map