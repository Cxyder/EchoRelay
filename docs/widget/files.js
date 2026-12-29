// The root is derived from the location of the widget guide, never query input.
// The distributed .json files remain valid stand-alone examples for the original site.
const original = 'https://cxyder.github.io/EchoRelay/';

export function widgetFiles(source, metadata, guideURL) {
  const base = new URL('../', guideURL);
  const target = base.protocol === 'https:' ? base.href : original;
  if (base.username || base.password) throw Error('A public URL is required');
  const doc = JSON.parse(source);
  const manifest = JSON.parse(metadata);
  if (doc.type !== 'APL') throw Error('Invalid document');
  const items = doc.mainTemplate.items[0].item.items;
  const launch = items.find(item => item.onPress?.type === 'OpenURL');
  const hint = items.find(item => item.text === 'cxyder.github.io/echorelay');
  if (launch.onPress.source !== original || !hint) throw Error('Unexpected widget format');
  if (target === original) return {source,metadata,target,custom:false};
  const link = target.slice('https://'.length);
  // APL interprets embedded expressions, so emit only a plain public site address.
  if (!/^[a-zA-Z0-9._%~:/-]+$/.test(link)) throw Error('Unsupported address');
  launch.onPress.source = target;
  if (link.length > 50) {
    hint.text = 'Usa il tuo segnalibro';
    const message = items.find(item => item.text?.includes('failed'));
    if (message) message.text = 'Pannello in Silk';
  } else {
    hint.text = link;
    if (link.length > 25) {
      hint.fontSize = '4.9vw';
      hint.maxLines = 2;
    }
  }
  const info = manifest.publishingInformation.locales['it-IT'][0].metadata;
  info.iconUri = new URL('images/widget-icon.png', target).href;
  info.previews = [new URL('images/widget-preview.png', target).href];
  return {source:JSON.stringify(doc,null,2) + '\n',metadata:JSON.stringify(manifest,null,2) + '\n',target,custom:true};
}
