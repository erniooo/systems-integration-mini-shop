# Mini-Shop – Systems Integration, Labs 1 bis 6

Ein lokaler Webshop mit JavaScript, Node.js, Express, SQLite und einer einfachen
HTML/CSS-Oberfläche. Die Anwendung enthält Beispielprodukte und benötigt keinen
separaten Datenbankserver.

## Starten

Voraussetzung: **Node.js 24 oder neuer**, inklusive npm.

Im Projektordner:

```bash
npm install
npm start
```

Dann **http://localhost:3000** öffnen. Der Server läuft ausschließlich auf dem
lokalen Rechner. Für Live-Bestände muss das Mini-ERP laufen. Der Checkout nutzt
standardmäßig RabbitMQ und Karavan wie in Lab 6. Mit `SHOP_MODE=lab3` ist der
direkte ERP-Checkout verfügbar. `SHOP_MODE=lab2` aktiviert den lokalen Checkout
mit Dateiimport. In PowerShell setzt du den Modus zum Beispiel mit
`$env:SHOP_MODE = 'lab3'` vor `npm.cmd start`.
Mit `Strg+C` beenden. Für die Entwicklung startet `npm run dev`
den Server bei Änderungen an den Serverdateien neu. Änderungen an HTML, CSS und
Browser-JavaScript werden nach Neuladen der Seite sichtbar.

Unter **Anmelden** führt **Nutzer-Login** direkt zur Produktübersicht.
**Admin-Login** öffnet die Verwaltung. Beide verwenden vorhandene
Konten in der lokalen Shop-Datenbank. **Mein Konto → Konto wechseln**
öffnet die Auswahl erneut. Dieser Demo-Login ist für localhost vorgesehen.

## Was funktioniert?

- Produktübersicht mit Name, Beschreibung, Preis, Suche und Kategorien.
- Produkte hinzufügen, bearbeiten und entfernen, ausschließlich als Verwaltung.
- Demo-Login als Nutzer oder Admin, Kontowechsel und Bearbeitung der Profildaten.
- Warenkorb mit Mengenänderung und Entfernen von Positionen.
- Bestellen als angemeldeter Kunde mit gespeicherter Lieferadresse.
- Persönliche Kaufhistorie mit Positionen, Mengen, Gesamtbetrag und Bestellstatus.
- Verwaltung aller Bestellungen mit den Statuswerten `pending`, `shipped`, `completed`.
- Dauerhafte SQLite-Daten und Sitzungen, auch nach einem Neustart.
- ERP-Produkte aus Excel- oder CSV-Dateien importieren und aktualisieren.
- Bestand online beim ERP abfragen und Bestellungen dort anlegen.

Es handelt sich um einen Übungs-Shop. Checkout erzeugt eine Bestellung; es gibt
keine Zahlungsabwicklung und keinen tatsächlichen Versand.

## Lab 2: Produkte aus dem Mini-ERP übernehmen

1. Das vorhandene Mini-ERP starten und im Browser unter
   `http://localhost:4004/products/webapp/index.html` die Produktliste öffnen.
   Für das lokale ERP ist `alice` / `alice` das Übungskonto.
2. In der Produkttabelle auf das Excel-Symbol **Exportieren** klicken. Darauf
   achten, dass die Spalten **Product ID**, **Product Name**, **Beschreibung**,
   **Price** und **Stock** ausgewählt sind. Der Export lädt eine `.xlsx`-Datei
   herunter; ein aktiver Tabellenfilter kann den Export einschränken.
3. Den Shop starten, als Verwaltung anmelden und **Verwaltung → Produkte aus
   dem ERP importieren** öffnen. Die Excel-Datei auswählen und importieren.
4. Den Importbericht prüfen und die Produktübersicht öffnen. Bei Änderungen im
   ERP die Datei erneut exportieren und importieren.

Alternativ unterstützt der Shop die CSV-Datei aus der ERP-Schnittstelle
`/rest/api/getProducts`. Zum Beispiel kann sie lokal mit den im Mini-ERP
vorkonfigurierten Zugangsdaten so gespeichert werden:

```bash
curl -u service-user:service-user http://localhost:4004/rest/api/getProducts -o products.csv
```

Der Dateiaustausch erfolgt manuell bei Bedarf. Sinnvoll sind aussagekräftige
Dateinamen wie `products-2026-11-02.xlsx` und ein gemeinsamer, leicht auffindbarer
Ordner, beispielsweise Downloads. Es gibt keinen automatischen Zeitplan.

Der Shop akzeptiert `.xlsx` und UTF-8-`.csv` bis 2 MB und maximal 10.000
Produktzeilen. Die Spaltennamen des ERP-Exports werden erkannt. Ein Produkt
wird anhand der **Product ID** (`productID`) zugeordnet. Beim ersten Import wird
es angelegt, bei weiteren Importen werden Name, Beschreibung, Preis und Bestand
aktualisiert. Bereits vorhandene Kategorien bleiben erhalten; neue Produkte
erhalten die Kategorie `Sonstiges`. Ein zuvor im Shop entferntes ERP-Produkt
wird bei erneutem Import wieder sichtbar. Produkte, die in einer Datei fehlen,
werden nicht entfernt, da ein Export auch gefiltert sein kann.

Die CSV-Schnittstelle gibt z. B. `1200.00 EUR` als Preis aus. Der Shop führt
Preise in Euro; andere ausdrücklich angegebene Währungen werden abgelehnt. Beim
Excel-Export fehlt in der Standardansicht eine separate Währungsspalte. Für diese
Dateien wird daher EUR angenommen. Leere Beschreibungen sind zulässig, weil sie
auch im ERP vorkommen. Fehlende Pflichtspalten, doppelte Produkt-IDs, ungültige
Preise oder Bestände und beschädigte Dateien führen zu einer Fehlermeldung. Es
wird dann **keine Zeile** der Datei übernommen.

Die in `erp_id` gespeicherte Produkt-ID (`productID`) ist die lesbare Kennung aus
dem Datei-Export. Für Bestellungen ordnet das ERP diese Kennung intern seiner
Produkt-UUID zu.

Die CSV-Funktion des bereitgestellten ERP setzt Felder direkt mit Kommas
zusammen. Enthält ein nicht maskiertes Feld selbst ein Komma, kann diese Ausgabe
mehrdeutig oder ungültig sein; der Import lehnt solche fehlerhaften Zeilen ab.
In diesem Fall den Excel-Export verwenden.

Im Lab-2-Modus ist der importierte Bestand eine **Momentaufnahme**: Der
Shop lehnt zwar eine Bestellung ab, deren Menge den letzten importierten
Bestand überschreitet, reserviert oder reduziert aber keinen Bestand im ERP.
Auch mehrere aufeinanderfolgende Bestellungen ändern die Momentaufnahme nicht.
Erst in Lab 3 wird der Bestand live beim ERP abgefragt. Die lokale ERP-Datenbank
ist mit `npm start` ohne weitere Konfiguration im Arbeitsspeicher.

## Lab 3: Live-Bestand und Bestellungen im ERP

Verwende das originale Mini-ERP aus dem [Kurs-Repository](https://codeberg.org/ceedee666/systems-integration).
Wenn du beide Projekte bereits hast, genügt `git pull` im **Shop-Ordner**.
Starte danach beide Prozesse auf demselben Rechner in zwei Terminals.

1. Im Kurs-Repository in `src/simple-erp`: beim ersten Mal `npm ci`, dann
   `npm start`. Das ERP startet auf Port 4004 und lädt Beispieldaten in den
   Arbeitsspeicher. Bei einem ERP-Neustart werden diese Daten zurückgesetzt.
2. Im Shop-Ordner: beim ersten Mal `npm ci`, dann `npm start`. Den Shop unter
   `http://localhost:3000` öffnen.

Der Shop verwendet standardmäßig `http://127.0.0.1:4004` und das mitgelieferte
Übungskonto `service-user` / `service-user`. Bei einem anderen Port, Rechner
oder ERP-Konto kannst du beim Shop-Start `ERP_URL`, `ERP_USER` und
`ERP_PASSWORD` setzen. `127.0.0.1` bezeichnet den Rechner des Shop-Prozesses.

Bei einem Verbindungsproblem kannst du das ERP direkt aus dem Shop-Terminal
prüfen (unter Windows gegebenenfalls `curl.exe` verwenden):

```bash
curl -i -u service-user:service-user http://127.0.0.1:4004/rest/api/products
curl -i -u service-user:service-user http://127.0.0.1:4004/odata/v4/simple-erp/Orders
```

Beide Endpunkte sollen HTTP 200 liefern. Bei „Failed to connect“ prüfe den
ERP-Prozess und Port 4004. Bei HTTP 401 oder 403 prüfe das verwendete Konto
und die Rolle `system-integration`.

1. Öffne oder lade die Produktübersicht neu. Der Shop liest die ERP-Produkte
   gebündelt über `GET /rest/api/products` und übernimmt neue Euro-Produkte
   automatisch anhand ihrer Produkt-ID. Bestehende Shop-Namen, Preise und
   Kategorien bleiben bestehen. Der Dateiimport kann sie weiterhin aktualisieren.
2. Bestelle als angemeldeter Kunde. Der Shop ordnet die ERP-Produkt-IDs den
   internen UUIDs zu und prüft den aktuellen Bestand. Er nutzt die vorhandenen
   OData-Endpunkte `Customers` und `Orders` unter `/odata/v4/simple-erp`.
   `POST /odata/v4/simple-erp/Orders` lässt das ERP erneut prüfen, den Bestand
   buchen und die Bestellung anlegen. Die Oberfläche zeigt die vom ERP
   vergebene Bestellnummer.
3. Unter **Bestellungen** erscheint die Bestellung mit ihrem Status aus dem
   ERP. Der Shop speichert die Zuordnung zum lokalen Konto und die
   Lieferadresse des Kaufversuchs. Für ERP-Bestellungen werden Statusänderungen
   im ERP vorgenommen. Lokale Bestellungen aus Lab 1 und 2 bleiben in der Historie.

Der Shop führt im Lab-3-Modus keinen eigenen Bestand und legt neue
Bestellungen ausschließlich im ERP an. Kann das ERP nicht erreicht werden,
bleibt die Produktansicht verfügbar und kennzeichnet den unbekannten Bestand
entsprechend. Bei Verbindungsfehlern, Timeouts und vorübergehenden Serverfehlern
versucht der Shop die Anfrage bis zu zweimal erneut. Bei einer unklaren
Bestellantwort fragt er die Bestellung anhand derselben UUID ab. Ist sie schon
gespeichert, kann der Shop ihre Bestellnummer übernehmen. Im Warenkorb kann
die Bestätigung für dieselbe Auswahl erneut abgefragt werden.

Ein Bestandsabruf pro Katalogaufruf vermeidet eine Anfrage je Produkt. Bestände
werden nicht zwischengespeichert. Der Checkout prüft im ERP erneut,
weil sich der Bestand seit der Anzeige geändert haben kann.

Der öffentliche Katalog blendet Produkte ohne ERP-Zuordnung, fehlende Artikel
und Artikel mit Bestand null Stück aus. In der Verwaltung bleiben sie sichtbar.
Ist das ERP vorübergehend nicht erreichbar, kennzeichnet der Shop den Bestand
der zugeordneten Produkte als unbekannt.

Das Mini-ERP führt kein Bildfeld. In der Shop-Verwaltung kannst du über
**Bearbeiten → Produktfoto** ein Foto des konkreten Artikels hochladen.
Der Shop akzeptiert JPEG, PNG und WebP bis 5 MB und speichert das Bild in der
Shop-Datenbank. Im Katalog und im Warenkorb erscheint das zugeordnete Foto.
Artikel ohne eigenes Foto zeigen einen neutralen Platzhalter.

## Aufbau und Lesereihenfolge

```text
public/
  index.html          Grundgerüst und Anmeldedialog
  style.css           Darstellung, einschließlich Smartphone-Ansicht
  app.js              Browser: Ansichten, Formulare, Warenkorb und API-Aufrufe
src/
  server.js           Start, Konfiguration und erste Administrator-Anlage
  app.js              HTTP-API, Anmeldung, Rechte und Eingabeprüfung
  database.js         SQLite-Schema, Beispielprodukte und Sitzungsspeicher
  order-service.js    Bestelllogik, Zuordnung von Shop-Kunden zum ERP
  erp-client.js       ERP-Aufrufe mit Zeitlimit und Wiederholungen
  product-import.js   Excel-/CSV-Datei lesen, prüfen und Produkte abgleichen
  security.js         Passwort-Hashing und Validierungsfunktionen
test/
  shop.test.js        Integrationstests gegen einen echten HTTP-Server und SQLite
data/                 Automatisch erzeugte Daten, nicht für Git bestimmt
```

Empfohlene Lesereihenfolge: `server.js` → `database.js` → `app.js` im
Serverordner → `order-service.js` → `public/app.js`.

Die Oberfläche fragt die Express-API ab. Express prüft Eingaben und Rechte und
greift auf SQLite zu. Bestellungen werden über `LocalOrderService.placeOrder()`
angelegt. Dadurch ist der spätere Wechsel zur ERP-Anbindung an einer klaren
Stelle möglich.

## Datenmodell und Entscheidungen für die Besprechung

**Kunden (`customers`)** speichern Name, eindeutige E-Mail, Lieferadresse,
Passwort-Hash und Rolle. Passwörter werden mit einem individuellen Salt und
Node.js `scrypt` gehasht. Sie werden weder im Klartext gespeichert noch an den
Browser zurückgesendet.

**Produkte (`products`)** enthalten zusätzlich zur lokalen ID ein optionales,
eindeutiges `erp_id` für spätere Importe. Preise liegen als ganze Cent-Beträge
vor. „Entfernen“ deaktiviert das Produkt (`active = 0`); bestehende Bestellungen
behalten ihre Produktreferenz. `stock` und `stock_imported_at` speichern die
letzte importierte Bestandsaufnahme. Für manuell angelegte Produkte ist der
Bestand unbekannt (`NULL`). Beim ersten Start nach dem Update ergänzt eine kleine
Migration die Felder in einer bestehenden Lab-1-Datenbank.

**Bestellungen (`orders`)** gehören zu einem Kunden und enthalten Gesamtbetrag,
Status, Bestellzeitpunkt sowie Name, E-Mail und Lieferadresse zum Zeitpunkt der
Bestellung. Das betrifft lokale Bestellungen in Lab 1 und Lab 2. In Lab 3 liegen
Bestellungen im ERP. `erp_checkouts` ordnet die ERP-Bestell-UUID einem lokalen
Kaufversuch zu und speichert die Kontaktdaten für die Anzeige im Shop.

**Positionen (`order_items`)** speichern Menge, Produktreferenz sowie Produktname
und Einzelpreis zum Kaufzeitpunkt. Spätere Preis- oder Profiländerungen ändern
keine alten Bestellungen. Der Server liest beim Bestellen alle Preise selbst
aus der Datenbank. Er übernimmt keinen vom Browser berechneten Gesamtbetrag.
Bestellung und Positionen werden gemeinsam in einer Transaktion gespeichert.

**Sitzungen (`sessions`)** werden in SQLite gespeichert. Der Browser erhält nur
ein signiertes HttpOnly-Cookie. Ein CSRF-Token schützt schreibende API-Aufrufe.
Das Geheimnis zum Signieren der Cookies wird beim ersten Start in
`data/session-secret` erzeugt. SQL-Abfragen verwenden gebundene Parameter;
Produkt- und Kundentexte werden vor der HTML-Ausgabe maskiert.

SQLite ist für dieses lokale Praktikum einfach einzurichten. Die Anwendung
verwendet das mit Node.js 24 gelieferte Modul `node:sqlite`; je nach Node-Version
kann dafür ein Experimental-Hinweis erscheinen. Die synchronen Datenbankaufrufe
sind für den kleinen Übungs-Shop ausreichend.

## Wichtige API-Endpunkte

| Methode        | Pfad                         | Zugriff / Zweck                          |
| -------------- | ---------------------------- | ---------------------------------------- |
| GET            | `/api/session`               | Angemeldeter Benutzer und CSRF-Token     |
| POST           | `/api/register`              | Kundenkonto anlegen und anmelden         |
| POST           | `/api/login`                 | Anmelden                                 |
| POST           | `/api/demo-login`            | Lokal als Nutzer oder Admin anmelden     |
| POST           | `/api/logout`                | Abmelden                                 |
| PATCH          | `/api/profile`               | Eigene Kundendaten ändern                |
| GET            | `/api/products`              | Aktive Produkte anzeigen                 |
| POST           | `/api/products`              | Verwaltung: Produkt anlegen              |
| PATCH / DELETE | `/api/products/:id`          | Verwaltung: Produkt ändern / entfernen   |
| GET            | `/api/orders`                | Eigene Bestellungen anzeigen             |
| POST           | `/api/orders`                | Bestellung anlegen                       |
| GET            | `/api/admin/orders`          | Verwaltung: alle Bestellungen            |
| PATCH          | `/api/admin/orders/:id`      | Verwaltung: Status einer Altbestellung ändern |
| POST           | `/api/admin/import/products` | Verwaltung: Excel-/CSV-Datei importieren |
| GET            | `/api/products/:id/photo`     | Zugeordnetes Produktfoto abrufen         |
| POST / DELETE  | `/api/products/:id/photo`     | Verwaltung: Foto hochladen oder entfernen |

Schreibende Aufrufe erwarten das Sitzungscookie und den Header `X-CSRF-Token`
mit dem Wert aus `/api/session`. Sie verwenden JSON. Der Dateiimport und der
Foto-Upload verwenden `multipart/form-data` mit einem Dateifeld namens `file`.
Beispiel für den Inhalt
einer Bestellung:

```json
{
  "requestID": "d2176831-aa10-4816-9534-8ea353626416",
  "items": [{ "productId": 1, "quantity": 2 }]
}
```

Produkte anlegen/ändern: `name`, `description`, `category`, `price` senden.
`price` ist ein Text wie `"19,90"` oder `"19.90"`. Die API liefert Geldbeträge
als `price_cents`, `unit_price_cents` und `total_cents` zurück.

## Testen

```bash
npm test
```

Die Tests verwenden einen temporären Datenbankordner. Sie prüfen Registrierung,
Anmeldung, Rollen, CSRF, serverseitige Preisberechnung, ungültige Warenkörbe,
Transaktions-Rollback, private Kaufhistorien, historische Daten, Produktverwaltung,
Bestellstatus, Persistenz und Logout. Für Lab 2 prüfen sie den echten SAP-Excel-
und ERP-CSV-Export, wiederholten Import, geänderte Preise und Bestände,
fehlerhafte Dateien, Zugriffsrechte und die Migration einer Lab-1-Datenbank.

Zum Ausprobieren im Browser:

1. Mit **Nutzer-Login** anmelden, zwei ERP-Produkte in den Warenkorb legen und Mengen ändern.
2. Bestellen und die Bestellung in „Bestellungen“ ansehen.
3. Unter „Mein Konto“ die Adresse ändern. Die Bestellung behält ihre Lieferadresse.
4. Abmelden, mit dem Verwaltungskonto anmelden und einen Preis ändern.
5. Den Status der ERP-Bestellung in der Auftragsverwaltung des Mini-ERP ändern.
6. Als Kunde wieder anmelden: Bestellung und damaliger Kaufpreis bleiben erhalten.

## Lab 6: Bestellungen über RabbitMQ

Starte Mini-ERP, RabbitMQ und das Karavan-Projekt `erp-integration`. Die
[Bestellroute](integration/erp-orders-mq.camel.yaml) gehört in dieses Projekt.
Es benötigt die beiden Spring-RabbitMQ-Kamelets aus Lab 5 und die weitergeleiteten
Variablen `ERP_USER`, `ERP_PASSWORD`, `MQ_USER` und `MQ_PASSWORD`. Die Route
konsumiert `erp-orders-request`, ruft `POST /odata/v4/simple-erp/Orders` auf und
sendet den ERP-Status und die Antwort an `erp-orders-response`.

### Enterprise Integration Patterns

```mermaid
sequenceDiagram
    participant Shop
    participant MQ as RabbitMQ
    participant Camel as Camel / Karavan
    participant ERP as Mini-ERP
    Shop->>MQ: Bestellauftrag mit UUID an erp-orders-request
    MQ->>Camel: Bestellauftrag zustellen
    Camel->>ERP: POST /odata/v4/simple-erp/Orders
    ERP-->>Camel: HTTP-Status und Bestellnummer oder Fehler
    Camel->>MQ: Antwort mit UUID an erp-orders-response
    MQ->>Shop: Antwort zustellen und Checkout zuordnen
```

| Muster | Einsatz im Mini-Shop |
| --- | --- |
| **Command Message** | Die Nachricht auf `erp-orders-request` enthält den Auftrag, eine Bestellung mit Kunde, Artikeln und Mengen anzulegen. |
| **Point-to-Point Channel** | Jede Nachricht geht an einen Empfänger. Camel konsumiert die Aufträge und der Shop konsumiert die Antworten. |
| **Request–Reply** | Der Shop sendet den Bestellauftrag über die Request-Queue und erhält die ERP-Bestätigung oder Ablehnung über die Response-Queue. |
| **Correlation Identifier** | Der Shop sendet die Bestell-UUID als `correlationId` und `ShopOrderId`. Mithilfe der UUID ordnet der Shop die Antwort dem wartenden Checkout zu. Die ERP-Bestellnummer ist eine separate Kennung für die Anzeige. |
| **Channel Adapter** | Die RabbitMQ-Kamelets verbinden die Camel-Route mit den Warteschlangen. Der HTTP-Schritt verbindet sie mit der OData-Schnittstelle des ERP. |

Die Muster sind in den [Kursunterlagen zu Enterprise Integration Patterns](https://codeberg.org/ceedee666/systems-integration/src/branch/main/lectures/enterprise-integration-patterns-details.md) beschrieben.

Bei einer ERP-Ablehnung überträgt Camel den HTTP-Status als `ShopOrderStatus`
in der Antwort. Der Shop zeigt erst eine Bestätigung, wenn eine ERP-Bestellnummer
vorliegt. Läuft die Wartezeit ab, fragt der Shop im ERP nach der Bestell-UUID.
So kann er einen bereits gespeicherten Auftrag bestätigen, dessen Antwort
ausgeblieben ist. Ein erneuter Versuch im Browser verwendet dieselbe UUID.

Zum Testen als Nutzer anmelden, einen ERP-Artikel bestellen und die angezeigte
ERP-Bestellnummer mit der Auftragsverwaltung im ERP vergleichen. In RabbitMQ
steigen die Zähler beider Warteschlangen. Der Shop quittiert empfangene Antworten
direkt, daher kann die Antwortwarteschlange dabei leer bleiben.

## Lokale Konfiguration und Daten

- `PORT`: Standard `3000`; alternativ z. B. `PORT=3001 npm start`.
- `DB_PATH`: Optional ein anderer SQLite-Dateipfad.
- `SESSION_SECRET`: Optional ein eigenes Geheimnis statt der erzeugten Datei.
- `AMQP_URL`: RabbitMQ-Verbindungsadresse. Der Standard verwendet das lokale
  Lab-Konto `admin` auf `127.0.0.1:5672`.

Shop-Konten, Katalog, Sitzungen und lokale Altbestellungen liegen in
`data/shop.sqlite`. Die Lab-3-Bestellungen liegen im Mini-ERP. Den Warenkorb
hält der Browser in `localStorage`. Beim Abmelden wird der Warenkorb geleert.
Für einen sauberen Projekttransfer `node_modules/` und `data/` weglassen und am
Ziel `npm ci` ausführen. `package-lock.json` legt die installierten Versionen fest.
Die lokale HTTP-Konfiguration ist für das Praktikum auf dem eigenen Rechner
gedacht. Für eine öffentliche Bereitstellung wären unter anderem HTTPS und
angepasste Cookie- sowie Betriebsbedingungen erforderlich.
