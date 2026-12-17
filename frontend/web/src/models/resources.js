import { createCrudService } from "../services/crudService";

const field = (key, label, type = "text", options = {}) => ({
  key,
  label,
  type,
  ...options,
});
const ref = (key, label, path, options = {}) =>
  field(key, label, "select", { endpoint: `/api/${path}`, ...options });
const multiRef = (key, label, path, options = {}) =>
  field(key, label, "multiselect", { endpoint: `/api/${path}`, ...options });
const staticSelect = (key, label, selectOptions, options = {}) =>
  field(key, label, "select", { options: selectOptions, valueType: "string", ...options });
const text = (key, label, options) => field(key, label, "text", options);
const emailField = (key, label, options) => field(key, label, "email", options);
const passwordField = (key, label, options) => field(key, label, "password", options);

const employeeRoleOptions = [
  { value: "Wychowawca", label: "Wychowawca" },
  { value: "Dyrektor", label: "Dyrektor" },
  { value: "Wicedyrektor", label: "Wicedyrektor" },
  { value: "PracownikKuchni", label: "Pracownik kuchni" },
  { value: "PracownikTechniczny", label: "Pracownik techniczny" },
  { value: "PracownikSprzatajacy", label: "Pracownik sprzątający" },
];

const weekdayEnumOptions = [
  { value: "Monday", label: "Poniedziałek" },
  { value: "Tuesday", label: "Wtorek" },
  { value: "Wednesday", label: "Środa" },
  { value: "Thursday", label: "Czwartek" },
  { value: "Friday", label: "Piątek" },
  { value: "Saturday", label: "Sobota" },
  { value: "Sunday", label: "Niedziela" },
];
const date = (key, label, options) => field(key, label, "date", options);
const time = (key, label, options) => field(key, label, "time", options);
const number = (key, label, options) => field(key, label, "number", options);
const longText = (key, label, options) => field(key, label, "textarea", options);
const bool = (key, label, options) => field(key, label, "checkbox", options);

const definitions = [
  {
    key: "pracownicy", path: "pracownicy", endpoint: "/api/pracownicy", title: "Pracownicy", group: "Kadry i grafik", icon: "♙",
    createFields: [
      emailField("email", "Adres e-mail konta", { required: true }),
      text("userName", "Nazwa użytkownika (login)", { required: true }),
      passwordField("password", "Hasło (min. 8 znaków, duża/mała litera i cyfra)", { required: true }),
      text("imie", "Imię", { required: true }),
      text("nazwisko", "Nazwisko", { required: true }),
      staticSelect("rola", "Rola w systemie", employeeRoleOptions, { required: true }),
      text("stanowisko", "Stanowisko", { nullable: true }),
    ],
    fields: [
      number("uzytkownikId", "Identyfikator konta", { readOnly: true }),
      text("imie", "Imię", { required: true }),
      text("nazwisko", "Nazwisko", { required: true }),
      text("stanowisko", "Stanowisko", { nullable: true }),
    ],
  },
  {
    key: "grafik-pracy", path: "grafik-pracy", endpoint: "/api/grafik-pracy", title: "Grafik pracy", group: "Kadry i grafik", icon: "◷",
    fields: [ref("pracownikId", "Pracownik", "pracownicy", { required: true }), date("data", "Data", { required: true }), time("godzinaRozpoczecia", "Od", { required: true }), time("godzinaZakonczenia", "Do", { required: true })],
  },
  {
    key: "reguly-grafiku", path: "reguly-grafiku-pracy", endpoint: "/api/grafik-pracy/reguly", title: "Reguły grafiku pracy", group: "Kadry i grafik", icon: "↻",
    fields: [
      ref("pracownikId", "Pracownik", "pracownicy", { required: true }),
      staticSelect("dzienTygodnia", "Dzień tygodnia", weekdayEnumOptions, { required: true }),
      time("godzinaRozpoczecia", "Od", { required: true }),
      time("godzinaZakonczenia", "Do", { required: true }),
      date("dataOd", "Obowiązuje od", { required: true }),
      date("dataDo", "Obowiązuje do", { nullable: true }),
    ],
  },
  {
    key: "nieobecnosci", path: "nieobecnosci-pracownikow", endpoint: "/api/nieobecnosci-pracownikow", title: "Nieobecności i zastępstwa", group: "Kadry i grafik", icon: "↗",
    fields: [ref("pracownikId", "Pracownik", "pracownicy", { required: true }), ref("zastepcaId", "Zastępca", "pracownicy", { nullable: true }), text("powod", "Powód", { required: true }), date("dataOd", "Data od", { required: true }), date("dataDo", "Data do", { required: true })],
  },
  {
    key: "nadgodziny", path: "nadgodziny-pracownikow", endpoint: "/api/nadgodziny-pracownikow", title: "Nadgodziny", group: "Kadry i grafik", icon: "＋",
    fields: [ref("pracownikId", "Pracownik", "pracownicy", { required: true }), date("data", "Data", { required: true }), number("iloscGodzin", "Liczba godzin", { required: true, step: "0.25" }), text("powod", "Powód", { nullable: true })],
  },
  {
    key: "badania", path: "badania-szkolenia-pracownikow", endpoint: "/api/badania-szkolenia-pracownikow", title: "Badania i szkolenia", group: "Kadry i grafik", icon: "✓",
    fields: [ref("pracownikId", "Pracownik", "pracownicy", { required: true }), text("typ", "Rodzaj badania / szkolenia", { required: true }), date("dataWaznosci", "Ważne do", { required: true })],
  },
  {
    key: "dzieci", path: "dzieci", endpoint: "/api/dzieci", title: "Dzieci", group: "Dzieci i obecności", icon: "♡",
    fields: [
      text("imie", "Imię", { required: true }),
      text("nazwisko", "Nazwisko", { required: true }),
      date("dataUrodzenia", "Data urodzenia", { required: true }),
      text("pesel", "PESEL", { nullable: true }),
      ref("grupaId", "Grupa", "grupy", { nullable: true }),
    ],
  },
  {
    key: "obecnosci", path: "obecnosci", endpoint: "/api/obecnosci", title: "Obecności i odbiory", group: "Dzieci i obecności", icon: "◷",
    fields: [ref("dzieckoId", "Dziecko", "dzieci", { required: true }), date("data", "Data", { required: true }), text("status", "Status", { required: true }), time("godzinaPrzyjscia", "Godzina przyjścia", { nullable: true }), time("godzinaOdbioru", "Godzina odbioru", { nullable: true }), ref("rodzicOdbierajacyId", "Rodzic odbierający", "rodzice", { nullable: true }), ref("osobaUpowaznionaId", "Osoba upoważniona", "osoby-upowaznione-odbior", { nullable: true }), text("metodaRejestracji", "Metoda rejestracji", { nullable: true })],
  },
  {
    key: "osoby-upowaznione", path: "osoby-upowaznione-odbior", endpoint: "/api/osoby-upowaznione-odbior", title: "Osoby upoważnione do odbioru", group: "Dzieci i obecności", icon: "♧",
    fields: [ref("dzieckoId", "Dziecko", "dzieci", { required: true }), text("imie", "Imię", { required: true }), text("nazwisko", "Nazwisko", { required: true }), text("jednorazowyKodPin", "Jednorazowy kod PIN", { nullable: true })],
  },
  {
    key: "rodzice", path: "rodzice", endpoint: "/api/rodzice", title: "Rodzice", group: "Dzieci i obecności", icon: "♧",
    createFields: [
      emailField("email", "Adres e-mail konta", { required: true }),
      text("userName", "Nazwa użytkownika (login)", { required: true }),
      passwordField("password", "Hasło (min. 8 znaków, duża/mała litera i cyfra)", { required: true }),
      text("imie", "Imię", { required: true }),
      text("nazwisko", "Nazwisko", { required: true }),
      text("kodPinOdbior", "Kod PIN odbioru", { nullable: true }),
      text("telefonKontaktowy", "Telefon kontaktowy", { nullable: true }),
    ],
    fields: [
      number("uzytkownikId", "Identyfikator konta", { readOnly: true }),
      text("imie", "Imię", { required: true }),
      text("nazwisko", "Nazwisko", { required: true }),
      text("kodPinOdbior", "Kod PIN odbioru", { nullable: true }),
      text("telefonKontaktowy", "Telefon kontaktowy", { nullable: true }),
    ],
  },
  {
    key: "rodzic-dziecko", path: "rodzic-dziecko", endpoint: "/api/rodzic-dziecko", title: "Powiązania rodziców i dzieci", group: "Dzieci i obecności", icon: "↔",
    keyFields: ["rodzicId", "dzieckoId"], fields: [ref("rodzicId", "Rodzic", "rodzice", { required: true }), ref("dzieckoId", "Dziecko", "dzieci", { required: true })],
  },
  {
    key: "odwolania-posilkow", path: "odwolania-posilkow", endpoint: "/api/odwolania-posilkow", title: "Odwołania posiłków", group: "Dzieci i obecności", icon: "×",
    fields: [ref("dzieckoId", "Dziecko", "dzieci", { required: true }), date("dataPosilku", "Data posiłku", { required: true }), field("dataZgloszenia", "Data zgłoszenia", "datetime-local", { required: true })],
  },
  {
    key: "posilki", path: "posilki", endpoint: "/api/posilki", title: "Jadłospis i posiłki", group: "Stołówka i diety", icon: "♨",
    fields: [date("data", "Data", { required: true }), text("nazwa", "Nazwa posiłku", { required: true }), longText("opis", "Opis", { nullable: true })],
  },
  {
    key: "diety", path: "diety", endpoint: "/api/diety", title: "Diety", group: "Stołówka i diety", icon: "♡",
    fields: [text("nazwa", "Nazwa diety", { required: true })],
  },
  {
    key: "alergeny", path: "alergeny", endpoint: "/api/alergeny", title: "Alergeny", group: "Stołówka i diety", icon: "⚠",
    fields: [text("nazwa", "Nazwa alergenu", { required: true })],
  },
  {
    key: "dziecko-alergen", path: "dziecko-alergen", endpoint: "/api/dziecko-alergen", title: "Alergie dzieci", group: "Stołówka i diety", icon: "⚠",
    keyFields: ["dzieckoId", "alergenId"], fields: [ref("dzieckoId", "Dziecko", "dzieci", { required: true }), ref("alergenId", "Alergen", "alergeny", { required: true })],
  },
  {
    key: "dziecko-dieta", path: "dziecko-dieta", endpoint: "/api/dziecko-dieta", title: "Diety dzieci", group: "Stołówka i diety", icon: "♡",
    keyFields: ["dzieckoId", "dietaId"], fields: [ref("dzieckoId", "Dziecko", "dzieci", { required: true }), ref("dietaId", "Dieta", "diety", { required: true })],
  },
  {
    key: "posilek-alergen", path: "posilek-alergen", endpoint: "/api/posilek-alergen", title: "Alergeny w posiłkach", group: "Stołówka i diety", icon: "⚠",
    keyFields: ["posilekId", "alergenId"], fields: [ref("posilekId", "Posiłek", "posilki", { required: true }), ref("alergenId", "Alergen", "alergeny", { required: true })],
  },
  {
    key: "wydarzenia", path: "wydarzenia-kalendarza", endpoint: "/api/wydarzenia-kalendarza", title: "Kalendarz wydarzeń", group: "Roczny plan i kalendarz", icon: "▦",
    fields: [text("nazwa", "Nazwa wydarzenia", { required: true }), longText("opis", "Opis", { nullable: true }), date("dataWydarzenia", "Data", { required: true }), time("godzinaRozpoczecia", "Godzina od", { nullable: true }), time("godzinaZakonczenia", "Godzina do", { nullable: true }), ref("pracownikOdpowiedzialnyId", "Osoba odpowiedzialna", "pracownicy", { nullable: true })],
  },
  {
    key: "pomoce", path: "pomoce-dydaktyczne", endpoint: "/api/pomoce-dydaktyczne", title: "Inwentarz pomocy dydaktycznych", group: "Pomoce dydaktyczne", icon: "▤",
    fields: [text("nazwa", "Nazwa", { required: true }), text("typ", "Typ", { required: true }), number("stanIlosciowy", "Liczba sztuk", { required: true, min: 0 }), ref("salaPrzypisanaId", "Przypisana sala", "sale", { nullable: true })],
  },
  {
    key: "rezerwacje-pomocy", path: "rezerwacje-pomocy", endpoint: "/api/rezerwacje-pomocy", title: "Rezerwacje pomocy", group: "Pomoce dydaktyczne", icon: "▣",
    fields: [ref("pomocId", "Pomoc dydaktyczna", "pomoce-dydaktyczne", { required: true }), ref("pracownikId", "Pracownik", "pracownicy", { required: true }), field("dataOd", "Od", "datetime-local", { required: true }), field("dataDo", "Do", "datetime-local", { required: true })],
  },
  {
    key: "usterki-pomocy", path: "usterki-pomocy", endpoint: "/api/usterki-pomocy", title: "Usterki i braki", group: "Pomoce dydaktyczne", icon: "⚒",
    fields: [ref("pomocId", "Pomoc dydaktyczna", "pomoce-dydaktyczne", { required: true }), ref("pracownikZglaszajacyId", "Zgłaszający pracownik", "pracownicy", { required: true }), longText("opis", "Opis usterki", { required: true }), field("dataZgloszenia", "Data zgłoszenia", "datetime-local", { required: true }), text("status", "Status", { required: true })],
  },
  {
    key: "zajecia", path: "zajecia", endpoint: "/api/zajecia", title: "Katalog zajęć", group: "Dziennik i dydaktyka", icon: "✎",
    fields: [text("nazwa", "Nazwa zajęć", { required: true }), text("typZajec", "Typ zajęć", { required: true })],
  },
  {
    key: "plany-zajec", path: "plany-zajec", endpoint: "/api/plany-zajec", title: "Harmonogram zajęć", group: "Dziennik i dydaktyka", icon: "▦",
    fields: [ref("zajecieId", "Zajęcie", "zajecia", { required: true }), ref("grupaId", "Grupa", "grupy", { nullable: true }), ref("salaId", "Sala", "sale", { required: true }), ref("pracownikId", "Prowadzący", "pracownicy", { required: true }), number("dzienTygodnia", "Dzień tygodnia (0–6)", { required: true, min: 0, max: 6 }), time("czasRozpoczecia", "Godzina od", { required: true }), time("czasZakonczenia", "Godzina do", { required: true })],
  },
  {
    key: "dzienniki", path: "dzienniki-zajec", endpoint: "/api/dzienniki-zajec", title: "Dziennik zajęć", group: "Dziennik i dydaktyka", icon: "▤",
    fields: [ref("grupaId", "Grupa", "grupy", { required: true }), ref("pracownikId", "Pracownik", "pracownicy", { required: true }), date("data", "Data", { required: true }), text("temat", "Temat dnia", { required: true }), longText("podstawaProgramowa", "Podstawa programowa", { nullable: true })],
  },
  {
    key: "plany-dnia", path: "plany-dnia-grupy", endpoint: "/api/plany-dnia-grupy", title: "Ramowy plan dnia", group: "Dziennik i dydaktyka", icon: "◷",
    fields: [ref("grupaId", "Grupa", "grupy", { required: true }), time("godzinaOd", "Godzina od", { required: true }), time("godzinaDo", "Godzina do", { required: true }), text("czynnosc", "Czynność", { required: true })],
  },
  {
    key: "karty-obserwacji", path: "karty-obserwacji-pedagogicznej", endpoint: "/api/karty-obserwacji-pedagogicznej", title: "Karty obserwacji pedagogicznej", group: "Dziennik i dydaktyka", icon: "◎",
    fields: [ref("dzieckoId", "Dziecko", "dzieci", { required: true }), ref("pracownikId", "Specjalista / pracownik", "pracownicy", { required: true }), text("specjalizacja", "Specjalizacja", { required: true }), longText("notatka", "Notatka", { required: true }), field("dataWpisu", "Data wpisu", "datetime-local", { required: true })],
  },
  {
    key: "dziecko-plan-zajec", path: "dziecko-plan-zajec", endpoint: "/api/dziecko-plan-zajec", title: "Przypisania dzieci do zajęć", group: "Dziennik i dydaktyka", icon: "↔",
    keyFields: ["dzieckoId", "planZajecId"], fields: [ref("dzieckoId", "Dziecko", "dzieci", { required: true }), ref("planZajecId", "Plan zajęć", "plany-zajec", { required: true })],
  },
  {
    key: "ogloszenia", path: "ogloszenia", endpoint: "/api/ogloszenia", title: "Ogłoszenia dla rodziców", group: "Ogłoszenia i relacje", icon: "▣",
    fields: [ref("autorId", "Autor", "pracownicy", { required: true }), ref("grupaId", "Grupa (puste = wszyscy)", "grupy", { nullable: true }), text("tytul", "Tytuł", { required: true }), longText("tresc", "Treść", { required: true }), field("dataPublikacji", "Data publikacji", "datetime-local", { required: true })],
  },
  {
    key: "incydenty", path: "incydenty", endpoint: "/api/incydenty", title: "Incydenty i księga wypadków", group: "Zdrowie i bezpieczeństwo", icon: "⚠",
    fields: [ref("dzieckoId", "Dziecko", "dzieci", { required: true }), ref("rodzicId", "Rodzic", "rodzice", { nullable: true }), ref("pracownikId", "Zgłaszający pracownik", "pracownicy", { required: true }), text("powod", "Powód", { required: true }), text("typIncydentu", "Typ incydentu", { required: true }), field("dataZgloszenia", "Data zgłoszenia", "datetime-local", { required: true }), bool("protokolBhP", "Protokół BHP")],
  },
  {
    key: "przeciwwskazania", path: "przeciwwskazania-medyczne", endpoint: "/api/przeciwwskazania-medyczne", title: "Przeciwwskazania medyczne", group: "Zdrowie i bezpieczeństwo", icon: "✚",
    fields: [ref("dzieckoId", "Dziecko", "dzieci", { required: true }), longText("opis", "Opis przeciwwskazania", { required: true })],
  },
  {
    key: "leki", path: "leki-dzieci", endpoint: "/api/leki-dzieci", title: "Leki dzieci", group: "Zdrowie i bezpieczeństwo", icon: "✚",
    fields: [ref("dzieckoId", "Dziecko", "dzieci", { required: true }), text("nazwaLeku", "Nazwa leku", { required: true }), text("dawka", "Dawka", { required: true }), time("godzinaPodania", "Godzina podania", { required: true }), date("dataOd", "Data od", { nullable: true }), date("dataDo", "Data do", { nullable: true }), longText("uwagi", "Uwagi", { nullable: true }), bool("zgodaRodzica", "Zgoda rodzica")],
  },
  {
    key: "rejestr-lekow", path: "rejestry-podania-lekow", endpoint: "/api/rejestry-podania-lekow", title: "Rejestr podania leków", group: "Zdrowie i bezpieczeństwo", icon: "✓",
    fields: [ref("lekId", "Lek", "leki-dzieci", { required: true }), ref("pracownikId", "Podający pracownik", "pracownicy", { required: true }), field("dataPodania", "Data i godzina podania", "datetime-local", { required: true }), bool("potwierdzeniePodpisu", "Potwierdzenie personelu")],
  },
  {
    key: "sale", path: "sale", endpoint: "/api/sale", title: "Sale i przestrzenie", group: "Sale i harmonogram", icon: "⌂",
    fields: [text("nazwa", "Nazwa sali", { required: true }), text("typSali", "Typ sali", { required: true })],
  },
  {
    key: "rezerwacje-sal", path: "rezerwacje-sal", endpoint: "/api/rezerwacje-sal", title: "Rezerwacje sal", group: "Sale i harmonogram", icon: "▦",
    fields: [ref("salaId", "Sala", "sale", { required: true }), ref("pracownikId", "Pracownik", "pracownicy", { required: true }), text("cel", "Cel rezerwacji", { required: true }), date("dataRezerwacji", "Data", { required: true }), time("godzinaOd", "Godzina od", { required: true }), time("godzinaDo", "Godzina do", { required: true })],
  },
  {
    key: "grupy", path: "grupy", endpoint: "/api/grupy", title: "Grupy przedszkolne", group: "Zarządzanie placówką", icon: "♧",
    fields: [
      text("nazwa", "Nazwa grupy", { required: true }),
      text("wiekDzieci", "Wiek dzieci", { required: true }),
      number("limitMiejsc", "Limit miejsc", { nullable: true, min: 1, max: 100 }),
      ref("salaId", "Sala", "sale", { required: true }),
      multiRef("pracownikIds", "Przypisani pracownicy / wychowawcy", "pracownicy"),
    ],
  },
];

const byKey = new Map();
for (const definition of definitions) {
  if (!byKey.has(definition.key)) {
    byKey.set(definition.key, {
      ...definition,
      keyFields: definition.keyFields || ["id"],
      service: createCrudService(definition.endpoint, definition.keyFields || ["id"]),
    });
  }
}

export const resources = [...byKey.values()];
export const getResource = (key) => byKey.get(key);
const groupPaths = {
  "Kadry i grafik": "kadry",
  "Dzieci i obecności": "dzieci",
  "Stołówka i diety": "stolowka",
  "Roczny plan i kalendarz": "kalendarz",
  "Pomoce dydaktyczne": "pomoce",
  "Dziennik i dydaktyka": "dydaktyka",
  "Ogłoszenia i relacje": "ogloszenia",
  "Zdrowie i bezpieczeństwo": "zdrowie",
  "Sale i harmonogram": "sale",
  "Zarządzanie placówką": "placowka",
};

export const resourceGroups = [...new Set(resources.map((item) => item.group))].map((group) => ({
  title: group,
  path: groupPaths[group],
  items: resources.filter((item) => item.group === group),
}));
