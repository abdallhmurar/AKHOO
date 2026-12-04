# Post-login loading — 4 December 2026

The owner reported a half-screen loading display after login on both phones and explicitly requested public publication. The keyboard-related cause remains a hypothesis: it has not been reproduced or confirmed fixed on a physical phone. The patch dismisses the keyboard before valid email login, signup, and OAuth.

**Latest owner feedback (4 December):** after an initial ambiguous reply, the owner explicitly confirmed Android is **still cropped**. Do not mark this bug resolved. The installed OTA identity was not captured, so patch installation on that phone is also unverified. Canceled the queued iOS upload rather than submit the keyboard-only candidate for App Review. Need a screenshot/short recording of the actual cropped screen to distinguish the affected screen, clipping direction, and layout from the video frame. Code inspection found no proven second cause; no speculative second visual patch was deployed.

## Source scope

- Android release branch `android/loading-fix-20261204`, source commit `86180b4d0c1563bdd237639285af752cf9b68aea`, based on shipped nearby-alert source `7da3f3c` (binary source `cb41e37`).
- iOS release branch `ios/loading-fix-20261204`, source commit `cbf47f6df52e57142df4006a424e870e8bd38b2a`, based on shipped 2.0.8 source `85cb5f7` (binary source `b6f74c1`).
- The initial main-based candidate `23db342` also changed the default `LaunchScreen.tsx` video fit. That file is not in the shipped native loading graph: Android re-exports the iOS component and both already use `contain`. The fit change is excluded from both releases. Do not claim the release changed video cropping or that the reported issue is conclusively resolved.
- No main merge, web/admin deployment, backend mutation, or old-runtime OTA. The release preserves nearby background alerts, request-photo access, partner enrollment, and shipped Android crash fixes. Vercel auto-deployment is disabled on these task branches.

## Android — published and downloaded successfully

- Google Play production **2.0.6 (11), completed** verified through the official API. Internal/alpha remain 9.
- Published Android-only OTA at **2026-12-04 15:08:42 UTC**, update group `32af9434-5783-489f-a9f2-3a95934967e3`, update ID `01a24199-b583-7649-9b4d-2741e71ab19b`.
- Runtime `2.0.6-nearby-v1`. Existing binary channel `nearby-test` already maps to branch `production`; mapping unchanged.
- Verified the public manifest returns this exact update to the installed binary's runtime/channel. Downloaded the Hermes bundle using the manifest-provided asset request headers; its SHA-256 matches both the manifest and the checked local export. Size **11,493,516 bytes**, SHA-256 base64url `AeuGtl-9o5RymMIXbQA61JOfhXf_tw2kHa45YW8bH3g`.
- An initial verification request omitted Expo's per-asset authorization headers and returned 403. Repeating with the same headers the native updater uses succeeded; this was a verification-client error, not evidence of a broken release.
- Runtime 2.0.5 still resolves to photo update `01a19c0d-165a-757c-ab4e-091fda0599d4`. No native version bump or Play listing change.
- Validation: typecheck; **394 tests / 64 files**; lint zero errors, one pre-existing warning; native configuration checks; Android export and shipped-presentation verification. Actual bundle graph checked, including three keyboard dismissals.
- The owner reports the screen is **still cropped** after being asked to open online, close/reopen and repeat login. Manifest availability is not proof the device installed this OTA. The harmless keyboard-dismiss change remains published; no claim of visual resolution.

## iOS — built, upload canceled after failed user check

- **2.0.9 (36)** built; next free build **37**. EAS build `a2c36489-7f15-458d-9130-5ed5905031e8`, profile `loading-release-209`, store distribution, **FINISHED** at 15:16 UTC.
- EAS upload submission `50489f1c-44e8-45d0-a156-157668c363e6` was queued, then **CANCELED** following the owner's explicit report that Android remains cropped. No TestFlight groups created and no App Review submission made. Build 36 was not visible to Apple's API at the last check.
- Preserve `partnerHomeBeta=true`, `nearbyBackgroundAlerts=true`, runtime `2.0.9-testflight-nearby-v1`, and disabled OTA. Historical profile naming does not make this a TestFlight-only release.
- Apple initially blocked the API with `FORBIDDEN.REQUIRED_AGREEMENTS_MISSING_OR_EXPIRED`. The owner was directed to review/accept the updated Developer Program License Agreement. API access subsequently succeeded; no agreement was accepted by automation.
- Current public **2.0.8 READY_FOR_SALE** verified through Apple API on 4 December.
- App Store version **`66d0eaae-d1c2-450f-94a8-7ad41bab5300`**, `PREPARE_FOR_SUBMISSION`, release `AFTER_APPROVAL` without a scheduled date. Arabic, English, Hebrew release notes updated only; existing descriptions, keywords, URLs, review credentials preserved. All **15 inherited screenshots COMPLETE**. Build not attached yet.
- Validation: typecheck; **389 tests / 62 files**; lint zero errors, one pre-existing warning. The actual 98,464,850-byte IPA's Info.plist, Expo.plist, embedded manifest and app.config were fetched by ZIP byte ranges and CRC-checked; confirmed version/build, disabled OTA, expected runtime, nearby/partner flags and location background mode/purpose. Full-file download stalled, so this is native configuration verification, not a full archive hash or an on-device test. Apple processing/review checks remain before submission.

## Remaining

Obtain an actual capture of the cropped screen and identify the failing layout (and installed Android update). Reproduce and fix the remaining cause before another rollout. The owner's public-release authorization remains; use a newly reserved build number for a changed iOS binary. Do not run the prepared submission script for the canceled keyboard-only candidate. Version 2.0.9 remains a draft with no attached build; shipped iOS 2.0.8 is unchanged.
