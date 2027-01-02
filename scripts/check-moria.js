// Run with playwright-cli run-code on a locally served checkout. Use a fresh
// context so neither the offline cache nor the user's saved view can interfere.
async (page) => {
  const origin = page.url().split('/').slice(0,3).join('/');
  if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) throw new Error('Open the local atlas first.');
  const url = origin+'/maps/moria/';
  const browser = page.context().browser();
  const context = await browser.newContext({hasTouch:true, reducedMotion:'reduce', serviceWorkers:'block'});
  const tab = await context.newPage();
  const errors = [];
  tab.on('pageerror',error => errors.push(error.message));
  const check = (condition,message) => { if (!condition) throw new Error(message); };
  const settle = () => tab.evaluate(() => new Promise(resolve => {
    requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
  }));
  const resize = async (width,height) => { await tab.setViewportSize({width,height}); await settle(); };
  const places = ['west-gate','great-hall','mazarbul','second-hall','bridge','east-gate','mines','endless-stair','deep-water'];
  const sizes = [[320,568],[375,667],[390,844],[568,320],[768,1024],[1440,900]];
  try {
    await tab.goto(url);
    await tab.waitForSelector('.enhanced');
    await tab.evaluate(() => document.fonts.ready);
    for (const [width,height] of sizes) {
      await resize(width,height);
      const label = width+'×'+height;
      check(await tab.evaluate(() => document.documentElement.scrollWidth<=innerWidth &&
        document.documentElement.scrollHeight<=innerHeight+1),label+' overflows');
      for (const edition of ['illustration','survey']) {
        await tab.tap('[data-plate="'+edition+'"]');
        await settle();
        for (const id of places) {
          const pin = tab.locator('.map-pin[data-place="'+id+'"]');
          const box = await pin.boundingBox();
          const scene = label+' '+edition+' #'+id;
          check(box,scene+' is missing');
          // Test the actual hit target, including overlaps with adjacent pins.
          await tab.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);
          await settle();
          check(tab.url()===url+'#'+id && await tab.locator('article#'+id).isVisible(),scene+' opened the wrong place');
          check(await pin.isVisible(),scene+' lost the selected pin');
          await tab.tap('#show-index');
          await settle();
        }
      }
      // Avoid exhausting WebKit's per-document history quota in a tight loop.
      await tab.reload();
    }
    await resize(600,1024);
    await tab.goto(url+'?check=entry#bridge');
    await settle();
    check(await tab.locator('#gazetteer').evaluate(g=>g.scrollTop===0),'Fragment scrolled under the toolbar');
    await tab.locator('#map-viewport').focus();
    for(let i=0;i<6;i++) await tab.keyboard.press('=');
    await tab.keyboard.press('ArrowLeft');
    await settle();
    const transform = () => tab.locator('#map-plate').evaluate(el=>getComputedStyle(el).transform);
    const previous = await transform();
    await tab.click('#next');
    await tab.goBack();
    await settle();
    check(await transform()===previous,'Back lost the maximum zoom or pan');
    await tab.click('#fit-map');
    await tab.click('#expand-map');
    await tab.click('.map-pin[data-place="great-hall"]');
    await tab.keyboard.press('Escape');
    await settle();
    check(await tab.locator('.map-pin[aria-pressed=true]').isVisible(),'Closing the expanded view lost the hall');
    check(!errors.length,errors.join('\n'));
    return {taps:sizes.length*2*places.length,history:'ok',expanded:'ok'};
  } finally {
    await context.close();
  }
}
