// node brand.mjs <exe> <ico> <name>: puts the game's name and icon on the Electron exe
import fs from 'fs'; import { createRequire } from 'module'; import { pathToFileURL } from 'url';
const R = await import(pathToFileURL(createRequire(process.env.NPM_DIR + '/').resolve('resedit')));
const { NtExecutable, NtExecutableResource, Resource, Data } = R.default?.NtExecutable ? R.default : R, [exe, ico, name] = process.argv.slice(2);
const pe = NtExecutable.from(fs.readFileSync(exe)), res = NtExecutableResource.from(pe), icon = Data.IconFile.from(fs.readFileSync(ico));
const g = Resource.IconGroupEntry.fromEntries(res.entries)[0]; Resource.IconGroupEntry.replaceIconsForResource(res.entries, g.id, g.lang, icon.icons.map(i => i.data));
const v = Resource.VersionInfo.fromEntries(res.entries)[0]; v.setFileVersion(1, 5, 0, 0); v.setProductVersion(1, 5, 0, 0);
for (const l of v.getAllLanguagesForStringValues()) v.setStringValues(l, { ProductName: name, FileDescription: name, InternalName: name, OriginalFilename: name + '.exe', CompanyName: 'Volthold' });
v.outputToResourceEntries(res.entries); res.outputResource(pe); fs.writeFileSync(exe, Buffer.from(pe.generate()));
