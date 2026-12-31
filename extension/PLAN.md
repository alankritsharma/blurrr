# Chrome extension implementation

- Use a Manifest V3 toolbar popup to grant temporary access and inject the redaction controller into the current tab.
- Keep detector instances and tier loading in the extension service worker. Batch changed text for local inference and discard stale results.
- Use opaque DOM range and element covers on the original page. Cover candidates while inference is pending, then keep the matching ranges. Track scrolling, layout changes, new nodes and input events.
- Expose the protection state and model tier in the popup. Add page context-menu controls for manual hides, exceptions and a full-page emergency cover.
- Exercise activation, automatic and manual masking, layout updates and cleanup in Chrome with the release test owner.
