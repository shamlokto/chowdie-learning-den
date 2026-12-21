/* The one line Chowdie reads on the road map (bible/road.html, "Read to me"). The page plays audio/road/<key>.mp3.
     node tools/den-voices.js --lines bible/road-lines.mjs --id road
   Keep the words the same as LINE in bible/road.html: the clip's name is made from them. */
export const voiceLines = () => [
  { who: 'otter', s: 'This is the Road with Jesus. There are eight stops along the road, and each one is a true story from the Bible. All eight stops are ready. Start at Stop 1, The Night the Shepherds Ran, or tap any stop on the map.' },
];
