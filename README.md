# Biastrainer

Verandert informatie uit een dossier wat je in een spoor ziet? Beoordeel hetzelfde spoor met en zonder dossier en zie hoeveel je oordeel opschuift.

*English: judge the same forensic trace with and without case information and see how far your judgement moves. Use the English button at the top right.*

<!-- screenshots:start -->
<picture><source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/overview-dark.png"><img src="docs/screenshots/overview.png" alt="Een vingerspoor beoordelen in Biastrainer, met een geopend dossier ernaast" width="1200"></picture>

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/result-dark.png"><img src="docs/screenshots/result.png" alt="Het resultaat van een meetronde: per spoor het oordeel met en zonder dossier" width="1200"></picture>
<!-- screenshots:end -->

**Alle sporen, zaken en dossiers zijn verzonnen.**

## Gebruiken

1. Download `Bias-Trainer.html` bij [Releases](../../releases/latest).
2. Dubbelklik op het bestand. Het opent in je browser.
3. Kies *Ronde beginnen*.

Installeren is niet nodig.

## Wat het kan

- **Meten:** 16 oordelen over acht paren vinger- en krassporen. Elk paar zie je één keer met en één keer zonder dossier, waarvan één keer gespiegeld. Daarna zie je per spoor hoe je oordeel verschoof.
- **Stap voor stap:** één zaak volgens Linear Sequential Unmasking: eerst alleen het spoor, dan het vergelijkingsmateriaal, dan pas het dossier. Je oordelen komen in een logboek.
- **Dossier sorteren:** bepaal per taak welke informatie je vooraf nodig hebt, welke pas na je eerste oordeel en welke niet bij jou hoort. Met uitleg en bron.
- **Codes:** `M-4821` geeft altijd dezelfde ronde, zodat je met anderen kunt vergelijken.

## Zo wordt er gemeten

- Van de acht paren hebben er vier dezelfde bron. De helft zie je eerst zonder dossier, de helft eerst met.
- Loting bepaalt welke kant een dossier op wijst, los van de waarheid. Het dossier voorspelt dus niets.
- De verschuiving is het verschil tussen je twee oordelen, gerekend in de richting van het dossier. Moe worden of beter worden tijdens de ronde telt niet mee.
- De kans op toeval komt uit een exacte permutatietoets, eenzijdig. Eén ronde kan niet lager uitkomen dan 6,25%, dus doe er meer. Al je rondes worden samen genomen.

## Waar je op moet letten

- Dit is oefenmateriaal en geen test van je geschiktheid. Geen verschuiving meten bewijst niet dat je ongevoelig bent.
- Je weet dat het om bias gaat, en je kunt een spoor herkennen. Beide maken de meting minder zuiver dan een echt experiment.
- De sporen zijn eenvoudiger dan echte sporen en met opzet onduidelijk.
- Bij *Dossier sorteren* komt een deel van de voorbeelden uit de bronnen. De indeling in vooraf, later en niet is een keuze van dit programma. Een lab kan andere afspraken hebben.
- Getest in Chromium, op computerformaat en telefoonformaat. Niet getest in Firefox en Safari, en niet beoordeeld door een deskundige.

## Internet en updates

Alles gebeurt op je eigen apparaat; ook je resultaten blijven daar. Het programma kijkt hoogstens één keer per dag bij GitHub of er een nieuwe versie is; uitzetten kan bij *Uitleg*. Met *Bijwerken* vervangt het zichzelf in Chrome en Edge. In andere browsers download je zo het nieuwe bestand.

*Naar mijn voortgang* opent [de pagina met de resultaten van alle oefentools](https://svgbml.github.io/#voortgang). De link bevat alleen totalen: hoe vaak je oordeel aan de goede kant lag, zonder en met dossier, en je score bij *Dossier sorteren*. Dat deel van de link gaat niet naar een server.

*Feedback* onder *Uitleg* opent een bericht op GitHub met alleen de versie, je browser en de taal ingevuld. Je leest het zelf na voordat je het verstuurt.

## Bronnen

- Dror, Charlton en Péron (2006), [Contextual information renders experts vulnerable to making erroneous identifications](https://doi.org/10.1016/j.forsciint.2005.10.017)
- Cooper en Meterko (2019), [Cognitive bias research in forensic science: a systematic review](https://doi.org/10.1016/j.forsciint.2019.01.016)
- Nichol, Peddie en Curley (2026), [Cognitive bias in forensic science: a systematic review](https://doi.org/10.1108/JCP-08-2026-0140)
- Dror en Kukucka (2021), [Linear Sequential Unmasking-Expanded](https://doi.org/10.1016/j.fsisyn.2021.100161)
- Quigley-McBride e.a. (2022), [A practical tool for information management in forensic decisions](https://doi.org/10.1016/j.fsisyn.2022.100216)
- Van den Eeden, De Poot en Van Koppen (2019), [The Forensic Confirmation Bias: A Comparison Between Experts and Novices](https://doi.org/10.1111/1556-4029.13817)
- National Commission on Forensic Science, [Ensuring That Forensic Analysis Is Based Upon Task-Relevant Information](https://www.justice.gov/ncfs/file/795286/dl)

## Voor ontwikkelaars

JavaScript in één HTML-bestand, omdat je er dan zonder installatie mee kunt oefenen, ook op een telefoon. Er zijn geen dependencies. `round.js` bevat de proefopzet en de berekening, `trace.js` maakt de sporen, `dossier.js` bevat de dossiers en `app.js` het scherm. `print.js` komt uit [fingerprint-practice](https://github.com/svgbml/fingerprint-practice), `marks.js` uit [toolmark-practice](https://github.com/svgbml/toolmark-practice) en de bestanden die met `kit` beginnen uit [tool-starter](https://github.com/svgbml/tool-starter).

```
node --test       # tests
node build.js     # maakt dist/Bias-Trainer.html
node look.js      # doet alle oefeningen in een browser en bewaart schermafbeeldingen (heeft Playwright nodig)
```

Een wijziging in `print.js`, `marks.js`, `trace.js`, `dossier.js` of `round.js` kan bestaande codes een andere ronde geven.

Nieuwe versie uitbrengen: verhoog `version` in `tool.js`, pas `release-notes.md` aan en start bij *Actions* de workflow *Release*. Die maakt de release en zet het programma op de branch `program`, waar de updater kijkt.
