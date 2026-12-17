const b = document.createElement("button");
b.textContent = "BM";
b.title = "BOUBOU MABEL";
b.style.cssText = "all:initial;position:fixed;right:18px;bottom:18px;width:54px;height:54px;border-radius:50%;background:#d4af37;color:#050d20;font:700 18px system-ui;text-align:center;cursor:pointer;z-index:2147483647;box-shadow:0 4px 14px #0006";
b.onclick = () => { try { chrome.runtime.sendMessage("bm-open"); } catch { b.remove(); } };
document.documentElement.appendChild(b);
