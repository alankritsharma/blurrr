# Privacy and limits
The extension operates on the tab you activate. It inspects page text and element geometry and runs bundled models locally. Text is passed between the content script and extension components in Chrome. No account, telemetry, cloud inference, external model downloads or analytics are required. The page itself, Chrome, and any meeting or recording apps operate under their own privacy policies.

Chrome permissions
- activeTab and scripting allow inspection and overlays on the selected page.
- storage keeps extension preferences. Do not put secrets in settings.
- contextMenus provides manual actions.
- offscreen hosts the worker used for bundled local inference.

**Use fictional inputs only.** Visual covers leave the underlying content accessible to the website, developer tools, accessibility software and clipboard. A page may alter or remove them. This is not a document sanitizer. Loading, scrolling, page changes, animations or an unrecognized credential can expose content. A reveal is visible to everyone. No protection is provided for other tabs, system UI, browser notifications, desktop apps or the meeting itself. Images, video, canvas text and inaccessible embedded content are not reliably inspected. Stop presenting before navigating, changing settings or disabling protection.
