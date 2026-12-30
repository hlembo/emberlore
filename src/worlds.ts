import type { World } from "./types";

export const STARTER_WORLDS: World[] = [
  {
    id: "lantern-road",
    title: "The Lantern Road",
    genre: "Dark fantasy",
    blurb:
      "Night has lasted eleven days. You carry a sealed lantern that must reach the Ashen Gate before the dark learns your name.",
    opening:
      'The road is a pale thread between black hedges. Your lantern is shuttered, warm against your ribs, and the wax seal is still unbroken. Ahead, a milestone is scratched with a fresh mark: eleven. Behind you, the village of Harrow has already put out its lamps.\n\nA woman in a rain cloak waits beside a cart with one wheel sunk in the mud. She lifts two fingers, not quite a greeting.\n\n"Courier," she says. "If that light is what I think it is, you should not be walking alone."',
    plotEssentials:
      "You are a lantern courier. The sealed lantern must reach the Ashen Gate. Night has lasted eleven days. The lantern must stay shuttered unless the story has already earned an opening. Mara Venn is the cloaked woman with the stuck cart.",
    authorsNote:
      "Write in second person, present tense. Keep the mood hushed and concrete. Let weather, debt, and old promises matter. Do not open the lantern unless the player clearly chooses to.",
    cards: [
      {
        id: "c1",
        name: "Sealed lantern",
        keys: "lantern, light, seal, shutter",
        entry:
          "The lantern is brass and smoke-dark glass. Its seal is red wax stamped with a gate. Opening it early is dangerous; the dark is listening for spilled light.",
        alwaysOn: true,
      },
      {
        id: "c2",
        name: "Mara Venn",
        keys: "Mara, woman, cloak, cart",
        entry:
          "Mara Venn is a road-warden who lost her partner on this stretch. She is practical, tired, and unwilling to say why she knows the lantern's seal.",
        alwaysOn: false,
      },
      {
        id: "c3",
        name: "Ashen Gate",
        keys: "Ashen Gate, gate, ash",
        entry:
          "The Ashen Gate is three days north. The keepers there trade safe passage for stories that are true. They can tell when a courier is lying.",
        alwaysOn: false,
      },
    ],
    characters: [
      { id: "p1", name: "Mara Venn", role: "Road-warden", notes: "Knows more about the lantern than she admits." },
    ],
    inventory: ["Sealed lantern", "Road pass", "Half a loaf"],
    suggestions: [
      "Ask Mara why she is waiting on this road",
      "Help free the cart wheel",
      "Keep walking and say nothing",
      "Check that the lantern seal is intact",
    ],
  },
  {
    id: "salt-signal",
    title: "Salt and Signal",
    genre: "Science fiction",
    blurb: "On a drowned moon, a listening post hears a song that uses your childhood name as its refrain.",
    opening:
      'The station hums like a held breath. Outside the glass, the moon\'s black ocean lifts and settles under a sky with no stars you recognize. Your console prints the same line for the fourth time:\n\nINCOMING: a human voice, unregistered, singing.\n\nThe melody is the one your grandmother used when the power failed. The last word of each verse is your name.\n\nTechnician Ivo stands in the doorway with a mug he has forgotten to drink. "Tell me that is a prank," he says. "Tell me the array is broken."',
    plotEssentials:
      "You are the night operator of Listening Post Sallow, on the drowned moon Vesper. A signal sings your childhood name. Ivo Ren is the day technician. The ocean outside is not water. Station rules forbid answering an unregistered voice without a second operator present.",
    authorsNote:
      "Write in second person, present tense. Favor quiet dread and precise sensory detail. Technology should feel used, not magical. Do not reveal the singer's identity unless the player investigates.",
    cards: [
      {
        id: "c1",
        name: "Listening Post Sallow",
        keys: "station, post, Sallow, console, array",
        entry:
          "Sallow is a two-person post on stilts above Vesper's black ocean. The array can hear ships, storms, and things the charts call interference.",
        alwaysOn: true,
      },
      {
        id: "c2",
        name: "Ivo Ren",
        keys: "Ivo, technician, mug",
        entry:
          "Ivo Ren has worked Sallow for six years. He jokes when he is afraid. He once filed a report about a voice in the static and was told to recalibrate.",
        alwaysOn: false,
      },
      {
        id: "c3",
        name: "The song",
        keys: "song, signal, voice, singing, name",
        entry:
          "The signal is a lullaby in a human voice. It repeats the operator's childhood name. Direction-finding places it under the ocean, not in orbit.",
        alwaysOn: false,
      },
    ],
    characters: [{ id: "p1", name: "Ivo Ren", role: "Day technician", notes: "Afraid, loyal, hiding an old report." }],
    inventory: ["Station key", "Hand lamp", "Emergency slate"],
    suggestions: [
      "Ask Ivo what he heard on his last shift",
      "Trace where the signal is coming from",
      "Play the recording back once more",
      "Refuse to answer and log the contact",
    ],
  },
  {
    id: "marrow-street",
    title: "The Last Bookshop on Marrow Street",
    genre: "Mystery",
    blurb: "A customer returns a book the shop never sold. Tomorrow's date is written in the margin.",
    opening:
      'Rain needles the window of Pell\'s Bindery. You are closing when the bell gives its thin, tired ring. A man in a wet coat sets a green cloth book on the counter. The shop stamp inside the cover is yours. The sale ledger does not list it.\n\nIn the margin of page 40, in pencil, someone has written tomorrow\'s date and a single sentence: Do not lock the side door.\n\nThe man keeps his hands in his pockets. "I think this belongs to you," he says. "Or it will."',
    plotEssentials:
      "You keep Pell's Bindery, the last bookshop on Marrow Street. A green cloth book was returned tonight. It carries the shop stamp and is missing from the ledger. Page 40 names tomorrow's date and warns against locking the side door. The customer has not given his name.",
    authorsNote:
      "Write in second person, present tense. Keep the mystery fair: clues should be visible, and people should want something. Avoid gore. Let the shop feel small, warm, and slightly wrong.",
    cards: [
      {
        id: "c1",
        name: "Pell's Bindery",
        keys: "shop, bindery, bookshop, counter, ledger",
        entry:
          "Pell's Bindery is narrow, two floors, and older than the street's new name. The side door opens on an alley that floods when it rains. The sale ledger is kept in ink.",
        alwaysOn: true,
      },
      {
        id: "c2",
        name: "Green cloth book",
        keys: "book, green, margin, page 40, pencil",
        entry:
          "The returned book has no title on the spine. Page 40 holds tomorrow's date and the line: Do not lock the side door. The handwriting is careful, almost practiced.",
        alwaysOn: false,
      },
      {
        id: "c3",
        name: "The customer",
        keys: "customer, man, coat, stranger",
        entry:
          "The man who returned the book is polite and soaked through. He has not offered a name. A tram ticket from the north line is stuck to his sleeve.",
        alwaysOn: false,
      },
    ],
    characters: [
      { id: "p1", name: "The customer", role: "Stranger", notes: "Returned the green book. Has not given a name." },
    ],
    inventory: ["Shop keys", "Sale ledger", "Green cloth book"],
    suggestions: [
      "Ask the customer where he found the book",
      "Check the sale ledger again",
      "Read more of page 40",
      "Look at the side door before you lock up",
    ],
  },
  {
    id: "tideglass",
    title: "Tideglass",
    genre: "Nautical adventure",
    blurb: "Your ship has a glass hull. Tonight the sea is showing memories instead of fish.",
    opening:
      'The Tideglass rides a quiet swell. Below the deck, the hull is clear as a winter pond, and the crew usually watches silver fish turn in the lantern light. Tonight the water holds pictures.\n\nA kitchen you know. A hand setting down a cup. A shoreline that is not on any chart you trust.\n\nCaptain Sera does not look down for long. "If the sea is remembering," she says, "it is remembering at us. I need a course, and I need it before the watch changes."',
    plotEssentials:
      "You are the navigator of the Tideglass, a ship with a glass hull. The sea beneath the ship is showing memories. Captain Sera wants a course before the watch changes. The crew is unsettled. The charts do not show the shoreline appearing in the water.",
    authorsNote:
      "Write in second person, present tense. Keep the sea physical: salt, rope, cold glass. Wonder first, fear second. Do not explain the memories all at once.",
    cards: [
      {
        id: "c1",
        name: "Tideglass",
        keys: "ship, Tideglass, hull, deck, glass",
        entry:
          "The Tideglass is a narrow ship with a clear hull. Looking down is normal. Seeing a memory in the water is not.",
        alwaysOn: true,
      },
      {
        id: "c2",
        name: "Captain Sera",
        keys: "Sera, captain",
        entry:
          "Captain Sera Vale keeps a calm voice and a short temper for superstition. She hired you because you can read a current. She has not told the crew what she saw in the water.",
        alwaysOn: false,
      },
    ],
    characters: [{ id: "p1", name: "Sera Vale", role: "Captain", notes: "Wants a course before the watch changes." }],
    inventory: ["Charts", "Compass", "Oilskin coat"],
    suggestions: [
      "Look longer at the memory under the hull",
      "Ask Sera what she saw",
      "Check the charts for the strange shoreline",
      "Go below and speak with the watch",
    ],
  },
  {
    id: "iron-orchard",
    title: "Iron Orchard",
    genre: "Solarpunk",
    blurb: "The town's weather is stored in brass fruit. Someone has begun stealing the harvest.",
    opening:
      "Morning in Lowmere smells like warm metal and cut grass. The orchard rows are brass trees, each fruit a sealed vessel of last season's weather. Your job is simple on paper: count the harvest, mark any split skins, and ring the noon bell.\n\nRow six is wrong. Three branches are bare. In the dust beneath them, someone has left a child's wooden whistle and a smear of blue pollen that does not belong to any tree you tend.\n\nFrom the irrigation shed, a voice calls your name. It is not the foreman's voice.",
    plotEssentials:
      "You tend the Iron Orchard of Lowmere. Brass fruit stores the town's weather. Row six has been stripped of three fruits. A wooden whistle and blue pollen were left behind. The town depends on a careful release of stored weather. Theft here can flood or dry a season.",
    authorsNote:
      "Write in second person, present tense. Make the town practical and kind. Wonder should sit next to work. Do not turn the theft into a simple villain reveal in the first scene.",
    cards: [
      {
        id: "c1",
        name: "Iron Orchard",
        keys: "orchard, fruit, brass, row, harvest, weather",
        entry:
          "Lowmere's orchard grows brass trees. Each ripe fruit holds a portion of stored weather: rain, wind, or clear sky. A missing fruit is a public problem.",
        alwaysOn: true,
      },
      {
        id: "c2",
        name: "Blue pollen",
        keys: "pollen, blue, whistle",
        entry:
          "The blue pollen is finer than orchard dust and smells faintly of rain on stone. No brass tree in Lowmere produces it.",
        alwaysOn: false,
      },
    ],
    characters: [],
    inventory: ["Tally slate", "Orchard keys", "Noon bell cord"],
    suggestions: [
      "Follow the voice from the irrigation shed",
      "Examine the wooden whistle",
      "Count the remaining fruit on row six",
      "Ring for the foreman before touching anything",
    ],
  },
  {
    id: "quiet-hours",
    title: "The Quiet Hours",
    genre: "Gothic mystery",
    blurb: "You keep the night desk at a hotel whose rooms remember their guests.",
    opening:
      "The lobby clock of the Hearthwick Hotel has stopped at 2:13, which is when the quiet hours begin. Your desk lamp makes a small island of light. The register is open to a room that should be empty: 6B.\n\nSomeone has signed in with your handwriting.\n\nUpstairs, a door closes softly. The elevator, which has been out of service since spring, gives a polite chime.\n\nThe night bell on your desk rings once, though no one is standing in the lobby.",
    plotEssentials:
      "You are the night clerk of the Hearthwick Hotel. During the quiet hours, rooms remember former guests. Room 6B is signed in with your handwriting. The elevator has been out of service since spring. You should not leave the desk unattended, and you should not enter a remembering room without the brass room key.",
    authorsNote:
      "Write in second person, present tense. Keep the horror quiet: manners, echoes, and rooms that are too ready. No gore. Let the player decide how brave to be.",
    cards: [
      {
        id: "c1",
        name: "Hearthwick Hotel",
        keys: "hotel, Hearthwick, lobby, desk, room, elevator",
        entry:
          "The Hearthwick is an old hotel with twelve guest rooms. After 2:13, the quiet hours, some rooms replay a guest who is no longer staying. The night clerk keeps the brass keys.",
        alwaysOn: true,
      },
      {
        id: "c2",
        name: "Room 6B",
        keys: "6B, register, handwriting",
        entry:
          "Room 6B was last occupied in spring by a guest who left without collecting a letter. Tonight the register shows a new signature in the clerk's own hand.",
        alwaysOn: false,
      },
    ],
    characters: [],
    inventory: ["Brass room keys", "Night register", "Desk lamp"],
    suggestions: [
      "Answer the night bell",
      "Compare the signature with your own hand",
      "Take the key to room 6B",
      "Stay at the desk and listen",
    ],
  },
];
