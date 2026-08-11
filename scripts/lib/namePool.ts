import { pick, type Rng } from "./prng";

/*
  Two disjoint pools, paired independently at random, so no name in this
  dataset was chosen as a unit. Every name here is a common given name or
  surname on its own, not the name of any real celebrity or public figure,
  and the two demo surnames reserved for hand built scenarios (Williams,
  Patel, Chen, Rodriguez, Miller) are deliberately left out of this pool so
  a procedurally generated household never duplicates a demo household by
  chance.
*/
export const FIRST_NAME_POOL: readonly string[] = [
  "James", "Maria", "Wei", "Fatima", "Daniel", "Aisha", "Noah", "Priya",
  "Lucas", "Elena", "Omar", "Grace", "Ethan", "Yuki", "Carlos", "Amara",
  "Henry", "Sofia", "Kwame", "Ingrid", "Marcus", "Layla", "Oliver", "Nadia",
  "Diego", "Chloe", "Hassan", "Ava", "Felix", "Mei", "Gabriel", "Zara",
  "Anders", "Talia", "Rohan", "Vera", "Malik", "Ruth", "Toby", "Selin",
];

export const LAST_NAME_POOL: readonly string[] = [
  "Anderson", "Bennett", "Carrington", "Delgado", "Ellison", "Farrow",
  "Grant", "Halvorsen", "Ibrahim", "Jansen", "Kowalski", "Lindgren",
  "Mercer", "Norris", "Osei", "Petrov", "Quintana", "Ramirez", "Sato",
  "Thackeray", "Ueda", "Vasquez", "Whitmore", "Xiong", "Yilmaz",
  "Zimmerman", "Ashford", "Blackwood", "Castillo", "Dawson", "Ekwueme",
  "Fontaine", "Gilmore", "Haddad", "Ionescu", "Jaworski", "Kessler",
  "Larkin", "Moreno", "Nilsson",
];

export interface PersonName {
  firstName: string;
  lastName: string;
}

export function generatePersonName(rng: Rng): PersonName {
  return {
    firstName: pick(rng, FIRST_NAME_POOL),
    lastName: pick(rng, LAST_NAME_POOL),
  };
}

export function buildSalutation(lastName: string): string {
  return `Mx. ${lastName}`;
}

export function buildHouseholdDisplayName(primary: PersonName, secondary: PersonName | null): string {
  if (!secondary) {
    return `${primary.firstName} ${primary.lastName}`;
  }
  if (secondary.lastName === primary.lastName) {
    return `${primary.firstName} and ${secondary.firstName} ${primary.lastName}`;
  }
  return `${primary.firstName} ${primary.lastName} and ${secondary.firstName} ${secondary.lastName}`;
}
