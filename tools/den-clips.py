#!/usr/bin/env python3
"""Add (or refresh) short looping video clips over painted stills in a deck.

Each deck gets a small <script id="den-clips"> with its own map of  still image -> clip  (img/<dir>/v-<name>.mp4 plus
img/<dir>/v-<name>-poster.webp). Whenever the deck draws one of those stills as an SVG <image>, the clip is laid over it
at the same place, size, crop and clip-path: muted, inline, looping, with the poster underneath as the fallback.
With reduced motion the still stays. The block sits before the den-buddy tag (or stars.js), so the order stays
den-polish blocks, den-clips, den-buddy, stars.js (last). Run:
    python3 tools/den-clips.py
"""
import pathlib, re, json

ROOT = pathlib.Path(__file__).resolve().parent.parent

# deck -> {still as the deck writes it: clip path without extension}
CLIPS = {
    "maths/p1-deck04.html":     {"../img/maths/p1-m04.webp": "../img/maths/p1-m04-clip"},
    "stories/eagle-adv.html":   {"../img/eagle/peaksky.webp": "../img/eagle/v-peaksky"},
    "stories/leak-adv.html":    {"../img/leak/storm.webp": "../img/leak/v-storm"},
    "stories/trombone-adv.html": {"../img/trombone/night.webp": "../img/trombone/v-night"},
    "stories/talent-adv.html":  {"../img/talent/stage.webp": "../img/talent/v-stage"},
    "chinese/p2cn06.html":      {"../img/megan/nightmarket.webp": "../img/megan/v-nightmarket", "../img/cn/gardens.webp": "../img/cn/v-gardens"},
    "science/sci-03.html":      {"../img/sci/v-sprout.webp": "../img/sci/v-sprout", "../img/sci/v-leaf-sun.webp": "../img/sci/v-leaf-sun",
                                 "../img/sci/v-dandelion.webp": "../img/sci/v-dandelion"},
    "science/sci-04.html":      {"../img/sci/v-butterfly.webp": "../img/sci/v-butterfly"},
    "science/sci-06.html":      {"../img/sci/v-handwash.webp": "../img/sci/v-handwash"},
    "chinese/p2cn02.html":      {"../img/cn/v-liondance.webp": "../img/cn/v-liondance", "../img/cn/birthday.webp": "../img/cn/v-birthday"},
    "music/mus06.html":         {"../img/music/v-instruments.webp": "../img/music/v-instruments"},
    "science/sci-05.html":      {"../img/sci/v-heart.webp": "../img/sci/v-heart", "../img/sci/v-lungs.webp": "../img/sci/v-lungs", "../img/sci/v-handwash.webp": "../img/sci/v-handwash"},
    "science/sci-07.html":      {"../img/eco-mangrove.webp": "../img/v-mangrove"},
    "bible/abraham.html": {"../img/abraham/isaac.webp": "../img/abraham/v-isaac", "../img/abraham/journey.webp": "../img/abraham/v-journey", "../img/abraham/stars.webp": "../img/abraham/v-stars", "../img/abraham/visitors.webp": "../img/abraham/v-visitors"},
    "bible/ruth.html": {"../img/ruth/bethlehem.webp": "../img/ruth/v-bethlehem", "../img/ruth/boaz.webp": "../img/ruth/v-boaz"},
    "bible/samson.html": {"../img/samson/angel.webp": "../img/samson/v-angel"},
    "bible/david.html": {"../img/david/heart.webp": "../img/david/v-heart", "../img/david/lyre.webp": "../img/david/v-lyre"},
    "stories/bike-adv.html": {"../img/bike/glide.webp": "../img/bike/v-glide", "../img/bike/teach.webp": "../img/bike/v-teach"},
    "stories/bread-adv.html": {"../img/bread/loaf.webp": "../img/bread/v-loaf", "../img/bread/yeast.webp": "../img/bread/v-yeast"},
    "stories/dash-adv.html": {"../img/dash/dawn.webp": "../img/dash/v-dawn", "../img/dash/finish.webp": "../img/dash/v-finish"},
    "chinese/p2cn03.html": {"../img/cn/kopitiam.webp": "../img/cn/v-kopitiam"},
    "chinese/p2cn05.html": {"../img/cn/pets.webp": "../img/cn/v-pets"},
    "english/p2-eng07.html": {"../img/scene/ecp-sunset.webp": "../img/scene/v-ecp-sunset", "../img/scene/soup.webp": "../img/scene/v-soup", "../img/scene/ecp-bikes.webp": "../img/scene/v-ecp-bikes"},
    "english/p2-eng08.html": {"../img/scene/zoo.webp": "../img/scene/v-zoo"},
    "maths/p2-deck01.html": {"../img/maths/m01.webp": "../img/maths/v-m01"},
    "maths/p2-deck02.html": {"../img/maths/m02.webp": "../img/maths/v-m02"},
    "maths/p2-deck03.html": {"../img/maths/m03.webp": "../img/maths/v-m03"},
    "maths/p2-deck04.html": {"../img/maths/m04.webp": "../img/maths/v-m04"},
    "maths/p2-deck05.html": {"../img/maths/m05.webp": "../img/maths/v-m05"},
    "maths/p2-deck06.html": {"../img/maths/m06.webp": "../img/maths/v-m06"},
    "maths/p2-deck08.html": {"../img/maths/m08.webp": "../img/maths/v-m08"},
    "maths/p2-deck09.html": {"../img/maths/m09.webp": "../img/maths/v-m09"},
    "maths/p2-deck10.html": {"../img/maths/m10.webp": "../img/maths/v-m10"},
    "maths/p2-deck11.html": {"../img/maths/m11.webp": "../img/maths/v-m11"},
    "maths/p2-deck12.html": {"../img/maths/m12.webp": "../img/maths/v-m12"},
    "maths/p2-deck13.html": {"../img/maths/m13.webp": "../img/maths/v-m13"},
    "maths/p2-deck14.html": {"../img/maths/m14.webp": "../img/maths/v-m14"},
    "bible/noah.html": {"../img/noah/rain.webp": "../img/noah/v-rain", "../img/noah/dove.webp": "../img/noah/v-dove", "../img/noah/rainbow.webp": "../img/noah/v-rainbow"},
    "bible/builders.html": {"../img/builders/stormrock.webp": "../img/builders/v-stormrock", "../img/builders/stormsand.webp": "../img/builders/v-stormsand", "../img/builders/firm.webp": "../img/builders/v-firm"},
    "bible/nehemiah.html": {"../img/nehemiah/together.webp": "../img/nehemiah/v-together", "../img/nehemiah/done.webp": "../img/nehemiah/v-done", "../img/nehemiah/praise.webp": "../img/nehemiah/v-praise"},
    "bible/sheep.html": {"../img/sheep/search.webp": "../img/sheep/v-search", "../img/sheep/waters.webp": "../img/sheep/v-waters", "../img/sheep/stars.webp": "../img/sheep/v-stars"},
    "bible/jonah.html": {"../img/jonah/storm.webp": "../img/jonah/v-storm", "../img/jonah/fish.webp": "../img/jonah/v-fish", "../img/jonah/vine.webp": "../img/jonah/v-vine"},
    "bible/joseph.html": {"../img/joseph/caravan.webp": "../img/joseph/v-caravan", "../img/joseph/grain.webp": "../img/joseph/v-grain", "../img/joseph/forgive.webp": "../img/joseph/v-forgive"},
    "bible/daniel.html": {"../img/daniel/furnace.webp": "../img/daniel/v-furnace", "../img/daniel/praying.webp": "../img/daniel/v-praying", "../img/daniel/lions.webp": "../img/daniel/v-lions"},
    "bible/prodigal.html": {"../img/prodigal/run.webp": "../img/prodigal/v-run", "../img/prodigal/feast.webp": "../img/prodigal/v-feast"},
    "bible/children.html": {"../img/children/welcome.webp": "../img/children/v-welcome"},
    "bible/church.html": {"../img/church/pentecost.webp": "../img/church/v-pentecost", "../img/church/share.webp": "../img/church/v-share", "../img/church/grow.webp": "../img/church/v-grow"},
    "chinese/cantonese.html": {"../img/canto/who.webp": "../img/canto/v-who", "../img/canto/greet.webp": "../img/canto/v-greet", "../img/canto/goodbye.webp": "../img/canto/v-goodbye", "../img/canto/yumcha.webp": "../img/canto/v-yumcha", "../img/canto/birthday.webp": "../img/canto/v-birthday", "../img/canto/cny.webp": "../img/canto/v-cny", "../img/canto/call.webp": "../img/canto/v-call", "../img/canto/tea.webp": "../img/canto/v-tea"},
}

JS = r"""<script id="den-clips">
/* Short painted clips over their stills (generated by tools/den-clips.py): muted, inline, looping; the poster is the fallback; reduced motion keeps the still */
(()=>{const CLIPS=__MAP__,svg=document.getElementById('stage');if(!svg||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const NS='http://www.w3.org/2000/svg',XH='http://www.w3.org/1999/xhtml';
 function up(){svg.querySelectorAll('image').forEach(im=>{const c=CLIPS[im.getAttribute('href')];if(!c||im.dataset.clip)return;im.dataset.clip='1';
  const fo=document.createElementNS(NS,'foreignObject');['x','y','width','height','clip-path','opacity','style','transform'].forEach(a=>{const v=im.getAttribute(a);if(v!==null)fo.setAttribute(a,v)});
  if(!fo.getAttribute('x'))fo.setAttribute('x','0');if(!fo.getAttribute('y'))fo.setAttribute('y','0');fo.setAttribute('aria-hidden','true');
  const v=document.createElementNS(XH,'video');v.muted=true;v.loop=true;v.autoplay=true;v.playsInline=true;v.preload='metadata';
  ['muted','playsinline','loop','autoplay'].forEach(a=>v.setAttribute(a,''));v.poster=c+'-poster.webp';v.src=c+'.mp4';
  const fit=(im.getAttribute('preserveAspectRatio')||'').includes('slice')?'cover':'contain';
  v.setAttribute('style',`width:100%;height:100%;object-fit:${fit};display:block`);fo.appendChild(v);im.after(fo);const p=v.play();if(p&&p.catch)p.catch(()=>{})})}
 new MutationObserver(up).observe(svg,{childList:true,subtree:true});up();})();
</script>
"""

def apply(rel, mapping):
    p = ROOT / rel
    s = p.read_text(encoding="utf-8")
    s = re.sub(r'<script id="den-clips">.*?</script>\n', "", s, flags=re.S)
    # sit after den-polish's blocks and before the buddy (tools/den-polish.py), with stars.js last
    k = s.find('<script id="den-buddy"')
    if k == -1:
        k = s.rfind('<script src="../stars.js"')
    assert k != -1, rel
    s = s[:k] + JS.replace("__MAP__", json.dumps(mapping)) + s[k:]
    p.write_text(s, encoding="utf-8")
    missing = [c for c in mapping.values() if not (p.parent / (c + ".mp4")).resolve().exists()]
    print(rel, "clips", len(mapping), "MISSING " + ", ".join(missing) if missing else "")

if __name__ == "__main__":
    for rel, m in CLIPS.items():
        apply(rel, m)
