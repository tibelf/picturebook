const chapters = ["Maldred Has the Keys!", "The Dragon’s Eye"];
const scenes = [
  {
    title: "A Flash of Green",
    action: {
      lead: "worm",
      label: "Thank Worm",
      passage: "Drake heard Worm’s reply inside his mind: You are welcome.",
      targets: ["worm", "Drake"],
    },
    place: "The underground training room",
    set: "spell-circle",
    art: "arrival",
    text: [
      "Flash! Green light shimmered beneath King Roland’s castle. Four Dragon Masters and their dragons appeared out of thin air.",
      "Worm had brought everyone home with the power of his mind. Drake stood beside him. Rori was with Vulcan, Jean with Argent, and Darma with Hema. Around Drake’s neck, a green Dragon Stone began to glow.",
    ],
    quote: "“Thank you, Worm,” Drake said.",
    note: "The Dragon Stone",
    detail:
      "Every Dragon Master wears a Dragon Stone. Through his, Drake can hear Worm’s reply inside his mind: You are welcome.",
    figures: [
      ["Drake", 18, 10, 57, 34],
      ["worm", 59, 6, 0, 48, 78],
    ],
  },
  {
    title: "To the Dragon Caves",
    action: {
      lead: "worm-coil",
      label: "Follow Worm to the caves",
      passage:
        "Worm nodded. Then Vulcan, Argent, and Hema followed him out of the Training Room.",
      targets: ["worm-coil", "Vulcan", "Argent", "Hema"],
    },
    place: "The dragon caves",
    set: "caves",
    art: "wizards",
    text: [
      "At Drake’s request, Worm nodded and led Vulcan, Argent, and Hema toward the Dragon Caves for food and water. Their Dragon Masters stayed behind to report to Griffith.",
      "The tall, white-bearded wizard greeted Drake and Rori. Drake introduced Jean, protector of the Silver Key, and Darma, protector of the Gold Key.",
    ],
    quote: "“Can you introduce me to the new Dragon Masters?”",
    note: "The four dragons",
    detail:
      "Worm is Drake’s Earth Dragon. Vulcan, the Fire Dragon, belongs with Rori. Jean rides Argent, the Silver Dragon, and Darma rides Hema, the Gold Dragon.",
    figures: [
      ["Argent", 68, 29, 0, 14, 49],
      ["Vulcan", 32, 19, 55, 26],
      ["Hema", 68, 11, 0, 38, 48],
      ["worm-coil", 22, 7, 29, 51],
    ],
  },
  {
    title: "The Stolen Keys",
    action: {
      lead: "Naga",
      label: "Remember the Naga’s earthquakes",
      passage:
        "He created powerful earthquakes. So wizards made a Silver Key and a Gold Key to lock the Naga away.",
      targets: ["Naga", "silver", "gold"],
    },
    place: "The legend of the Naga",
    set: "caves",
    art: "keys",
    text: [
      "Drake remembered why the keys had been made. Long ago, when the Naga hatched, he did not understand his own strength. His power shook the earth. To keep the world safe, wizards locked him away with two keys, one silver and one gold.",
      "For years the keys had been safe. Now the dark wizard Maldred had stolen them both.",
    ],
    quote: "“We’ve got to stop him before he unlocks the power of the Naga!”",
    note: "Silver and Gold",
    detail:
      "The two keys are round disks. Raised markings run across their faces. Jean and Darma guarded them until Maldred stole them.",
    figures: [
      ["Naga", 51, 24, 0, 35, 88],
      ["silver", 29, 5, 25, 58],
      ["gold", 69, 6, 25, 60],
    ],
  },
  {
    title: "A Circle of Wizards",
    action: {
      lead: "Crystal",
      label: "Watch the wizards hold Maldred",
      passage: "Magic flowed from their fingertips.",
      targets: [
        "Crystal",
        "Maldred",
        "Hulda",
        "NorthAdept",
        "FurAdept",
        "Griffith",
      ],
    },
    place: "The binding spell",
    set: "binding-spell",
    art: "binding",
    text: [
      "Hulda and the other wizards stood in a circle. Magic streamed from their fingertips toward a floating globe. Inside, Drake saw Maldred, as still as a statue.",
      "Griffith explained that Maldred was trapped in a magical dimension. There he could neither move nor use his powers. Darma smiled. Then Griffith spoke again.",
    ],
    quote: "“But the wizards cannot keep Maldred frozen for long.”",
    note: "The binding spell",
    detail:
      "The globe lets Drake see Maldred in his magical prison. Keeping him there takes the combined strength of the wizards, and their spell is already running short of time.",
    figures: [],
  },
  {
    title: "A Race Against Time",
    action: {
      lead: "Griffith",
      label: "Ask where the others are",
      passage:
        "“Bo and Ana are gathering important items for our spell,” he explained. “And Petra is searching her family’s library for a special book.”",
      targets: ["Jean", "Griffith", "Rori"],
    },
    place: "King Roland’s castle",
    set: "binding-spell",
    art: "planning",
    text: [
      "“How much time do we have?” Jean asked. Griffith expected Maldred to break free soon. The wizards were preparing a stronger spell.",
      "Bo and Ana were gathering things they would need. Petra was searching her family’s library for a special book. Rori remembered that Maldred had escaped from the wizards’ prison once before.",
    ],
    quote:
      "“This spell is much more powerful than wizard’s prison,” Griffith promised.",
    note: "The missing Dragon Masters",
    detail:
      "Drake looks around for Bo, Ana, and Petra. All three are already at work, finding what the wizards need for their new spell.",
    figures: [
      ["Rori", 21, 6, 48, 38],
      ["Jean", 79, 7, 46, 34],
    ],
  },
  {
    title: "Islands in Ink",
    action: {
      lead: "Darma",
      label: "See Darma’s ink map",
      passage: "He held out a piece of paper with a map stamped on it in ink.",
      targets: ["Darma", "map", "Griffith"],
    },
    place: "The impression of the keys",
    set: "training",
    art: "islands",
    text: [
      "Darma held out a piece of paper. While the wizards worked on their spell, perhaps the Dragon Masters could search for the Naga.",
      "Maldred had discovered that the raised markings on the keys made a map. He had taken the keys, but Darma had taken the map from him. The shapes it showed were islands.",
    ],
    quote: "“Maldred said this map showed him where to find the Naga.”",
    note: "The ink map",
    detail:
      "The marks on the Silver Key and the Gold Key fit together to make a map. Look at the islands as a group. What shape do they make?",
    figures: [
      ["Darma", 22, 8, 64, 46],
      ["map", 64, 16, 55, 35],
    ],
  },
  {
    title: "A Riddle in Rhyme",
    action: {
      lead: "Book",
      label: "Read Griffith’s rhyme",
      passage:
        "From deep within the earth you will hear his cry. The Naga’s temple is in the dragon's eye.",
      targets: ["Griffith", "Book", "Drake", "Jean", "Rori", "Darma"],
    },
    place: "The castle classroom",
    set: "classroom",
    art: "rhyme",
    text: [
      "The four Dragon Masters followed Griffith past the circle of wizards and into the classroom. He picked up a book.",
      "He had been searching for clues to the Naga’s home. At last he had found something. The children listened as he read a rhyme aloud.",
    ],
    quote:
      "“From deep within the earth you will hear his cry. The Naga’s temple is in the dragon’s eye.”",
    note: "The riddle",
    detail:
      "Griffith found these lines while searching for clues to the Naga’s home. The last two words give the children a reason to look at their map again.",
    figures: [
      ["Drake", 28, 7, 54, 44],
      ["Griffith", 66, 9, 72, 36],
    ],
  },
  {
    title: "The Dragon’s Eye",
    action: {
      lead: "map",
      label: "Follow Jean’s finger",
      passage:
        "Jean pointed to a dot on the map. “Look! That dot is where a dragon’s eye would be.”",
      targets: ["Jean", "map", "Darma", "Griffith", "Drake"],
    },
    place: "The map on the classroom table",
    set: "classroom",
    art: "eye",
    text: [
      "Darma laid the map on the table. Now Drake could see a head, a body, a tail, and legs. Together, the islands made the shape of a dragon.",
      "Jean pointed to a dot. It was right where the dragon’s eye would be! Griffith bent closer, then turned to Drake.",
    ],
    quote: "“Find the temple of the Naga before Maldred does!”",
    note: "The eye on the map",
    detail:
      "Find the pale round mark inside the head-shaped island. The poem and the map point to the same place: the eye of the Dragon Islands.",
    figures: [["map", 51, 9, 77, 34]],
  },
];
