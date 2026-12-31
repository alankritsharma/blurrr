# Local release handoff
The standalone repository contains source, frozen checkpoints, test fixtures and a lockfile. No remote or registry is required to run the detector. Confirm the organization, repository name, owner permissions and visibility before connecting any remote. This release intentionally keeps the original private research repository separate.

## Files
- Chrome full for three tiers or Lite for Small and Medium. Pick one.
- SDK tarball for offline installation.
- Three individual model archives, each with a load() entry point and local runtime.
- Playground archive with both the comparison page and a fictional inbox.
- SHA256SUMS covers the seven packaged archives. Check from dist with `shasum -a 256 -c SHA256SUMS`.

## Publication checklist
Verify the local annotated tag and clean worktree, then review the destination for existing commits or tags. Push without force after confirming the destination. Use the existing tag for a prerelease and attach only the seven named archives and checksum list. Do not upload the workspace backup, profiles, caches, earlier build directories or unrelated research. npm, Hugging Face and Chrome Web Store submissions require separate authorized accounts and review.
