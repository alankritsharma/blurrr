# Capture screens from real apps

A small Chrome extension for building a test set. It saves the text you can see on a page, and you mark what should be hidden. An AI model wrote every synthetic v3 screen, so only real apps can show whether a detector works outside that writing style.

**Goal:** 200 screens from at least 15 apps.

## Set up once

1. Open `chrome://extensions` in Chrome or another Chromium browser.
2. Turn on **Developer mode**.
3. Click **Load unpacked** and choose this folder, `v3/capture`.
4. Pin **blurrr capture** to the toolbar.

## Capture

1. Sign in to an app with a **fake account** and fill it with made-up details.
2. Click the toolbar button, then **Capture this screen**. `Alt+Shift+C` does the same and keeps open menus open.
3. Repeat on other pages. The number on the button counts screens still to label.

## Label

1. Click the toolbar button, then **Label waiting screens**.
2. Select a private value and press its letter, or click its label. The page lists what counts as private.
3. Press `Space` to preview the blur. Anything private you can still read needs a label.
4. Correct the app name, then click **Mark as checked**. A screen with nothing private is useful too.

To fix a label, click the highlighted value and press another letter, or press Backspace to remove it. `Z` undoes the last change.

## Export and check

Click **Export checked screens**, move `real-apps.jsonl` into `v3/data/real/`, then run this from the repository root:

```sh
node v3/check_real.mjs
```

It reports mistakes, likely missed labels and what is still thin. Each export holds every checked screen, so replace the old file. Export often, because removing the extension deletes its captures.

## Rules

- **Fake accounts only.** If a real person's details appear, select them and choose **Cut text out**, or delete the capture.
- **Never train on these screens.** Use them only for the final score.
- **Label before looking at any model's output,** so its mistakes don't influence you.
- **Ask a second person to check.** They can open the exported file with **Import**.
- **Keep the files out of git.** The text belongs to the apps, and this repository is public. `v3/data/real/` is ignored, so share the file privately.

## What to capture

Aim for about 13 screens per app, with about 40% showing nothing private. These kinds of app cover the types that are thin in the synthetic data:

| Kind of app | Likely to show |
|---|---|
| Code hosting and cloud consoles | API keys, tokens, private keys, IP addresses |
| Database and hosting dashboards | database passwords, connection addresses |
| Password managers | passwords, recovery codes |
| Email, chat and calendars | names, one-time codes, reset and invite links |
| Shops, travel and billing | addresses, card endings, customer numbers |
| Customer lists and support desks | names, phone numbers, customer numbers |
| HR, tax, insurance and car rental | birth dates, government IDs, licence plates |
| News, docs and dashboards | nothing private, but many numbers that look it |

## What it reads

[read_page.js](read_page.js) keeps only text that is on screen. It skips hidden and scrolled-away text, and reads a masked password as dots. A future blur tool should reuse this file, so that the test matches what it really sees.

It cannot read text drawn as a picture (Google Docs and Sheets, for example), icons added by CSS, or embedded parts from another site. The popup says when an embedded part was skipped. Text cut off with `…` is saved in full. Text covered by a pop-up is saved too.

The extension can read a page only when you ask it to, and it has no network access. Captures stay in the browser until you export them.
