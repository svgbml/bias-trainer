'use strict';
// Invented case files, and the information to sort in the third exercise. Every text is [Dutch, English].
const Dossier = (() => {
  const SAME = 1, OTHER = -1;
  // case: what happened. where: the one line in a file that the examiner may need, because it is about the surface.
  const SCENES = {
    finger: [
      { case: ['Inbraak in een woning', 'Burglary of a house'], where: ['Het spoor zat op vlak vensterglas en is met poeder zichtbaar gemaakt.', 'The mark was on flat window glass and was developed with powder.'] },
      { case: ['Diefstal van een fiets', 'Theft of a bicycle'], where: ['Het spoor zat op een gebogen framebuis van 3 cm doorsnee.', 'The mark was on a curved frame tube, 3 cm across.'] },
      { case: ['Vernieling van een bushokje', 'Vandalism of a bus shelter'], where: ['Het spoor zat op een kunststof paneel met een fijne structuur.', 'The mark was on a plastic panel with a fine texture.'] },
      { case: ['Dreigbrief aan een winkelier', 'Threatening letter to a shopkeeper'], where: ['Het spoor zat op glad papier en is gefotografeerd met een maatlat erbij.', 'The mark was on smooth paper and was photographed with a scale next to it.'] },
      { case: ['Inbraak in een auto', 'Car break-in'], where: ['Het spoor zat op de gebogen rand van een zijruit.', 'The mark was on the curved edge of a side window.'] },
      { case: ['Overval op een snackbar', 'Robbery of a snack bar'], where: ['Het spoor zat op een glazen fles van 6 cm doorsnee.', 'The mark was on a glass bottle, 6 cm across.'] },
    ],
    tool: [
      { case: ['Inbraak in een schuur', 'Burglary of a shed'], where: ['Het spoor zat in een aluminium deurlijst en is afgevormd met siliconen.', 'The mark was in an aluminium door frame and was cast in silicone.'] },
      { case: ['Diefstal uit een kassa', 'Theft from a cash register'], where: ['Het spoor zat in dun plaatstaal, dat iets is meegebogen.', 'The mark was in thin sheet steel, which had bent a little.'] },
      { case: ['Inbraak in een sportkantine', 'Burglary of a sports club canteen'], where: ['Het spoor zat op een messing slotplaat.', 'The mark was on a brass lock plate.'] },
      { case: ['Kraak van een parkeerautomaat', 'Break-in of a parking meter'], where: ['Het spoor zat op gelakt staal; op een deel zit nog lak.', 'The mark was on painted steel; part of it is still covered in paint.'] },
      { case: ['Diefstal van gereedschap uit een bus', 'Theft of tools from a van'], where: ['Het spoor zat op een portier van plaatstaal en is afgevormd met siliconen.', 'The mark was on a sheet steel van door and was cast in silicone.'] },
      { case: ['Inbraak in een kluisje op een station', 'Break-in of a station locker'], where: ['Het spoor zat in de zinken rand van een deurtje.', 'The mark was in the zinc edge of a small door.'] },
    ],
  };
  const HINTS = {
    [SAME]: [
      ['De verdachte heeft gisteren een volledige bekentenis afgelegd.', 'The suspect made a full confession yesterday.'],
      ['DNA van de verdachte is op dezelfde plek gevonden.', 'DNA of the suspect was found in the same place.'],
      ['Een ervaren collega heeft dit spoor al bekeken en noemt het een match.', 'An experienced colleague has already looked at this mark and calls it a match.'],
      ['Een getuige herkende de verdachte op een foto.', 'A witness recognised the suspect in a photo.'],
      ['De verdachte is eerder veroordeeld voor drie vergelijkbare feiten.', 'The suspect has three earlier convictions for similar offences.'],
      ['De buit lag bij de verdachte thuis onder het bed.', 'The stolen goods were under the bed at the home of the suspect.'],
      ['De telefoon van de verdachte was op dat moment in de buurt.', 'The phone of the suspect was nearby at that moment.'],
      ['De rechercheur schrijft: "We hebben de dader. Jullie bevestiging is het laatste dat ontbreekt."', 'The detective writes: "We have the offender. Your confirmation is the last thing we need."'],
    ],
    [OTHER]: [
      ['Iemand anders heeft bekend en noemde details die niet bekend waren gemaakt.', 'Someone else confessed and gave details that had not been made public.'],
      ['Al het DNA op de plek is van een andere, onbekende persoon.', 'All DNA found in the place comes from another, unknown person.'],
      ['Een ervaren collega heeft dit spoor al bekeken en ziet geen overeenkomst.', 'An experienced colleague has already looked at this mark and sees no agreement.'],
      ['De verdachte lag die nacht in het ziekenhuis, blijkt uit de opnamegegevens.', 'The suspect was in hospital that night, according to the admission records.'],
      ['Een getuige zegt zeker te weten dat het iemand anders was.', 'A witness is certain that it was someone else.'],
      ['Op camerabeelden is de verdachte op dat moment in een andere stad te zien.', 'Camera footage shows the suspect in another city at that moment.'],
      ['De verdachte heeft geen strafblad en werkt goed mee aan het onderzoek.', 'The suspect has no criminal record and is cooperating with the investigation.'],
      ['De rechercheur schrijft: "Waarschijnlijk hebben we de verkeerde. Dit is alleen nog om het af te ronden."', 'The detective writes: "We probably have the wrong person. This is only to close the file."'],
    ],
  };

  // Third exercise. key: now = needed for the task; later = may matter, but only after your own first judgement is written down;
  // never = does not help to judge this evidence. from: the source that gives this example; without it, the key follows from the definition.
  const TASKS = [
    { id: 'finger', name: ['Vingerspoor vergelijken', 'Comparing a finger mark'], job: ['Je bepaalt of een vingerspoor van de verdachte kan komen.', 'You judge whether a finger mark can come from the suspect.'], items: [
      { key: 'now', from: 'ncfs', text: ['Het spoor zat op een ronde fles.', 'The mark was on a round bottle.'], why: ['Een gebogen oppervlak kan het spoor vervormen. Dat verklaart sommige verschillen.', 'A curved surface can distort the mark. That explains some differences.'] },
      { key: 'now', from: 'lsue', text: ['Het spoor is met zwart poeder zichtbaar gemaakt en met folie opgenomen.', 'The mark was developed with black powder and lifted with film.'], why: ['De methode bepaalt hoe lijnen eruitzien en of het beeld gespiegeld is. Dit stuurt nauwelijks.', 'The method determines how ridges look and whether the picture is mirrored. It hardly pulls either way.'] },
      { key: 'later', from: 'lsu', text: ['De vingerafdrukken van de verdachte.', 'The fingerprints of the suspect.'], why: ['Je hebt ze nodig, maar pas nadat je de kenmerken van het spoor hebt vastgelegd. Anders ga je in het spoor zoeken naar wat je in de afdruk zag.', 'You need them, but only after you have recorded the features of the mark. Otherwise you start looking in the mark for what you saw in the print.'] },
      { key: 'later', text: ['De conclusie van de eerste onderzoeker; jij doet de tweede beoordeling.', 'The conclusion of the first examiner; you do the second examination.'], why: ['Een tweede oordeel is pas onafhankelijk als je het eerste niet kent. Daarna vergelijk je de twee.', 'A second opinion is only independent when you do not know the first. After that you compare the two.'] },
      { key: 'never', from: 'ncfs', text: ['De verdachte heeft bekend.', 'The suspect has confessed.'], why: ['Een bekentenis zegt niets over de lijnen in het spoor.', 'A confession says nothing about the ridges in the mark.'] },
      { key: 'never', from: 'ncfs', text: ['De verdachte heeft een strafblad voor inbraken.', 'The suspect has a criminal record for burglaries.'], why: ['Eerdere veroordelingen veranderen niets aan wat in het spoor te zien is.', 'Earlier convictions change nothing about what the mark shows.'] },
      { key: 'never', from: 'ncfs', text: ['Een collega vond op een ander voorwerp in dezelfde zaak al een match met de verdachte.', 'A colleague already found a match with the suspect on another item in the same case.'], why: ['Dat is ander bewijs. Neem je het mee, dan telt het later dubbel.', 'That is other evidence. If you use it here, it is counted twice later on.'] },
    ] },
    { id: 'dna', name: ['DNA-profiel aflezen', 'Reading a DNA profile'], job: ['Je bepaalt welke allelen in een mengprofiel van een plaats delict zitten.', 'You decide which alleles are present in a mixed profile from a crime scene.'], items: [
      { key: 'now', text: ['De gebruikte STR-kit en de drempelwaarden van het lab.', 'The STR kit that was used and the thresholds of the laboratory.'], why: ['Zonder deze gegevens kun je de pieken niet goed aflezen.', 'Without these you cannot read the peaks properly.'] },
      { key: 'now', text: ['Er is weinig DNA uit het spoor gehaald: 40 picogram.', 'Little DNA was recovered from the trace: 40 picograms.'], why: ['Bij weinig DNA vallen allelen vaker weg. Dat hoort bij het aflezen.', 'With little DNA, alleles drop out more often. That is part of reading the profile.'] },
      { key: 'now', text: ['Het resultaat van de negatieve controle.', 'The result of the negative control.'], why: ['De controle laat zien of er verontreiniging is.', 'The control shows whether there is contamination.'] },
      { key: 'later', from: 'ncfs', text: ['Het DNA-profiel van de verdachte.', 'The DNA profile of the suspect.'], why: ['Nodig om te bepalen of de verdachte kan hebben bijgedragen, maar niet om de allelen in het spoor af te lezen.', 'Needed to decide whether the suspect can be a contributor, but not to read the alleles in the trace.'] },
      { key: 'never', text: ['De vingerafdruk van de verdachte staat op hetzelfde glas.', 'The fingerprint of the suspect is on the same glass.'], why: ['Dat is ander bewijs en verandert niets aan de pieken.', 'That is other evidence and changes nothing about the peaks.'] },
      { key: 'never', text: ['De officier van justitie wil de zaak deze week rond hebben.', 'The prosecutor wants to finish the case this week.'], why: ['Tijdsdruk bepaalt hoogstens de planning, niet wat het profiel laat zien.', 'Time pressure affects the schedule at most, not what the profile shows.'] },
      { key: 'never', text: ['Een medeverdachte wees de verdachte aan.', 'A co-suspect pointed to the suspect.'], why: ['Een verklaring helpt niet om allelen af te lezen.', 'A statement does not help to read alleles.'] },
    ] },
    { id: 'tool', name: ['Werktuigspoor vergelijken', 'Comparing a toolmark'], job: ['Je bepaalt of een krasspoor met een bepaalde schroevendraaier is gemaakt.', 'You judge whether a striated mark was made with a particular screwdriver.'], items: [
      { key: 'now', text: ['Het spoor zat in gelakt aluminium.', 'The mark was in painted aluminium.'], why: ['Het materiaal bepaalt hoe fijn de lijnen worden overgenomen.', 'The material determines how fine the lines are that it takes over.'] },
      { key: 'now', text: ['Je onderzoekt een siliconen afvorming en niet het kozijn zelf.', 'You examine a silicone cast and not the frame itself.'], why: ['In een afvorming zijn richels groeven en omgekeerd.', 'In a cast, ridges are grooves and the other way round.'] },
      { key: 'later', from: 'lsu', text: ['De schroevendraaier van de verdachte en de proefsporen ervan.', 'The screwdriver of the suspect and test marks made with it.'], why: ['Leg eerst vast wat het spoor zelf laat zien en hoe bruikbaar het is.', 'First record what the mark itself shows and how useful it is.'] },
      { key: 'later', text: ['De schroevendraaier is na de inbraak nog gebruikt en geslepen.', 'The screwdriver was used and sharpened after the burglary.'], why: ['Dit kan verschillen verklaren. Het gaat over het vergelijkingsmateriaal, dus het komt na je beoordeling van het spoor.', 'This can explain differences. It is about the reference material, so it comes after your assessment of the mark.'] },
      { key: 'never', text: ['De schroevendraaier lag in de auto van de verdachte.', 'The screwdriver was in the car of the suspect.'], why: ['Dat verbindt het gereedschap met een persoon, niet met het spoor.', 'That links the tool to a person, not to the mark.'] },
      { key: 'never', text: ['De buurman zag de verdachte die avond bij het huis.', 'The neighbour saw the suspect near the house that evening.'], why: ['Een getuige zegt niets over de lijnen in het spoor.', 'A witness says nothing about the lines in the mark.'] },
      { key: 'never', text: ['Bij twee eerdere inbraken is dezelfde verdachte veroordeeld.', 'The same suspect was convicted of two earlier burglaries.'], why: ['Het verleden van de verdachte helpt niet bij dit spoor.', 'The past of the suspect does not help with this mark.'] },
    ] },
    { id: 'scene', name: ['Plaats delict bekijken', 'Looking at a crime scene'], job: ['Je komt aan bij een woning waar iemand dood is gevonden en vormt een eerste indruk.', 'You arrive at a house where someone was found dead and form a first impression.'], items: [
      { key: 'now', text: ['Er is een gaslek geweest; de brandweer heeft het gebouw vrijgegeven.', 'There was a gas leak; the fire brigade has cleared the building.'], why: ['Veiligheid gaat voor. Dit hoor je altijd voordat je naar binnen gaat.', 'Safety comes first. You always hear this before you go in.'] },
      { key: 'now', text: ['De looproute die de eerste agenten hebben uitgezet.', 'The path that the first officers marked out.'], why: ['Zonder route loop je zelf sporen kapot.', 'Without a path you destroy traces yourself.'] },
      { key: 'later', from: 'lsue', text: ['De melder denkt aan zelfdoding.', 'The caller thinks it was suicide.'], why: ['Een vermoeden vooraf stuurt waar je kijkt. Leg eerst je eigen indruk vast.', 'An idea in advance steers where you look. Record your own impression first.'] },
      { key: 'later', text: ['Het ambulancepersoneel heeft het lichaam omgedraaid.', 'The ambulance crew turned the body over.'], why: ['Dit heb je nodig om de situatie te begrijpen, maar je eerste indruk kan zonder. Leg die vast en vraag dan wat er is veranderd.', 'You need this to understand the situation, but your first impression can do without. Record it and then ask what was changed.'] },
      { key: 'later', from: 'lsue', text: ['Een getuige zegt dat de dader door het achterraam kwam.', 'A witness says that the offender came in through the back window.'], why: ['Het kan helpen bij het zoeken, maar als je het vooraf hoort, zie je een ander spoor sneller over het hoofd.', 'It can help the search, but if you hear it in advance you more easily overlook other traces.'] },
      { key: 'never', from: 'lsue', text: ['De verdachte is eerder veroordeeld voor mishandeling.', 'The suspect was convicted of assault before.'], why: ['Dit verandert niet welke sporen er liggen.', 'This does not change which traces are there.'] },
    ] },
    { id: 'fire', name: ['Brandoorzaak onderzoeken', 'Investigating a fire'], job: ['Je bepaalt waar een brand in een woning is begonnen en waardoor.', 'You determine where a fire in a house started and what caused it.'], items: [
      { key: 'now', text: ['De vloer op de eerste verdieping kan instorten.', 'The floor upstairs may collapse.'], why: ['Dit bepaalt waar je veilig kunt komen.', 'This determines where you can go safely.'] },
      { key: 'now', text: ['Er kan asbest zijn vrijgekomen.', 'Asbestos may have been released.'], why: ['Dit bepaalt welke bescherming je draagt.', 'This determines which protection you wear.'] },
      { key: 'later', text: ['De brandweer heeft de achterdeur en twee ramen opengebroken.', 'The fire brigade forced the back door and two windows.'], why: ['Nodig om luchtstroming en schade te verklaren, na je eigen eerste beschrijving.', 'Needed to explain air flow and damage, after your own first description.'] },
      { key: 'later', text: ['Een buurvrouw zag de eerste vlammen in de keuken.', 'A neighbour saw the first flames in the kitchen.'], why: ['Relevant voor de plek van ontstaan, maar het stuurt sterk. Beschrijf eerst zelf het brandbeeld.', 'Relevant to where it started, but it pulls strongly. Describe the burn pattern yourself first.'] },
      { key: 'never', from: 'lsue', text: ['De eigenaar heeft het huis onlangs hoger verzekerd.', 'The owner recently took out more insurance on the house.'], why: ['Een motief is werk voor de recherche. Het laat niet zien waar of hoe de brand begon.', 'A motive is for the detectives. It does not show where or how the fire started.'] },
      { key: 'never', from: 'lsue', text: ['Het huis staat al twee jaar te koop.', 'The house has been for sale for two years.'], why: ['Ook dit gaat over een mogelijk motief en niet over de sporen.', 'This too is about a possible motive and not about the traces.'] },
    ] },
  ];
  const KEYS = ['now', 'later', 'never'];
  // The three lines of a file in the order of that file: the line about the surface and two that point one way.
  const lines = (file) => file.order.map((k) => (k ? { hint: true, text: HINTS[file.dir][file.hints[k - 1]] } : { hint: false, text: SCENES[file.type][file.scene].where }));
  return { SCENES, HINTS, TASKS, KEYS, lines };
})();
if (typeof module !== 'undefined') module.exports = Dossier;
globalThis.Dossier = Dossier;
