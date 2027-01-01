# Quiztränaren

Quizträning för två eller fler. Tv:n visar frågorna, mobilerna ansluter med QR-kod.

- `docs/` är hela webbplatsen. Den är statisk och kan ligga på till exempel GitHub Pages.
- `bank/` innehåller frågorna. Format: `# kategori|underkategori|källa|länk` och sedan `fråga|svar|fel; fel; fel|minneskrok|fakta`.
- `bank/sprak.txt` är språkkategorin och `tal/klipp.json` texterna till ljudklippen i `docs/tal/`. `node test/urval.js` kontrollerar att kända frågor inte kommer tillbaka.
- `bank/svar/` innehåller minneskrokarna och berättelserna som visas med svaret. Format: `nyckel|minnesord|scen|berättelse`. De ersätter kroken i `bank/`. `node build.js` skriver ut frågor som saknar krok eller berättelse.
- `sprak.json` rättar språknamn i de automatiska landfakta.
- `node build.js` bygger `docs/fragor.json`, `docs/karta.json` och flaggorna. Handskrivna frågor tas bara med om källans länk står i `bank/kontrollerat.txt`, det vill säga när fakta är jämförda med källan.
- `python3 krediter.py <mutopiamapp>` bygger `docs/om.html` med licenser.

Mobilerna och tv:n talar via en öppen MQTT-server. Meddelandena krypteras med rumskoden. Statistiken sparas bara i era egna enheter.

Musikklippen från MAESTRO har licensen CC BY-NC-SA 4.0. Övriga licenser står i `docs/om.html`.
- Språkens ljud: sista fältet i `bank/sprak.txt` säger vilka källor som styrker "så känner du igen det" (W=WALS, P=PHOIBLE, sedan Wikipediaartikel). Länkarna byggs ur `verktyg/tal/ljudkallor.json`. `verktyg/tal/lyssna.py` låter taligenkänning (sherpa-onnx) jämföra klippen med texterna; kör den på nya klipp.
