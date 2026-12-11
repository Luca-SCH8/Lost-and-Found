// Legt einmalig die Liste, die Gruppe und die Rechte an. Darf mehrfach laufen: Was schon da ist, bleibt.
//
// Besucher und Mitglieder der Website: nur lesen
// Gruppe "Fundbuero Team" (Hausmeister, Sekretariat): eintragen, ändern, löschen
// Besitzer der Website: alles

export const LISTE = 'Fundbuero-Fundstuecke'
export const TEAM = 'Fundbuero Team'
export const FERTIG = 'avh-lost-found:2' // steht nach vollständiger Einrichtung in der Beschreibung der Liste

const FELDER = { Kategorie: 'Text', Farbe: 'Text', Fundort: 'Text', Funddatum: 'Text', Beschreibung: 'Note', Fundstatus: 'Text' }

export async function einrichten(sp) {
  const ich = await sp.lesen('currentuser?$select=Id')
  const team = (await sp.lesen('sitegroups?$select=Id,Title')).value.find((g) => g.Title === TEAM)
    ?? await sp.senden('sitegroups', { Title: TEAM, Description: 'Hausmeister und Sekretariat: dürfen Fundstücke eintragen und ändern' })
  const besitzer = await sp.vielleicht('associatedownergroup?$select=Id')
  const leser = (await Promise.all(['associatedvisitorgroup', 'associatedmembergroup'].map((g) => sp.vielleicht(`${g}?$select=Id`)))).filter((g) => g?.Id)
  if (!besitzer?.Id) throw Error('Diese Website hat keine Besitzergruppe. Bitte eine normale Team- oder Kommunikationswebsite verwenden.')

  const stufen = (await sp.lesen('roledefinitions?$select=Id,RoleTypeKind')).value
  const stufe = (art) => {
    const s = stufen.find((x) => x.RoleTypeKind === art)
    if (!s) throw Error('Auf dieser Website fehlen die Standard-Berechtigungsstufen.')
    return s.Id
  }
  const LESEN = stufe(2), MITWIRKEN = stufe(3), VOLL = stufe(5)

  const pfad = sp.liste(LISTE)
  if (!await sp.vielleicht(`${pfad}?$select=Id`)) await sp.senden('lists', { Title: LISTE, BaseTemplate: 100, Description: '', EnableAttachments: true })
  // Rechte zuerst, dann die Felder
  const { HasUniqueRoleAssignments: eigene } = await sp.lesen(`${pfad}?$select=HasUniqueRoleAssignments`)
  if (!eigene) await sp.senden(`${pfad}/breakroleinheritance(copyRoleAssignments=false,clearSubscopes=true)`)
  const gib = (wer, was) => sp.senden(`${pfad}/roleassignments/addroleassignment(principalid=${wer},roledefid=${was})`)
  await gib(besitzer.Id, VOLL)
  await gib(team.Id, MITWIRKEN)
  for (const g of leser) await gib(g.Id, LESEN)

  const felder = new Set((await sp.lesen(`${pfad}/fields?$select=InternalName`)).value.map((f) => f.InternalName))
  for (const [name, typ] of Object.entries(FELDER)) {
    if (felder.has(name)) continue
    const extra = typ === 'Note' ? ' NumLines="6" RichText="FALSE"' : ''
    await sp.senden(`${pfad}/fields/createfieldasxml`, { parameters: { SchemaXml: `<Field Type="${typ}" Name="${name}" StaticName="${name}" DisplayName="${name}"${extra} />`, Options: 8 } })
  }
  // Nicht darauf vertrauen, dass es geklappt hat: nachlesen
  if (!(await sp.lesen(`${pfad}?$select=HasUniqueRoleAssignments`)).HasUniqueRoleAssignments) throw Error('Die Rechte der Liste ließen sich nicht setzen. Bitte das Fundbüro so nicht benutzen.')
  await sp.aendern(pfad, { Description: FERTIG })
  // SharePoint gibt der anlegenden Person Vollzugriff auf die Liste. Sie behält ihn nur über die Besitzergruppe.
  try { await sp.senden(`${pfad}/roleassignments/getbyprincipalid(${ich.Id})`, undefined, { 'X-HTTP-Method': 'DELETE' }) } catch (e) { if (e.status !== 404) throw e }
  return team.Id
}
