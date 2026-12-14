'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const CONTENT = path.join(ROOT, 'content');
const OUT_DIR = path.join(ROOT, 'data');
const OUT = path.join(OUT_DIR, 'work.json');

const tracks = [
  { id: 'video', sources: ['football','motion','ai'],
    title: {de:'Video & KI', en:'Video & AI'},
    intro: {"de": "Ich trainiere eigene LoRAs und kombiniere Modellgewichte und Adapter in lokalen Bild- und Video-Workflows. Über APIs verbinde ich Open-Source-Tools und lokale GPU-Inferenz mit Cloud-Diensten. Wiederkehrende Produktionsschritte automatisiere ich mit n8n. Mit KI-gestützter Programmierung entwickle ich Prototypen für Desktop-Tools und SaaS-Anwendungen.", "en": "I train custom LoRAs and combine model checkpoints and adapters in local image and video workflows. I connect open-source tools and local GPU inference to cloud APIs, then automate repeatable production steps with n8n. I also prototype desktop tools and SaaS applications with AI-assisted coding."} },
  { id: 'automation', sources: ['automation'],
    title: {de:'Automatisierung', en:'Automation'},
    intro: {de:'Ich verbinde APIs, eigene Skripte und n8n. Hier zeige ich, wie ich Quellen prüfe, doppelte Antworten vermeide und die Zahl der Aktionen pro Durchlauf begrenze.', en:'I connect APIs, custom scripts and n8n. These projects show how I check sources, prevent duplicate replies and limit actions per run.'} },
  { id: 'design', sources: ['brand'],
    title: {de:'Grafik- und Mediendesign', en:'Graphic & Media Design'} }
];

function readJSON(p) {
  try { return JSON.parse(fs.readFileSync(p, 'utf8')); }
  catch (e) { console.warn('skip (invalid JSON):', p, e.message); return null; }
}

/* Flat CMS fields -> shape work.js understands */
function shape(raw, slug) {
  const it = { id: slug, compare: raw.compare, aspect_ratio: raw.aspect_ratio, media_width: raw.media_width };
  it.title = { de: raw.title_de || '', en: raw.title_en || raw.title_de || '' };
  it.summary = { de: raw.summary_de || '', en: raw.summary_en || raw.summary_de || '' };
  it.cover = raw.cover || '';
  it.chips = Array.isArray(raw.chips) ? raw.chips : [];
  if (raw.body_de || raw.body_en) it.body = { de: raw.body_de || '', en: raw.body_en || raw.body_de || '' };
  if (raw.video) it.video = raw.video;
  if (Array.isArray(raw.gallery) && raw.gallery.length) {
    it.gallery = raw.gallery.map(g => {
      if (typeof g === 'string') return { src: g, ar: 'auto', size: '1' };
      const src = (g && g.image) || '';
      if (!src) return null;
      return { src, ar: g.aspect_ratio || 'auto', size: g.size || '1' };
    }).filter(Boolean);
  }
  if (raw.link_url) it.link = { url: raw.link_url, label_de: raw.link_label || raw.link_url, label_en: raw.link_label || raw.link_url };
  if (Array.isArray(raw.tracks) && raw.tracks.length) {
    it.tracks = raw.tracks.map(t => ({
      id: t.id || '',
      title: { de: t.title_de || '', en: t.title_en || t.title_de || '' },
      text: { de: t.text_de || '', en: t.text_en || t.text_de || '' },
      chips: Array.isArray(t.chips) ? t.chips : []
    }));
  }
  it._order = typeof raw.order === 'number' ? raw.order : 999;
  return it;
}

// Only stage public site files. Source documents and unrelated uploads stay local.
const dist = path.join(ROOT, 'dist');
const files = new Set([
  'index.html','about.html','work.html','contact.html','danke.html','impressum.html','datenschutz.html',
  'assets/main.js','assets/work.js','assets/style.css','assets/branding.js','assets/favicon.svg',
  'assets/favicon.png','assets/portrait.jpg','assets/uploads/my-logo.png','content/site/branding.json',
  'admin/index.html','admin/config.yml','admin/preview.js','admin/preview-overrides.css'
]);
const home = readJSON(path.join(CONTENT,'site/home.json'));
files.add('assets/home.js');
files.add('content/site/home.json');
if (home.portrait) files.add(home.portrait);
const branding = readJSON(path.join(CONTENT,'site/branding.json'));
for (const src of [branding.logo_image, branding.favicon]) if (src) files.add(src);

const manifest = {};
const projects = [];
for (const source of ['football','ai','automation','brand','motion']) {
  const items = [];
  for (const file of fs.readdirSync(path.join(CONTENT,source)).sort()) {
    if (!file.endsWith('.json') || ['orion-flooring.json','motion-showcase.json'].includes(file)) continue;
    const slug = path.basename(file,'.json');
    const raw = readJSON(path.join(CONTENT,source,file));
    const item = shape(raw, slug.startsWith('map-summary_en-an-ai-assisted-coffee') ? 'morgenkante' : slug);
    items.push(slug);
    projects.push({source,item});
    for (const src of [item.cover,item.video,item.compare?.before,item.compare?.after,
      ...(item.gallery || []).map(g => g.src)]) {
      if (src && !/^https?:/.test(src)) {
        if (!/^assets\/[\s\S]+\.(png|jpe?g|webp|gif|mp4|avif)$/i.test(src)) throw Error(src);
        files.add(src);
      }
    }
    if (item.id === 'zahlen-gmbh') files.add('assets/uploads/gallery/zahlen-gmbh/zahlen-gmbh-infoblatt.pdf');
  }
  manifest[source] = {id:source,items};
}
const sections = tracks.map(({sources,...track},i) => {
  const items = projects.filter(({source,item}) => {
    if (item.id === 'morgenkante') return track.id === 'video';
    return sources.includes(source);
  }).map(p => p.item).sort((a,b) => a._order - b._order);
  items.forEach(item => delete item._order);
  return {...track,eyebrow:'0'+(i+1),items};
});
const cvs = {};
for (const role of ['General','Video','AI','Design']) {
  cvs[role] = {};
  for (const lang of ['DE','EN']) {
    const src = 'assets/cv/Saleem-Rishah-'+role+'-'+lang+'.pdf';
    const file = path.join(ROOT,src);
    if (!fs.existsSync(file)) continue;
    const pdf = fs.readFileSync(file);
    if (!pdf.toString('ascii',0,5).startsWith('%PDF-') || !pdf.includes('%%EOF')) throw Error('Invalid PDF '+src);
    files.add(src);
    cvs[role][lang] = src;
  }
}
fs.mkdirSync(OUT_DIR,{recursive:true});
fs.writeFileSync(OUT, JSON.stringify({sections},null,2));
fs.writeFileSync(path.join(CONTENT,'sections.json'),JSON.stringify(manifest,null,2));
files.add('data/work.json');
for (const src of files) {
  if ((src.startsWith('assets/') && !/\.(?:js|css|jpg|jpeg|webp|png|gif|svg|mp4|avif)$/i.test(src)
      && !/^assets\/cv\/Saleem-Rishah-(General|Video|AI|Design)-(DE|EN)\.pdf$/.test(src)
      && src !== 'assets/uploads/gallery/zahlen-gmbh/zahlen-gmbh-infoblatt.pdf')
      || src.includes('..') || src.includes('\\') || path.isAbsolute(src) || !fs.existsSync(path.join(ROOT,src))) throw Error('Check public asset '+src);
}
// Fail closed if a previous local build contains a withdrawn file.
function verifyOutput(dir) {
  for (const entry of fs.readdirSync(dir,{withFileTypes:true})) {
    const file = path.join(dir,entry.name);
    const relative = path.relative(dist,file).split(path.sep).join('/');
    if (entry.isDirectory()) verifyOutput(file);
    else if (entry.isSymbolicLink() || (!files.has(relative) && relative !== 'assets/cvs.js')) {
      throw Error('Unexpected public file. Review before rebuilding: '+relative);
    }
  }
}
fs.mkdirSync(dist,{recursive:true});
verifyOutput(dist);
for (const src of files) {
  const dest = path.join(dist,src);
  fs.mkdirSync(path.dirname(dest),{recursive:true});
  fs.copyFileSync(path.join(ROOT,src),dest);
}
fs.writeFileSync(path.join(dist,'assets/cvs.js'),'window.CVS = '+JSON.stringify(cvs)+';');
console.log('Public build: '+projects.length+' projects, '+files.size+' files plus CV manifest');
