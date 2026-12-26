// The 36 jobs, worst paid first (roulette result = position). gross: weekly pay before tax for five shifts.
// play: this job's eight shift games, as [game, theme], taken in turn, so no working week repeats one. See ui/games.js.
const J = (title, gross, place, top, hat, ...play) => ({ title, gross, place, top, hat, play });
/** Not on the wheel: what you are once you carry the badge. Pay comes from engine/bureau.js. */
export const AGENT = J('Federal agent', 2600, 'Field office', '#26354a', '', ['queue', 'files'], ['sort', 'talk'], ['spot', 'cams'], ['code', 'docket'], ['match', 'faces'], ['simon', 'wire'], ['drive', 'tail'], ['balance', 'papers']);
export const JOBS = [
  J('Sign spinner', 540, 'Mattress Barn', '#e8b52c', 'cap', ['simon', 'spin'], ['trace', 'sign'], ['stack', 'beds'], ['grab', 'papers'], ['match', 'faces'], ['flick', 'sign'], ['rope', 'skip'], ['queue', 'sizes']),
  J('Dish washer', 580, 'Diner', '#7f9a9c', '', ['scrub', 'plate'], ['stack', 'plates'], ['juggle', 'wash'], ['grab', 'plates'], ['sort', 'trash'], ['belt', 'plates'], ['pump', 'mop'], ['balance', 'plates']),
  J('Car wash hand', 600, 'Car Wash', '#2f7be0', 'cap', ['scrub', 'car'], ['juggle', 'wash'], ['trace', 'buff'], ['change', 'till'], ['spot', 'cars'], ['pump', 'tyre'], ['drive', 'tow'], ['flick', 'traffic']),
  J('Fry cook', 630, 'Burger Shack', '#d92f26', 'paper', ['timing', 'fries'], ['order', 'burger'], ['juggle', 'grill'], ['grab', 'plates'], ['change', 'till'], ['queue', 'tickets'], ['balance', 'tray'], ['belt', 'plates']),
  J('Night janitor', 670, 'Tower Offices', '#47626a', 'cap', ['sort', 'trash'], ['scrub', 'floor'], ['match', 'keys'], ['grab', 'papers'], ['stack', 'boxes'], ['pump', 'mop'], ['code', 'door'], ['flick', 'floor']),
  J('Dog walker', 690, 'Dog Park', '#2f8a4e', 'cap', ['route', 'dogs'], ['grab', 'treats'], ['trace', 'trail'], ['juggle', 'bowls'], ['match', 'faces'], ['flick', 'leash'], ['tally', 'dogs'], ['balance', 'boxes']),
  J('Parking attendant', 720, 'Car Park', '#e8772c', 'cap', ['spot', 'cars'], ['change', 'till'], ['juggle', 'meters'], ['match', 'keys'], ['trace', 'road'], ['drive', 'tow'], ['flick', 'traffic'], ['queue', 'tickets']),
  J('Cashier', 730, 'Corner Store', '#0b5563', '', ['change', 'till'], ['stack', 'cans'], ['weigh', 'shop'], ['grab', 'boxes'], ['match', 'shop'], ['code', 'pin'], ['queue', 'bills'], ['belt', 'boxes']),
  J('Mover', 810, 'Moving Co', '#8a4a2a', 'cap', ['weigh', 'truck'], ['stack', 'boxes'], ['trace', 'road'], ['grab', 'boxes'], ['route', 'parcels'], ['balance', 'boxes'], ['drive', 'van'], ['pump', 'jack']),
  J('Barback', 830, 'Tavern', '#16191d', '', ['order', 'drink'], ['scrub', 'floor'], ['juggle', 'taps'], ['grab', 'glasses'], ['stack', 'boxes'], ['pump', 'keg'], ['balance', 'tray'], ['tally', 'glasses']),
  J('Delivery driver', 850, 'Parcel Depot', '#8a4a2a', 'cap', ['route', 'parcels'], ['trace', 'road'], ['weigh', 'truck'], ['stack', 'boxes'], ['match', 'doors'], ['drive', 'van'], ['queue', 'doors'], ['code', 'door']),
  J('Line cook', 870, 'Bistro', '#ffffff', 'chef', ['order', 'burger'], ['timing', 'fries'], ['juggle', 'grill'], ['weigh', 'recipe'], ['grab', 'plates'], ['queue', 'tickets'], ['balance', 'plates'], ['belt', 'plates']),
  J('Security guard', 900, 'Mall', '#10272d', 'cap', ['spot', 'cams'], ['match', 'faces'], ['juggle', 'alarms'], ['simon', 'alarm'], ['timing', 'gate'], ['code', 'door'], ['tally', 'keys'], ['flick', 'traffic']),
  J('Receptionist', 920, 'Grand Hotel', '#6d2f7d', '', ['sort', 'calls'], ['juggle', 'lines'], ['match', 'faces'], ['grab', 'papers'], ['stack', 'files'], ['code', 'phone'], ['queue', 'times'], ['flick', 'lines']),
  J('Bus driver', 1030, 'Bus Depot', '#0b5563', 'cap', ['route', 'bus'], ['trace', 'road'], ['change', 'till'], ['timing', 'brake'], ['spot', 'cars'], ['drive', 'bus'], ['queue', 'stops'], ['code', 'radio']),
  J('Barber', 1050, 'Barbershop', '#ffffff', '', ['timing', 'hair'], ['trace', 'fade'], ['juggle', 'dye'], ['match', 'faces'], ['change', 'till'], ['pump', 'chair'], ['queue', 'times'], ['flick', 'shake']),
  J('Bartender', 1080, 'Tavern', '#16191d', '', ['order', 'drink'], ['juggle', 'taps'], ['change', 'till'], ['grab', 'glasses'], ['stack', 'glasses'], ['flick', 'shake'], ['balance', 'tray'], ['pump', 'keg']),
  J('Mail carrier', 1290, 'Post Office', '#3f78b5', 'cap', ['sort', 'mail'], ['route', 'mail'], ['grab', 'letters'], ['match', 'doors'], ['stack', 'boxes'], ['queue', 'doors'], ['belt', 'letters'], ['drive', 'van']),
  J('Welder', 1300, 'Steel Yard', '#a3541f', 'hard', ['hold', 'weld'], ['trace', 'weld'], ['juggle', 'cool'], ['stack', 'steel'], ['grab', 'parts'], ['pump', 'gas'], ['balance', 'beam'], ['belt', 'parts']),
  J('Card dealer', 1320, 'Card Room', '#7c121b', '', ['change', 'chips'], ['stack', 'chips'], ['match', 'cards'], ['grab', 'chips'], ['spot', 'cards'], ['tally', 'chips'], ['queue', 'bills'], ['balance', 'chips']),
  J('Locksmith', 1340, 'Lock & Key', '#47626a', 'cap', ['timing', 'lock'], ['match', 'keys'], ['trace', 'key'], ['simon', 'safe'], ['grab', 'keys'], ['code', 'door'], ['queue', 'sizes'], ['tally', 'keys']),
  J('Mechanic', 1370, 'Garage', '#26496b', 'cap', ['hold', 'bolt'], ['spot', 'cars'], ['match', 'parts'], ['juggle', 'engines'], ['grab', 'parts'], ['pump', 'jack'], ['drive', 'tow'], ['code', 'part']),
  J('Paralegal', 1390, 'Law Office', '#304950', '', ['sort', 'files'], ['juggle', 'copies'], ['match', 'cases'], ['stack', 'files'], ['grab', 'papers'], ['queue', 'files'], ['code', 'docket'], ['balance', 'papers']),
  J('Electrician', 1460, 'Sparks Ltd', '#e8b52c', 'hard', ['pipes', 'wire'], ['trace', 'solder'], ['simon', 'breaker'], ['match', 'parts'], ['juggle', 'engines'], ['code', 'part'], ['queue', 'sizes'], ['balance', 'beam']),
  J('Plumber', 1500, 'Pipe Works', '#2f7be0', 'cap', ['pipes', 'water'], ['juggle', 'tanks'], ['hold', 'bolt'], ['trace', 'weld'], ['grab', 'parts'], ['pump', 'gas'], ['queue', 'sizes'], ['belt', 'parts']),
  J('Teacher', 1520, 'School', '#a3271f', '', ['sort', 'sums'], ['juggle', 'hands'], ['match', 'faces'], ['stack', 'books'], ['grab', 'papers'], ['tally', 'papers'], ['queue', 'steps'], ['flick', 'lines']),
  J('Nurse', 1900, 'Hospital', '#3aa6a0', '', ['order', 'tray'], ['sort', 'triage'], ['juggle', 'drips'], ['match', 'samples'], ['grab', 'pills'], ['pump', 'cuff'], ['queue', 'beds'], ['drive', 'gurney']),
  J('Accountant', 1960, 'Tax Office', '#304950', '', ['weigh', 'books'], ['sort', 'ledger'], ['match', 'cases'], ['juggle', 'copies'], ['stack', 'files'], ['code', 'claim'], ['queue', 'bills'], ['tally', 'papers']),
  J('Pit boss', 1990, 'Card Room', '#16191d', '', ['spot', 'cards'], ['change', 'chips'], ['juggle', 'tables'], ['match', 'faces'], ['stack', 'chips'], ['tally', 'chips'], ['code', 'phone'], ['belt', 'chips']),
  J('Engineer', 2350, 'Power Plant', '#e8772c', 'hard', ['pipes', 'wire'], ['hold', 'bolt'], ['trace', 'draft'], ['juggle', 'engines'], ['simon', 'breaker'], ['queue', 'steps'], ['balance', 'beam'], ['pump', 'gas']),
  J('Architect', 2410, 'Studio 9', '#16191d', '', ['spot', 'plans'], ['trace', 'draft'], ['stack', 'floors'], ['match', 'stuff'], ['weigh', 'books'], ['queue', 'sizes'], ['balance', 'papers'], ['code', 'part']),
  J('Pharmacist', 2910, 'Pharmacy', '#ffffff', '', ['weigh', 'pills'], ['match', 'samples'], ['juggle', 'lines'], ['grab', 'pills'], ['stack', 'boxes'], ['tally', 'pills'], ['code', 'dose'], ['belt', 'pills']),
  J('Lawyer', 3360, 'Courthouse', '#10272d', '', ['sort', 'court'], ['trace', 'ink'], ['match', 'cases'], ['juggle', 'lines'], ['stack', 'files'], ['queue', 'files'], ['code', 'docket'], ['flick', 'lines']),
  J('Airline pilot', 4480, 'Airport', '#10272d', 'pilot', ['hold', 'fly'], ['simon', 'cockpit'], ['trace', 'flight'], ['juggle', 'engines'], ['weigh', 'fuel'], ['drive', 'taxi'], ['flick', 'sticks'], ['code', 'radio']),
  J('Dentist', 4700, 'Dental Practice', '#ffffff', '', ['scrub', 'teeth'], ['order', 'tray'], ['hold', 'drill'], ['match', 'samples'], ['grab', 'pills'], ['pump', 'chair'], ['queue', 'times'], ['code', 'dose']),
  J('Surgeon', 7840, 'Hospital', '#3aa6a0', 'scrub', ['hold', 'cut'], ['order', 'tray'], ['trace', 'stitch'], ['juggle', 'drips'], ['match', 'samples'], ['code', 'dose'], ['balance', 'sample'], ['pump', 'cuff']),
];
/** What sort of building each workplace is, which decides how it looks inside and out. */
const PLACES = { food: ['Diner', 'Burger Shack', 'Bistro'], bar: ['Tavern'], beds: ['Mattress Barn'], shop: ['Corner Store', 'Lock & Key'], hair: ['Barbershop'], office: ['Tower Offices', 'Tax Office', 'Studio 9'], hotel: ['Grand Hotel'], law: ['Law Office'], court: ['Courthouse'], ward: ['Hospital', 'Dental Practice', 'Pharmacy'], yard: ['Car Wash', 'Garage', 'Car Park', 'Bus Depot', 'Parcel Depot', 'Moving Co'], plant: ['Steel Yard', 'Power Plant', 'Sparks Ltd', 'Pipe Works'], post: ['Post Office'], school: ['School'], airport: ['Airport'], cards: ['Card Room'], mall: ['Mall'], park: ['Dog Park'] };
export const kindOf = (place) => Object.keys(PLACES).find((k) => PLACES[k].includes(place)) || 'office';
