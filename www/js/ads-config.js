// The only place with ad IDs. These are Google's public test ads.
// Before release: set LIVE to true, fill in the live rewarded ID, and put the
// real App ID in android/app/src/main/AndroidManifest.xml.
const LIVE = false;

export const ADS = {
  testing: !LIVE,
  rewarded: LIVE ? '' : 'ca-app-pub-3940256099942544/5224354917',
};
