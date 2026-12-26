# YouTube upload — exact steps (when Google sign-in is available)

The video is ready: `media/pulse-point-demo.mp4` in this repo
(79 s, 1400×814, narrated, 1.28 MB).

1. In Chrome, sign in to the Google account **wangyunbo@gmail.com** (https://accounts.google.com).
   (On 2026-12-26 17:50 HKT the session had expired: Gmail/YouTube redirected to the login page.)
2. Open https://studio.youtube.com/ → the channel → **Create → Upload videos**.
3. Choose `media/pulse-point-demo.mp4`:

   ```js
   // run in the youtube.com tab via AppleScript ("execute javascript"), with the file
   // supplied as a Blob by the helper page if needed (see the sow-clock upload script)
   (() => {
     const blob = window.__vidBlob;
     if (!blob) return 'no blob';
     const file = new File([blob], 'pulse-point-demo.mp4', {type: 'video/mp4'});
     const input = document.querySelector('input[type=file]');
     if (!input) return 'no input';
     const dt = new DataTransfer(); dt.items.add(file);
     input.files = dt.files;
     input.dispatchEvent(new Event('change', {bubbles: true}));
     return 'dispatched';
   })()
   ```

4. Title: **Pulse Point — a 60-second reflex game for a Cloud9 booth**
   Description: see `docs/DEVPOST.md` tagline; add the repo + live links.
   Visibility: **Public**. Not made for kids. No third-party music.
5. Wait for processing → copy the link (https://youtu.be/…)
6. Paste the link into `docs/DEVPOST.md`, `docs/SUBMISSION-STATUS.md`, the Devpost
   "Demo video" field and the "Testing instructions" field.

## Then submit on Devpost

https://cloud9.devpost.com/ → My projects → Pulse Point → Submit.
Required: repo URL, live demo URL, description, video URL, methodology write-up,
tooling explanation (docs/TOOLING.md), and the optional bonus link (AI_SHOWCASE.md).
The submission text is in `docs/DEVPOST.md`.
