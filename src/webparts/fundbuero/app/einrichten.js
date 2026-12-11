// Legt einmalig Listen, Gruppen und Rechte an. Darf mehrfach laufen: Was schon da ist, bleibt.
//
// Wer darf was?
//                  alle Besucher       Lehrkräfte             Sekretariat
// Fundstuecke      lesen               eigene anlegen/ändern  alles
// Intern           nichts              anlegen, eigene lesen  alles     (geheime Merkmale, Lagerort)
// Anfragen         anlegen, eigene l.  anlegen, eigene l.     alles
// Verluste         anlegen, eigene l.  anlegen, eigene l.     alles
// Entscheidungen   nichts              nichts                 alles
// Protokoll        nichts              nichts                 alles
//
// "Eigene" setzt SharePoint selbst durch (ReadSecurity/WriteSecurity = 2). Das gilt nicht für Personen mit dem Recht
// "Listen verwalten". Darum bekommen Mitglieder der Website hier nur die Rechte von Besuchern.

export const LISTEN = { fund: 'Fundbuero-Fundstuecke', intern: 'Fundbuero-Intern', anfragen: 'Fundbuero-Anfragen', verluste: 'Fundbuero-Verluste', entscheidungen: 'Fundbuero-Entscheidungen', protokoll: 'Fundbuero-Protokoll' }
export const GRUPPEN = { lehrer: 'Fundbuero Lehrkraefte', sekretariat: 'Fundbuero Sekretariat' }
export const FERTIG = 'avh-lost-found:1' // steht nach vollständiger Einrichtung in der Beschreibung der Fundstücke-Liste

const LESEN = 138612833 // Standardstufe "Lesen", untere 32 Bit
const STUFEN = {
  einreichen: { name: 'Fundbuero Einreichen', low: LESEN + 2, text: 'Lesen und Einträge anlegen, nicht ändern oder löschen' },
  eintragen: { name: 'Fundbuero Eintragen', low: LESEN + 2 + 4, text: 'Lesen, Einträge anlegen und ändern, nicht löschen' },
}
const PLAN = [
  { name: LISTEN.fund, felder: { Kategorie: 'Text', Farbe: 'Text', Marke: 'Text', Fundort: 'Text', Funddatum: 'Text', Beschreibung: 'Note', Fundstatus: 'Text' }, lesen: 1, alle: 'lesen', lehrer: 'eintragen' },
  { name: LISTEN.intern, felder: { FundId: 'Number', Merkmale: 'Note', Lagerort: 'Text' }, lesen: 2, alle: null, lehrer: 'einreichen' },
  { name: LISTEN.anfragen, felder: { FundId: 'Number', Klasse: 'Text', Kontakt: 'Text', Nachweis: 'Note' }, lesen: 2, alle: 'einreichen', lehrer: 'einreichen' },
  { name: LISTEN.verluste, felder: { Kategorie: 'Text', Farbe: 'Text', Marke: 'Text', Ort: 'Text', Verlustdatum: 'Text', Merkmale: 'Note', Kontakt: 'Text' }, lesen: 2, alle: 'einreichen', lehrer: 'einreichen' },
  { name: LISTEN.entscheidungen, felder: { AnfrageId: 'Number', Ergebnis: 'Text', Notiz: 'Note' }, lesen: 2, alle: null, lehrer: null },
  { name: LISTEN.protokoll, felder: {}, lesen: 2, alle: null, lehrer: null },
]

async function gruppe(sp, name, beschreibung) {
  const da = (await sp.lesen('sitegroups?$select=Id,Title')).value.find((g) => g.Title === name)
  return da ?? sp.senden('sitegroups', { Title: name, Description: beschreibung })
}

export async function einrichten(sp, melde = () => {}) {
  melde('Gruppen und Berechtigungsstufen')
  const ich = await sp.lesen('currentuser?$select=Id')
  const lehrer = await gruppe(sp, GRUPPEN.lehrer, 'Darf Fundstücke eintragen')
  const sekretariat = await gruppe(sp, GRUPPEN.sekretariat, 'Verwaltet das Fundbüro und sieht alle Anfragen')
  const besitzer = await sp.vielleicht('associatedownergroup?$select=Id')
  const besucher = (await Promise.all(['associatedvisitorgroup', 'associatedmembergroup'].map((g) => sp.vielleicht(`${g}?$select=Id`)))).filter((g) => g?.Id)
  if (!besitzer?.Id) throw Error('Diese Website hat keine Besitzergruppe. Bitte eine normale Team- oder Kommunikationswebsite verwenden.')

  const stufen = (await sp.lesen('roledefinitions?$select=Id,Name,RoleTypeKind')).value
  const standard = (art) => {
    const s = stufen.find((x) => x.RoleTypeKind === art)
    if (!s) throw Error('Auf dieser Website fehlen die Standard-Berechtigungsstufen.')
    return s.Id
  }
  const rechte = { lesen: standard(2), bearbeiten: standard(6), voll: standard(5) }
  for (const [k, s] of Object.entries(STUFEN)) {
    const da = stufen.find((x) => x.Name === s.name) ?? await sp.senden('roledefinitions', { Name: s.name, Description: s.text, Order: 200, BasePermissions: { High: '176', Low: String(s.low) } })
    rechte[k] = da.Id
  }

  for (const p of PLAN) {
    melde(p.name)
    const pfad = sp.liste(p.name)
    if (!await sp.vielleicht(`${pfad}?$select=Id`)) await sp.senden('lists', { Title: p.name, BaseTemplate: 100, Description: '', EnableAttachments: p.name === LISTEN.fund })
    // Rechte zuerst, damit die Liste nie mit Inhalt offen steht
    const { HasUniqueRoleAssignments: eigene } = await sp.lesen(`${pfad}?$select=HasUniqueRoleAssignments`)
    if (!eigene) await sp.senden(`${pfad}/breakroleinheritance(copyRoleAssignments=false,clearSubscopes=true)`)
    const gib = (wer, was) => sp.senden(`${pfad}/roleassignments/addroleassignment(principalid=${wer},roledefid=${rechte[was]})`)
    await gib(besitzer.Id, 'voll')
    await gib(sekretariat.Id, 'bearbeiten')
    if (p.lehrer) await gib(lehrer.Id, p.lehrer)
    if (p.alle) for (const g of besucher) await gib(g.Id, p.alle)
    await sp.aendern(pfad, { ReadSecurity: p.lesen, WriteSecurity: 2, NoCrawl: p.lesen === 2, OnQuickLaunch: false })

    const felder = new Set((await sp.lesen(`${pfad}/fields?$select=InternalName`)).value.map((f) => f.InternalName))
    for (const [name, typ] of Object.entries(p.felder)) {
      if (felder.has(name)) continue
      const extra = typ === 'Note' ? ' NumLines="6" RichText="FALSE"' : ''
      await sp.senden(`${pfad}/fields/createfieldasxml`, { parameters: { SchemaXml: `<Field Type="${typ}" Name="${name}" StaticName="${name}" DisplayName="${name}"${extra} />`, Options: 8 } })
    }
    // Nicht darauf vertrauen, dass es geklappt hat: nachlesen
    const ist = await sp.lesen(`${pfad}?$select=HasUniqueRoleAssignments,ReadSecurity,WriteSecurity`)
    if (!ist.HasUniqueRoleAssignments || ist.ReadSecurity !== p.lesen || ist.WriteSecurity !== 2) throw Error(`Die Rechte der Liste ${p.name} ließen sich nicht setzen. Bitte das Fundbüro so nicht benutzen.`)
  }
  // SharePoint gibt der anlegenden Person Vollzugriff auf jede Liste. Sie behält ihn nur über die Besitzergruppe.
  melde('Abschluss')
  await sp.aendern(sp.liste(LISTEN.fund), { Description: FERTIG })
  for (const p of PLAN) {
    try { await sp.senden(`${sp.liste(p.name)}/roleassignments/getbyprincipalid(${ich.Id})`, undefined, { 'X-HTTP-Method': 'DELETE' }) } catch (e) { if (e.status !== 404) throw e }
  }
}
