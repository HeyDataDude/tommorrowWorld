const CAFE_POS = [18, 0, 9];
/** Interactions this building contributes to the district. */
export const CAFE_INTERACTIONS = [
    {
        id: 'interaction.cafe.enter',
        kind: 'enter',
        prompt: 'Enter the Future Café',
        position: [CAFE_POS[0], 1.2, CAFE_POS[1] + 0], // overwritten below to door
        radius: 2.6,
    },
    {
        id: 'interaction.cafe.story',
        kind: 'story',
        prompt: 'Read: The Future Café',
        position: [CAFE_POS[0] - 3.2, 1.4, CAFE_POS[2] - 4.6],
        radius: 2.2,
        storyId: 'story.cafe.2030', // base; overridden per scenario on the building
    },
    {
        id: 'interaction.cafe.barista',
        kind: 'inspect',
        prompt: 'Examine the barista station',
        // Reachable standing spot in FRONT of the counter (not inside its collider).
        position: [CAFE_POS[0] + 1.8, 1.2, CAFE_POS[2] + 0.4],
        radius: 1.9,
        storyId: 'story.barista-bot',
    },
    {
        id: 'interaction.cafe.menu',
        kind: 'inspect',
        prompt: 'Examine the menu',
        position: [CAFE_POS[0] - 2.0, 1.4, CAFE_POS[2] + 1.6],
        radius: 1.9,
        storyId: 'story.menu-board',
    },
    {
        id: 'interaction.cafe.exit',
        kind: 'exit',
        prompt: 'Step back to the street',
        position: [CAFE_POS[0], 1.2, CAFE_POS[2] - 3.4],
        radius: 2.4,
    },
];
// Fix the enter interaction to sit at the door line.
CAFE_INTERACTIONS[0].position = [CAFE_POS[0], 1.2, CAFE_POS[2] - 3.4];
export const FUTURE_CAFE = {
    id: 'building.future-cafe',
    name: 'The Future Café',
    prefab: 'cafe-shell',
    transform: { position: CAFE_POS, rotation: [0, 0, 0], scale: [1, 1, 1] },
    collider: { kind: 'box', half: [4.2, 3, 3.6] },
    enterable: true,
    door: {
        position: [CAFE_POS[0], 1.2, CAFE_POS[2] - 3.4],
        half: [1.1, 1.4, 0.6],
        interiorSpawn: [CAFE_POS[0], 0, CAFE_POS[2] - 1.0],
    },
    materials: {
        facade: { color: '#d9cfc0', roughness: 0.8, metalness: 0.0 },
        trim: { color: '#9a7b53', roughness: 0.6 },
        glass: { color: '#afc9d6', roughness: 0.08, metalness: 0.1, opacity: 0.55 },
    },
    storyId: 'story.cafe.2030',
    interactionIds: [
        'interaction.cafe.enter',
        'interaction.cafe.story',
        'interaction.cafe.barista',
        'interaction.cafe.menu',
        'interaction.cafe.exit',
    ],
    // ---- Interior objects (shared base; scenarios tweak them) ----
    interior: {
        id: 'interior.future-cafe',
        tint: '#ffe8cc',
        objects: [
            {
                id: 'object.cafe.shell',
                prefab: 'cafe-interior-shell',
                transform: { position: CAFE_POS, rotation: [0, 0, 0], scale: [1, 1, 1] },
            },
            {
                id: 'object.cafe.counter',
                prefab: 'cafe-counter',
                transform: { position: [CAFE_POS[0] + 1.8, 0, CAFE_POS[2] + 2.0], rotation: [0, 0, 0], scale: [1, 1, 1] },
                collider: { kind: 'box', half: [1.6, 0.55, 0.5] },
                materials: { body: { color: '#3b3a37', roughness: 0.5 }, top: { color: '#c9a36a', roughness: 0.35 } },
            },
            {
                id: 'object.cafe.barista-bot',
                prefab: 'barista-human', // 2030 default: a human barista silhouette
                transform: { position: [CAFE_POS[0] + 2.4, 0, CAFE_POS[2] + 2.6], rotation: [0, Math.PI, 0], scale: [1, 1, 1] },
                interactionIds: ['interaction.cafe.barista'],
                materials: { form: { color: '#5a6b7a', roughness: 0.7 } },
            },
            {
                id: 'object.cafe.menu-board',
                prefab: 'menu-chalkboard', // 2030 default
                transform: { position: [CAFE_POS[0] - 2.2, 1.6, CAFE_POS[2] + 3.2], rotation: [0, 0, 0], scale: [1, 1, 1] },
                interactionIds: ['interaction.cafe.menu'],
                materials: { board: { color: '#23262a', roughness: 0.9 }, frame: { color: '#7a5a34' } },
            },
            {
                id: 'object.cafe.table-a',
                prefab: 'cafe-table',
                transform: { position: [CAFE_POS[0] - 2.0, 0, CAFE_POS[2] - 0.2], rotation: [0, 0, 0], scale: [1, 1, 1] },
                collider: { kind: 'box', half: [0.5, 0.4, 0.5] },
                materials: { top: { color: '#b9a079' }, legs: { color: '#2e2e2e' } },
            },
            {
                id: 'object.cafe.table-b',
                prefab: 'cafe-table',
                transform: { position: [CAFE_POS[0] + 0.2, 0, CAFE_POS[2] + 0.4], rotation: [0, 0.4, 0], scale: [1, 1, 1] },
                collider: { kind: 'box', half: [0.5, 0.4, 0.5] },
                materials: { top: { color: '#b9a079' }, legs: { color: '#2e2e2e' } },
            },
            {
                id: 'object.cafe.planter',
                prefab: 'planter-tall',
                transform: { position: [CAFE_POS[0] + 3.0, 0, CAFE_POS[2] + 3.4], rotation: [0, 0, 0], scale: [1, 1, 1] },
                materials: { pot: { color: '#8a8a86' }, foliage: { color: '#5f8a4a' } },
            },
        ],
    },
    // ---- Declarative scenario overrides (the time-travel transformation) ----
    overrides: [
        {
            scenarioId: 'scenario.2030',
            // Base state already represents 2030; bind the 2030 story explicitly.
            storyId: 'story.cafe.2030',
        },
        {
            scenarioId: 'scenario.2050',
            // Warmer, greener, more automated facade.
            storyId: 'story.cafe.2050',
            materials: {
                facade: { color: '#e7e1d2', roughness: 0.65 },
                trim: { color: '#6f8f5a', roughness: 0.5 },
                glass: { color: '#cfe6e0', roughness: 0.05, opacity: 0.4, emissive: '#bfe9d6', emissiveIntensity: 0.12 },
            },
            objects: {
                // The barista becomes an articulated service arm.
                'object.cafe.barista-bot': {
                    materials: { form: { color: '#d7d9dc', metalness: 0.7, roughness: 0.25, emissive: '#5fd1ff', emissiveIntensity: 0.25 } },
                },
                // The chalkboard becomes a lit adaptive panel.
                'object.cafe.menu-board': {
                    materials: { board: { color: '#0d2230', emissive: '#49c9ff', emissiveIntensity: 0.6, roughness: 0.3 } },
                },
                // Greenery grows.
                'object.cafe.planter': {
                    transform: { scale: [1.25, 1.4, 1.25] },
                    materials: { foliage: { color: '#4f9a4a', emissive: '#2f5a2a', emissiveIntensity: 0.08 } },
                },
            },
        },
    ],
};
//# sourceMappingURL=future-cafe.js.map