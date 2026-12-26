const FIRST = ['Ada', 'Amara', 'Ben', 'Chen', 'Diego', 'Elif', 'Fatima', 'Grace', 'Hugo', 'Ines', 'Jonas', 'Kavya', 'Liam', 'Maya', 'Noah', 'Olga', 'Priya', 'Rafael', 'Sofia', 'Tariq', 'Uma', 'Victor', 'Wren', 'Yuki', 'Zoe'];
const LAST = ['Adams', 'Bauer', 'Costa', 'Dubois', 'Eriksen', 'Fischer', 'Garcia', 'Haddad', 'Ito', 'Jensen', 'Khan', 'Lopez', 'Mehta', 'Novak', 'Okafor', 'Patel', 'Quinn', 'Rossi', 'Silva', 'Tanaka', 'Usman', 'Vargas', 'Weber', 'Yilmaz', 'Zhang'];
const PLACES = [['Amsterdam', 'Netherlands'], ['Berlin', 'Germany'], ['Bogotá', 'Colombia'], ['Kochi', 'India'], ['Lagos', 'Nigeria'], ['Lisbon', 'Portugal'], ['Melbourne', 'Australia'], ['Nairobi', 'Kenya'], ['Osaka', 'Japan'], ['Toronto', 'Canada'], ['Victoria', 'Canada'], ['Warsaw', 'Poland']];
const COMPANY = ['Acme', 'Bluebird', 'Cedar', 'Delta', 'Evergreen', 'Fable', 'Granite', 'Harbor', 'Juniper', 'Lantern', 'Meadow', 'Northwind'];
const COMPANY_KIND = ['Labs', 'Foods', 'Systems', 'Studio', 'Logistics', 'Health', 'Energy', 'Media'];
const JOBS = ['Accountant', 'Architect', 'Data Analyst', 'Designer', 'Developer', 'Editor', 'Engineer', 'Nurse', 'Product Manager', 'Researcher', 'Support Agent', 'Teacher'];
const STREETS = ['Bridge Street', 'Cedar Lane', 'Garden Road', 'High Street', 'Hill Road', 'Lake Avenue', 'Maple Drive', 'Mill Lane', 'Park Avenue', 'Station Road'];
const WORDS = 'the a small quick quiet bright new old report system team result project change signal garden river update moves finds shows keeps makes opens near under after before with without'.split(' ');

const pick = <T>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];
const between = (min: number, max: number) => min + Math.floor(Math.random() * (max - min + 1));
const slug = (text: string) => text.normalize('NFD').replace(/[^a-z]/gi, '').toLowerCase();

/** What all fields of one row share, so that the email belongs to the name */
const person = (index: number) => ({ id: index + 1, first: pick(FIRST), last: pick(LAST), place: pick(PLACES) });
type Person = ReturnType<typeof person>;

// Domains, phone numbers and IP addresses are the ones set aside for examples, so none belongs to a real person
export const FAKE_FIELDS: Record<string, { label: string; make: (p: Person) => unknown }> = {
  id: { label: 'ID', make: (p) => p.id },
  uuid: { label: 'UUID', make: () => crypto.randomUUID() },
  name: { label: 'Full name', make: (p) => `${p.first} ${p.last}` },
  firstName: { label: 'First name', make: (p) => p.first },
  lastName: { label: 'Last name', make: (p) => p.last },
  email: { label: 'Email', make: (p) => `${slug(p.first)}.${slug(p.last)}${between(1, 99)}@example.${pick(['com', 'org', 'net'])}` },
  phone: { label: 'Phone', make: () => `+1-${between(201, 989)}-555-01${String(between(0, 99)).padStart(2, '0')}` },
  company: { label: 'Company', make: () => `${pick(COMPANY)} ${pick(COMPANY_KIND)}` },
  job: { label: 'Job title', make: () => pick(JOBS) },
  address: { label: 'Street address', make: () => `${between(1, 240)} ${pick(STREETS)}` },
  city: { label: 'City', make: (p) => p.place[0] },
  country: { label: 'Country', make: (p) => p.place[1] },
  date: { label: 'Date', make: () => new Date(Date.now() - between(0, 5 * 365) * 86_400_000).toISOString().slice(0, 10) },
  price: { label: 'Price', make: () => between(100, 99_999) / 100 },
  active: { label: 'True or false', make: () => Math.random() < 0.5 },
  text: {
    label: 'Sentence',
    make: () => {
      const text = Array.from({ length: between(6, 12) }, () => pick(WORDS)).join(' ');
      return `${text[0].toUpperCase()}${text.slice(1)}.`;
    },
  },
  url: { label: 'Website', make: (p) => `https://${slug(p.last)}.example.com` },
  ip: { label: 'IP address', make: () => `${pick(['192.0.2', '198.51.100', '203.0.113'])}.${between(1, 254)}` },
};

export const fakeRows = (fields: string[], count: number): Record<string, unknown>[] =>
  Array.from({ length: count }, (_, i) => {
    const p = person(i);
    return Object.fromEntries(fields.map((field) => [field, FAKE_FIELDS[field].make(p)]));
  });
