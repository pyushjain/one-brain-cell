# One Brain Cell design interview

## Round 1

- [Build a free cooperative game for friends and strangers](decisions/0001-build-for-free-public-play.md). Voice is optional. AI handles the code. The budget is zero.
- [Let mistakes change the story](decisions/0002-comedy-and-failure.md). Mix awkward controls, coordination failures and physical surprises. Keep the game going when an objective goes wrong.
- **Leaning toward a whole day in one quick session** (Q6). The original twelve levels and 10–20 minute target are proposals. The number of scenes, duration, and timing rules are still open.

## First playable build

[Prototype a complete Monday](decisions/0003-playable-monday.md) records the choices made to start implementation. See the [glossary](../GLOSSARY.md) for shared terms. The questions below are prompts for later playtests.

## What has to be fun?

- What makes a mistake funny to everyone involved?
  - Can players tell whose action caused a disaster and how to recover?
  - What keeps a practiced group coming back?
  - When should a failed objective change the task or end the level? How do we rescue a stuck character?

## Who will play?

- How do players find a room, and what happens when nobody else is online?
  - Which devices should the first version support?
  - How can players coordinate without voice and deal with a disruptive stranger?
  - How do two or three people cover four roles? What happens when someone leaves?
  - What does each role do during a handshake, a fall, and a recovery?
  - How do players signal intent, aim a hand, and move their cameras independently?

## What fits in a session?

- How many scenes fit into a quick Monday, and how long does each last?
  - Which scene best tests coordination, consequences, and recovery?
  - What does finishing mean? How do scores, replays, and repeat attempts work?
  - Which later modes can reuse the same controls and simulation?

## What can we build and test?

- How can we test the game and host public rooms at zero cost?
  - Given the chosen players and scene, what is the smallest playable experiment?
  - Which movement, joint, grip, and balance behaviours must the experiment demonstrate?
  - What must run in the browser or on a server? How much delay can players tolerate?
  - Which tools fit those requirements? How will we test performance and synchronization?
  - What observed behaviour would justify building a second scene?
