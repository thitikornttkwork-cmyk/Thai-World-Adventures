# Thai World Adventures

3D Thai-learning adventure prototype built with React, Vite, Three.js, React Three Fiber and Drei.

## Run locally

```bash
npm install
npm run dev
```

## Included in this build

- Local demo sign-up/login with Student and Teacher demo roles (not production authentication).
- Full-body stylized 3D avatar preview with name, gender presentation, hair, outfit and skin customization.
- Keyboard movement using physical key codes (WASD/arrows), E interaction, F phrase panel, G gesture panel, V vehicle toggle.
- Eight explorable locations with NPC dialogue, location-specific randomized question pools, lesson selector and reward progress.
- Eight practice-mode selectors plus a mixed mode: listening, speaking, reading, writing, vocabulary, sentence building, dialogue and quiz.
- Thai phrase buttons using browser Thai speech synthesis when a Thai voice is available.
- Gesture menu with 24 gesture choices and simple avatar arm/body animation presets.
- Simple synthesized UI sound effects.
- Local progress saved in browser localStorage.

## Important prototype limitations

- Authentication and teacher/student roles are local demo-only. They are not secure accounts and do not sync across devices. Production use requires Supabase Auth, database tables, RLS policies and teacher approval/invitation workflow.
- Speech output depends on the Thai voices installed in the browser/operating system. Browser speech synthesis is not a bundled recording library.
- The avatar is procedurally modeled with Three.js primitives, not a professionally authored rigged anime model. Gesture options are simple animation presets, not 24 separate motion-captured animations.
- Locations are explorable through their activity panels; detailed walkable indoor 3D interiors, full vehicle physics, voice recognition, multiplayer, and full teacher classroom dashboard remain future production work.
- Practice modes are selectable and have mode-specific prompts/audio cues, but the current question engine is a prototype rather than a full eight-distinct-interaction learning engine.

## Build

```bash
npm run build
```
