// The only place with ad unit IDs. The App ID is in
// android/app/src/main/AndroidManifest.xml.
// Set LIVE to true only for the version you publish. Builds made with
// `npm run phone` always show Google's test ads, whatever it says here.
const LIVE = false;

const live = LIVE && import.meta.env.MODE !== 'debug';
export const ADS = {
  testing: !live,
  rewarded: live
    ? 'ca-app-pub-3013177020568196/1539524242'
    : 'ca-app-pub-3940256099942544/5224354917',   // Google's public test ad
};
