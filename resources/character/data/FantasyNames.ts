export const MALE_FANTASY_NAMES: string[] = [
  'Aldric', 'Bastian', 'Cedric', 'Doran', 'Edmund', 'Falkor', 'Garrick', 'Hadrian', 'Ivo', 'Jorah',
  'Kellan', 'Leofric', 'Magnus', 'Nolan', 'Osric', 'Percival', 'Roderick', 'Thaddeus', 'Wulfric',
  'Aelar', 'Berrian', 'Caelithir', 'Daeron', 'Elandor', 'Faelar', 'Galinor', 'Haldir', 'Ithilion', 'Larethil',
  'Melandir', 'Nimloth', 'Orophin', 'Pelendir', 'Quildor', 'Ravendel', 'Sindar', 'Thranion', 'Voranth',
  'Balin', 'Brogar', 'Dain', 'Durgan', 'Eldrim', 'Fargrim', 'Gimlok', 'Grundar', 'Harnok', 'Ivaldi',
  'Korgan', 'Lothgar', 'Morgrim', 'Norbund', 'Orsik', 'Ragnor', 'Thrain', 'Ulfgar', 'Vondal',
  'Arjhan', 'Balasar', 'Bharash', 'Donaar', 'Ghesh', 'Heskan', 'Kriv', 'Medrash', 'Nadarr', 'Pandjed',
  'Rhogar', 'Shamash', 'Tarhun', 'Torinn', 'Vazharesh', 'Verthrax', 'Vorstag', 'Xerathis', 'Zaltarish',
  'Boruin', 'Caradoc', 'Dorwyn', 'Fintan', 'Gorvan', 'Hobarth', 'Loran', 'Maldwin', 'Nethar', 'Orvath',
  'Perrick', 'Quorin', 'Rothgar', 'Sylvaen', 'Torvald', 'Undric', 'Wystan', 'Yorath', 'Aldous',
  'Grommash', 'Azgul', 'Borak', 'Durgash', 'Grash', 'Karg', 'Morg', 'Nogar', 'Ozrik', 'Ragash',
  'Skarr', 'Thok', 'Ugluk', 'Vraz', 'Warkul', 'Xarg', 'Yozgar', 'Zogrim', 'Bragor',
  'Bramwell', 'Cotman', 'Dodger', 'Ferdibrand', 'Gorbadoc', 'Hamson', 'Isengrim', 'Jolliffe', 'Longo',
  'Merimac', 'Norbert', 'Otho', 'Peregrin', 'Rufus', 'Samwise', 'Tolman', 'Wilcome', 'Drogo',
  'Akmenos', 'Barrakas', 'Damakos', 'Ekemon', 'Iados', 'Kairon', 'Leucis', 'Melech', 'Mordai',
  'Nemeis', 'Rendon', 'Skamos', 'Therai', 'Vhalor', 'Xhaan', 'Zephon', 'Cazriel', 'Dremoth',
];

export const FEMALE_FANTASY_NAMES: string[] = [
  'Adelinde', 'Beatrix', 'Celestine', 'Dorothea', 'Elowen', 'Fenella', 'Gwendolyn', 'Helewise', 'Isolde', 'Josephine',
  'Katarina', 'Liora', 'Marguerite', 'Nerissa', 'Odalys', 'Petronella', 'Rosalind', 'Seraphina', 'Thessaly',
  'Aelin', 'Belethiel', 'Caladwen', 'Diathil', 'Elenwe', 'Faelivrin', 'Galadwen', 'Haldis', 'Ithiliel', 'Lirien',
  'Miraleth', 'Nienna', 'Orianthi', 'Pelwen', 'Quilathe', 'Ravensil', 'Sindarie', 'Thalindra', 'Vaelith',
  'Brynhild', 'Dagna', 'Eydis', 'Frigga', 'Gunna', 'Helga', 'Ingrid', 'Jorunn', 'Katla', 'Liv',
  'Magda', 'Nara', 'Orla', 'Runa', 'Sigrid', 'Thyra', 'Ulla', 'Vigdis', 'Yrsa',
  'Akriaz', 'Biri', 'Daar', 'Farideh', 'Ghaz', 'Havilar', 'Kava', 'Mishann', 'Nala', 'Perra',
  'Raiann', 'Shava', 'Surina', 'Thava', 'Uadjit', 'Vriss', 'Xaashani', 'Yashira', 'Zhaan',
  'Aeriwyn', 'Branna', 'Caelin', 'Doriath', 'Elowyn', 'Fionnula', 'Gormlaith', 'Isolwen', 'Loriel', 'Maeve',
  'Nimwyn', 'Orwyn', 'Perrin', 'Rosalyn', 'Sylvaen', 'Tamsin', 'Undwyn', 'Wynne', 'Ysolde',
  'Azka', 'Borga', 'Durka', 'Grisha', 'Karsha', 'Morga', 'Nagra', 'Ozka', 'Ragna', 'Skara',
  'Thura', 'Ugra', 'Vrakka', 'Warka', 'Xorga', 'Yozga', 'Zurga', 'Bragra', 'Grimka',
  'Belladonna', 'Camellia', 'Diamond', 'Esmeralda', 'Goldilocks', 'Hyacinth', 'Ivy', 'Jessamine', 'Lily',
  'Marigold', 'Narcissa', 'Pansy', 'Peony', 'Poppy', 'Primula', 'Rosamunda', 'Salvia', 'Tansy',
  'Akta', 'Bryseis', 'Damaia', 'Ekemona', 'Kallista', 'Liris', 'Mordaine', 'Nemeia', 'Orianna',
  'Rendara', 'Skamira', 'Theraine', 'Vhalira', 'Xhaanel', 'Zephira', 'Cazriela', 'Dremora', 'Malgora',
];

export function pickRandomFantasyName(gender: 'male' | 'female'): string {
  const pool = gender === 'male' ? MALE_FANTASY_NAMES : FEMALE_FANTASY_NAMES;

  return pool[Math.floor(Math.random() * pool.length)];
}
