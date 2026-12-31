# Chrome QA plan

Run the unpacked release extension in a fresh Chrome profile against routed fictional websites. Keep site files and local model assets available without internet access.

1. Exercise the toolbar popup, explicit activation, default Medium model, and visible status. Check Small and Large through the popup and check the displayed cover categories.
2. Check sensitive ranges and fields after detection, page changes, typing, scrolling, and viewport resize. Check visible public text and look for additional browser pages.
3. Exercise manual hide, temporary show, expiry, Auto, emergency mode, disable, and explicit activation after navigation.
4. Save Chrome compositor PNGs and decode their VP8 representation. Measure the marked page regions in both, compare them against visible baselines, and record frame sample limitations and failures.
